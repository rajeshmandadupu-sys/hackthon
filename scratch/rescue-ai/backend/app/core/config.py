from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "RescueAI – Autonomous Emergency Response & Supply Chain Logistics Swarm"
    APP_VERSION: str = "1.0.0"
    DATABASE_URL: str = "sqlite:///./rescueai.db"
    JWT_SECRET_KEY: str = "change-this-super-secret-rescueai-jwt-key-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    DEMO_MODE: bool = True
    LLM_PROVIDER: str = "rule_based"  # rule_based | openai_compatible | gemini
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    LLM_BASE_URL: str = "https://api.openai.com/v1"
    LIVE_WEATHER_ENABLED: bool = False
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
