from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..services import reports

router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


# --- Animals ---
@router.get("/animals", response_model=list[schemas.AnimalOut])
def list_animals(db: Session = Depends(get_db)):
    return db.scalars(select(models.Animal).order_by(models.Animal.tag)).all()


@router.post("/animals", response_model=schemas.AnimalOut)
def create_animal(payload: schemas.AnimalCreate, db: Session = Depends(get_db)):
    animal = models.Animal(**payload.model_dump())
    db.add(animal)
    db.commit()
    db.refresh(animal)
    return animal


@router.patch("/animals/{animal_id}", response_model=schemas.AnimalOut)
def update_animal(animal_id: int, payload: schemas.AnimalUpdate, db: Session = Depends(get_db)):
    animal = db.get(models.Animal, animal_id)
    if not animal:
        raise HTTPException(404, "Animal not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(animal, key, value)
    db.commit()
    db.refresh(animal)
    return animal


# --- Milk ---
@router.get("/milk", response_model=list[schemas.MilkLogOut])
def list_milk(limit: int = 60, db: Session = Depends(get_db)):
    return db.scalars(
        select(models.MilkLog).order_by(models.MilkLog.log_date.desc()).limit(limit)
    ).all()


@router.post("/milk", response_model=schemas.MilkLogOut)
def create_milk(payload: schemas.MilkLogCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    if data.get("litres_sold") and not data.get("price_per_litre") and data.get("sale_amount"):
        data["price_per_litre"] = float(data["sale_amount"]) / float(data["litres_sold"])
    row = models.MilkLog(**data)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/milk/{milk_id}", response_model=schemas.MilkLogOut)
def update_milk(milk_id: int, payload: schemas.MilkLogUpdate, db: Session = Depends(get_db)):
    row = db.get(models.MilkLog, milk_id)
    if not row:
        raise HTTPException(404, "Milk log not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)
    if row.litres_sold and row.sale_amount and not row.price_per_litre:
        row.price_per_litre = float(row.sale_amount) / float(row.litres_sold)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/milk/{milk_id}")
def delete_milk(milk_id: int, db: Session = Depends(get_db)):
    row = db.get(models.MilkLog, milk_id)
    if not row:
        raise HTTPException(404, "Milk log not found")
    db.delete(row)
    db.commit()
    return {"ok": True}



# --- Feed items / stock ---
@router.get("/feed/items", response_model=list[schemas.FeedItemOut])
def list_feed_items(db: Session = Depends(get_db)):
    items = db.scalars(select(models.FeedItem).order_by(models.FeedItem.name)).all()
    return [
        schemas.FeedItemOut(
            id=i.id,
            name=i.name,
            unit=i.unit,
            unit_cost=i.unit_cost,
            qty_on_hand=i.qty_on_hand,
            valuation=float(i.qty_on_hand) * float(i.unit_cost),
        )
        for i in items
    ]


@router.post("/feed/items", response_model=schemas.FeedItemOut)
def create_feed_item(payload: schemas.FeedItemCreate, db: Session = Depends(get_db)):
    item = models.FeedItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return schemas.FeedItemOut(
        id=item.id,
        name=item.name,
        unit=item.unit,
        unit_cost=item.unit_cost,
        qty_on_hand=item.qty_on_hand,
        valuation=float(item.qty_on_hand) * float(item.unit_cost),
    )


@router.post("/feed/purchases", response_model=schemas.FeedPurchaseOut)
def create_purchase(payload: schemas.FeedPurchaseCreate, db: Session = Depends(get_db)):
    item = db.get(models.FeedItem, payload.feed_item_id)
    if not item:
        raise HTTPException(404, "Feed item not found")
    total = payload.quantity * payload.unit_cost
    purchase = models.FeedPurchase(
        feed_item_id=payload.feed_item_id,
        purchase_date=payload.purchase_date,
        quantity=payload.quantity,
        unit_cost=payload.unit_cost,
        total_amount=total,
        amount_paid=payload.amount_paid,
        supplier=payload.supplier,
        notes=payload.notes,
    )
    item.qty_on_hand = float(item.qty_on_hand) + payload.quantity
    item.unit_cost = payload.unit_cost
    db.add(purchase)
    db.commit()
    db.refresh(purchase)
    return schemas.FeedPurchaseOut(
        id=purchase.id,
        feed_item_id=purchase.feed_item_id,
        purchase_date=purchase.purchase_date,
        quantity=purchase.quantity,
        unit_cost=purchase.unit_cost,
        total_amount=purchase.total_amount,
        amount_paid=purchase.amount_paid,
        pending_amount=max(purchase.total_amount - purchase.amount_paid, 0),
        supplier=purchase.supplier,
        notes=purchase.notes,
        feed_name=item.name,
    )


@router.get("/feed/purchases", response_model=list[schemas.FeedPurchaseOut])
def list_purchases(db: Session = Depends(get_db)):
    rows = db.execute(
        select(models.FeedPurchase, models.FeedItem)
        .join(models.FeedItem, models.FeedItem.id == models.FeedPurchase.feed_item_id)
        .order_by(models.FeedPurchase.purchase_date.desc())
    ).all()
    return [
        schemas.FeedPurchaseOut(
            id=p.id,
            feed_item_id=p.feed_item_id,
            purchase_date=p.purchase_date,
            quantity=p.quantity,
            unit_cost=p.unit_cost,
            total_amount=p.total_amount,
            amount_paid=p.amount_paid,
            pending_amount=max(p.total_amount - p.amount_paid, 0),
            supplier=p.supplier,
            notes=p.notes,
            feed_name=item.name,
        )
        for p, item in rows
    ]


@router.get("/feed/pending-payments", response_model=list[schemas.FeedPurchaseOut])
def pending_payments(db: Session = Depends(get_db)):
    return [p for p in list_purchases(db) if p.pending_amount > 0]


@router.post("/feed/consumption", response_model=schemas.FeedConsumptionOut)
def create_consumption(payload: schemas.FeedConsumptionCreate, db: Session = Depends(get_db)):
    item = db.get(models.FeedItem, payload.feed_item_id)
    if not item:
        raise HTTPException(404, "Feed item not found")
    if float(item.qty_on_hand) < payload.quantity:
        raise HTTPException(400, "Insufficient stock")
    row = models.FeedConsumption(**payload.model_dump())
    item.qty_on_hand = float(item.qty_on_hand) - payload.quantity
    db.add(row)
    db.commit()
    db.refresh(row)
    return schemas.FeedConsumptionOut(
        id=row.id,
        feed_item_id=row.feed_item_id,
        log_date=row.log_date,
        quantity=row.quantity,
        notes=row.notes,
        feed_name=item.name,
        cost=float(row.quantity) * float(item.unit_cost),
    )


@router.get("/feed/consumption", response_model=list[schemas.FeedConsumptionOut])
def list_consumption(limit: int = 60, db: Session = Depends(get_db)):
    rows = db.execute(
        select(models.FeedConsumption, models.FeedItem)
        .join(models.FeedItem, models.FeedItem.id == models.FeedConsumption.feed_item_id)
        .order_by(models.FeedConsumption.log_date.desc())
        .limit(limit)
    ).all()
    return [
        schemas.FeedConsumptionOut(
            id=c.id,
            feed_item_id=c.feed_item_id,
            log_date=c.log_date,
            quantity=c.quantity,
            notes=c.notes,
            feed_name=item.name,
            cost=float(c.quantity) * float(item.unit_cost),
        )
        for c, item in rows
    ]


# --- Toori ---
@router.get("/toori", response_model=list[schemas.TooriLogOut])
def list_toori(limit: int = 60, db: Session = Depends(get_db)):
    return db.scalars(
        select(models.TooriLog).order_by(models.TooriLog.log_date.desc()).limit(limit)
    ).all()


@router.post("/toori", response_model=schemas.TooriLogOut)
def create_toori(payload: schemas.TooriLogCreate, db: Session = Depends(get_db)):
    row = models.TooriLog(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/toori/monthly", response_model=schemas.MonthlyToori)
def toori_monthly(
    year: int | None = None,
    month: int | None = None,
    db: Session = Depends(get_db),
):
    today = date.today()
    return reports.monthly_toori(db, year or today.year, month or today.month)


# --- Income / expenses ---
@router.get("/income", response_model=list[schemas.IncomeOut])
def list_income(
    from_date: date | None = None,
    to_date: date | None = None,
    category: str | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(models.IncomeEntry)
    if from_date:
        stmt = stmt.where(models.IncomeEntry.entry_date >= from_date)
    if to_date:
        stmt = stmt.where(models.IncomeEntry.entry_date <= to_date)
    if category:
        stmt = stmt.where(models.IncomeEntry.category == category)
    return db.scalars(stmt.order_by(models.IncomeEntry.entry_date.desc())).all()


@router.post("/income", response_model=schemas.IncomeOut)
def create_income(payload: schemas.IncomeCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    if data.get("litres") and data.get("price_per_litre") and not data.get("amount"):
        data["amount"] = float(data["litres"]) * float(data["price_per_litre"])
    elif data.get("litres") and data.get("amount") and not data.get("price_per_litre"):
        data["price_per_litre"] = float(data["amount"]) / float(data["litres"])
    row = models.IncomeEntry(**data)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/income/{income_id}", response_model=schemas.IncomeOut)
def update_income(income_id: int, payload: schemas.IncomeUpdate, db: Session = Depends(get_db)):
    row = db.get(models.IncomeEntry, income_id)
    if not row:
        raise HTTPException(404, "Income not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/income/{income_id}")
def delete_income(income_id: int, db: Session = Depends(get_db)):
    row = db.get(models.IncomeEntry, income_id)
    if not row:
        raise HTTPException(404, "Income not found")
    db.delete(row)
    db.commit()
    return {"ok": True}


@router.get("/expenses", response_model=list[schemas.ExpenseOut])
def list_expenses(
    from_date: date | None = None,
    to_date: date | None = None,
    category: str | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(models.ExpenseEntry)
    if from_date:
        stmt = stmt.where(models.ExpenseEntry.entry_date >= from_date)
    if to_date:
        stmt = stmt.where(models.ExpenseEntry.entry_date <= to_date)
    if category:
        stmt = stmt.where(models.ExpenseEntry.category == category)
    return db.scalars(stmt.order_by(models.ExpenseEntry.entry_date.desc())).all()


@router.post("/expenses", response_model=schemas.ExpenseOut)
def create_expense(payload: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    row = models.ExpenseEntry(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/expenses/{expense_id}", response_model=schemas.ExpenseOut)
def update_expense(expense_id: int, payload: schemas.ExpenseUpdate, db: Session = Depends(get_db)):
    row = db.get(models.ExpenseEntry, expense_id)
    if not row:
        raise HTTPException(404, "Expense not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    row = db.get(models.ExpenseEntry, expense_id)
    if not row:
        raise HTTPException(404, "Expense not found")
    db.delete(row)
    db.commit()
    return {"ok": True}


@router.get("/ledger", response_model=list[schemas.LedgerItem])
def list_ledger(
    from_date: date | None = None,
    to_date: date | None = None,
    category: str | None = None,
    txn_type: str | None = None,
    db: Session = Depends(get_db),
):
    items: list[schemas.LedgerItem] = []

    if txn_type in (None, "expense"):
        stmt = select(models.ExpenseEntry)
        if from_date:
            stmt = stmt.where(models.ExpenseEntry.entry_date >= from_date)
        if to_date:
            stmt = stmt.where(models.ExpenseEntry.entry_date <= to_date)
        if category:
            stmt = stmt.where(models.ExpenseEntry.category == category)
        for row in db.scalars(stmt).all():
            items.append(
                schemas.LedgerItem(
                    id=row.id,
                    source="expense",
                    entry_date=row.entry_date,
                    txn_type="expense",
                    category=row.category,
                    amount=float(row.amount),
                    description=row.description,
                    payment_method=row.payment_method,
                    notes=row.notes,
                )
            )

    if txn_type in (None, "income"):
        stmt = select(models.IncomeEntry)
        if from_date:
            stmt = stmt.where(models.IncomeEntry.entry_date >= from_date)
        if to_date:
            stmt = stmt.where(models.IncomeEntry.entry_date <= to_date)
        if category:
            stmt = stmt.where(models.IncomeEntry.category == category)
        for row in db.scalars(stmt).all():
            items.append(
                schemas.LedgerItem(
                    id=row.id,
                    source="income",
                    entry_date=row.entry_date,
                    txn_type="income",
                    category=row.category,
                    amount=float(row.amount),
                    description=row.description,
                    payment_method=row.payment_method,
                    payment_status=row.payment_status,
                    buyer=row.buyer,
                    litres=row.litres,
                    price_per_litre=row.price_per_litre,
                    notes=row.notes,
                )
            )

        # Milk sales as income lines (skip if filtering a non-milk category)
        if category in (None, "milk_sales"):
            mstmt = select(models.MilkLog).where(models.MilkLog.sale_amount > 0)
            if from_date:
                mstmt = mstmt.where(models.MilkLog.log_date >= from_date)
            if to_date:
                mstmt = mstmt.where(models.MilkLog.log_date <= to_date)
            for row in db.scalars(mstmt).all():
                items.append(
                    schemas.LedgerItem(
                        id=row.id,
                        source="milk",
                        entry_date=row.log_date,
                        txn_type="income",
                        category="milk_sales",
                        amount=float(row.sale_amount),
                        description=row.notes,
                        payment_method=row.payment_method,
                        payment_status=row.payment_status,
                        buyer=row.buyer,
                        litres=float(row.litres_sold) if row.litres_sold else None,
                        price_per_litre=row.price_per_litre,
                        notes=row.notes,
                    )
                )

    items.sort(key=lambda i: i.entry_date, reverse=True)
    return items



# --- Reports ---
@router.get("/reports/daily", response_model=schemas.DailyMetrics)
def report_daily(day: date | None = None, db: Session = Depends(get_db)):
    return reports.daily_metrics(db, day or date.today())


@router.get("/reports/summary", response_model=schemas.FinancialSummary)
def report_summary(
    from_date: date | None = Query(default=None),
    to_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
):
    today = date.today()
    start = from_date or today.replace(day=1)
    end = to_date or today
    return reports.financial_summary(db, start, end)
