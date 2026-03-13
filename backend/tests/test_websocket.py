"""WebSocket endpoint tests.

NOTE: These tests use a mock transcriber since the real Whisper model
requires ffmpeg and model download. Full integration tests should run
in the Docker environment.
"""

from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.database import get_db
from app.main import app
from app.models import Base
from app.routers import websocket as ws_module


@pytest.fixture
def sync_client():
    """Sync test client for WebSocket testing."""
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")

    import asyncio

    loop = asyncio.new_event_loop()
    loop.run_until_complete(
        engine.begin().__aenter__().then(lambda conn: conn.run_sync(Base.metadata.create_all))
    ) if False else None  # noqa: handled below

    # We use TestClient which handles async internally
    return TestClient(app)


def test_websocket_connection():
    """Test that WebSocket endpoint accepts connections and responds to stop."""
    # Create a mock transcriber
    mock_transcriber = AsyncMock()
    mock_transcriber.transcribe_chunk = AsyncMock(return_value="test transcription")

    original = ws_module.transcriber
    ws_module.transcriber = mock_transcriber

    try:
        with TestClient(app) as client:
            with client.websocket_connect("/ws/transcription/test-ws-session/") as ws:
                # Send stop message
                ws.send_json({"action": "stop"})
                data = ws.receive_json()
                assert data["type"] == "transcription"
                assert data["is_final"] is True
    finally:
        ws_module.transcriber = original
