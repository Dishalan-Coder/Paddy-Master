"""Authentication business logic."""

from datetime import datetime, timedelta, timezone
import secrets
from urllib.parse import urlencode

import httpx
from pymongo.errors import DuplicateKeyError

from app.core.config import settings
from app.core.jwt import create_access_token, verify_token
from app.core.security import hash_password, verify_password
from app.db.mongodb import get_database_or_raise
from app.schemas.auth import (
    GoogleCodeLoginRequest,
    GoogleLoginRequest,
    LoginRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    PasswordResetVerifyRequest,
    RegisterRequest,
    TokenResponse,
)
from app.services.email_service import send_password_reset_code
from app.services.notification_service import create_notification

PASSWORD_RESET_CODE_MINUTES = 15
PASSWORD_RESET_VERIFIED_MINUTES = 10
PASSWORD_RESET_MAX_ATTEMPTS = 5
GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
GOOGLE_AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_OAUTH_STATE_MINUTES = 10


class GoogleAuthConfigurationError(RuntimeError):
    """Raised when Google Sign-In is unavailable because config is missing."""


def _reset_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def _require_google_oauth_config() -> tuple[str, str, str]:
    client_id = settings.GOOGLE_CLIENT_ID.strip()
    client_secret = settings.GOOGLE_CLIENT_SECRET.strip()
    redirect_uri = settings.GOOGLE_REDIRECT_URI.strip()
    if not client_id or not client_secret or not redirect_uri:
        raise GoogleAuthConfigurationError("Google Sign-In is not configured")
    return client_id, client_secret, redirect_uri


def _as_utc(value) -> datetime | None:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    return None


def _reset_fields(now: datetime) -> dict:
    return {
        "password_reset_code_hash": None,
        "password_reset_expires_at": None,
        "password_reset_verified_until": None,
        "password_reset_attempts": 0,
        "password_reset_requested_at": None,
        "updated_at": now,
    }


def _code_is_valid(user: dict, code: str, now: datetime) -> bool:
    expires_at = _as_utc(user.get("password_reset_expires_at"))
    if not expires_at or expires_at < now:
        return False
    if int(user.get("password_reset_attempts") or 0) >= PASSWORD_RESET_MAX_ATTEMPTS:
        return False
    return verify_password(code, user.get("password_reset_code_hash") or "")


async def _find_user_by_reset_email(db, email: str) -> dict | None:
    return await db.users.find_one({"email": str(email).lower()})


async def register_user(data: RegisterRequest) -> dict:
    db = get_database_or_raise()
    email = str(data.email).lower()

    existing = await db.users.find_one(
        {"$or": [{"email": email}, {"phone": data.phone}]}
    )
    if existing:
        field = "email" if existing.get("email") == email else "phone"
        raise ValueError(f"{field} already registered")

    now = datetime.now(timezone.utc)
    user_doc = {
        "full_name": data.full_name,
        "phone": data.phone,
        "email": email,
        "hashed_password": hash_password(data.password),
        "role": data.role,
        "district": data.district,
        "profile_image_url": None,
        "is_verified": False,
        "rating": 0.0,
        "total_reviews": 0,
        "wallet_balance": 0.0,
        "stripe_customer_id": None,
        "stripe_subscription_id": None,
        "subscription_plan": None,
        "subscription_status": "inactive",
        "subscription_current_period_end": None,
        "subscription_cancel_at_period_end": False,
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = await db.users.insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise ValueError("Email or phone already registered") from exc

    user_id = str(result.inserted_id)
    await create_notification(
        result.inserted_id,
        "Welcome to Paddy Master",
        "Your account is ready. Complete your profile and start using your role-based workspace.",
        "system",
        "/profile",
    )
    token = create_access_token({"sub": user_id, "role": data.role})

    return TokenResponse(
        access_token=token,
        user_id=user_id,
        role=data.role,
        full_name=data.full_name,
        email=email,
        district=data.district,
    ).model_dump()


async def login_user(data: LoginRequest) -> dict:
    db = get_database_or_raise()
    login_id = data.login_id.lower() if "@" in data.login_id else data.login_id
    user = await db.users.find_one({"$or": [{"email": login_id}, {"phone": login_id}]})

    if not user or not verify_password(data.password, user.get("hashed_password", "")):
        raise ValueError("Invalid credentials")

    user_id = str(user["_id"])
    token = create_access_token({"sub": user_id, "role": user["role"]})
    return TokenResponse(
        access_token=token,
        user_id=user_id,
        role=user["role"],
        full_name=user["full_name"],
        email=user["email"],
        district=user.get("district"),
    ).model_dump()


async def _google_token_payload(credential: str) -> dict:
    client_id = settings.GOOGLE_CLIENT_ID.strip()
    if not client_id:
        raise GoogleAuthConfigurationError("Google Sign-In is not configured")

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                GOOGLE_TOKENINFO_URL,
                params={"id_token": credential},
            )
            response.raise_for_status()
    except httpx.HTTPError as exc:
        raise ValueError("Invalid Google credential") from exc

    payload = response.json()
    if payload.get("aud") != client_id:
        raise ValueError("Invalid Google credential")
    if payload.get("iss") not in {"accounts.google.com", "https://accounts.google.com"}:
        raise ValueError("Invalid Google credential")
    if str(payload.get("email_verified")).lower() != "true":
        raise ValueError("Google email is not verified")
    if not payload.get("email"):
        raise ValueError("Google account email is required")
    return payload


def get_google_authorization_url() -> dict:
    client_id, _client_secret, redirect_uri = _require_google_oauth_config()
    state = create_access_token(
        {
            "typ": "google_oauth_state",
            "nonce": secrets.token_urlsafe(24),
            "redirect_uri": redirect_uri,
        },
        expires_delta=timedelta(minutes=GOOGLE_OAUTH_STATE_MINUTES),
    )
    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "offline",
        "prompt": "select_account",
    }
    return {
        "authorization_url": f"{GOOGLE_AUTHORIZATION_URL}?{urlencode(params)}",
        "state": state,
    }


def _verify_google_state(state: str) -> str:
    payload = verify_token(state)
    if not payload or payload.get("typ") != "google_oauth_state":
        raise ValueError("Invalid Google credential")
    redirect_uri = payload.get("redirect_uri")
    if not isinstance(redirect_uri, str) or not redirect_uri:
        raise ValueError("Invalid Google credential")
    return redirect_uri


async def _exchange_google_code(data: GoogleCodeLoginRequest) -> dict:
    client_id, client_secret, configured_redirect_uri = _require_google_oauth_config()
    state_redirect_uri = _verify_google_state(data.state)
    if state_redirect_uri != configured_redirect_uri:
        raise ValueError("Invalid Google credential")

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": data.code,
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "redirect_uri": configured_redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            response.raise_for_status()
    except httpx.HTTPError as exc:
        raise ValueError("Invalid Google credential") from exc

    token_payload = response.json()
    id_token = token_payload.get("id_token")
    if not id_token:
        raise ValueError("Invalid Google credential")
    return await _google_token_payload(id_token)


async def _issue_google_login(payload: dict) -> dict:
    email = str(payload["email"]).lower()
    db = get_database_or_raise()
    user = await db.users.find_one({"email": email})

    if not user:
        raise ValueError("Google account is not registered")

    now = datetime.now(timezone.utc)
    google_sub = str(payload.get("sub") or "")
    update = {
        "google_sub": google_sub,
        "google_email": email,
        "google_email_verified": True,
        "last_login_at": now,
        "updated_at": now,
    }
    if payload.get("picture") and not user.get("profile_image_url"):
        update["profile_image_url"] = payload["picture"]
    await db.users.update_one({"_id": user["_id"]}, {"$set": update})

    user_id = str(user["_id"])
    token = create_access_token({"sub": user_id, "role": user["role"]})
    return TokenResponse(
        access_token=token,
        user_id=user_id,
        role=user["role"],
        full_name=user["full_name"],
        email=user["email"],
        district=user.get("district"),
    ).model_dump()


async def login_with_google(data: GoogleLoginRequest) -> dict:
    payload = await _google_token_payload(data.credential)
    return await _issue_google_login(payload)


async def login_with_google_code(data: GoogleCodeLoginRequest) -> dict:
    payload = await _exchange_google_code(data)
    return await _issue_google_login(payload)


async def request_password_reset(data: PasswordResetRequest) -> dict:
    db = get_database_or_raise()
    email = str(data.email).lower()
    user = await _find_user_by_reset_email(db, email)

    if user:
        now = datetime.now(timezone.utc)
        code = _reset_code()
        await db.users.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "password_reset_code_hash": hash_password(code),
                    "password_reset_expires_at": now
                    + timedelta(minutes=PASSWORD_RESET_CODE_MINUTES),
                    "password_reset_verified_until": None,
                    "password_reset_attempts": 0,
                    "password_reset_requested_at": now,
                    "updated_at": now,
                }
            },
        )
        await send_password_reset_code(email, code)

    return {
        "message": "If an account exists for that email, a verification code has been sent."
    }


async def verify_password_reset_code(data: PasswordResetVerifyRequest) -> dict:
    db = get_database_or_raise()
    email = str(data.email).lower()
    user = await _find_user_by_reset_email(db, email)
    now = datetime.now(timezone.utc)

    if not user or not _code_is_valid(user, data.code, now):
        if user:
            await db.users.update_one(
                {"_id": user["_id"]},
                {
                    "$set": {
                        "password_reset_attempts": int(
                            user.get("password_reset_attempts") or 0
                        )
                        + 1,
                        "updated_at": now,
                    }
                },
            )
        raise ValueError("Invalid or expired verification code")

    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "password_reset_verified_until": now
                + timedelta(minutes=PASSWORD_RESET_VERIFIED_MINUTES),
                "updated_at": now,
            }
        },
    )
    return {"message": "Email verified. You can now set a new password."}


async def reset_password(data: PasswordResetConfirmRequest) -> dict:
    db = get_database_or_raise()
    email = str(data.email).lower()
    user = await _find_user_by_reset_email(db, email)
    now = datetime.now(timezone.utc)

    verified_until = _as_utc(user.get("password_reset_verified_until")) if user else None
    if not user or not verified_until or verified_until < now:
        raise ValueError("Verify your email before resetting the password")
    if not _code_is_valid(user, data.code, now):
        raise ValueError("Invalid or expired verification code")
    if verify_password(data.new_password, user.get("hashed_password", "")):
        raise ValueError("New password must be different from the current password")

    update = _reset_fields(now)
    update["hashed_password"] = hash_password(data.new_password)
    await db.users.update_one({"_id": user["_id"]}, {"$set": update})
    return {"message": "Password reset successfully. You can now log in."}
