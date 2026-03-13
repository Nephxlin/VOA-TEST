from datetime import datetime
from typing import Literal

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


# --- EHR Schemas ---


class EHRCreate(BaseModel):
    patient_name: str
    consultation_type: Literal["presencial", "telemedicina"]
    transcription: str = ""
    extra: dict | None = None
    session_id: str | None = None


class EHRListItem(BaseModel):
    id: str
    patient_name: str
    consultation_type: str
    created_at: datetime
    updated_at: datetime


class DocumentResponse(BaseModel):
    id: str
    ehr_id: str
    template_identifier: str
    content: str
    created_at: datetime


class EHRDetailResponse(BaseModel):
    id: str
    patient_name: str
    consultation_type: str
    transcription: str
    extra: dict | None
    session_id: str | None
    created_at: datetime
    updated_at: datetime
    documents: list[DocumentResponse]


class PaginatedEHRResponse(BaseModel):
    items: list[EHRListItem]
    total: int
    offset: int
    limit: int


class GenerateDocumentRequest(BaseModel):
    template_identifier: Literal["soap_note", "prescription", "referral"]


class DocumentUpdateRequest(BaseModel):
    content: str
