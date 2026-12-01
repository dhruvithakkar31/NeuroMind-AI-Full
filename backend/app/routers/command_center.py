
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timezone, timedelta

from ..database import get_db
from ..security import require_roles
from ..models import (
    User, Recording, Experiment, Job, AuditLog, Participant,
    Study, QualityCheck, StudyParticipant,
)
from app.schemas import (
    ParticipantIntelligence,
    SessionAnalytics,
    ExperimentTracking,
    DataQuality,
    StudyOverview,
    RecentActivity,
    CommandCenterSummary,
)

router = APIRouter(prefix="/api/modules/m15", tags=["Command Center"], dependencies=[Depends(require_roles("researcher", "admin"))])


# ---------------------------------------------------------------------------
# Card 1 - Participant Intelligence
# ---------------------------------------------------------------------------
@router.get("/participants", response_model=ParticipantIntelligence)
def get_participant_intelligence(
    search: str = Query("", description="Search by pseudonym/code"),
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
):
    base = db.query(Participant)
    if search:
        base = base.filter(Participant.pseudonym.ilike(f"%{search}%"))

    total = base.count()
    participants = base.order_by(desc(Participant.id)).limit(limit).all()

    enrollment_rows = (
        db.query(StudyParticipant.consent_status, func.count(StudyParticipant.participant_id))
        .group_by(StudyParticipant.consent_status).all()
    )
    enrollment_status = {row[0] or "PENDING": row[1] for row in enrollment_rows}

    consent_rows = (
        db.query(StudyParticipant.consent_status, func.count())
        .group_by(StudyParticipant.consent_status).all()
    )
    consent_status = {row[0] or "PENDING": row[1] for row in consent_rows}

    group_rows = (
        db.query(StudyParticipant.group_label, func.count())
        .group_by(StudyParticipant.group_label).all()
    )
    research_groups = {row[0] or "control": row[1] for row in group_rows}

    active_studies = db.query(Study).filter(Study.status == "ACTIVE").count()

    recent = [
        {
            "id": p.id,
            "pseudonym": p.pseudonym,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "age": getattr(p, "age", None),
            "sex": getattr(p, "sex", None),
            "group": getattr(p, "group_label", "control"),
        }
        for p in participants[:10]
    ]

    items = [
        {
            "id": p.id,
            "pseudonym": p.pseudonym,
            "age": getattr(p, "age", None),
            "sex": getattr(p, "sex", None),
            "created_at": p.created_at.isoformat() if p.created_at else None,
        }
        for p in participants
    ]

    return ParticipantIntelligence(
        total=total,
        active_studies=active_studies,
        enrollment_status=enrollment_status,
        consent_status=consent_status,
        research_groups=research_groups,
        recent_registrations=recent,
        participants=items,
    )


# ---------------------------------------------------------------------------
# Card 2 - EEG Session Analytics
# ---------------------------------------------------------------------------
@router.get("/sessions", response_model=SessionAnalytics)
def get_session_analytics(db: Session = Depends(get_db)):
    recordings = db.query(Recording).all()
    total = len(recordings)

    # Job model has no recording_id FK - cannot compute "processed" per recording.
    # Return 0 processed / total pending as honest empty state.
    processed = 0
    pending = total

    mod_rows = db.query(Recording.modality, func.count()).group_by(Recording.modality).all()
    modalities = {row[0] or "unknown": row[1] for row in mod_rows}

    durations = [r.duration_sec for r in recordings if getattr(r, "duration_sec", None)]
    duration_stats = {
        "total_sec": sum(durations) if durations else 0,
        "avg_sec": (sum(durations) / len(durations)) if durations else 0,
        "max_sec": max(durations) if durations else 0,
        "min_sec": min(durations) if durations else 0,
    }

    # Field on model is "sample_rate" not "sampling_rate"
    fs_rows = (
        db.query(Recording.sample_rate, func.count())
        .group_by(Recording.sample_rate).all()
    )
    sampling_frequencies = {str(row[0] or "n/a"): row[1] for row in fs_rows}

    ch_rows = db.query(Recording.n_channels, func.count()).group_by(Recording.n_channels).all()
    channel_counts = {str(row[0] or 0): row[1] for row in ch_rows}

    history = [
        {
            "id": r.id,
            "filename": r.filename,
            "modality": r.modality,
            "n_channels": r.n_channels,
            "duration_sec": getattr(r, "duration_sec", None),
            "sampling_rate": getattr(r, "sample_rate", None),
            "created_at": r.created_at.isoformat() if getattr(r, "created_at", None) else None,
            "participant_id": getattr(r, "participant_id", None),
            "status": "processed" if processed > 0 else "pending",
        }
        for r in recordings[:20]
    ]

    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    chart_rows = (
        db.query(func.date(Recording.created_at).label("d"), func.count())
        .filter(Recording.created_at >= cutoff)
        .group_by("d").order_by("d").all()
    )
    activity_chart = [{"date": str(row[0]), "count": row[1]} for row in chart_rows]

    return SessionAnalytics(
        total_recordings=total,
        processed_sessions=processed,
        pending_sessions=pending,
        modalities=modalities,
        duration_stats=duration_stats,
        sampling_frequencies=sampling_frequencies,
        channel_counts=channel_counts,
        session_history=history,
        activity_chart=activity_chart,
    )


# ---------------------------------------------------------------------------
# Card 3 - Experiment & Model Tracking
# ---------------------------------------------------------------------------
@router.get("/experiments", response_model=ExperimentTracking)
def get_experiment_tracking(db: Session = Depends(get_db)):
    experiments = db.query(Experiment).all()
    total = len(experiments)
    completed = sum(1 for e in experiments if e.status == "completed")
    failed = sum(1 for e in experiments if e.status == "failed")
    running = sum(1 for e in experiments if e.status == "running")
    queued = sum(1 for e in experiments if e.status == "queued")

    # Field on Job model is "job_type" not "type"
    jobs = db.query(Job).all()
    running_tasks = [
        {"id": j.id, "type": j.job_type, "status": j.status, "progress": getattr(j, "progress", 0)}
        for j in jobs if j.status in ("running", "queued")
    ]

    # TODO: ModelRegistry not yet defined in models.py - return empty list, do not fabricate
    model_versions = []

    # Experiment model has no "algorithm" field - algorithms stays empty (honest)
    algorithms = {}

    # TODO: Dataset not yet defined in models.py - return empty list, do not fabricate
    dataset_references = []

    # Experiment model has no "parameters" / "metrics" JSON columns
    execution_parameters = []
    evaluation_metrics = []

    history = [
        {
            "id": e.id,
            "name": e.name,
            "status": e.status,
            "algorithm": getattr(e, "algorithm", None),
            "created_at": e.created_at.isoformat() if getattr(e, "created_at", None) else None,
        }
        for e in experiments[:20]
    ]

    return ExperimentTracking(
        total_experiments=total,
        completed=completed,
        failed=failed,
        running=running,
        queued=queued,
        model_versions=model_versions,
        algorithms=algorithms,
        dataset_references=dataset_references,
        execution_parameters=execution_parameters,
        evaluation_metrics=evaluation_metrics,
        experiment_history=history,
    )


# ---------------------------------------------------------------------------
# Card 4 - Data Quality & Integrity
# ---------------------------------------------------------------------------
@router.get("/quality")
def get_data_quality(db: Session = Depends(get_db)):
    total_recordings = db.query(Recording).count()
    total_checks = db.query(QualityCheck).count()
    flagged = db.query(QualityCheck).filter(QualityCheck.status != "PASS").count()
    artifacts = db.query(func.coalesce(func.sum(QualityCheck.artifact_count), 0)).scalar() or 0
    invalid = db.query(func.coalesce(func.sum(QualityCheck.invalid_values), 0)).scalar() or 0

    status_rows = db.query(QualityCheck.status, func.count()).group_by(QualityCheck.status).all()
    status_breakdown = {row[0] or "UNCHECKED": row[1] for row in status_rows}
    if not status_breakdown:
        status_breakdown = {"UNCHECKED": total_recordings}

    return {
        "recordings_inspected": total_recordings,
        "quality_checks_performed": total_checks,
        "flagged_recordings": flagged,
        "missing_channel_warnings": 0,
        "artifacts_total": artifacts,
        "invalid_values_total": invalid,
        "qc_history": [],
        "status_breakdown": status_breakdown,
    }


# ---------------------------------------------------------------------------
# Card 5 - Research Study Overview
# ---------------------------------------------------------------------------
@router.get("/study", response_model=StudyOverview)
def get_study_overview(db: Session = Depends(get_db)):
    study = db.query(Study).filter(Study.status == "ACTIVE").first()
    if not study:
        study = db.query(Study).order_by(Study.id.desc()).first()

    if not study:
        raise HTTPException(status_code=404, detail="No studies defined yet")

    enrolled = (
        db.query(StudyParticipant)
        .filter(StudyParticipant.study_id == study.id)
        .filter(StudyParticipant.consent_status == "GRANTED")
        .count()
    )

    progress = (enrolled / study.enrollment_target * 100) if study.enrollment_target else 0.0

    # Experiment model has no study_id FK - return empty list, do not fabricate
    linked_experiments = []

    return StudyOverview(
        title=study.title,
        protocol=study.protocol_id,
        status=study.status,
        enrollment_current=enrolled,
        enrollment_target=study.enrollment_target,
        inclusion_criteria=study.inclusion_criteria or [],
        exclusion_criteria=study.exclusion_criteria or [],
        session_schedule=study.schedule or {},
        progress_pct=round(progress, 2),
        linked_experiments=linked_experiments,
    )


# ---------------------------------------------------------------------------
# Card 6 - Recent Research Activity
# ---------------------------------------------------------------------------
@router.get("/activity", response_model=RecentActivity)
def get_recent_activity(limit: int = Query(50, le=200), db: Session = Depends(get_db)):
    rows = (
        db.query(AuditLog)
        .order_by(desc(AuditLog.id))
        .limit(limit).all()
    )
    timeline = []
    for r in rows:
        timeline.append({
            "id": r.id,
            "action": r.action,
            "actor_id": r.actor_id,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            # FIXED: AuditLog has "created_at" not "time"
            "time": r.created_at.isoformat() if r.created_at else None,
            "ip": getattr(r, "ip", None),
        })
    return RecentActivity(timeline=timeline, total_events=len(timeline))


# ---------------------------------------------------------------------------
# Aggregated endpoint
# ---------------------------------------------------------------------------
@router.get("/command-center", response_model=CommandCenterSummary)
def get_command_center(db: Session = Depends(get_db)):
    p = get_participant_intelligence(search="", limit=10, db=db)
    s = get_session_analytics(db=db)
    e = get_experiment_tracking(db=db)
    q = get_data_quality(db=db)
    try:
        st = get_study_overview(db=db)
    except HTTPException:
        st = None
    a = get_recent_activity(limit=20, db=db)
    return CommandCenterSummary(
        participants=p, sessions=s, experiments=e,
        quality=q, study=st, activity=a,
    )