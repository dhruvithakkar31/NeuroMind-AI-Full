"""
Production Migration Script: SQLite to PostgreSQL
NeuroMind AI — Data Preservation & Model Transfer Engine
"""

import os
import sys
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base
from app.models import (
    User, Recording, Dataset, Experiment, Job, AuditLog,
    Participant, Study, QualityCheck, StudyParticipant,
    Citation, ClinicalPatient, ClinicalNote, Prescription, Appointment
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("migrator")

ORDERED_MODELS = [
    User,
    Recording,
    Dataset,
    Experiment,
    Job,
    AuditLog,
    Participant,
    Study,
    QualityCheck,
    StudyParticipant,
    Citation,
    ClinicalPatient,
    ClinicalNote,
    Prescription,
    Appointment,
]


def migrate_sqlite_to_postgres(sqlite_db_path: str, pg_url: str):
    """
    Safely reads every record from existing SQLite DB and streams into PostgreSQL target,
    preserving all IDs, foreign keys, relationships, and metadata.
    """
    if not os.path.exists(sqlite_db_path):
        raise FileNotFoundError(f"Source SQLite database not found at {sqlite_db_path}")

    logger.info(f"Connecting to source SQLite: {sqlite_db_path}")
    source_engine = create_engine(f"sqlite:///{sqlite_db_path}")
    SourceSession = sessionmaker(bind=source_engine)

    logger.info(f"Connecting to target PostgreSQL: {pg_url}")
    target_engine = create_engine(pg_url, pool_pre_ping=True)
    TargetSession = sessionmaker(bind=target_engine)

    # 1. Create all tables in target Postgres schema if not exists
    logger.info("Initializing target PostgreSQL schema...")
    Base.metadata.create_all(bind=target_engine)

    src_session = SourceSession()
    tgt_session = TargetSession()

    try:
        total_migrated = 0
        for model in ORDERED_MODELS:
            table_name = model.__tablename__
            records = src_session.query(model).all()
            count = len(records)
            logger.info(f"Transferring table '{table_name}': {count} records found.")

            for r in records:
                # Convert row attributes to dictionary, discarding SQLAlchemy internal state
                data = {c.name: getattr(r, c.name) for c in model.__table__.columns}
                
                # Check if record already exists to prevent duplicate key violations
                pk = model.__table__.primary_key.columns.keys()[0]
                existing = tgt_session.query(model).filter(getattr(model, pk) == data[pk]).first()
                if not existing:
                    new_obj = model(**data)
                    tgt_session.add(new_obj)
                    total_migrated += 1

            tgt_session.commit()
            logger.info(f"Committed table '{table_name}'.")

        logger.info(f"Migration successfully finished! Total records transferred: {total_migrated}")
        return True

    except Exception as e:
        tgt_session.rollback()
        logger.error(f"Migration error occurred: {e}", exc_info=True)
        return False
    finally:
        src_session.close()
        tgt_session.close()


if __name__ == "__main__":
    src = os.environ.get("SQLITE_PATH", str(BACKEND_DIR / "neuromind.db"))
    pg = os.environ.get("TARGET_PG_URL", "postgresql://neuromind_user:neuromind_secret@localhost:5432/neuromind_prod")
    logger.info(f"Run this utility with environment variables SQLITE_PATH and TARGET_PG_URL to execute live transfer.")
