import datetime
from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.database.connection import Base


class Translation(Base):
    """Translation history table.

    Stores successful translations for persistent history.
    Used by the history API and frontend History page.
    """

    __tablename__ = "translations"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    source_text: Mapped[str] = mapped_column(nullable=False)
    translated_text: Mapped[str] = mapped_column(nullable=False)
    source_language: Mapped[str] = mapped_column(String(10), nullable=True)
    target_language: Mapped[str] = mapped_column(String(10), nullable=True)
    detected_language: Mapped[str] = mapped_column(String(10), nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(
        server_default=func.now(), nullable=False
    )
    character_count: Mapped[int] = mapped_column(nullable=False, default=0)
