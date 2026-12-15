from calendar import monthrange
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models
from ..schemas import (
    CategoryTotal,
    DailyMetrics,
    FinancialSummary,
    MonthlyToori,
    ProfitTrendPoint,
    RecentTxn,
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
    # Exclude milk_sales income rows to avoid double-counting milk_logs.sale_amount
    other_income = float(
        db.scalar(
            select(func.coalesce(func.sum(models.IncomeEntry.amount), 0.0)).where(
                models.IncomeEntry.entry_date >= from_date,
                models.IncomeEntry.entry_date <= to_date,
                models.IncomeEntry.category != "milk_sales",
            )
        )
        or 0.0
    )

    feed_cost = feed_consumption_cost(db, from_date, to_date)
    cash_expenses = float(
        db.scalar(
            select(func.coalesce(func.sum(models.ExpenseEntry.amount), 0.0)).where(
                models.ExpenseEntry.entry_date >= from_date,
                models.ExpenseEntry.entry_date <= to_date,
            )
        )
        or 0.0
    )
    labour = _sum_expense(db, from_date, to_date, ["labour"])
    utilities = _sum_expense(db, from_date, to_date, ["electricity", "utilities", "water"])
    vet_other = _sum_expense(
        db, from_date, to_date, ["veterinary", "other", "transport", "maintenance", "feed", "fodder"]
    )
    total_opex = feed_cost + cash_expenses
    total_income = milk_sales + other_income
    gross_profit = milk_sales - feed_cost
    net_profit = total_income - total_opex

    litres_for_unit = milk_sold if milk_sold > 0 else milk_produced
    cost_per_litre = (total_opex / litres_for_unit) if litres_for_unit else 0.0
    profit_per_litre = (net_profit / litres_for_unit) if litres_for_unit else 0.0

    feed_kg = feed_consumed_kg(db, from_date, to_date)

    # Expense breakdown by category (cash expenses + feed consumption as synthetic line)
    breakdown_rows = db.execute(
        select(models.ExpenseEntry.category, func.coalesce(func.sum(models.ExpenseEntry.amount), 0.0))
        .where(
            models.ExpenseEntry.entry_date >= from_date,
            models.ExpenseEntry.entry_date <= to_date,
        )
        .group_by(models.ExpenseEntry.category)
    ).all()
    expense_breakdown = [CategoryTotal(category=str(c), amount=float(a)) for c, a in breakdown_rows]
    if feed_cost > 0:
        expense_breakdown.append(CategoryTotal(category="feed_consumption", amount=feed_cost))
    expense_breakdown.sort(key=lambda x: x.amount, reverse=True)

    pending_milk = float(
        db.scalar(
            select(func.coalesce(func.sum(models.MilkLog.sale_amount), 0.0)).where(
                models.MilkLog.payment_status == "pending"
            )
        )
        or 0.0
    )
    pending_income = float(
        db.scalar(
            select(func.coalesce(func.sum(models.IncomeEntry.amount), 0.0)).where(
                models.IncomeEntry.payment_status == "pending"
            )
        )
        or 0.0
    )
    pending_feed = pending_feed_payments(db)

    recent: list[RecentTxn] = []
    for row in db.scalars(
        select(models.ExpenseEntry)
        .where(
            models.ExpenseEntry.entry_date >= from_date,
            models.ExpenseEntry.entry_date <= to_date,
        )
        .order_by(models.ExpenseEntry.entry_date.desc())
        .limit(8)
    ).all():
        recent.append(
            RecentTxn(
                id=row.id,
                source="expense",
                entry_date=row.entry_date,
                txn_type="expense",
                category=row.category,
                amount=float(row.amount),
                description=row.description,
            )
        )
    for row in db.scalars(
        select(models.IncomeEntry)
        .where(
            models.IncomeEntry.entry_date >= from_date,
            models.IncomeEntry.entry_date <= to_date,
            models.IncomeEntry.category != "milk_sales",
        )
        .order_by(models.IncomeEntry.entry_date.desc())
        .limit(8)
    ).all():
        recent.append(
            RecentTxn(
                id=row.id,
                source="income",
                entry_date=row.entry_date,
                txn_type="income",
                category=row.category,
                amount=float(row.amount),
                description=row.description,
            )
        )
    for row in db.scalars(
        select(models.MilkLog)
        .where(
            models.MilkLog.log_date >= from_date,
            models.MilkLog.log_date <= to_date,
            models.MilkLog.sale_amount > 0,
        )
        .order_by(models.MilkLog.log_date.desc())
        .limit(8)
    ).all():
        recent.append(
            RecentTxn(
                id=row.id,
                source="milk",
                entry_date=row.log_date,
                txn_type="income",
                category="milk_sales",
                amount=float(row.sale_amount),
                description=row.buyer or row.notes,
            )
        )
    recent.sort(key=lambda t: t.entry_date, reverse=True)
    recent = recent[:12]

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
                    models.IncomeEntry.category != "milk_sales",
                )
            )
            or 0.0
        )
        m_income = m_milk_sales + m_other
        m_feed = feed_consumption_cost(db, window_start, window_end)
        m_cash = float(
            db.scalar(
                select(func.coalesce(func.sum(models.ExpenseEntry.amount), 0.0)).where(
                    models.ExpenseEntry.entry_date >= window_start,
                    models.ExpenseEntry.entry_date <= window_end,
                )
            )
            or 0.0
        )
        m_exp = m_feed + m_cash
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
        pending_feed_payments=pending_feed,
        pending_milk_payments=pending_milk,
        pending_income_payments=pending_income,
        pending_payments_total=pending_feed + pending_milk + pending_income,
        stock_valuation=stock_valuation(db),
        expense_breakdown=expense_breakdown,
        recent_transactions=recent,
        trends=trends,
    )

