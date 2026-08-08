"""Shared validation helpers."""

import re


PASSWORD_MIN_LENGTH = 12
PASSWORD_MAX_LENGTH = 128
COMMON_PASSWORD_TERMS = (
    "password",
    "admin",
    "qwerty",
    "welcome",
    "paddy",
    "master",
    "farmer",
    "buyer",
    "user",
    "login",
)


def get_name_validation_error(value: str, label: str = "Name") -> str | None:
    if any(character.isdigit() for character in value.strip()):
        return f"{label} cannot contain numbers"
    return None


def get_phone_validation_error(value: str) -> str | None:
    if not value:
        return "Phone number is required"
    if not value.isdigit():
        return "Only numbers can be entered"
    if not value.startswith("07"):
        return "Phone number must start with 07"
    if len(value) != 10:
        return "Phone number must be exactly 10 digits"
    return None


def get_password_validation_errors(value: str) -> list[str]:
    errors: list[str] = []

    if not value:
        return ["Password is required"]

    if len(value) < PASSWORD_MIN_LENGTH:
        errors.append(
            f"Password must be at least {PASSWORD_MIN_LENGTH} characters"
        )
    if len(value) > PASSWORD_MAX_LENGTH:
        errors.append(
            f"Password must be {PASSWORD_MAX_LENGTH} characters or less"
        )
    if not any(character.islower() for character in value):
        errors.append("Password must include at least one lowercase letter")
    if not any(character.isupper() for character in value):
        errors.append("Password must include at least one uppercase letter")
    if not any(character.isdigit() for character in value):
        errors.append("Password must include at least one number")
    if not re.search(r"[^A-Za-z0-9\s]", value):
        errors.append("Password must include at least one special character")
    if any(character.isspace() for character in value):
        errors.append("Password cannot contain spaces")
    if re.search(r"(.)\1{2,}", value):
        errors.append("Password cannot contain three repeated characters in a row")

    lowered = value.lower()
    if any(term in lowered for term in COMMON_PASSWORD_TERMS):
        errors.append("Password cannot contain common words")

    return errors


def get_password_validation_error(value: str) -> str | None:
    errors = get_password_validation_errors(value)
    return errors[0] if errors else None
