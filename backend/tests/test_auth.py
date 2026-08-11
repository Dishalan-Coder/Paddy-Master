"""Tests for authentication endpoints."""

from types import SimpleNamespace

import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.services import auth_service

STRONG_PASSWORD = "SecureHarvest123!"


@pytest.mark.asyncio
async def test_register_farmer():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Test Farmer",
                "phone": "0771234567",
                "email": "testfarmer@example.com",
                "password": STRONG_PASSWORD,
                "role": "farmer",
                "district": "Anuradhapura",
            },
        )
        assert resp.status_code == 201
        data = resp.json()
        assert "access_token" in data
        assert data["role"] == "farmer"


@pytest.mark.asyncio
async def test_login_invalid_credentials():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/login",
            json={
                "login_id": "nonexistent@example.com",
                "password": "wrongpass",
            },
        )
        assert resp.status_code == 401


@pytest.mark.asyncio
async def test_register_duplicate_email():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        payload = {
            "full_name": "Dup User",
            "phone": "0779998888",
            "email": "dup@example.com",
            "password": STRONG_PASSWORD,
            "role": "buyer",
        }
        await client.post("/api/v1/auth/register", json=payload)
        resp = await client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 400


@pytest.mark.asyncio
async def test_register_rejects_non_numeric_phone():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Bad Phone",
                "phone": "+94771234567",
                "email": "badphone@example.com",
                "password": STRONG_PASSWORD,
                "role": "buyer",
            },
        )
        assert resp.status_code == 422
        assert "Only numbers can be entered" in resp.text


@pytest.mark.asyncio
async def test_register_rejects_name_with_numbers():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Farmer 1",
                "phone": "0771234568",
                "email": "badname@example.com",
                "password": STRONG_PASSWORD,
                "role": "farmer",
                "district": "Anuradhapura",
            },
        )
        assert resp.status_code == 422
        assert "Full name cannot contain numbers" in resp.text


@pytest.mark.asyncio
async def test_register_rejects_phone_without_07_prefix():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Bad Prefix",
                "phone": "0812345678",
                "email": "badprefix@example.com",
                "password": STRONG_PASSWORD,
                "role": "buyer",
            },
        )
        assert resp.status_code == 422
        assert "Phone number must start with 07" in resp.text


@pytest.mark.asyncio
async def test_register_rejects_weak_password():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Weak Password",
                "phone": "0771234569",
                "email": "weakpassword@example.com",
                "password": "securepass123",
                "role": "buyer",
                "district": "Anuradhapura",
            },
        )
        assert resp.status_code == 422
        assert "Password must include at least one uppercase letter" in resp.text


@pytest.mark.asyncio
async def test_password_reset_flow_updates_password(fake_database, monkeypatch):
    sent = {}

    async def fake_send_password_reset_code(email, code):
        sent["email"] = email
        sent["code"] = code

    monkeypatch.setattr(auth_service, "_reset_code", lambda: "123456")
    monkeypatch.setattr(
        auth_service, "send_password_reset_code", fake_send_password_reset_code
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Reset Farmer",
                "phone": "0772223333",
                "email": "resetfarmer@example.com",
                "password": STRONG_PASSWORD,
                "role": "farmer",
                "district": "Anuradhapura",
            },
        )
        request_resp = await client.post(
            "/api/v1/auth/password-reset/request",
            json={"email": "resetfarmer@example.com"},
        )
        verify_resp = await client.post(
            "/api/v1/auth/password-reset/verify",
            json={"email": "resetfarmer@example.com", "code": "123456"},
        )
        confirm_resp = await client.post(
            "/api/v1/auth/password-reset/confirm",
            json={
                "email": "resetfarmer@example.com",
                "code": "123456",
                "new_password": "FreshHarvest456!",
            },
        )
        old_login = await client.post(
            "/api/v1/auth/login",
            json={
                "login_id": "resetfarmer@example.com",
                "password": STRONG_PASSWORD,
            },
        )
        new_login = await client.post(
            "/api/v1/auth/login",
            json={
                "login_id": "resetfarmer@example.com",
                "password": "FreshHarvest456!",
            },
        )

    assert request_resp.status_code == 200
    assert sent == {"email": "resetfarmer@example.com", "code": "123456"}
    assert verify_resp.status_code == 200
    assert confirm_resp.status_code == 200
    assert old_login.status_code == 401
    assert new_login.status_code == 200
    assert fake_database.users.documents[0]["password_reset_code_hash"] is None


@pytest.mark.asyncio
async def test_password_reset_request_does_not_reveal_unknown_email(monkeypatch):
    async def fail_if_called(_email, _code):
        raise AssertionError("email should not be sent for unknown accounts")

    monkeypatch.setattr(auth_service, "send_password_reset_code", fail_if_called)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/password-reset/request",
            json={"email": "missing@example.com"},
        )

    assert resp.status_code == 200
    assert "verification code" in resp.json()["message"]


@pytest.mark.asyncio
async def test_password_reset_rejects_invalid_code(monkeypatch):
    async def fake_send_password_reset_code(_email, _code):
        return None

    monkeypatch.setattr(auth_service, "_reset_code", lambda: "123456")
    monkeypatch.setattr(
        auth_service, "send_password_reset_code", fake_send_password_reset_code
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Code Farmer",
                "phone": "0772224444",
                "email": "codefarmer@example.com",
                "password": STRONG_PASSWORD,
                "role": "farmer",
                "district": "Anuradhapura",
            },
        )
        await client.post(
            "/api/v1/auth/password-reset/request",
            json={"email": "codefarmer@example.com"},
        )
        resp = await client.post(
            "/api/v1/auth/password-reset/verify",
            json={"email": "codefarmer@example.com", "code": "999999"},
        )

    assert resp.status_code == 400
    assert "Invalid or expired verification code" in resp.json()["detail"]


class FakeGoogleTokenClient:
    def __init__(self, payload):
        self.payload = payload

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_args):
        return False

    async def get(self, *_args, **_kwargs):
        return SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: self.payload,
        )


class FakeGoogleOAuthClient(FakeGoogleTokenClient):
    async def post(self, *_args, **_kwargs):
        return SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: {"id_token": "header.payload.signature"},
        )


@pytest.mark.asyncio
async def test_google_login_existing_user(fake_database, monkeypatch):
    payload = {
        "aud": "google-client-id",
        "iss": "https://accounts.google.com",
        "sub": "google-sub-123",
        "email": "googlefarmer@example.com",
        "email_verified": "true",
        "picture": "https://example.com/avatar.png",
    }
    monkeypatch.setattr(auth_service.settings, "GOOGLE_CLIENT_ID", "google-client-id")
    monkeypatch.setattr(
        auth_service.httpx,
        "AsyncClient",
        lambda **_kwargs: FakeGoogleTokenClient(payload),
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Google Farmer",
                "phone": "0773334444",
                "email": "googlefarmer@example.com",
                "password": STRONG_PASSWORD,
                "role": "farmer",
                "district": "Anuradhapura",
            },
        )
        resp = await client.post(
            "/api/v1/auth/google",
            json={"credential": "header.payload.signature"},
        )

    assert resp.status_code == 200
    assert resp.json()["email"] == "googlefarmer@example.com"
    assert "access_token" in resp.json()
    assert fake_database.users.documents[0]["google_sub"] == "google-sub-123"


@pytest.mark.asyncio
async def test_google_authorize_returns_google_url(monkeypatch):
    monkeypatch.setattr(auth_service.settings, "GOOGLE_CLIENT_ID", "google-client-id")
    monkeypatch.setattr(
        auth_service.settings, "GOOGLE_CLIENT_SECRET", "google-client-secret"
    )
    monkeypatch.setattr(
        auth_service.settings,
        "GOOGLE_REDIRECT_URI",
        "http://localhost:5173/auth/google/callback",
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get("/api/v1/auth/google/authorize")

    assert resp.status_code == 200
    data = resp.json()
    assert data["authorization_url"].startswith(
        "https://accounts.google.com/o/oauth2/v2/auth?"
    )
    assert "client_id=google-client-id" in data["authorization_url"]
    assert "redirect_uri=http%3A%2F%2Flocalhost%3A5173%2Fauth%2Fgoogle%2Fcallback" in data["authorization_url"]
    assert data["state"]


@pytest.mark.asyncio
async def test_google_code_login_existing_user(fake_database, monkeypatch):
    payload = {
        "aud": "google-client-id",
        "iss": "https://accounts.google.com",
        "sub": "google-sub-456",
        "email": "codegoogle@example.com",
        "email_verified": "true",
    }
    monkeypatch.setattr(auth_service.settings, "GOOGLE_CLIENT_ID", "google-client-id")
    monkeypatch.setattr(
        auth_service.settings, "GOOGLE_CLIENT_SECRET", "google-client-secret"
    )
    monkeypatch.setattr(
        auth_service.settings,
        "GOOGLE_REDIRECT_URI",
        "http://localhost:5173/auth/google/callback",
    )
    monkeypatch.setattr(
        auth_service.httpx,
        "AsyncClient",
        lambda **_kwargs: FakeGoogleOAuthClient(payload),
    )

    state = auth_service.get_google_authorization_url()["state"]
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Code Google Farmer",
                "phone": "0774445555",
                "email": "codegoogle@example.com",
                "password": STRONG_PASSWORD,
                "role": "farmer",
                "district": "Anuradhapura",
            },
        )
        resp = await client.post(
            "/api/v1/auth/google/code",
            json={"code": "google-auth-code-123", "state": state},
        )

    assert resp.status_code == 200
    assert resp.json()["email"] == "codegoogle@example.com"
    assert "access_token" in resp.json()
    assert fake_database.users.documents[0]["google_sub"] == "google-sub-456"


@pytest.mark.asyncio
async def test_google_login_requires_configuration(monkeypatch):
    monkeypatch.setattr(auth_service.settings, "GOOGLE_CLIENT_ID", "")

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/google",
            json={"credential": "header.payload.signature"},
        )

    assert resp.status_code == 503
    assert "Google Sign-In is not configured" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_google_login_rejects_unregistered_email(monkeypatch):
    payload = {
        "aud": "google-client-id",
        "iss": "accounts.google.com",
        "sub": "google-sub-123",
        "email": "missing@example.com",
        "email_verified": "true",
    }
    monkeypatch.setattr(auth_service.settings, "GOOGLE_CLIENT_ID", "google-client-id")
    monkeypatch.setattr(
        auth_service.httpx,
        "AsyncClient",
        lambda **_kwargs: FakeGoogleTokenClient(payload),
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/auth/google",
            json={"credential": "header.payload.signature"},
        )

    assert resp.status_code == 401
    assert "Google account is not registered" in resp.json()["detail"]
