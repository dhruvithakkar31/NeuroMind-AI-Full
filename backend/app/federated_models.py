from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, JSON
from .database import Base

class FederatedNode(Base):
    __tablename__ = "fl_nodes"
    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(String(64), unique=True, index=True)
    node_name = Column(String(255), nullable=False)
    node_type = Column(String(32), default="local")
    modality = Column(String(32), default="EEG")
    status = Column(String(32), default="REGISTERED")
    local_samples = Column(Integer, default=0)
    model_version = Column(String(32), default="v0")
    current_round = Column(Integer, default=0)
    last_heartbeat = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class FederatedRound(Base):
    __tablename__ = "fl_rounds"
    id = Column(Integer, primary_key=True, index=True)
    round_number = Column(Integer, nullable=False)
    status = Column(String(32), default="CREATED")
    participating_nodes = Column(Integer, default=0)
    successful_nodes = Column(Integer, default=0)
    failed_nodes = Column(Integer, default=0)
    total_samples = Column(Integer, default=0)
    aggregation_method = Column(String(32), default="FedAvg")
    global_model_version = Column(String(32), nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_sec = Column(Float, nullable=True)
    node_results = Column(JSON, default=list)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))