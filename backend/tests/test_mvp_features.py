"""Coverage for the expanded MVP routes and Mongo-safe date storage."""

from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from bson import ObjectId
from httpx import ASGITransport, AsyncClient

from app.core.jwt import create_access_token
from app.main import app
from app.services import payment_service


def farmer_token(fake_database, **overrides):
    user_id = ObjectId()
    user_doc = {
        "_id": user_id,
        "full_name": "MVP Farmer",
        "email": f"mvp-farmer-{str(user_id)[-6:]}@example.com",
        "phone": f"077{str(user_id)[-7:]}",
        "role": "farmer",
        "district": "Kilinochchi",
        "created_at": datetime.now(timezone.utc),
        "subscription_status": "inactive",
    }
    user_doc.update(overrides)
    fake_database.users.documents.append(user_doc)
    return user_id, create_access_token({"sub": str(user_id), "role": "farmer"})


@pytest.mark.asyncio
async def test_crop_and_expense_dates_are_mongo_safe_strings(fake_database):
    user_id, token = farmer_token(
        fake_database,
        subscription_status="active",
        subscription_plan="farmer_pro",
    )
    farm_id = ObjectId()
    fake_database.farms.documents.append(
        {
            "_id": farm_id,
            "farmer_id": user_id,
            "name": "Test Field",
            "location": "Paranthan",
            "area_acres": 2.5,
        }
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        crop_response = await client.post(
            "/api/v1/crops/",
            json={
                "farm_id": str(farm_id),
                "variety": "Samba",
                "planting_date": "2026-07-01",
                "expected_harvest_date": "2026-10-15",
                "area_acres": 2.5,
                "growth_stage": "planted",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert crop_response.status_code == 201
        crop_id = crop_response.json()["_id"]
        assert fake_database.crops.documents[0]["planting_date"] == "2026-07-01"

        expense_response = await client.post(
            "/api/v1/expenses/",
            json={
                "farm_id": str(farm_id),
                "crop_id": crop_id,
                "category": "fertilizer",
                "amount": 12500,
                "description": "Top dressing",
                "expense_date": "2026-07-20",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert expense_response.status_code == 201
        assert fake_database.expenses.documents[0]["expense_date"] == "2026-07-20"


@pytest.mark.asyncio
async def test_create_farm_rejects_name_with_numbers(fake_database):
    _user_id, token = farmer_token(
        fake_database,
        subscription_status="active",
        subscription_plan="farmer_pro",
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/farms/",
            json={
                "name": "Field 1",
                "location": "Paranthan",
                "area_acres": 2.5,
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 422
    assert "Farm name cannot contain numbers" in response.text


@pytest.mark.asyncio
async def test_subscription_status_defaults_to_inactive(fake_database):
    _user_id, token = farmer_token(fake_database)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/v1/payments/subscription",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    assert response.json()["status"] == "inactive"
    assert response.json()["active"] is False
    assert response.json()["monthly_price_lkr"] == 1000
    assert response.json()["free_trial_days"] is None
    assert response.json()["free_trial_active"] is False
    assert response.json()["general_features_active"] is False


@pytest.mark.asyncio
async def test_farmer_premium_features_require_subscription(fake_database):
    _user_id, token = farmer_token(fake_database)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        marketplace = await client.get(
            "/api/v1/products/",
            headers={"Authorization": f"Bearer {token}"},
        )
        advisory = await client.get(
            "/api/v1/recommendations/",
            headers={"Authorization": f"Bearer {token}"},
        )
        orders = await client.get(
            "/api/v1/orders/farmer",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert marketplace.status_code == 403
    assert advisory.status_code == 403
    assert orders.status_code == 403
    assert (
        marketplace.json()["detail"]
        == "An active LKR 1000 farmer subscription is required to use Paddy Master features"
    )


@pytest.mark.asyncio
async def test_farmer_general_features_require_subscription(fake_database):
    _user_id, token = farmer_token(fake_database)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/v1/farms/",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 403
    assert (
        response.json()["detail"]
        == "An active LKR 1000 farmer subscription is required to use Paddy Master features"
    )


@pytest.mark.asyncio
async def test_inactive_farmer_can_track_expenses_without_subscription(fake_database):
    user_id, token = farmer_token(fake_database)
    farm_id = ObjectId()
    fake_database.farms.documents.append(
        {
            "_id": farm_id,
            "farmer_id": user_id,
            "name": "Free Expense Field",
            "location": "Kilinochchi",
            "area_acres": 1.5,
        }
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        create_response = await client.post(
            "/api/v1/expenses/",
            json={
                "farm_id": str(farm_id),
                "category": "labor",
                "amount": 4500,
                "description": "Field preparation",
                "expense_date": "2026-08-01",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        list_response = await client.get(
            "/api/v1/expenses/",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert create_response.status_code == 201
    assert list_response.status_code == 200
    assert list_response.json()[0]["description"] == "Field preparation"


@pytest.mark.asyncio
async def test_active_farmer_subscription_unlocks_features(fake_database):
    _user_id, token = farmer_token(
        fake_database,
        subscription_status="active",
        subscription_plan="farmer_pro",
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        farms = await client.get(
            "/api/v1/farms/",
            headers={"Authorization": f"Bearer {token}"},
        )
        marketplace = await client.get(
            "/api/v1/products/",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert farms.status_code == 200
    assert marketplace.status_code == 200


@pytest.mark.asyncio
async def test_subscription_checkout_requires_stripe_configuration(
    fake_database, monkeypatch
):
    _user_id, token = farmer_token(fake_database)
    monkeypatch.setattr(payment_service.settings, "STRIPE_SECRET_KEY", "")

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/payments/subscription/checkout",
            json={"plan": "farmer_pro"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 503
    assert "Stripe secret key is not configured" in response.json()["detail"]


@pytest.mark.asyncio
async def test_subscription_checkout_builds_success_url_with_return_path(
    fake_database, monkeypatch
):
    _user_id, token = farmer_token(
        fake_database,
        stripe_customer_id="cus_farmer_123",
    )
    captured = {}

    class FakeStripe:
        class checkout:
            class Session:
                @staticmethod
                def create(**kwargs):
                    captured.update(kwargs)
                    return SimpleNamespace(
                        id="cs_farmer_123",
                        url="https://checkout.stripe.test/session",
                    )

    monkeypatch.setattr(payment_service, "_stripe_client", lambda: FakeStripe)
    monkeypatch.setattr(
        payment_service.settings, "STRIPE_FARMER_PRICE_ID", "price_farmer_pro"
    )
    monkeypatch.setattr(
        payment_service.settings,
        "STRIPE_SUCCESS_URL",
        "http://localhost:5173/billing?checkout",
    )
    monkeypatch.setattr(
        payment_service.settings,
        "STRIPE_CANCEL_URL",
        "http://localhost:5173/billing?checkout",
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/payments/subscription/checkout",
            json={"plan": "farmer_pro", "return_path": "/marketplace?search=samba"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    assert "checkout=success" in captured["success_url"]
    assert "session_id={CHECKOUT_SESSION_ID}" in captured["success_url"]
    assert "return_to=/marketplace%3Fsearch%3Dsamba" in captured["success_url"]
    assert "checkout=cancelled" in captured["cancel_url"]


@pytest.mark.asyncio
async def test_checkout_return_syncs_farmer_subscription_and_unlocks_features(
    fake_database, monkeypatch
):
    user_id, token = farmer_token(
        fake_database,
        subscription_status="incomplete",
        subscription_plan="farmer_pro",
        stripe_customer_id="cus_farmer_123",
    )
    subscription = SimpleNamespace(
        id="sub_farmer_123",
        customer="cus_farmer_123",
        metadata={"user_id": str(user_id), "plan": "farmer_pro"},
        status="active",
        items=SimpleNamespace(
            data=[
                SimpleNamespace(price=SimpleNamespace(id="price_farmer_pro")),
            ],
        ),
        current_period_start=1786300200,
        current_period_end=1788978600,
        cancel_at_period_end=False,
    )
    checkout_session = SimpleNamespace(
        id="cs_farmer_123",
        status="complete",
        customer="cus_farmer_123",
        client_reference_id=str(user_id),
        metadata={"user_id": str(user_id), "plan": "farmer_pro"},
        subscription=subscription,
    )

    class FakeStripe:
        class checkout:
            class Session:
                @staticmethod
                def retrieve(session_id, **_kwargs):
                    assert session_id == "cs_farmer_123"
                    return checkout_session

        class Subscription:
            @staticmethod
            def retrieve(subscription_id):
                assert subscription_id == "sub_farmer_123"
                return subscription

    monkeypatch.setattr(payment_service, "_stripe_client", lambda: FakeStripe)
    monkeypatch.setattr(
        payment_service.settings, "STRIPE_FARMER_PRICE_ID", "price_farmer_pro"
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        subscription_response = await client.get(
            "/api/v1/payments/subscription",
            params={"checkout_session_id": "cs_farmer_123"},
            headers={"Authorization": f"Bearer {token}"},
        )
        farms_response = await client.get(
            "/api/v1/farms/",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert subscription_response.status_code == 200
    assert subscription_response.json()["status"] == "active"
    assert subscription_response.json()["active"] is True
    assert farms_response.status_code == 200
    assert fake_database.users.documents[0]["subscription_status"] == "active"
    assert (
        fake_database.users.documents[0]["stripe_subscription_id"]
        == "sub_farmer_123"
    )


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "method,path",
    [
        ("GET", "/api/v1/notifications/"),
        ("GET", "/api/v1/recommendations/"),
        ("GET", "/api/v1/reviews/products/507f1f77bcf86cd799439011"),
        ("GET", "/api/v1/payments/subscription"),
        ("POST", "/api/v1/payments/subscription/checkout"),
        ("POST", "/api/v1/payments/subscription/portal"),
        ("POST", "/api/v1/payments/orders/507f1f77bcf86cd799439011"),
        (
            "PATCH",
            "/api/v1/payments/orders/507f1f77bcf86cd799439011/confirm-bank-transfer",
        ),
    ],
)
async def test_expanded_mvp_routes_are_protected(method, path):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.request(
            method, path, json={} if method == "POST" else None
        )
        assert response.status_code == 401
