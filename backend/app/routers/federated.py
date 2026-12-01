from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, AuditLog, Job
from ..security import get_current_user, require_roles
from ..audit_service import log_event
from ..federated_service import (
    get_all_nodes, create_round,
    start_round, execute_round, get_rounds, get_status
)

router = APIRouter(prefix="/api/federated", tags=["Federated Learning"], dependencies=[Depends(require_roles("researcher", "admin"))])


class NodeRegister(BaseModel):
    node_name: str
    node_type: str = "local"
    modality: str = "EEG"


@router.get("/status")
def status(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return get_status(db)


@router.get("/nodes")
def list_nodes(db: Session = Depends(get_db), user=Depends(get_current_user)):
    nodes = get_all_nodes(db)
    return {"nodes": [{
        "node_id": n.node_id, "node_name": n.node_name, "node_type": n.node_type,
        "modality": n.modality, "status": n.status, "local_samples": n.local_samples,
        "model_version": n.model_version, "current_round": n.current_round,
        "last_heartbeat": str(n.last_heartbeat) if n.last_heartbeat else None,
        "created_at": str(n.created_at)
    } for n in nodes]}


@router.post("/nodes/register")
def register_new_node(payload: NodeRegister, db: Session = Depends(get_db), user=Depends(get_current_user)):
    """Register a new federated node."""
    from ..federated_models import FederatedNode
    import uuid

    existing = db.query(FederatedNode).filter(FederatedNode.node_name == payload.node_name).first()
    if existing:
        raise HTTPException(400, f"Node '{payload.node_name}' already exists")

    node = FederatedNode(
        node_id=str(uuid.uuid4())[:8],
        node_name=payload.node_name,
        node_type=payload.node_type,
        modality=payload.modality,
        status="ONLINE",
        local_samples=0,
        model_version="v0",
        current_round=0,
    )
    db.add(node)
    db.commit()
    db.refresh(node)

    log_event(db, "NODE_REGISTERED", "fl_node", node.id, user.id,
        entity_name=node.node_name,
        summary=f"Federated node '{node.node_name}' registered ({payload.modality})",
        metadata_json={"node_id": node.node_id, "node_type": payload.node_type, "modality": payload.modality})

    return {
        "node_id": node.node_id, "node_name": node.node_name,
        "node_type": node.node_type, "modality": node.modality,
        "status": node.status, "created_at": str(node.created_at)
    }


@router.post("/nodes/{node_id}/heartbeat")
def heartbeat(node_id: str, db: Session = Depends(get_db), user=Depends(get_current_user)):
    from ..federated_models import FederatedNode
    from datetime import datetime, timezone
    node = db.query(FederatedNode).filter(FederatedNode.node_id == node_id).first()
    if not node:
        raise HTTPException(404, "Node not found")
    node.last_heartbeat = datetime.now(timezone.utc)
    if node.status == "OFFLINE":
        node.status = "ONLINE"
    db.commit()
    return {"status": "ok", "node_id": node_id}


@router.delete("/nodes/{node_id}")
def remove_node(node_id: str, db: Session = Depends(get_db), user=Depends(get_current_user)):
    from ..federated_models import FederatedNode
    node = db.query(FederatedNode).filter(FederatedNode.node_id == node_id).first()
    if not node:
        raise HTTPException(404, "Node not found")

    node_name = node.node_name
    node_id_int = node.id

    log_event(db, "NODE_REMOVED", "fl_node", node_id_int, user.id,
        entity_name=node_name,
        summary=f"Federated node '{node_name}' removed")

    db.delete(node)
    db.commit()
    return {"status": "removed", "node_name": node_name}


@router.get("/rounds")
def list_rounds(db: Session = Depends(get_db), user=Depends(get_current_user)):
    rounds = get_rounds(db)
    return {"rounds": [{
        "id": r.id, "round_number": r.round_number, "status": r.status,
        "participating_nodes": r.participating_nodes, "successful_nodes": r.successful_nodes,
        "failed_nodes": r.failed_nodes, "total_samples": r.total_samples,
        "aggregation_method": r.aggregation_method,
        "global_model_version": r.global_model_version,
        "duration_sec": r.duration_sec, "node_results": r.node_results,
        "started_at": str(r.started_at) if r.started_at else None,
        "completed_at": str(r.completed_at) if r.completed_at else None,
    } for r in rounds]}


@router.post("/rounds")
def create_new_round(db: Session = Depends(get_db), user=Depends(get_current_user)):
    from ..federated_models import FederatedNode, FederatedRound
    nodes = db.query(FederatedNode).filter(FederatedNode.status == "ONLINE").all()
    if not nodes:
        raise HTTPException(400, "No online nodes available")

    # Try federated_service first, fallback to direct creation
    try:
        round_obj = create_round(db, nodes)
    except Exception:
        # Fallback: create round directly
        existing_count = db.query(FederatedRound).count()
        round_obj = FederatedRound(
            round_number=existing_count + 1,
            status="CREATED",
            participating_nodes=len(nodes),
            successful_nodes=0,
            failed_nodes=0,
            total_samples=sum(n.local_samples or 0 for n in nodes),
            aggregation_method="FedAvg",
            global_model_version=None,
            duration_sec=None,
            node_results={},
        )
        db.add(round_obj)
        db.commit()
        db.refresh(round_obj)

    log_event(db, "ROUND_CREATED", "fl_round", round_obj.id, user.id,
        entity_name=f"Round {round_obj.round_number}",
        summary=f"Federated round {round_obj.round_number} created with {len(nodes)} nodes",
        metadata_json={"round_number": round_obj.round_number, "participating_nodes": len(nodes)})

    return {"id": round_obj.id, "round_number": round_obj.round_number, "status": round_obj.status}

@router.post("/rounds/{round_id}/start")
def start_training_round(round_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    round_obj = start_round(db, round_id)
    if not round_obj:
        raise HTTPException(404, "Round not found")

    log_event(db, "ROUND_STARTED", "fl_round", round_id, user.id,
        entity_name=f"Round {round_obj.round_number}",
        summary=f"Federated round {round_obj.round_number} started")

    job = Job(
        job_type="federated_training",
        status="running",
        owner_id=user.id,
        message="Federated round"
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    log_event(db, "JOB_CREATED", "job", job.id, user.id,
        summary=f"Federated training job {job.id} started for round {round_id}")

    result = execute_round(db, round_id)

    if result.status == "COMPLETED":
        log_event(db, "ROUND_COMPLETED", "fl_round", round_id, user.id,
            entity_name=f"Round {result.round_number}",
            summary=f"Round {result.round_number} completed. Nodes: {result.successful_nodes}/{result.participating_nodes}",
            metadata_json={"successful_nodes": result.successful_nodes, "total_samples": result.total_samples})

        log_event(db, "AGGREGATION_COMPLETED", "fl_round", round_id, user.id,
            summary=f"Aggregation completed for round {result.round_number}")

        log_event(db, "GLOBAL_MODEL_CREATED", "fl_round", round_id, user.id,
            entity_name=f"Model {result.global_model_version}",
            summary=f"Global model {result.global_model_version} created",
            metadata_json={"model_version": result.global_model_version, "samples": result.total_samples})

        job.status = "completed"
        job.progress = 100.0
        db.commit()
        log_event(db, "JOB_COMPLETED", "job", job.id, user.id,
            summary=f"Federated training job {job.id} completed")
    elif result.status == "FAILED":
        log_event(db, "ROUND_FAILED", "fl_round", round_id, user.id,
            summary=f"Round failed", severity="ERROR")
        job.status = "failed"
        db.commit()
        log_event(db, "JOB_FAILED", "job", job.id, user.id,
            summary=f"Federated training job {job.id} failed", severity="ERROR")

    return {
        "id": result.id, "round_number": result.round_number,
        "status": result.status, "successful_nodes": result.successful_nodes,
        "failed_nodes": result.failed_nodes, "total_samples": result.total_samples,
        "global_model_version": result.global_model_version,
        "duration_sec": result.duration_sec,
        "node_results": result.node_results,
    }


@router.post("/rounds/{round_id}/cancel")
def cancel_round(round_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    from ..federated_models import FederatedRound
    round_obj = db.query(FederatedRound).filter(FederatedRound.id == round_id).first()
    if not round_obj:
        raise HTTPException(404, "Round not found")
    round_obj.status = "CANCELLED"
    db.commit()

    log_event(db, "ROUND_CANCELLED", "fl_round", round_id, user.id,
        entity_name=f"Round {round_obj.round_number}",
        summary=f"Round {round_obj.round_number} cancelled")

    return {"status": "cancelled"}


@router.get("/models")
def list_models(db: Session = Depends(get_db), user=Depends(get_current_user)):
    from ..federated_models import FederatedRound
    completed = db.query(FederatedRound).filter(FederatedRound.status == "COMPLETED").all()
    return {"models": [{
        "version": r.global_model_version, "round": r.round_number,
        "aggregation": r.aggregation_method, "nodes": r.successful_nodes,
        "samples": r.total_samples, "created_at": str(r.completed_at)
    } for r in completed]}