import uuid
from datetime import datetime

from sqlalchemy import JSON, ForeignKey, String, Text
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


class EHR(Base):
    __tablename__ = "ehrs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    patient_name: Mapped[str] = mapped_column(String(255))
    consultation_type: Mapped[str] = mapped_column(String(20))
    transcription: Mapped[str] = mapped_column(Text, default="")
    extra: Mapped[dict | None] = mapped_column(JSON, nullable=True, default=None)
    session_id: Mapped[str | None] = mapped_column(
        ForeignKey("transcription_sessions.id"), nullable=True, default=None
    )
    created_at: Mapped[datetime] = mapped_column(insert_default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        insert_default=datetime.utcnow, onupdate=datetime.utcnow
    )

    documents: Mapped[list["Document"]] = relationship(
        back_populates="ehr",
        order_by="Document.created_at",
        cascade="all, delete-orphan",
    )
    session: Mapped["TranscriptionSession | None"] = relationship()


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ehr_id: Mapped[str] = mapped_column(ForeignKey("ehrs.id"))
    template_identifier: Mapped[str] = mapped_column(String(50))
    content: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(insert_default=datetime.utcnow)

    ehr: Mapped["EHR"] = relationship(back_populates="documents")
