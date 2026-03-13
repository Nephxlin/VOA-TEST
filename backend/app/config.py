from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./data/transcription.db"
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]
    CHUNK_INTERVAL_MS: int = 3000
    WHISPER_MODEL_SIZE: str = "base"
    WHISPER_LANGUAGE: str = "pt"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"

    model_config = {"env_prefix": "VOA_"}


settings = Settings()
