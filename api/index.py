"""Vercel serverless entry — wraps FastAPI with Mangum."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from mangum import Mangum

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.migrate import ensure_schema  # noqa: E402
from app.seed import seed_if_empty  # noqa: E402

# Serverless cold start: ensure schema + seed (startup event may be skipped)
Base.metadata.create_all(bind=engine)
ensure_schema()
_db = SessionLocal()
try:
    seed_if_empty(_db)
finally:
    _db.close()


handler = Mangum(app, lifespan="off")
