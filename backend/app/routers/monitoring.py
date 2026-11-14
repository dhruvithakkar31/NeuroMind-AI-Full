"""
Production System Health & Prometheus Metrics Router
NeuroMind AI — Deep Observability Module
"""

import os
import psutil
import time
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from sqlalchemy import text
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST

from ..database import get_db
from ..config import settings
from ..models import User, Recording, Job, ClinicalPatient

router = APIRouter(prefix="/api/system", tags=["System Monitoring & Health"])

# Prometheus Metrics Registry
HTTP_REQUESTS_TOTAL = Counter(
    "neuromind_http_requests_total",
    "Total HTTP requests received",
    ["method", "endpoint", "status_code"]
)
HTTP_REQUEST_DURATION_SECONDS = Histogram(
    "neuromind_http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["endpoint"]
)
SYSTEM_CPU_USAGE = Gauge("neuromind_system_cpu_usage_percent", "Current CPU utilization percent")
SYSTEM_RAM_USAGE = Gauge("neuromind_system_memory_usage_bytes", "Current RAM consumption in bytes")
ACTIVE_JOBS_GAUGE = Gauge("neuromind_active_jobs_count", "Current running background jobs")
PATIENT_COUNT_GAUGE = Gauge("neuromind_clinical_patients_total", "Total registered clinical patients")


@router.get("/health/deep")
def deep_health_check(db: Session = Depends(get_db)):
    """
    Comprehensive multi-subsystem health check:
    1. Database connectivity and query ping
    2. Disk storage accessibility
    3. Memory and CPU load status
    4. Worker / Task status
    """
    start_time = time.time()
    health_status = {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "environment": settings.ENVIRONMENT,
        "components": {}
    }

    # 1. Database Check
    try:
        db.execute(text("SELECT 1;"))
        db_latency = (time.time() - start_time) * 1000.0
        health_status["components"]["database"] = {
            "status": "up",
            "latency_ms": round(db_latency, 2),
            "engine": "sqlite" if settings.DATABASE_URL.startswith("sqlite") else "postgresql"
        }
    except Exception as e:
        health_status["status"] = "degraded"
        health_status["components"]["database"] = {
            "status": "down",
            "error": str(e)[:200]
        }

    # 2. Host System Telemetry (CPU & Memory)
    try:
        vm = psutil.virtual_memory()
        cpu_pct = psutil.cpu_percent(interval=None)
        health_status["components"]["system"] = {
            "cpu_percent": cpu_pct,
            "memory_used_mb": round(vm.used / (1024 * 1024), 2),
            "memory_available_mb": round(vm.available / (1024 * 1024), 2),
            "memory_percent": vm.percent
        }
        SYSTEM_CPU_USAGE.set(cpu_pct)
        SYSTEM_RAM_USAGE.set(vm.used)
    except Exception as e:
        health_status["components"]["system"] = {"status": "telemetry_error", "error": str(e)}

    # 3. Storage Check
    try:
        rec_dir = settings.RECORDINGS_DIR
        storage_exists = os.path.exists(rec_dir)
        health_status["components"]["storage"] = {
            "recordings_directory": rec_dir,
            "accessible": storage_exists
        }
    except Exception as e:
        health_status["components"]["storage"] = {"accessible": False, "error": str(e)}

    # 4. Jobs and Clinical Stats
    try:
        running_jobs = db.query(Job).filter(Job.status == "running").count()
        patient_count = db.query(ClinicalPatient).count()
        health_status["components"]["workload"] = {
            "active_jobs": running_jobs,
            "total_clinical_patients": patient_count
        }
        ACTIVE_JOBS_GAUGE.set(running_jobs)
        PATIENT_COUNT_GAUGE.set(patient_count)
    except Exception:
        pass

    return health_status


@router.get("/metrics")
def prometheus_metrics():
    """Exposes Prometheus scrape endpoint for Grafana, Datadog or Prometheus agent."""
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
