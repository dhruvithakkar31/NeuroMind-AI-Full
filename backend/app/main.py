from contextlib import asynccontextmanager
import logging
from .config import settings
from .database import Base, engine
from .routers import auth, recordings, system, modules, federated, command_center, admin_control
from .routers.clinical import router as clinical_router
from .routers.ai_agents import router as ai_agents_router
from .routers.stream_ws import router as stream_ws_router
from .routers.monitoring import router as monitoring_router
from .routers.research_ecosystem import router as research_ecosystem_router
from .security_middleware import ProductionSecurityHeadersMiddleware, RateLimitMiddleware
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.simulation import router as simulation_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    settings.ensure_dirs()
    logger.info("Database tables initialized with connection pooling")
    yield
    logger.info("Application shutdown")


app = FastAPI(
    title="NeuroMind AI — Advanced Neuroscience Platform",
    description="Research & Clinical-Assistance AI Engine for Neural Telemetry Analysis",
    version="2.0.0-prod",
    lifespan=lifespan
)

# 1. Rate Limiting Middleware
app.add_middleware(RateLimitMiddleware, requests_per_minute=settings.RATE_LIMIT_PER_MINUTE)

# 2. Production Security Headers Middleware (OWASP HSTS, CSP, X-Frame-Options)
app.add_middleware(ProductionSecurityHeadersMiddleware)

# 3. Dynamic CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# === Router Registrations ===
app.include_router(auth.router)
app.include_router(recordings.router)
app.include_router(system.router)
app.include_router(modules.router)
app.include_router(federated.router)
app.include_router(command_center.router)
app.include_router(simulation_router)
app.include_router(admin_control.router)
app.include_router(clinical_router)
app.include_router(ai_agents_router)
app.include_router(stream_ws_router)
app.include_router(monitoring_router)
app.include_router(research_ecosystem_router)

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
