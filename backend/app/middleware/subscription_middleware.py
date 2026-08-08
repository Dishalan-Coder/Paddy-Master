"""Subscription access dependencies."""

from fastapi import Depends, HTTPException, status

from app.middleware.role_middleware import require_farmer
from app.services.subscription_access import (
    has_farmer_general_access,
    has_farmer_premium_access,
)

FARMER_PREMIUM_REQUIRED_MESSAGE = (
    "An active LKR 1000 farmer subscription is required to use Paddy Master features"
)
FARMER_SUBSCRIPTION_REQUIRED_MESSAGE = FARMER_PREMIUM_REQUIRED_MESSAGE


def assert_farmer_premium_access(user: dict) -> None:
    if not has_farmer_premium_access(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=FARMER_PREMIUM_REQUIRED_MESSAGE,
        )


def assert_farmer_general_access(user: dict) -> None:
    if not has_farmer_general_access(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=FARMER_SUBSCRIPTION_REQUIRED_MESSAGE,
        )


async def require_farmer_premium_access(user=Depends(require_farmer)):
    assert_farmer_premium_access(user)
    return user


async def require_farmer_general_access(user=Depends(require_farmer)):
    assert_farmer_general_access(user)
    return user
