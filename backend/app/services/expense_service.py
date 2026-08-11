"""Expense and income tracking with profit/loss summaries."""

from datetime import date, datetime, timezone
from typing import Any, Dict, List

from app.db.mongodb import get_database_or_raise
from app.models.expense import ExpenseCreate
from app.utils.mongo import object_id_or_none, serialize_document


async def add_expense(farmer_id, data: ExpenseCreate) -> dict:
    db = get_database_or_raise()
    doc = data.model_dump(mode="json")

    if doc.get("crop_id"):
        crop_id = object_id_or_none(doc["crop_id"])
        if crop_id is None or not await db.crops.find_one(
            {"_id": crop_id, "farmer_id": farmer_id}
        ):
            raise ValueError("Crop not found or not owned by you")
        doc["crop_id"] = crop_id
    else:
        doc["crop_id"] = None

    if doc.get("farm_id"):
        farm_id = object_id_or_none(doc["farm_id"])
        if farm_id is None or not await db.farms.find_one(
            {"_id": farm_id, "farmer_id": farmer_id}
        ):
            raise ValueError("Farm not found or not owned by you")
        doc["farm_id"] = farm_id
    else:
        doc["farm_id"] = None

    doc["farmer_id"] = farmer_id
    doc["created_at"] = datetime.now(timezone.utc)
    result = await db.expenses.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_document(doc)


async def get_expenses(farmer_id, crop_id: str | None = None) -> List[dict]:
    db = get_database_or_raise()
    query: Dict[str, Any] = {"farmer_id": farmer_id}
    if crop_id:
        oid = object_id_or_none(crop_id)
        if oid is None:
            return []
        query["crop_id"] = oid

    expenses = await db.expenses.find(query).sort("expense_date", -1).to_list(200)
    return serialize_document(expenses)


def _amount(value: Any) -> float:
    try:
        return float(value or 0)
    except (TypeError, ValueError):
        return 0.0


def _date_key(value: Any) -> tuple[str | None, str | None]:
    if isinstance(value, datetime):
        parsed = value
    elif isinstance(value, date):
        parsed = datetime(value.year, value.month, value.day, tzinfo=timezone.utc)
    elif isinstance(value, str):
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            try:
                parsed = datetime.strptime(value[:10], "%Y-%m-%d")
            except ValueError:
                return None, None
    else:
        return None, None

    return f"{parsed.year:04d}-{parsed.month:02d}", f"{parsed.year:04d}"


def _empty_summary(period: str) -> Dict[str, Any]:
    return {
        "period": period,
        "expenses": 0.0,
        "earnings": 0.0,
        "profit_loss": 0.0,
    }


def _add_summary(
    summaries: Dict[str, Dict[str, Any]],
    period: str | None,
    *,
    expenses: float = 0.0,
    earnings: float = 0.0,
) -> None:
    if not period:
        return
    item = summaries.setdefault(period, _empty_summary(period))
    item["expenses"] += expenses
    item["earnings"] += earnings
    item["profit_loss"] = item["earnings"] - item["expenses"]


def _serialize_summaries(summaries: Dict[str, Dict[str, Any]]) -> List[dict]:
    return [
        {
            "period": period,
            "expenses": round(item["expenses"], 2),
            "earnings": round(item["earnings"], 2),
            "profit_loss": round(item["profit_loss"], 2),
        }
        for period, item in sorted(summaries.items(), reverse=True)
    ]


async def calculate_profit_loss(farmer_id) -> Dict[str, Any]:
    db = get_database_or_raise()
    transactions = await db.expenses.find({"farmer_id": farmer_id}).to_list(1000)
    delivered_orders = await db.orders.find(
        {"farmer_id": farmer_id, "status": "delivered"}
    ).to_list(1000)

    total_expenses = 0.0
    manual_income = 0.0
    category_breakdown: Dict[str, float] = {}
    monthly: Dict[str, Dict[str, Any]] = {}
    yearly: Dict[str, Dict[str, Any]] = {}

    for transaction in transactions:
        amount = _amount(transaction.get("amount"))
        month_key, year_key = _date_key(transaction.get("expense_date"))
        transaction_type = transaction.get("transaction_type") or "expense"

        if transaction_type == "income":
            manual_income += amount
            _add_summary(monthly, month_key, earnings=amount)
            _add_summary(yearly, year_key, earnings=amount)
        else:
            total_expenses += amount
            category = str(transaction.get("category") or "other")
            category_breakdown[category] = category_breakdown.get(category, 0.0) + amount
            _add_summary(monthly, month_key, expenses=amount)
            _add_summary(yearly, year_key, expenses=amount)

    order_earnings = 0.0
    for order in delivered_orders:
        amount = _amount(order.get("total_price"))
        order_earnings += amount
        month_key, year_key = _date_key(order.get("updated_at") or order.get("created_at"))
        _add_summary(monthly, month_key, earnings=amount)
        _add_summary(yearly, year_key, earnings=amount)

    total_earnings = manual_income + order_earnings

    return {
        "total_expenses": round(total_expenses, 2),
        "total_earnings": round(total_earnings, 2),
        "manual_income": round(manual_income, 2),
        "order_earnings": round(order_earnings, 2),
        "profit_loss": round(total_earnings - total_expenses, 2),
        "category_breakdown": {
            category: round(total, 2) for category, total in category_breakdown.items()
        },
        "monthly_summary": _serialize_summaries(monthly),
        "yearly_summary": _serialize_summaries(yearly),
    }
