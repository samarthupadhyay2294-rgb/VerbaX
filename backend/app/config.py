from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Application
    app_host: str = Field("127.0.0.1", alias="APP_HOST")
    app_port: int = Field(8000, alias="APP_PORT")
    debug: bool = Field(False, alias="DEBUG")

    # LibreTranslate engine
    libretranslate_url: str = Field("http://127.0.0.1:5000", alias="LIBRETRANSLATE_URL")
    libretranslate_host: str = Field("127.0.0.1", alias="LIBRETRANSLATE_HOST")
    libretranslate_port: int = Field(5000, alias="LIBRETRANSLATE_PORT")
    libretranslate_python_executable: Path | None = Field(
        None, alias="LIBRETRANSLATE_PYTHON_EXECUTABLE"
    )
    libretranslate_executable_path: Path | None = Field(
        None, alias="LIBRETRANSLATE_EXECUTABLE_PATH"
    )
    libretranslate_install_dir: Path | None = Field(
        None, alias="LIBRETRANSLATE_INSTALL_DIR"
    )

    # Engine lifecycle
    engine_startup_timeout: int = Field(60, alias="ENGINE_STARTUP_TIMEOUT")
    engine_shutdown_timeout: int = Field(15, alias="ENGINE_SHUTDOWN_TIMEOUT")

    # Translation limits
    max_translation_text_length: int = Field(5000, alias="MAX_TRANSLATION_TEXT_LENGTH")

    # CORS
    cors_allowed_origins: str = Field(
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173", alias="CORS_ALLOWED_ORIGINS"
    )

    # Database
    database_url: str = Field("sqlite:///./data/app.db", alias="DATABASE_URL")

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_allowed_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
