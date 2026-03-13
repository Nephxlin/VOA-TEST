import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import TranscriptionSession


@pytest.mark.asyncio
async def test_list_sessions_empty(client):
    response = await client.get("/api/sessions/")
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.asyncio
async def test_get_session_not_found(client):
    response = await client.get("/api/sessions/nonexistent/")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_list_sessions_with_data(client, db_session: AsyncSession):
    session = TranscriptionSession(
        id="test-session-1",
        status="completed",
        accumulated_text="Hello world",
        chunk_count=2,
    )
    db_session.add(session)
    await db_session.commit()

    response = await client.get("/api/sessions/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["session_id"] == "test-session-1"
    assert data[0]["status"] == "completed"


@pytest.mark.asyncio
async def test_get_session_detail(client, db_session: AsyncSession):
    session = TranscriptionSession(
        id="test-session-2",
        status="completed",
        accumulated_text="Transcribed text here",
        chunk_count=1,
    )
    db_session.add(session)
    await db_session.commit()

    response = await client.get("/api/sessions/test-session-2/")
    assert response.status_code == 200
    data = response.json()
    assert data["session_id"] == "test-session-2"
    assert data["full_transcription"] == "Transcribed text here"
    assert data["chunk_count"] == 1
