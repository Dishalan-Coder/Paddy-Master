"""Authentication request and response schemas."""

from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.utils.validators import (
    PASSWORD_MAX_LENGTH,
    get_name_validation_error,
    get_password_validation_error,
    get_phone_validation_error,
)


class LoginRequest(BaseModel):
    login_id: str = Field(
        ..., min_length=3, max_length=120, description="Phone number or email"
    )
    password: str = Field(...)

    @field_validator("login_id")
    @classmethod
    def clean_login_id(cls, value: str) -> str:
        return value.strip().lower() if "@" in value else value.strip()

    @field_validator("password")
    @classmethod
    def validate_login_password(cls, value: str) -> str:
        if not value:
            raise ValueError("Password is required")
        if len(value) > PASSWORD_MAX_LENGTH:
            raise ValueError(
                f"Password must be {PASSWORD_MAX_LENGTH} characters or less"
            )
        return value


class GoogleLoginRequest(BaseModel):
    credential: str = Field(..., min_length=20)


class GoogleCodeLoginRequest(BaseModel):
    code: str = Field(..., min_length=10)
    state: str = Field(..., min_length=10)


class GoogleAuthUrlResponse(BaseModel):
    authorization_url: str
    state: str


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(...)
    email: EmailStr
    password: str = Field(...)
    role: str = Field(..., pattern="^(farmer|buyer)$")
    district: Optional[str] = Field(default=None, max_length=100)

    @field_validator("full_name", "phone", "district", mode="before")
    @classmethod
    def strip_text(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if isinstance(value, str) else value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        error = get_phone_validation_error(value)
        if error:
            raise ValueError(error)
        return value

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        error = get_name_validation_error(value, "Full name")
        if error:
            raise ValueError(error)
        return value

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        error = get_password_validation_error(value)
        if error:
            raise ValueError(error)
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
    full_name: str
    email: str
    district: Optional[str] = None


class PasswordResetRequest(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()


class PasswordResetVerifyRequest(PasswordResetRequest):
    code: str = Field(..., pattern=r"^\d{6}$")


class PasswordResetConfirmRequest(PasswordResetVerifyRequest):
    new_password: str = Field(...)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        error = get_password_validation_error(value)
        if error:
            raise ValueError(error)
        return value


class MessageResponse(BaseModel):
    message: str
