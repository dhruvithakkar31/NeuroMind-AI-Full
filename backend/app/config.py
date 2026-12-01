import os
import shutil
from pydantic_settings import BaseSettings
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
IS_VERCEL = os.environ.get("VERCEL") == "1"

if IS_VERCEL:
    TMP_DB = Path("/tmp/neuromind.db")
    BUNDLED_DB = BACKEND_DIR / "neuromind.db"
    if not TMP_DB.exists() and BUNDLED_DB.exists():
        try:
            shutil.copy2(BUNDLED_DB, TMP_DB)
        except OSError:
            pass
    DEFAULT_DB_URL = f"sqlite:///{TMP_DB.as_posix()}"
    DEFAULT_RECORDINGS_DIR = "/tmp/neuromind/recordings"
else:
    DEFAULT_DB_URL = f"sqlite:///{BACKEND_DIR.as_posix()}/neuromind.db"
    DEFAULT_RECORDINGS_DIR = str(BACKEND_DIR / "data" / "recordings")

class Settings(BaseSettings):
    APP_NAME: str = "NeuroMind AI"
    ENVIRONMENT: str = "development"  # development / staging / production
    SECRET_KEY: str = "super-secret-key-change-in-prod-12345"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = DEFAULT_DB_URL
    # Connection pooling for PostgreSQL
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30
    DB_POOL_RECYCLE: int = 1800

    # Redis & Task Queue
    REDIS_URL: str = "redis://localhost:6379/0"

    CORS_ORIGINS: str = "https://neuromind-ai-full-frontend.vercel.app,https://neuro-mind-ai-full.vercel.app,https://neuromind.ai,http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173"
    RECORDINGS_DIR: str = DEFAULT_RECORDINGS_DIR
    MAX_UPLOAD_MB: int = 500
    ALLOWED_EXTENSIONS: str = ".edf,.bdf,.fif,.gdf,.vhdr,.set"
    JWT_ALGORITHM: str = "HS256"

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = 120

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
