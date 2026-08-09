"""Health endpoint tests."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.db import mongodb
from app.main import app


@pytest.mark.asyncio
async def test_health_reports_connected_database(fake_database):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    assert response.status_code == 200
    assert response.json()["database"] == "connected"


@pytest.mark.asyncio
async def test_health_fails_when_database_is_disconnected(monkeypatch):
    monkeypatch.setattr(mongodb, "db", None)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    assert response.status_code == 503
    assert response.json()["database"] == "disconnected"
