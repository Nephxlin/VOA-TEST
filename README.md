# Voa Transcription Service

Real-time audio streaming and transcription service. Captures audio from the browser microphone, streams it via WebSocket to a backend powered by **faster-whisper** (local Whisper model), and displays transcription results in real-time.

## Architecture

```
┌─────────────────┐     WebSocket (binary audio)     ┌──────────────────┐
│                  │ ──────────────────────────────►  │                  │
│   Next.js 14     │                                  │   FastAPI        │
│   React 18 + TS  │  ◄──────────────────────────── │   faster-whisper  │
│   (port 3000)    │     WebSocket (JSON transcription)│   (port 8000)    │
│                  │                                  │                  │
│   - MediaRecorder│     REST (GET /api/sessions/)    │   - SQLite DB    │
│   - AudioWorklet │ ──────────────────────────────►  │   - SQLAlchemy   │
│   - Tailwind CSS │  ◄──────────────────────────── │   - Async Python  │
└─────────────────┘                                  └──────────────────┘
```

## Tech Stack

| Component     | Technology                                      |
|---------------|------------------------------------------------|
| Backend       | Python 3.12+, FastAPI, SQLAlchemy 2.0 (async)  |
| Transcription | faster-whisper (Option C — local Whisper model) |
| Frontend      | React 18, TypeScript, Next.js 14, Tailwind CSS |
| Database      | SQLite (dev) / PostgreSQL (prod)                |
| Infrastructure| Docker Compose, GitHub Actions, Kubernetes, Terraform |

## Quick Start

### With Docker (recommended)

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Without Docker

**Prerequisites:** Python 3.12+, Node.js 20+, ffmpeg

**Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Transcription Approach

This project uses **Option C (advanced)**: a local Whisper model via `faster-whisper` with CTranslate2 backend.

- **Model:** Configurable size (`tiny`, `base`, `small`, `medium`, `large-v3`). Default: `base`
- **Language:** Default `pt` (Portuguese), configurable via `VOA_WHISPER_LANGUAGE` env var
- **Inference:** CPU-based with INT8 quantization. Runs in a thread pool to avoid blocking the async event loop
- **Audio conversion:** WebM/Opus → WAV via pydub + ffmpeg

### Configuration

Environment variables (prefix `VOA_`):

| Variable              | Default                                      | Description              |
|-----------------------|----------------------------------------------|--------------------------|
| `VOA_DATABASE_URL`    | `sqlite+aiosqlite:///./data/transcription.db`| Database connection URL  |
| `VOA_WHISPER_MODEL_SIZE` | `base`                                    | Whisper model size       |
| `VOA_WHISPER_LANGUAGE`| `pt`                                         | Transcription language   |
| `VOA_WHISPER_DEVICE`  | `cpu`                                        | Inference device         |
| `VOA_CORS_ORIGINS`    | `["http://localhost:3000"]`                  | Allowed CORS origins     |

## API

### WebSocket

`ws://localhost:8000/ws/transcription/{session_id}/`

- Send **binary** messages (audio chunks from MediaRecorder)
- Send `{"action": "stop"}` to finalize session
- Receive JSON responses:
  ```json
  {
    "type": "transcription",
    "text": "transcribed text",
    "chunk_order": 1,
    "timestamp": "2026-01-01T00:00:00Z",
    "is_final": false
  }
  ```

### REST

- `GET /api/sessions/` — List all sessions
- `GET /api/sessions/{session_id}/` — Session detail with chunks
- `GET /health` — Health check

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── config.py            # Settings (pydantic-settings)
│   │   ├── database.py          # Async SQLAlchemy setup
│   │   ├── models.py            # ORM models
│   │   ├── schemas.py           # Pydantic response schemas
│   │   ├── transcription.py     # WhisperTranscriber (faster-whisper)
│   │   ├── routers/
│   │   │   ├── websocket.py     # WebSocket endpoint
│   │   │   └── sessions.py      # REST endpoints
│   │   └── services/
│   │       └── session_service.py
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js pages (App Router)
│   │   ├── components/          # React components
│   │   ├── hooks/               # Custom hooks (WebSocket, audio, volume)
│   │   └── lib/                 # API client, types
│   └── __tests__/
├── k8s/                         # Kubernetes manifests
├── terraform/                   # AWS EKS Terraform config
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Features

- Real-time audio capture via MediaRecorder API
- WebSocket streaming with auto-reconnection (exponential backoff)
- Live transcription display with auto-scroll
- Volume level indicator (AudioAnalyser)
- Recording timer
- Session history with full transcription review
- Docker Compose one-command setup
- GitHub Actions CI pipeline
- Kubernetes deployment manifests
- Terraform infrastructure config

## Testing

**Backend:**
```bash
cd backend
pip install -r requirements.txt
pytest -v
```

**Frontend:**
```bash
cd frontend
npm install
npm test
```

## AI Disclosure

This project was built with assistance from Claude (Anthropic) for code generation, architecture design, and documentation.
