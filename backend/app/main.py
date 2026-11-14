from contextlib import asynccontextmanager
import logging
from .config import settings
from .database import Base, engine
from .routers import auth, recordings, system, modules, federated, command_center, admin_control
from .routers.clinical import router as clinical_router
from .routers.ai_agents import router as ai_agents_router
from .routers.stream_ws import router as stream_ws_router
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.simulation import router as simulation_router  # ← import yahan rakha

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    settings.ensure_dirs()
    logger.info("Database tables created")
    yield
    logger.info("Application shutdown")


# === App instance yahan banta hai ===
app = FastAPI(title="NeuroMind AI", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# === Ab include_router call karo (app ban chuka hai) ===
app.include_router(auth.router)
app.include_router(recordings.router)
app.include_router(system.router)
app.include_router(modules.router)
app.include_router(federated.router)
app.include_router(command_center.router)
app.include_router(simulation_router)
app.include_router(admin_control.router)  # ← yahan shift kiya gaya
app.include_router(clinical_router)
app.include_router(ai_agents_router)
app.include_router(stream_ws_router)

@app.get("/")
def root():
    return {"app": "NeuroMind AI", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    origin = request.headers.get("origin", "")
    allowed = ["http://localhost:5173", "http://localhost:5174", "http://localhost:3000", "http://127.0.0.1:5173"]
    allow_origin = origin if origin in allowed else "http://localhost:5173"
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)[:200]},
        headers={
            "Access-Control-Allow-Origin": allow_origin,
            "Access-Control-Allow-Credentials": "true",
        },
    )
