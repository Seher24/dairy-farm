"""Add missing columns on existing DBs (create_all does not ALTER)."""
from sqlalchemy import inspect, text

from .database import engine


_COLUMNS: dict[str, list[tuple[str, str]]] = {
    "milk_logs": [
        ("price_per_litre", "FLOAT"),
        ("buyer", "VARCHAR(128)"),
        ("payment_status", "VARCHAR(32) DEFAULT 'received'"),
        ("payment_method", "VARCHAR(64)"),
    ],
    "income_entries": [
        ("litres", "FLOAT"),
        ("price_per_litre", "FLOAT"),
        ("buyer", "VARCHAR(128)"),
        ("payment_status", "VARCHAR(32) DEFAULT 'received'"),
        ("payment_method", "VARCHAR(64)"),
        ("notes", "TEXT"),
        ("milk_log_id", "INTEGER"),
    ],
    "expense_entries": [
        ("payment_method", "VARCHAR(64)"),
        ("notes", "TEXT"),
    ],
}


def ensure_schema() -> None:
    insp = inspect(engine)
    with engine.begin() as conn:
        for table, cols in _COLUMNS.items():
            if table not in insp.get_table_names():
                continue
            existing = {c["name"] for c in insp.get_columns(table)}
            for name, ddl in cols:
                if name in existing:
                    continue
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}"))
