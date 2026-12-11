from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models


def seed_if_empty(db: Session) -> None:
    existing = db.scalar(select(models.Animal).limit(1))
    if existing:
        return

    animals = [
        models.Animal(tag="C-101", name="Gulabo", breed="Sahiwal"),
        models.Animal(tag="C-102", name="Rani", breed="Friesian"),
        models.Animal(tag="C-103", name="Sundri", breed="Sahiwal"),
        models.Animal(tag="C-104", name="Moti", breed="Cross"),
        models.Animal(tag="C-105", name="Chameli", breed="Friesian"),
        models.Animal(tag="B-201", name="Sheru", breed="Sahiwal", is_active=False),
    ]
    db.add_all(animals)

    feed_items = [
        models.FeedItem(name="Cotton seed cake", unit="kg", unit_cost=85, qty_on_hand=420),
        models.FeedItem(name="Wheat bran", unit="kg", unit_cost=45, qty_on_hand=310),
        models.FeedItem(name="Green fodder", unit="kg", unit_cost=12, qty_on_hand=180),
        models.FeedItem(name="Mineral mix", unit="kg", unit_cost=220, qty_on_hand=40),
        models.FeedItem(name="Toori (wheat straw)", unit="kg", unit_cost=18, qty_on_hand=900),
    ]
    db.add_all(feed_items)
    db.flush()

    today = date.today()
    for i in range(30):
        day = today - timedelta(days=29 - i)
        produced = 62 + (i % 7) * 1.5
        sold = produced - 4
        db.add(
            models.MilkLog(
                log_date=day,
                litres_produced=produced,
                litres_sold=sold,
                sale_amount=round(sold * 120, 2),
            )
        )
        # Feed consumption across items
        db.add(
            models.FeedConsumption(
                feed_item_id=feed_items[0].id,
                log_date=day,
                quantity=18 + (i % 3),
            )
        )
        db.add(
            models.FeedConsumption(
                feed_item_id=feed_items[1].id,
                log_date=day,
                quantity=12 + (i % 2),
            )
        )
        db.add(
            models.FeedConsumption(
                feed_item_id=feed_items[4].id,
                log_date=day,
                quantity=25 + (i % 4),
            )
        )
        if i % 3 == 0:
            db.add(models.TooriLog(log_date=day, quantity_kg=80 + i))

    # Purchases with some pending payments
    db.add(
        models.FeedPurchase(
            feed_item_id=feed_items[0].id,
            purchase_date=today - timedelta(days=10),
            quantity=200,
            unit_cost=85,
            total_amount=17000,
            amount_paid=10000,
            supplier="Malik Feeds",
        )
    )
    db.add(
        models.FeedPurchase(
            feed_item_id=feed_items[4].id,
            purchase_date=today - timedelta(days=5),
            quantity=500,
            unit_cost=18,
            total_amount=9000,
            amount_paid=9000,
            supplier="Local Mandi",
        )
    )
    db.add(
        models.FeedPurchase(
            feed_item_id=feed_items[1].id,
            purchase_date=today - timedelta(days=2),
            quantity=150,
            unit_cost=45,
            total_amount=6750,
            amount_paid=0,
            supplier="Agro Traders",
        )
    )

    # Income & expenses for current + previous month
    db.add(
        models.IncomeEntry(
            entry_date=today - timedelta(days=8),
            category="manure",
            amount=4500,
            description="Manure sale",
        )
    )
    db.add(
        models.IncomeEntry(
            entry_date=today - timedelta(days=20),
            category="other",
            amount=2000,
            description="Calf sale advance",
        )
    )

    month_start = today.replace(day=1)
    expense_seed = [
        (month_start, "labour", 45000, "Monthly labour"),
        (month_start + timedelta(days=2), "electricity", 8600, "Tube well + shed"),
        (month_start + timedelta(days=4), "utilities", 3200, "Diesel / misc utilities"),
        (month_start + timedelta(days=6), "veterinary", 5500, "Vaccination + medicine"),
        (month_start + timedelta(days=8), "other", 1800, "Shed repair"),
    ]
    for entry_date, category, amount, description in expense_seed:
        db.add(
            models.ExpenseEntry(
                entry_date=entry_date,
                category=category,
                amount=amount,
                description=description,
            )
        )

    # Previous month snapshot expenses for trends
    prev = (today.replace(day=1) - timedelta(days=1)).replace(day=5)
    db.add(models.ExpenseEntry(entry_date=prev, category="labour", amount=43000, description="Prev labour"))
    db.add(
        models.ExpenseEntry(
            entry_date=prev + timedelta(days=3),
            category="electricity",
            amount=7900,
            description="Prev electricity",
        )
    )

    db.commit()
