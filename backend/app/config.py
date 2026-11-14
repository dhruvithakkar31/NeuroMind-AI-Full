from pydantic_settings import BaseSettings
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_URL = f"sqlite:///{BACKEND_DIR.as_posix()}/neuromind.db"
DEFAULT_RECORDINGS_DIR = str(BACKEND_DIR / "data" / "recordings")

class Settings(BaseSettings):
    APP_NAME: str = "NeuroMind AI"
    SECRET_KEY: str = "super-secret-key-change-in-prod-12345"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = DEFAULT_DB_URL
    CORS_ORIGINS: str = "http://localhost:5173"
    RECORDINGS_DIR: str = DEFAULT_RECORDINGS_DIR
    MAX_UPLOAD_MB: int = 500
    ALLOWED_EXTENSIONS: str = ".edf,.bdf,.fif,.gdf,.vhdr,.set"
    JWT_ALGORITHM: str = "HS256"

    @property
    def cors_origins_list(self):
        return [o.strip() for o in self.CORS_ORIGINS.split(",")]

    @property
    def allowed_extensions_list(self):
        return [e.strip().lower() for e in self.ALLOWED_EXTENSIONS.split(",")]

    def ensure_dirs(self):
        Path(self.RECORDINGS_DIR).mkdir(parents=True, exist_ok=True)

settings = Settings()
settings.ensure_dirs()
