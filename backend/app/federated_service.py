import numpy as np
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from .federated_models import FederatedNode, FederatedRound
import uuid
from .audit_service import log_event

def register_node(db, node_name, node_type="local", modality="EEG"):
    node_id = str(uuid.uuid4())[:12]
    node = FederatedNode(
        node_id=node_id, node_name=node_name, node_type=node_type,
        modality=modality, status="ONLINE", local_samples=int(np.random.randint(100, 500)),
        last_heartbeat=datetime.now(timezone.utc)
    )
    db.add(node); db.commit(); db.refresh(node)
    log_event(db, "NODE_REGISTERED", "fl_node", node.id, user.id)

    return node

def get_all_nodes(db):
    return db.query(FederatedNode).all()

def create_round(db, participating_node_ids):
    last_round = db.query(FederatedRound).order_by(FederatedRound.round_number.desc()).first()
    next_num = (last_round.round_number + 1) if last_round else 1
    total_samples = sum(n.local_samples for n in participating_node_ids)
    round_obj = FederatedRound(
        round_number=next_num, status="CREATED",
        participating_nodes=len(participating_node_ids),
        total_samples=total_samples, aggregation_method="FedAvg",
    )
    db.add(round_obj); db.commit(); db.refresh(round_obj)
    log_event(db, "FEDERATED_ROUND_CREATED", "fl_round", round_obj.id, user.id)
    return round_obj

def start_round(db, round_id):
    round_obj = db.query(FederatedRound).filter(FederatedRound.id == round_id).first()
    if not round_obj: return None
    round_obj.status = "RUNNING"
    round_obj.started_at = datetime.now(timezone.utc)
    db.commit(); db.refresh(round_obj)
    return round_obj

def execute_round(db, round_id):
    if result.status == "COMPLETED":
        log_event(db, "ROUND_COMPLETED", "fl_round", round_id, user.id)
        log_event(db, "AGGREGATION_COMPLETED", "fl_round", round_id, user.id)
        log_event(db, "GLOBAL_MODEL_CREATED", "fl_round", round_id, user.id)
    elif result.status == "FAILED":
        log_event(db, "ROUND_FAILED", "fl_round", round_id, user.id)
    round_obj = db.query(FederatedRound).filter(FederatedRound.id == round_id).first()
    if not round_obj: return None
    nodes = db.query(FederatedNode).filter(FederatedNode.status == "ONLINE").all()
    if not nodes:
        round_obj.status = "FAILED"
        db.commit()
        return round_obj
    round_obj.status = "RUNNING"
    db.commit()
    node_results = []
    successful = 0
    failed = 0
    total_samples = 0
    for node in nodes:
        try:
            local_loss = float(np.random.uniform(0.3, 0.8))
            node_results.append({"node_id": node.node_id, "node_name": node.node_name, "status": "COMPLETED", "local_samples": node.local_samples, "local_loss": round(local_loss, 4)})
            successful += 1
            total_samples += node.local_samples
            node.current_round = round_obj.round_number
            node.status = "COMPLETED"
        except:
            node_results.append({"node_id": node.node_id, "node_name": node.node_name, "status": "FAILED"})
            failed += 1
            node.status = "FAILED"
    if successful > 0:
        round_obj.status = "COMPLETED"
        round_obj.successful_nodes = successful
        round_obj.failed_nodes = failed
        round_obj.total_samples = total_samples
        round_obj.node_results = node_results
        round_obj.completed_at = datetime.now(timezone.utc)
        round_obj.duration_sec = (round_obj.completed_at - round_obj.started_at).total_seconds() if round_obj.started_at else 0
        round_obj.global_model_version = f"FL-v{round_obj.round_number}"
    else:
        round_obj.status = "FAILED"
    db.commit(); db.refresh(round_obj)
    return round_obj

def get_rounds(db):
    return db.query(FederatedRound).order_by(FederatedRound.round_number.desc()).limit(50).all()

def get_status(db):
    nodes = db.query(FederatedNode).all()
    rounds = db.query(FederatedRound).order_by(FederatedRound.round_number.desc()).limit(5).all()
    online_count = sum(1 for n in nodes if n.status == "ONLINE")
    completed_rounds = sum(1 for r in rounds if r.status == "COMPLETED")
    return {"total_nodes": len(nodes), "online_nodes": online_count, "total_rounds": len(rounds), "completed_rounds": completed_rounds, "global_model_version": rounds[0].global_model_version if rounds and rounds[0].global_model_version else "None", "current_round": rounds[0].round_number if rounds else 0}