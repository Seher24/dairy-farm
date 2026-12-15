from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, SessionLocal, engine
from .migrate import ensure_schema
from .routers.api import router
from .seed import seed_if_empty


app = FastAPI(
    title="Dairy Farm Management API",
    version="0.1.0",
    description="API for milk, feed/toori, stock, expenses, and P&L reports",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": "Gawala API",
        "status": "ok",
        "docs": "/docs",
        "health": "/health",
        "animals": "/api/animals",
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_schema()
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()


