"""Create tables and seed. Uses DATABASE_URL from .env / .env.local."""
from app.database import IS_SQLITE, Base, SessionLocal, engine
from app.seed import seed_if_empty


def main() -> None:
    print("mode=", "sqlite" if IS_SQLITE else "postgres")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
        print("seed_ok")
    finally:
        db.close()


if __name__ == "__main__":
    main()
