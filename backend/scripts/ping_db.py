from sqlalchemy import text
from app import models
from app.database import IS_SQLITE, SessionLocal, engine

print("mode", "sqlite" if IS_SQLITE else "neon")
with engine.connect() as conn:
    print("ping", conn.execute(text("SELECT 1")).scalar())
db = SessionLocal()
try:
    print("animals", db.query(models.Animal).count())
finally:
    db.close()
