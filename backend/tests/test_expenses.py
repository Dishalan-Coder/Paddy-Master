"""Expense and income summary tests."""

from datetime import datetime, timezone

import pytest
from bson import ObjectId

from app.services import expense_service


@pytest.mark.asyncio
async def test_profit_loss_includes_manual_income_and_period_summaries(fake_database):
    farmer_id = ObjectId()
    fake_database.expenses.documents.extend(
        [
            {
                "_id": ObjectId(),
                "farmer_id": farmer_id,
                "transaction_type": "expense",
                "category": "fertilizer",
                "amount": 12000,
                "description": "Fertilizer",
                "expense_date": "2026-08-05",
            },
            {
                "_id": ObjectId(),
                "farmer_id": farmer_id,
                "transaction_type": "income",
                "category": "harvest_sales",
                "amount": 45000,
                "description": "Local harvest sale",
                "expense_date": "2026-08-12",
            },
            {
                "_id": ObjectId(),
                "farmer_id": farmer_id,
                "category": "labor",
                "amount": 8000,
                "description": "Legacy expense without type",
                "expense_date": "2026-07-20",
            },
        ]
    )
    fake_database.orders.documents.append(
        {
            "_id": ObjectId(),
            "farmer_id": farmer_id,
            "status": "delivered",
            "total_price": 30000,
            "updated_at": datetime(2026, 8, 20, tzinfo=timezone.utc),
        }
    )

    result = await expense_service.calculate_profit_loss(farmer_id)

    assert result["total_expenses"] == 20000
    assert result["manual_income"] == 45000
    assert result["order_earnings"] == 30000
    assert result["total_earnings"] == 75000
    assert result["profit_loss"] == 55000
    assert result["category_breakdown"] == {"fertilizer": 12000, "labor": 8000}
    assert result["monthly_summary"][0] == {
        "period": "2026-08",
        "expenses": 12000,
        "earnings": 75000,
        "profit_loss": 63000,
    }
    assert result["yearly_summary"] == [
        {
            "period": "2026",
            "expenses": 20000,
            "earnings": 75000,
            "profit_loss": 55000,
        }
    ]
