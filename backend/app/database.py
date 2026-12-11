import os
import tempfile
from collections.abc import Generator
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# Load repo-root env (Neon / production uses DATABASE_URL)
_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(_ROOT / ".env")
load_dotenv(_ROOT / ".env.local", override=True)
load_dotenv(_ROOT / "backend" / ".env", override=True)


def _normalize_database_url(url: str) -> str:
    """SQLAlchemy needs postgresql+psycopg://; Neon often gives postgres://."""
    # channel_binding=require can hang some Windows/psycopg setups
    url = url.replace("channel_binding=require&", "").replace("&channel_binding=require", "")
    url = url.replace("?channel_binding=require", "")
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://") and "+psycopg" not in url:
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _sqlite_data_dir() -> Path:
    """Local writable folder for SQLite; avoid mkdir on read-only hosts (Vercel)."""
    preferred = _ROOT / "data"
    try:
        preferred.mkdir(parents=True, exist_ok=True)
        probe = preferred / ".write_test"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink(missing_ok=True)
        return preferred
    except OSError:
        fallback = Path(tempfile.gettempdir()) / "gawala-data"
        fallback.mkdir(parents=True, exist_ok=True)
        return fallback


_raw = (os.getenv("DATABASE_URL") or "").strip()
if _raw:
    DATABASE_URL = _normalize_database_url(_raw)
    IS_SQLITE = False
    DATA_DIR = Path(tempfile.gettempdir())
else:
    DATA_DIR = _sqlite_data_dir()
    DATABASE_URL = f"sqlite:///{DATA_DIR / 'dairy_farm.db'}"
    IS_SQLITE = True

_engine_kwargs: dict = {"pool_pre_ping": True}
if IS_SQLITE:
    _engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # Neon / serverless Postgres: short connect timeout, small pool
    _engine_kwargs["pool_size"] = 3
    _engine_kwargs["max_overflow"] = 2
    _engine_kwargs["connect_args"] = {"connect_timeout": 15}

engine = create_engine(DATABASE_URL, **_engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
