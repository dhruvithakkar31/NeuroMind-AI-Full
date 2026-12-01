from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: Optional[str] = None
    role: Optional[str] = "patient"
    qualification: Optional[str] = None
    institution: Optional[str] = None
    experience_years: Optional[int] = 0

class UserOut(BaseModel):
    id: int
    email: str
    full_name: Optional[str] = None
    role: str
    is_active: bool
    status: Optional[str] = "active"
    qualification: Optional[str] = None
    institution: Optional[str] = None
    experience_years: Optional[int] = 0
    rejection_reason: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    class Config: from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RecordingOut(BaseModel):
    id: int
    filename: str
    modality: Optional[str] = None
    n_channels: Optional[int] = None
    sample_rate: Optional[float] = None
    duration_sec: Optional[float] = None
    channel_names: List[str] = []
    channel_types: List[str] = []
    annotations_count: int = 0
    file_size_mb: float = 0.0
    class Config: from_attributes = True

# ============================================================================
# Command Center Schemas — 6 cards
# ============================================================================

# -------- Card 1: Participant Intelligence --------
class ParticipantIntelligence(BaseModel):
    total: int
    active_studies: int
    enrollment_status: Dict[str, int]
    consent_status: Dict[str, int]
    research_groups: Dict[str, int]
    recent_registrations: List[Dict[str, Any]]
    participants: List[Dict[str, Any]]

# -------- Card 2: EEG Session Analytics --------
class SessionAnalytics(BaseModel):
    total_recordings: int
    processed_sessions: int
    pending_sessions: int
    modalities: Dict[str, int]
    duration_stats: Dict[str, float]
    sampling_frequencies: Dict[str, int]
    channel_counts: Dict[str, int]
    session_history: List[Dict[str, Any]]
    activity_chart: List[Dict[str, Any]]

# -------- Card 3: Experiment & Model Tracking --------
class ExperimentTracking(BaseModel):
    total_experiments: int
    completed: int
    failed: int
    running: int
    queued: int
    model_versions: List[Dict[str, Any]]
    algorithms: Dict[str, int]
    dataset_references: List[Dict[str, Any]]
    execution_parameters: List[Dict[str, Any]]
    evaluation_metrics: List[Dict[str, Any]]
    experiment_history: List[Dict[str, Any]]

# -------- Card 4: Data Quality & Integrity --------
class DataQuality(BaseModel):
    recordings_inspected: int
    quality_checks_performed: int
    flagged_recordings: int
    missing_channel_warnings: int
    artifacts_total: int
    invalid_values_total: int
    qc_history: List[Dict[str, Any]]
    status_breakdown: Dict[str, int]

# -------- Card 5: Research Study Overview --------
class StudyOverview(BaseModel):
    title: str
    protocol: str
    status: str
    enrollment_current: int
    enrollment_target: int
    inclusion_criteria: List[str]
    exclusion_criteria: List[str]
    session_schedule: Dict[str, Any]
    progress_pct: float
    linked_experiments: List[Dict[str, Any]]

# -------- Card 6: Recent Research Activity --------
class RecentActivity(BaseModel):
    timeline: List[Dict[str, Any]]
    total_events: int

# -------- Aggregated (all 6 cards in one call) --------
class CommandCenterSummary(BaseModel):
    participants: ParticipantIntelligence
    sessions: SessionAnalytics
    experiments: ExperimentTracking
    quality: DataQuality
    study: Optional[StudyOverview]
    activity: RecentActivity

class GoogleLoginRequest(BaseModel):
    credential: Optional[str] = None
    email: Optional[str] = None
    name: Optional[str] = None
    role: Optional[str] = "patient"
    picture: Optional[str] = None
