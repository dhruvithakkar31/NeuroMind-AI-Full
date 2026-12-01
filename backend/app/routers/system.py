import psutil
from fastapi import APIRouter, Depends
from ..models import Recording, Experiment, Job
from ..database import SessionLocal
from ..security import require_roles

router = APIRouter(prefix="/api/system", tags=["System"])


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/stats", dependencies=[Depends(require_roles("admin"))])
def stats():
    db = SessionLocal()
    try:
        return {
            "recordings": db.query(Recording).count(),
            "experiments": db.query(Experiment).count(),
            "running_jobs": db.query(Job).filter(Job.status == "running").count(),
        }
    finally:
        db.close()


@router.get("/monitoring", dependencies=[Depends(require_roles("admin"))])
def monitoring():
    vm = psutil.virtual_memory()
    return {
        "cpu_percent": psutil.cpu_percent(interval=0.3),
        "ram_percent": vm.percent,
        "ram_used_gb": round(vm.used / (1024**3), 2),
        "ram_total_gb": round(vm.total / (1024**3), 2),
    }
