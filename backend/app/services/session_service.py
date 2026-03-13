from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import AudioChunk, TranscriptionSession


async def get_or_create_session(db: AsyncSession, session_id: str) -> TranscriptionSession:
    result = await db.execute(
        select(TranscriptionSession).where(TranscriptionSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if session is None:
        session = TranscriptionSession(id=session_id, status="recording")
        db.add(session)
        await db.commit()
        await db.refresh(session)
    return session


async def add_chunk(
    db: AsyncSession,
    session_id: str,
    chunk_order: int,
    transcribed_text: str,
    duration_ms: int | None = None,
) -> AudioChunk:
    chunk = AudioChunk(
        session_id=session_id,
        chunk_order=chunk_order,
        transcribed_text=transcribed_text,
        duration_ms=duration_ms,
    )
    db.add(chunk)

    # Update session accumulated text and chunk count
    result = await db.execute(
        select(TranscriptionSession).where(TranscriptionSession.id == session_id)
    )
    session = result.scalar_one()
    session.chunk_count = chunk_order
    if session.accumulated_text:
        session.accumulated_text += " " + transcribed_text
    else:
        session.accumulated_text = transcribed_text

    await db.commit()
    await db.refresh(chunk)
    return chunk


async def finalize_session(
    db: AsyncSession, session_id: str, final_text: str | None = None
) -> TranscriptionSession:
    result = await db.execute(
        select(TranscriptionSession).where(TranscriptionSession.id == session_id)
    )
    session = result.scalar_one()
    session.status = "completed"
    session.completed_at = datetime.utcnow()
    if final_text is not None:
        session.accumulated_text = final_text
    await db.commit()
    await db.refresh(session)
    return session


async def get_session_with_chunks(
    db: AsyncSession, session_id: str
) -> TranscriptionSession | None:
    result = await db.execute(
        select(TranscriptionSession)
        .where(TranscriptionSession.id == session_id)
        .options(selectinload(TranscriptionSession.chunks))
    )
    return result.scalar_one_or_none()


async def list_sessions(db: AsyncSession) -> list[TranscriptionSession]:
    result = await db.execute(
        select(TranscriptionSession).order_by(TranscriptionSession.started_at.desc())
    )
    return list(result.scalars().all())
