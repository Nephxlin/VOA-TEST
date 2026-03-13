import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers import ehrs, sessions, websocket
from app.transcription import WhisperTranscriber

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Initializing database...")
    await init_db()

    logger.info("Loading Whisper model...")
    transcriber = WhisperTranscriber(
        model_size=settings.WHISPER_MODEL_SIZE,
        device=settings.WHISPER_DEVICE,
        compute_type=settings.WHISPER_COMPUTE_TYPE,
        language=settings.WHISPER_LANGUAGE,
    )
    transcriber.load_model()
    websocket.transcriber = transcriber
    logger.info("Application ready")

    yield

    # Shutdown
    logger.info("Shutting down...")


app = FastAPI(
    title="Voa Transcription Service",
    description="Real-time audio transcription via WebSocket using faster-whisper",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(websocket.router)
app.include_router(sessions.router)
app.include_router(ehrs.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
