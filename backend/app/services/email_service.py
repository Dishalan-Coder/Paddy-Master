"""Email delivery helpers with a development logging fallback."""

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailDeliveryError(RuntimeError):
    """Raised when configured email delivery fails."""


def _smtp_configured() -> bool:
    return bool(settings.SMTP_HOST.strip() and settings.SMTP_FROM_EMAIL.strip())


async def send_password_reset_code(email: str, code: str) -> None:
    subject = "Paddy Master password reset code"
    body = (
        "Use this verification code to reset your Paddy Master password:\n\n"
        f"{code}\n\n"
        "This code expires in 15 minutes. If you did not request a password "
        "reset, you can ignore this email."
    )

    if not _smtp_configured():
        logger.info("Password reset code for %s: %s", email, code)
        return

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = (
        f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
        if settings.SMTP_FROM_NAME
        else settings.SMTP_FROM_EMAIL
    )
    message["To"] = email
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            if settings.SMTP_USE_TLS:
                smtp.starttls()
            if settings.SMTP_USERNAME:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(message)
    except Exception as exc:
        raise EmailDeliveryError("Could not send verification email") from exc
