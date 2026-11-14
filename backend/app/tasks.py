"""
NeuroMind AI — Celery Tasks Implementation
Encapsulates background AutoML, EEG filtering batches, and deep embeddings extraction.
"""

import time
import logging
from .celery_app import celery_app
from .database import SessionLocal
from .models import Job, AuditLog

logger = logging.getLogger("celery_tasks")


@celery_app.task(bind=True, name="tasks.train_automl")
def celery_train_automl(self, job_id: int, recording_id: int, user_id: int):
    """
    Background Celery task for training AutoML pipelines on EEG recordings.
    Updates Job table progress and logs audit events.
    """
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            logger.error(f"Job #{job_id} not found in database")
            return {"status": "error", "message": "Job not found"}

        job.status = "running"
        job.progress = 10.0
        job.message = "Celery worker starting signal extraction..."
        db.commit()

        # Update Celery state for external monitors
        self.update_state(state="PROGRESS", meta={"progress": 10.0, "stage": "Signal extraction"})

        # Import modules training logic
        from .routers.modules import _train_automl_worker
        _train_automl_worker(job_id, recording_id, user_id)

        job = db.query(Job).filter(Job.id == job_id).first()
        return {
            "status": job.status,
            "progress": job.progress,
            "message": job.message
        }

    except Exception as exc:
        logger.exception(f"Celery task failure in train_automl: {exc}")
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            job.status = "failed"
            job.message = f"Celery task error: {str(exc)[:300]}"
            db.commit()
        raise exc
    finally:
        db.close()


@celery_app.task(bind=True, name="tasks.run_healthcheck")
def celery_worker_ping(self):
    """Simple ping task to verify Celery broker and worker responsiveness."""
    return {"status": "healthy", "timestamp": time.time()}
