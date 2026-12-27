import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
load_dotenv(PROJECT_ROOT / ".env")

DB_URL = os.getenv("DATABASE_URL", "sqlite:///./offershield.db")
if DB_URL.startswith("sqlite:///./"):
    rel = DB_URL.replace("sqlite:///./", "")
    DB_PATH = BACKEND_DIR / rel
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    DB_URL = f"sqlite:///{DB_PATH.as_posix()}"

connect_args = {"check_same_thread": False} if DB_URL.startswith("sqlite") else {}
engine = create_engine(DB_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from sqlalchemy import text
    from app.models import entities  # noqa: F401

    Base.metadata.create_all(bind=engine)
    # Lightweight schema migration for existing SQLite databases
    with engine.begin() as conn:
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(users)"))]
        if cols and "portfolio_url" not in cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN portfolio_url VARCHAR(500) DEFAULT ''"))
