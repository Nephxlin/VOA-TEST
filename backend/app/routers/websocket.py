import json
import logging
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.database import async_session
from app.schemas import TranscriptionMessage
from app.services import session_service
from app.transcription import WhisperTranscriber

logger = logging.getLogger(__name__)

router = APIRouter()

# Will be set by the app lifespan
transcriber: WhisperTranscriber | None = None


@router.websocket("/ws/transcription/{session_id}/")
async def websocket_transcription(websocket: WebSocket, session_id: str):
    await websocket.accept()
    logger.info("WebSocket connected: session_id=%s", session_id)

    chunk_order = 0
    accumulated_text = ""

    async with async_session() as db:
        try:
            await session_service.get_or_create_session(db, session_id)

            while True:
                message = await websocket.receive()

                if "bytes" in message and message["bytes"]:
                    audio_data = message["bytes"]
                    chunk_order += 1

                    # Each chunk is now a standalone WebM file —
                    # transcribe independently (fast, constant time)
                    chunk_text = ""
                    if transcriber:
                        chunk_text = await transcriber.transcribe_chunk(audio_data)
                    else:
                        chunk_text = "[transcriber not available]"

                    # Append to accumulated text
                    if chunk_text:
                        if accumulated_text:
                            accumulated_text += " " + chunk_text
                        else:
                            accumulated_text = chunk_text

                        await session_service.add_chunk(
                            db,
                            session_id=session_id,
                            chunk_order=chunk_order,
                            transcribed_text=chunk_text,
                            duration_ms=None,
                        )

                    response = TranscriptionMessage(
                        text=accumulated_text,
                        chunk_text=chunk_text,
                        chunk_order=chunk_order,
                        timestamp=datetime.utcnow(),
                        is_final=False,
                    )
                    await websocket.send_json(response.model_dump(mode="json"))

                elif "text" in message and message["text"]:
                    try:
                        data = json.loads(message["text"])
                    except json.JSONDecodeError:
                        continue

                    if data.get("action") == "stop":
                        await session_service.finalize_session(
                            db, session_id, final_text=accumulated_text
                        )

                        response = TranscriptionMessage(
                            text=accumulated_text,
                            chunk_order=chunk_order,
                            timestamp=datetime.utcnow(),
                            is_final=True,
                        )
                        await websocket.send_json(response.model_dump(mode="json"))
                        await websocket.close()
                        logger.info("Session finalized: session_id=%s", session_id)
                        return

        except WebSocketDisconnect:
            logger.info("WebSocket disconnected: session_id=%s", session_id)
            try:
                await session_service.finalize_session(db, session_id)
            except Exception:
                logger.exception("Error finalizing session on disconnect")
        except Exception:
            logger.exception("WebSocket error: session_id=%s", session_id)
            try:
                await session_service.finalize_session(db, session_id)
            except Exception:
                pass
