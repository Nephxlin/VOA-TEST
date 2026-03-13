from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas import ChunkDetail, SessionListItem, SessionResponse
from app.services import session_service

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.get("/", response_model=list[SessionListItem])
async def list_sessions(db: AsyncSession = Depends(get_db)):
    sessions = await session_service.list_sessions(db)
    return [
        SessionListItem(
            session_id=s.id,
            status=s.status,
            started_at=s.started_at,
            chunk_count=s.chunk_count,
        )
        for s in sessions
    ]


@router.get("/{session_id}/", response_model=SessionResponse)
async def get_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await session_service.get_session_with_chunks(db, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    duration_seconds = None
    if session.completed_at and session.started_at:
        duration_seconds = (session.completed_at - session.started_at).total_seconds()

    return SessionResponse(
        session_id=session.id,
        status=session.status,
        full_transcription=session.accumulated_text,
        duration_seconds=duration_seconds,
        chunk_count=session.chunk_count,
        started_at=session.started_at,
        completed_at=session.completed_at,
        chunks=[
            ChunkDetail(
                chunk_order=c.chunk_order,
                transcribed_text=c.transcribed_text,
                received_at=c.received_at,
                duration_ms=c.duration_ms,
            )
            for c in session.chunks
        ],
    )
