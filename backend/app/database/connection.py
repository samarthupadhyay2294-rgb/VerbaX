from sqlalchemy import create_engine, inspect as sa_inspect
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


_settings = get_settings()
_engine: Engine | None = None
_SessionLocal: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        _engine = create_engine(
            _settings.database_url,
            connect_args={"check_same_thread": False}
            if _settings.database_url.startswith("sqlite")
            else {},
        )
    return _engine


def get_session_local() -> sessionmaker[Session]:
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(bind=get_engine(), autoflush=False, autocommit=False)
    return _SessionLocal


def _migrate_history_table(engine) -> None:
    """Add missing columns to the translations table if it was created with the old schema.

    Safe to call repeatedly; only adds columns that do not already exist.
    Uses SQLAlchemy inspection to check existing columns and ALTER TABLE to add missing ones.
    """
    inspector = sa_inspect(engine)
    if "translations" not in inspector.get_table_names():
        return  # table will be created by create_all below

    existing_cols = {col["name"] for col in inspector.get_columns("translations")}
    required_cols = {
        "source_text",
        "translated_text",
        "detected_language",
        "created_at",
        "character_count",
    }

    with engine.begin() as conn:
        for col in required_cols - existing_cols:
            try:
                if col in ("source_text", "translated_text", "detected_language"):
                    conn.execute(
                        f"ALTER TABLE translations ADD COLUMN {col} TEXT"
                    )
                elif col == "created_at":
                    conn.execute(
                        "ALTER TABLE translations ADD COLUMN created_at DATETIME"
                    )
                elif col == "character_count":
                    conn.execute(
                        "ALTER TABLE translations ADD COLUMN character_count INTEGER"
                    )
            except Exception:
                # Column may already exist or migration not supported; ignore
                pass


def init_db() -> None:
    """Create all tables defined on the Base metadata and run migration.

    Safe to call repeatedly. Future optional tables are additive and do not
    prevent startup. Also migrates existing tables to the current schema.
    """
    engine = get_engine()
    _migrate_history_table(engine)
    Base.metadata.create_all(bind=engine)


def get_db() -> Session:
    session = get_session_local()()
    try:
        yield session
    finally:
        session.close()