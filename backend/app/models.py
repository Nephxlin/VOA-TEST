from datetime import datetime

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class TranscriptionSession(Base):
    __tablename__ = "transcription_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    status: Mapped[str] = mapped_column(String(20), default="recording")
    accumulated_text: Mapped[str] = mapped_column(Text, default="")
    chunk_count: Mapped[int] = mapped_column(default=0)
    started_at: Mapped[datetime] = mapped_column(insert_default=datetime.utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(nullable=True, default=None)

    chunks: Mapped[list["AudioChunk"]] = relationship(
        back_populates="session",
        order_by="AudioChunk.chunk_order",
        cascade="all, delete-orphan",
    )


class AudioChunk(Base):
    __tablename__ = "audio_chunks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    session_id: Mapped[str] = mapped_column(ForeignKey("transcription_sessions.id"))
    chunk_order: Mapped[int] = mapped_column()
    transcribed_text: Mapped[str] = mapped_column(Text, default="")
    received_at: Mapped[datetime] = mapped_column(insert_default=datetime.utcnow)
    duration_ms: Mapped[int | None] = mapped_column(nullable=True, default=None)

    session: Mapped["TranscriptionSession"] = relationship(back_populates="chunks")
