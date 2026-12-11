from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class AnimalCreate(BaseModel):
    tag: str
    name: str | None = None
    breed: str | None = None
    is_active: bool = True


class AnimalUpdate(BaseModel):
    tag: str | None = None
    name: str | None = None
    breed: str | None = None
    is_active: bool | None = None


class AnimalOut(AnimalCreate):
    id: int

    model_config = {"from_attributes": True}


class MilkLogCreate(BaseModel):
    log_date: date
    litres_produced: float = Field(ge=0)
    litres_sold: float = Field(ge=0, default=0)
    sale_amount: float = Field(ge=0, default=0)
    notes: str | None = None


class MilkLogOut(MilkLogCreate):
    id: int

    model_config = {"from_attributes": True}


class FeedItemCreate(BaseModel):
    name: str
    unit: str = "kg"
    unit_cost: float = Field(ge=0, default=0)
    qty_on_hand: float = Field(ge=0, default=0)


class FeedItemOut(FeedItemCreate):
    id: int
    valuation: float = 0

    model_config = {"from_attributes": True}


class FeedPurchaseCreate(BaseModel):
    feed_item_id: int
    purchase_date: date
    quantity: float = Field(gt=0)
    unit_cost: float = Field(ge=0)
    amount_paid: float = Field(ge=0, default=0)
    supplier: str | None = None
    notes: str | None = None


class FeedPurchaseOut(BaseModel):
    id: int
    feed_item_id: int
    purchase_date: date
    quantity: float
    unit_cost: float
    total_amount: float
    amount_paid: float
    pending_amount: float
    supplier: str | None = None
    notes: str | None = None
    feed_name: str | None = None

    model_config = {"from_attributes": True}


class FeedConsumptionCreate(BaseModel):
    feed_item_id: int
    log_date: date
    quantity: float = Field(gt=0)
    notes: str | None = None


class FeedConsumptionOut(FeedConsumptionCreate):
    id: int
    feed_name: str | None = None
    cost: float = 0

    model_config = {"from_attributes": True}


class TooriLogCreate(BaseModel):
    log_date: date
    quantity_kg: float = Field(gt=0)
    notes: str | None = None


class TooriLogOut(TooriLogCreate):
    id: int

    model_config = {"from_attributes": True}


class IncomeCreate(BaseModel):
    entry_date: date
    category: str = "other"
    amount: float = Field(gt=0)
    description: str | None = None


class IncomeOut(IncomeCreate):
    id: int

    model_config = {"from_attributes": True}


ExpenseCategory = Literal[
    "labour",
    "electricity",
    "utilities",
    "veterinary",
    "other",
]


class ExpenseCreate(BaseModel):
    entry_date: date
    category: ExpenseCategory
    amount: float = Field(gt=0)
    description: str | None = None


class ExpenseOut(ExpenseCreate):
    id: int

    model_config = {"from_attributes": True}


class DailyMetrics(BaseModel):
    date: date
    active_animals: int
    milk_produced: float
    avg_milk_per_animal: float
    feed_consumed_kg: float
    feed_per_animal: float
    feed_cost: float


class MonthlyToori(BaseModel):
    year: int
    month: int
    total_kg: float
    avg_active_animals: float
    per_animal_avg_kg: float


class ProfitTrendPoint(BaseModel):
    period: str
    income: float
    expenses: float
    net_profit: float


class FinancialSummary(BaseModel):
    from_date: date
    to_date: date
    active_animals: int
    milk_produced: float
    milk_sold: float
    milk_sales: float
    other_income: float
    total_income: float
    feed_consumption_cost: float
    labour_cost: float
    electricity_utility_cost: float
    veterinary_other_cost: float
    total_operating_expenses: float
    gross_profit: float
    net_operating_profit: float
    cost_per_litre: float
    profit_per_litre: float
    avg_milk_per_animal_per_day: float
    feed_per_animal_per_day: float
    pending_feed_payments: float
    stock_valuation: float
    trends: list[ProfitTrendPoint]
