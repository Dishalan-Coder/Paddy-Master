"""Auth endpoints — register and login."""

from fastapi import APIRouter, HTTPException, status

from app.schemas.auth import (
    GoogleAuthUrlResponse,
    GoogleCodeLoginRequest,
    GoogleLoginRequest,
    LoginRequest,
    MessageResponse,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    PasswordResetVerifyRequest,
    RegisterRequest,
    TokenResponse,
)
from app.services import auth_service
from app.services.email_service import EmailDeliveryError
from app.services.auth_service import GoogleAuthConfigurationError

router = APIRouter()


@router.post(
    "/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED
)
async def register(data: RegisterRequest):
    try:
        result = await auth_service.register_user(data)
        return result
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest):
    try:
        result = await auth_service.login_user(data)
        return result
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/google", response_model=TokenResponse)
async def google_login(data: GoogleLoginRequest):
    try:
        return await auth_service.login_with_google(data)
    except GoogleAuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc))


@router.get("/google/authorize", response_model=GoogleAuthUrlResponse)
async def google_authorize():
    try:
        return auth_service.get_google_authorization_url()
    except GoogleAuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc


@router.post("/google/code", response_model=TokenResponse)
async def google_code_login(data: GoogleCodeLoginRequest):
    try:
        return await auth_service.login_with_google_code(data)
    except GoogleAuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc))


@router.post("/password-reset/request", response_model=MessageResponse)
async def request_password_reset(data: PasswordResetRequest):
    try:
        return await auth_service.request_password_reset(data)
    except EmailDeliveryError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc


@router.post("/password-reset/verify", response_model=MessageResponse)
async def verify_password_reset_code(data: PasswordResetVerifyRequest):
    try:
        return await auth_service.verify_password_reset_code(data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("/password-reset/confirm", response_model=MessageResponse)
async def confirm_password_reset(data: PasswordResetConfirmRequest):
    try:
        return await auth_service.reset_password(data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
