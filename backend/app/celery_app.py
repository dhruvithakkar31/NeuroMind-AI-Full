"""
NeuroMind AI — Celery / Redis Task Queue Configuration
Separates long-running ML training, feature extraction, and MNE batch jobs from synchronous HTTP requests.
"""

import os
from celery import Celery
from app.config import settings

broker_url = os.environ.get("CELERY_BROKER_URL", settings.REDIS_URL)
result_backend = os.environ.get("CELERY_RESULT_BACKEND", settings.REDIS_URL)

celery_app = Celery(
    "neuromind_tasks",
    broker=broker_url,
    backend=result_backend,
    include=["app.tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,         # Max 1 hour for large EEG/AutoML training runs
    task_soft_time_limit=3300,    # 55 minutes soft limit
    worker_prefetch_multiplier=1, # Fair dispatch for heavy compute jobs
    worker_max_tasks_per_child=50 # Recycle workers to prevent memory leaks from scientific C-extensions
)
