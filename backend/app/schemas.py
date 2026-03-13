from datetime import datetime

from pydantic import BaseModel


class TranscriptionMessage(BaseModel):
    type: str = "transcription"
    text: str
    chunk_text: str = ""
    chunk_order: int
    timestamp: datetime
    is_final: bool


class ChunkDetail(BaseModel):
    chunk_order: int
    transcribed_text: str
    received_at: datetime
    duration_ms: int | None


class SessionResponse(BaseModel):
    session_id: str
    status: str
    full_transcription: str
    duration_seconds: float | None
    chunk_count: int
    started_at: datetime
    completed_at: datetime | None
    chunks: list[ChunkDetail]


class SessionListItem(BaseModel):
    session_id: str
    status: str
    started_at: datetime
    chunk_count: int
