"""Audit log service — REST API + the `log_event` writer helper.

Other modules (routers, services) call:
    from ..audit_service import log_event
to record mutations on the `audit_logs` table.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from typing import Optional
from datetime import datetime

from app.database import SessionLocal
from app.models import AuditLog, Experiment, User

router = APIRouter(prefix="/api/audit-logs", tags=["audit"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============================================================================
# WRITER — used by other routers/services to record mutations
# ============================================================================

def log_event(
    db,
    action=None,
    entity_type=None,
    entity_id=None,
    actor_id=None,
    *,
    entity_name=None,
    actor_email=None,
    experiment_id=None,
    severity="INFO",
    summary="",
    changes=None,
    metadata_json=None,
    ip_address=None,
    user_agent=None,
):
    """Persist an audit log entry.

    Supports the positional calling convention used in existing code:
        log_event(db, "AUTH_LOGIN", "user", user.id, user.id)

    All extended fields (entity_name, metadata_json, etc.) are keyword-only.
    """
    from app.models import AuditLog

    log = AuditLog(
        actor_id=actor_id,
        actor_email=actor_email,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        entity_name=entity_name,
        experiment_id=experiment_id,
        severity=severity,
        summary=summary,
        changes=changes or {},
        metadata_json=metadata_json or {},
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


# ============================================================================
# READER — REST API for the Audit Logs UI
# ============================================================================

@router.get("")
def list_audit_logs(
    entity_type: Optional[str] = Query(None),
    experiment_id: Optional[int] = Query(None),
    severity: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """Return audit logs joined with experiment + user data."""
    q = db.query(AuditLog)

    if entity_type:
        q = q.filter(AuditLog.entity_type == entity_type)
    if experiment_id:
        q = q.filter(
            or_(
                AuditLog.experiment_id == experiment_id,
                (AuditLog.entity_type == "experiment") & (AuditLog.entity_id == experiment_id),
            )
        )
    if severity:
        q = q.filter(AuditLog.severity == severity)

    total = q.count()
    rows = q.order_by(desc(AuditLog.created_at)).offset(offset).limit(limit).all()

    # Pre-fetch experiments to avoid N+1 queries
    exp_ids = {r.entity_id for r in rows if r.entity_type == "experiment" and r.entity_id}
    exps = (
        {e.id: e for e in db.query(Experiment).filter(Experiment.id.in_(exp_ids)).all()}
        if exp_ids else {}
    )

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": [
            {
                "id": r.id,
                "actor_id": r.actor_id,
                "actor_email": r.actor_email,
                "action": r.action,
                "entity_type": r.entity_type,
                "entity_id": r.entity_id,
                "entity_name": (
                    (r.entity_name or exps[r.entity_id].name)
                    if (r.entity_type == "experiment" and r.entity_id in exps)
                    else r.entity_name
                ),
                "experiment_id": r.experiment_id,
                "experiment_name": (
                    exps[r.experiment_id].name
                    if (r.experiment_id and r.experiment_id in exps)
                    else None
                ),
                "severity": r.severity,
                "summary": r.summary,
                "changes": r.changes,
                "metadata_json": r.metadata_json,
                "ip_address": r.ip_address,
                "user_agent": r.user_agent,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
    }


@router.get("/{log_id}")
def get_audit_log(log_id: int, db: Session = Depends(get_db)):
    """Detail view for a single audit log entry."""
    r = db.query(AuditLog).filter(AuditLog.id == log_id).first()
    if not r:
        return {"error": "not found"}

    experiment = None
    if r.experiment_id:
        e = db.query(Experiment).filter(Experiment.id == r.experiment_id).first()
        if e:
            experiment = {"id": e.id, "name": e.name, "status": e.status}

    return {
        "id": r.id,
        "actor_id": r.actor_id,
        "actor_email": r.actor_email,
        "action": r.action,
        "entity_type": r.entity_type,
        "entity_id": r.entity_id,
        "entity_name": r.entity_name,
        "experiment": experiment,
        "severity": r.severity,
        "summary": r.summary,
        "changes": r.changes,
        "metadata_json": r.metadata_json,
        "ip_address": r.ip_address,
        "user_agent": r.user_agent,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }