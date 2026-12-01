"""All SQLAlchemy ORM models for NeuroMind AI backend."""

from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Boolean,
    Text,
    JSON,
    ForeignKey,
    Enum as SQLEnum,
)
import enum

from .database import Base


class RoleEnum(str, enum.Enum):
    ADMIN = "admin"
    RESEARCHER = "researcher"
    VIEWER = "viewer"
    DOCTOR = "doctor"
    PATIENT = "patient"


class UserStatusEnum(str, enum.Enum):
    ACTIVE = "active"
    PENDING = "pending"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SQLEnum(RoleEnum), default=RoleEnum.PATIENT)
    is_active = Column(Boolean, default=True)
    status = Column(String(32), default="active")
    qualification = Column(String(255), nullable=True)
    institution = Column(String(255), nullable=True)
    experience_years = Column(Integer, default=0)
    rejection_reason = Column(Text, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    approved_by_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(64), default="system")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    metadata_json = Column(Text, nullable=True)


class PlatformSetting(Base):
    __tablename__ = "platform_settings"
    key = Column(String(128), primary_key=True)
    value = Column(Text, nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_by_id = Column(Integer, nullable=True)


class Recording(Base):
    __tablename__ = "recordings"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    storage_path = Column(String(512), nullable=False)
    file_size_mb = Column(Float, default=0.0)
    modality = Column(String(64), nullable=True)
    n_channels = Column(Integer, nullable=True)
    sample_rate = Column(Float, nullable=True)
    duration_sec = Column(Float, nullable=True)
    channel_names = Column(JSON, default=list)
    channel_types = Column(JSON, default=list)
    annotations_count = Column(Integer, default=0)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Dataset(Base):
    __tablename__ = "datasets"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, default="")
    modality = Column(String(64), nullable=True, index=True)
    n_recordings = Column(Integer, default=0)
    size_mb = Column(Float, default=0.0)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class Experiment(Base):
    __tablename__ = "experiments"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    status = Column(String(32), default="created")
    random_seed = Column(Integer, default=42)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    # New fields (Phase 1)
    description = Column(Text, default="")
    hypothesis = Column(Text, default="")
    experiment_type = Column(String(64), default="custom")
    dataset_ref = Column(String(255), nullable=True)
    model_ref = Column(String(255), nullable=True)
    training_params = Column(JSON, default=dict)
    evaluation_method = Column(String(128), default="")
    notes = Column(Text, default="")
    results_json = Column(JSON, default=dict)
    updated_at = Column(DateTime, nullable=True)


class Job(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, index=True)
    job_type = Column(String(64), nullable=False)
    status = Column(String(32), default="queued")
    progress = Column(Float, default=0.0)
    message = Column(Text, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, nullable=True)
    actor_email = Column(String(255), nullable=True)
    action = Column(String(64), nullable=False)
    entity_type = Column(String(64), nullable=False, index=True)
    entity_id = Column(Integer, nullable=True)
    entity_name = Column(String(255), nullable=True)
    experiment_id = Column(Integer, nullable=True, index=True)
    severity = Column(String(16), default="INFO")
    summary = Column(Text, default="")
    changes = Column(JSON, default=dict)
    metadata_json = Column(JSON, default=dict)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)


class Participant(Base):
    __tablename__ = "participants"
    id = Column(Integer, primary_key=True, index=True)
    pseudonym = Column(String(64), unique=True, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Study(Base):
    __tablename__ = "studies"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    protocol_id = Column(String(64), unique=True, default="PROTO-001")
    description = Column(Text, default="")
    status = Column(String(32), default="DRAFT", index=True)
    principal_investigator = Column(String(128), default="")
    enrollment_target = Column(Integer, default=0)
    inclusion_criteria = Column(JSON, default=list)
    exclusion_criteria = Column(JSON, default=list)
    schedule = Column(JSON, default=dict)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class QualityCheck(Base):
    __tablename__ = "quality_checks"
    id = Column(Integer, primary_key=True, index=True)
    recording_id = Column(Integer, ForeignKey("recordings.id"), nullable=False, index=True)
    status = Column(String(32), default="UNCHECKED", index=True)
    checked_at = Column(DateTime, nullable=True)
    missing_channels = Column(JSON, default=list)
    artifact_count = Column(Integer, default=0)
    invalid_values = Column(Integer, default=0)
    snr_db = Column(Float, nullable=True)
    impedance_ok = Column(Boolean, nullable=True)
    duration_sec = Column(Float, nullable=True)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class StudyParticipant(Base):
    __tablename__ = "study_participants"
    study_id = Column(Integer, ForeignKey("studies.id"), primary_key=True)
    participant_id = Column(Integer, ForeignKey("participants.id"), primary_key=True)
    group_label = Column(String(64), default="control")
    enrolled_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    consent_status = Column(String(32), default="PENDING")
    
    
    
class Citation(Base):
    """Scientific citation linked to experiments."""
    __tablename__ = "citations"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(512), nullable=False)
    authors = Column(Text, default="")
    year = Column(Integer, nullable=True)
    doi = Column(String(255), nullable=True)
    url = Column(String(512), nullable=True)
    journal = Column(String(255), nullable=True)
    abstract = Column(Text, default="")
    experiment_id = Column(Integer, ForeignKey("experiments.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, nullable=True)
    
    
# ─────────────────────────────────────────────────────────────────────────────
# CLINICAL MODELS  (Doctor ↔ Patient workspace)
# ─────────────────────────────────────────────────────────────────────────────

class ClinicalPatient(Base):
    """A patient record managed by a doctor inside the platform."""
    __tablename__ = "clinical_patients"
    id            = Column(Integer, primary_key=True, index=True)
    doctor_id     = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    # Basic demographics
    display_name  = Column(String(255), nullable=False)
    age           = Column(Integer, nullable=True)
    condition     = Column(Text, default="")
    risk_level    = Column(String(32), default="low")   # low / medium / high
    status        = Column(String(64), default="Stable")
    # Vitals (latest snapshot)
    heart_rate    = Column(String(32), nullable=True)
    seizure_risk  = Column(String(32), nullable=True)
    last_eeg      = Column(String(128), nullable=True)
    # Timestamps
    created_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                           onupdate=lambda: datetime.now(timezone.utc))


class ClinicalNote(Base):
    """Doctor clinical note linked to a patient record."""
    __tablename__ = "clinical_notes"
    id            = Column(Integer, primary_key=True, index=True)
    doctor_id     = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_id    = Column(Integer, ForeignKey("clinical_patients.id"), nullable=False, index=True)
    note_text     = Column(Text, default="")
    diagnosis     = Column(Text, default="")
    created_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)


class Prescription(Base):
    """Digital prescription created by a doctor for a clinical patient."""
    __tablename__ = "prescriptions"
    id            = Column(Integer, primary_key=True, index=True)
    doctor_id     = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_id    = Column(Integer, ForeignKey("clinical_patients.id"), nullable=False, index=True)
    # Optional link to a registered patient user
    patient_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    medication    = Column(String(255), nullable=False)
    dosage        = Column(String(128), nullable=False)
    frequency     = Column(String(255), default="")
    instructions  = Column(Text, default="")
    status        = Column(String(32), default="Active")   # Active / Completed / Cancelled
    created_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                           onupdate=lambda: datetime.now(timezone.utc))


class Appointment(Base):
    """Doctor–patient appointment record."""
    __tablename__ = "appointments"
    id            = Column(Integer, primary_key=True, index=True)
    doctor_id     = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_id    = Column(Integer, ForeignKey("clinical_patients.id"), nullable=False, index=True)
    scheduled_at  = Column(DateTime, nullable=True)
    status        = Column(String(32), default="Scheduled")  # Scheduled / Completed / Cancelled
    reason        = Column(Text, default="")
    notes         = Column(Text, default="")
    created_at    = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class ModelRegistry:
    """Central registry of all SQLAlchemy ORM models."""

    @staticmethod
    def all_models():
        return [
            User, Recording, Dataset, Experiment, Job, AuditLog,
            Participant, Study, QualityCheck, StudyParticipant,
            Citation,
            ClinicalPatient, ClinicalNote, Prescription, Appointment,
        ]

    @staticmethod
    def table_names():
        return [m.__tablename__ for m in ModelRegistry.all_models()]

    @staticmethod
    def get(tablename: str):
        for m in ModelRegistry.all_models():
            if m.__tablename__ == tablename:
                return m
        raise KeyError(f"No model with tablename={tablename!r}")

    @staticmethod
    def metadata():
        return Base.metadata


__all__ = [
    "RoleEnum", "User", "Recording", "Dataset", "Experiment", "Job",
    "AuditLog", "Participant", "Study", "QualityCheck", "StudyParticipant",
    "Citation",
    "ClinicalPatient", "ClinicalNote", "Prescription", "Appointment",
    "ModelRegistry",
]