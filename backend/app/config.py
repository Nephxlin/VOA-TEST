from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./data/transcription.db"
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]
    CHUNK_INTERVAL_MS: int = 3000
    WHISPER_MODEL_SIZE: str = "base"
    WHISPER_LANGUAGE: str = "pt"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"

    # LLM settings for document generation
    LLM_PROVIDER: str = "mock"  # "mock", "anthropic"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "claude-sonnet-4-20250514"
    LLM_MAX_TOKENS: int = 2048

    model_config = {"env_prefix": "VOA_"}


settings = Settings()
