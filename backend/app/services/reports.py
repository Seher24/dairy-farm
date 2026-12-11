from calendar import monthrange
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models
from ..schemas import (
    DailyMetrics,
    FinancialSummary,
    MonthlyToori,
    ProfitTrendPoint,
)


def active_animal_count(db: Session) -> int:
    return db.scalar(
        select(func.count()).select_from(models.Animal).where(models.Animal.is_active.is_(True))
    ) or 0


def _sum_expense(db: Session, start: date, end: date, categories: list[str] | None = None) -> float:
    stmt = select(func.coalesce(func.sum(models.ExpenseEntry.amount), 0.0)).where(
        models.ExpenseEntry.entry_date >= start,
        models.ExpenseEntry.entry_date <= end,
    )
    if categories:
        stmt = stmt.where(models.ExpenseEntry.category.in_(categories))
    return float(db.scalar(stmt) or 0.0)


def feed_consumption_cost(db: Session, start: date, end: date) -> float:
    rows = db.execute(
        select(models.FeedConsumption, models.FeedItem)
        .join(models.FeedItem, models.FeedItem.id == models.FeedConsumption.feed_item_id)
        .where(
            models.FeedConsumption.log_date >= start,
            models.FeedConsumption.log_date <= end,
        )
    ).all()
    return sum(float(c.quantity) * float(item.unit_cost) for c, item in rows)


def feed_consumed_kg(db: Session, start: date, end: date) -> float:
    return float(
        db.scalar(
            select(func.coalesce(func.sum(models.FeedConsumption.quantity), 0.0)).where(
                models.FeedConsumption.log_date >= start,
                models.FeedConsumption.log_date <= end,
            )
        )
        or 0.0
    )


def stock_valuation(db: Session) -> float:
    items = db.scalars(select(models.FeedItem)).all()
    return sum(float(i.qty_on_hand) * float(i.unit_cost) for i in items)


def pending_feed_payments(db: Session) -> float:
    rows = db.scalars(select(models.FeedPurchase)).all()
    return sum(max(float(p.total_amount) - float(p.amount_paid), 0.0) for p in rows)


def daily_metrics(db: Session, day: date) -> DailyMetrics:
    animals = active_animal_count(db)
    milk = db.scalar(
        select(func.coalesce(func.sum(models.MilkLog.litres_produced), 0.0)).where(
            models.MilkLog.log_date == day
        )
    ) or 0.0
    feed_kg = feed_consumed_kg(db, day, day)
    feed_cost = feed_consumption_cost(db, day, day)
    return DailyMetrics(
        date=day,
        active_animals=animals,
        milk_produced=float(milk),
        avg_milk_per_animal=(float(milk) / animals) if animals else 0.0,
        feed_consumed_kg=feed_kg,
        feed_per_animal=(feed_kg / animals) if animals else 0.0,
        feed_cost=feed_cost,
    )


def monthly_toori(db: Session, year: int, month: int) -> MonthlyToori:
    start = date(year, month, 1)
    end = date(year, month, monthrange(year, month)[1])
    total = float(
        db.scalar(
            select(func.coalesce(func.sum(models.TooriLog.quantity_kg), 0.0)).where(
                models.TooriLog.log_date >= start,
                models.TooriLog.log_date <= end,
            )
        )
        or 0.0
    )
    animals = float(active_animal_count(db))
    return MonthlyToori(
        year=year,
        month=month,
        total_kg=total,
        avg_active_animals=animals,
        per_animal_avg_kg=(total / animals) if animals else 0.0,
    )


def _month_bounds(d: date) -> tuple[date, date]:
    start = d.replace(day=1)
    end = date(d.year, d.month, monthrange(d.year, d.month)[1])
    return start, end


def financial_summary(db: Session, from_date: date, to_date: date) -> FinancialSummary:
    animals = active_animal_count(db)
    days = max((to_date - from_date).days + 1, 1)

    milk_produced = float(
        db.scalar(
            select(func.coalesce(func.sum(models.MilkLog.litres_produced), 0.0)).where(
                models.MilkLog.log_date >= from_date,
                models.MilkLog.log_date <= to_date,
            )
        )
        or 0.0
    )
    milk_sold = float(
        db.scalar(
            select(func.coalesce(func.sum(models.MilkLog.litres_sold), 0.0)).where(
                models.MilkLog.log_date >= from_date,
                models.MilkLog.log_date <= to_date,
            )
        )
        or 0.0
    )
    milk_sales = float(
        db.scalar(
            select(func.coalesce(func.sum(models.MilkLog.sale_amount), 0.0)).where(
                models.MilkLog.log_date >= from_date,
                models.MilkLog.log_date <= to_date,
            )
        )
        or 0.0
    )
    other_income = float(
        db.scalar(
            select(func.coalesce(func.sum(models.IncomeEntry.amount), 0.0)).where(
                models.IncomeEntry.entry_date >= from_date,
                models.IncomeEntry.entry_date <= to_date,
            )
        )
        or 0.0
    )

    feed_cost = feed_consumption_cost(db, from_date, to_date)
    labour = _sum_expense(db, from_date, to_date, ["labour"])
    utilities = _sum_expense(db, from_date, to_date, ["electricity", "utilities"])
    vet_other = _sum_expense(db, from_date, to_date, ["veterinary", "other"])
    total_opex = feed_cost + labour + utilities + vet_other
    total_income = milk_sales + other_income
    gross_profit = milk_sales - feed_cost
    net_profit = total_income - total_opex

    litres_for_unit = milk_sold if milk_sold > 0 else milk_produced
    cost_per_litre = (total_opex / litres_for_unit) if litres_for_unit else 0.0
    profit_per_litre = (net_profit / litres_for_unit) if litres_for_unit else 0.0

    feed_kg = feed_consumed_kg(db, from_date, to_date)

    trends: list[ProfitTrendPoint] = []
    cursor = from_date.replace(day=1)
    while cursor <= to_date:
        m_start, m_end = _month_bounds(cursor)
        window_start = max(m_start, from_date)
        window_end = min(m_end, to_date)
        m_milk_sales = float(
            db.scalar(
                select(func.coalesce(func.sum(models.MilkLog.sale_amount), 0.0)).where(
                    models.MilkLog.log_date >= window_start,
                    models.MilkLog.log_date <= window_end,
                )
            )
            or 0.0
        )
        m_other = float(
            db.scalar(
                select(func.coalesce(func.sum(models.IncomeEntry.amount), 0.0)).where(
                    models.IncomeEntry.entry_date >= window_start,
                    models.IncomeEntry.entry_date <= window_end,
                )
            )
            or 0.0
        )
        m_income = m_milk_sales + m_other
        m_feed = feed_consumption_cost(db, window_start, window_end)
        m_exp = (
            m_feed
            + _sum_expense(db, window_start, window_end, ["labour"])
            + _sum_expense(db, window_start, window_end, ["electricity", "utilities"])
            + _sum_expense(db, window_start, window_end, ["veterinary", "other"])
        )
        trends.append(
            ProfitTrendPoint(
                period=f"{cursor.year}-{cursor.month:02d}",
                income=m_income,
                expenses=m_exp,
                net_profit=m_income - m_exp,
            )
        )
        if cursor.month == 12:
            cursor = date(cursor.year + 1, 1, 1)
        else:
            cursor = date(cursor.year, cursor.month + 1, 1)

    return FinancialSummary(
        from_date=from_date,
        to_date=to_date,
        active_animals=animals,
        milk_produced=milk_produced,
        milk_sold=milk_sold,
        milk_sales=milk_sales,
        other_income=other_income,
        total_income=total_income,
        feed_consumption_cost=feed_cost,
        labour_cost=labour,
        electricity_utility_cost=utilities,
        veterinary_other_cost=vet_other,
        total_operating_expenses=total_opex,
        gross_profit=gross_profit,
        net_operating_profit=net_profit,
        cost_per_litre=cost_per_litre,
        profit_per_litre=profit_per_litre,
        avg_milk_per_animal_per_day=(milk_produced / days / animals) if animals else 0.0,
        feed_per_animal_per_day=(feed_kg / days / animals) if animals else 0.0,
        pending_feed_payments=pending_feed_payments(db),
        stock_valuation=stock_valuation(db),
        trends=trends,
    )
