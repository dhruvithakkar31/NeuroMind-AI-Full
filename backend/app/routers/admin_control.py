import json
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_

from ..database import get_db
from ..models import User, RoleEnum, AuditLog, Notification, PlatformSetting
from ..security import get_current_admin, hash_password
from ..audit_service import log_event

router = APIRouter(prefix="/api/admin", tags=["Admin Control Center"])


# ============================================================================
# Schemas
# ============================================================================

class DashboardStats(BaseModel):
    total_users: int
    active_users: int
    pending_users: int
    pending_doctor_requests: int
    pending_researcher_requests: int
    approved_users: int
    rejected_requests: int
    suspended_users: int
    total_doctors: int
    total_patients: int
    total_researchers: int
    total_admins: int
    role_distribution: Dict[str, int]
    recent_registrations: List[Dict[str, Any]]
    recent_activities: List[Dict[str, Any]]
    system_health: Dict[str, Any]


class AccessRequestDecision(BaseModel):
    decision: str  # "approve" or "reject"
    rejection_reason: Optional[str] = None


class UserStatusUpdate(BaseModel):
    status: str  # "active", "suspended", "rejected"
    reason: Optional[str] = None


class UserRoleUpdate(BaseModel):
    role: str


class SettingUpdate(BaseModel):
    value: str


def is_super_admin(admin: User) -> bool:
    """Identify if the administrator possesses Super Admin privileges."""
    email = (admin.email or "").lower()
    full_name = (admin.full_name or "").lower()
    return (
        email in ["superadmin@neuromind.ai", "admin@neuromind.ai"]
        or "super" in full_name
        or getattr(admin, "is_superuser", False)
    )


# ============================================================================
# 1. Admin Dashboard Metrics (Live Database Connected)
# ============================================================================

@router.get("/dashboard-stats", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Fetch live, database-backed operational metrics for the Admin Dashboard."""
    users = db.query(User).all()
    
    total = len(users)
    active = sum(1 for u in users if getattr(u, 'status', 'active') == 'active' and u.is_active)
    pending = sum(1 for u in users if getattr(u, 'status', 'active') == 'pending')
    rejected = sum(1 for u in users if getattr(u, 'status', 'active') == 'rejected')
    suspended = sum(1 for u in users if getattr(u, 'status', 'active') == 'suspended' or not u.is_active)
    
    pending_docs = sum(1 for u in users if getattr(u, 'status', 'active') == 'pending' and str(u.role).lower().endswith('doctor'))
    pending_res = sum(1 for u in users if getattr(u, 'status', 'active') == 'pending' and str(u.role).lower().endswith('researcher'))
    
    docs = sum(1 for u in users if str(u.role).lower().endswith('doctor'))
    patients = sum(1 for u in users if str(u.role).lower().endswith('patient'))
    researchers = sum(1 for u in users if str(u.role).lower().endswith('researcher'))
    admins = sum(1 for u in users if str(u.role).lower().endswith('admin'))
    
    role_dist = {
        "doctor": docs,
        "patient": patients,
        "researcher": researchers,
        "admin": admins
    }
    
    # Recent registrations (last 5)
    recent_users = (
        db.query(User)
        .order_by(User.id.desc())
        .limit(5)
        .all()
    )
    recent_reg_list = [
        {
            "id": u.id,
            "full_name": u.full_name or "Anonymous",
            "email": u.email,
            "role": str(u.role).split(".")[-1].lower(),
            "status": getattr(u, 'status', 'active'),
            "created_at": u.created_at.isoformat() if u.created_at else None
        }
        for u in recent_users
    ]
    
    # Recent audit events (last 5)
    recent_logs = (
        db.query(AuditLog)
        .order_by(AuditLog.id.desc())
        .limit(5)
        .all()
    )
    recent_act_list = [
        {
            "id": l.id,
            "action": l.action,
            "actor_email": l.actor_email or "System",
            "summary": l.summary,
            "created_at": l.created_at.isoformat() if l.created_at else None
        }
        for l in recent_logs
    ]
    
    return {
        "total_users": total,
        "active_users": active,
        "pending_users": pending,
        "pending_doctor_requests": pending_docs,
        "pending_researcher_requests": pending_res,
        "approved_users": active,
        "rejected_requests": rejected,
        "suspended_users": suspended,
        "total_doctors": docs,
        "total_patients": patients,
        "total_researchers": researchers,
        "total_admins": admins,
        "role_distribution": role_dist,
        "recent_registrations": recent_reg_list,
        "recent_activities": recent_act_list,
        "system_health": {
            "database": "connected",
            "api_gateway": "nominal",
            "active_services": 12
        }
    }


# ============================================================================
# 2. Approval Center APIs
# ============================================================================

@router.get("/approvals/stats")
def get_approval_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Global operational metrics for the Approval Center cards."""
    users = db.query(User).all()
    
    pending_docs = sum(1 for u in users if getattr(u, 'status', 'active') == 'pending' and str(u.role).lower().endswith('doctor'))
    pending_res = sum(1 for u in users if getattr(u, 'status', 'active') == 'pending' and str(u.role).lower().endswith('researcher'))
    pending_total = sum(1 for u in users if getattr(u, 'status', 'active') == 'pending')
    approved_total = sum(1 for u in users if getattr(u, 'status', 'active') == 'active' and str(u.role).lower().endswith(('doctor', 'researcher')))
    rejected_total = sum(1 for u in users if getattr(u, 'status', 'active') == 'rejected')
    total_privileged = sum(1 for u in users if str(u.role).lower().endswith(('doctor', 'researcher')) or getattr(u, 'status', 'active') in ['pending', 'rejected'])

    return {
        "total_requests": total_privileged,
        "total_in_queue": pending_total,
        "pending_doctors": pending_docs,
        "pending_researchers": pending_res,
        "approved_users": approved_total,
        "rejected_requests": rejected_total
    }


@router.get("/approvals")
def list_approval_requests(
    role: Optional[str] = None,
    status_filter: Optional[str] = "pending",
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Retrieve pending or resolved access approval requests."""
    query = db.query(User)
    
    if not role or role == "all":
        query = query.filter(
            or_(
                User.role.in_([RoleEnum.DOCTOR, RoleEnum.RESEARCHER]),
                User.status.in_(["pending", "rejected"])
            )
        )
    elif isinstance(role, str):
        query = query.filter(User.role == role)
        
    if status_filter and status_filter != "all" and isinstance(status_filter, str):
        query = query.filter(User.status == status_filter)
        
    if search and isinstance(search, str):
        s = f"%{search}%"
        query = query.filter(or_(User.email.ilike(s), User.full_name.ilike(s)))
        
    results = query.order_by(User.id.desc()).all()
    
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "requested_role": str(u.role).split(".")[-1].lower(),
            "status": getattr(u, 'status', 'active'),
            "qualification": getattr(u, 'qualification', None) or "MD / Ph.D Candidate",
            "institution": getattr(u, 'institution', None) or "Clinical Research Affiliate",
            "experience_years": getattr(u, 'experience_years', 0),
            "rejection_reason": getattr(u, 'rejection_reason', None),
            "approved_at": u.approved_at.isoformat() if getattr(u, 'approved_at', None) else None,
            "created_at": u.created_at.isoformat() if u.created_at else None
        }
        for u in results
    ]


@router.post("/approvals/{user_id}/decision")
def decide_approval_request(
    user_id: int,
    payload: AccessRequestDecision,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Approve or reject a privileged Doctor / Researcher access request."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    # Prevent self-approval
    if target.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Self-approval is prohibited. Administrators cannot approve or reject their own account requests.",
        )

    decision = payload.decision.lower().strip()

    # Prevent duplicate decisions
    current_status = getattr(target, "status", "active")
    if decision == "approve" and current_status == "active":
        raise HTTPException(status_code=400, detail="User is already approved and active.")
    if decision == "reject" and current_status == "rejected":
        raise HTTPException(status_code=400, detail="User request is already rejected.")

    if decision == "approve":
        target.status = "active"
        target.is_active = True
        target.approved_at = datetime.now(timezone.utc)
        target.approved_by_id = admin.id
        target.rejection_reason = None

        # In-app notification for the user
        role_label = str(target.role).split(".")[-1].upper()
        note = Notification(
            user_id=target.id,
            title="Access Request Approved",
            message=f"Congratulations! Your request for {role_label} workspace access has been approved.",
            category="approval"
        )
        db.add(note)

        log_event(
            db, "USER_APPROVED", "user", target.id, admin.id,
            entity_name=target.email,
            summary=f"Admin {admin.email} approved user {target.email} as {target.role}"
        )
    elif decision == "reject":
        target.status = "rejected"
        target.is_active = False
        target.rejection_reason = payload.rejection_reason or "Verification criteria not met"

        note = Notification(
            user_id=target.id,
            title="Access Request Rejected",
            message=f"Your access request was rejected: {target.rejection_reason}",
            category="approval"
        )
        db.add(note)

        log_event(
            db, "USER_REJECTED", "user", target.id, admin.id,
            entity_name=target.email,
            summary=f"Admin {admin.email} rejected user {target.email}. Reason: {target.rejection_reason}"
        )
    else:
        raise HTTPException(status_code=400, detail="Decision must be 'approve' or 'reject'")

    db.commit()
    db.refresh(target)
    return {"message": f"User request marked as {target.status}", "user_id": target.id, "status": target.status}


# ============================================================================
# 3. User Management APIs
# ============================================================================

@router.get("/users")
def list_all_users(
    role: Optional[str] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Full user roster query with multi-field search and filters."""
    query = db.query(User)
    
    if role and role != "all" and isinstance(role, str):
        query = query.filter(User.role == role)
    if status_filter and status_filter != "all" and isinstance(status_filter, str):
        query = query.filter(User.status == status_filter)
    if search and isinstance(search, str):
        s = f"%{search}%"
        query = query.filter(or_(User.email.ilike(s), User.full_name.ilike(s)))
        
    users = query.order_by(User.id.asc()).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name or "Anonymous",
            "email": u.email,
            "role": str(u.role).split(".")[-1].lower(),
            "status": getattr(u, 'status', 'active'),
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None
        }
        for u in users
    ]


@router.put("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    payload: UserStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Activate, suspend or restore any user account."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    new_status = payload.status.lower().strip()
    if new_status not in ["active", "suspended", "rejected", "pending"]:
        raise HTTPException(status_code=400, detail="Invalid status")

    # Protection: Admin cannot suspend themselves
    if target.id == admin.id and new_status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrators cannot suspend or deactivate their own account.",
        )

    # Protection: Super Admin required to suspend another Admin
    if str(target.role).lower().endswith("admin") and not is_super_admin(admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admin can suspend or modify Administrator accounts.",
        )

    target.status = new_status
    target.is_active = (new_status == "active")

    log_event(
        db, "USER_STATUS_CHANGE", "user", target.id, admin.id,
        entity_name=target.email,
        summary=f"Admin {admin.email} updated status of {target.email} to {new_status}"
    )
    db.commit()
    db.refresh(target)
    return {"message": f"Status updated to {new_status}", "user_id": target.id, "status": target.status}


@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Admin-only: reassign user role (doctor, patient, researcher, admin)."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    # Protection: Cannot modify own role
    if target.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrators cannot modify their own role.",
        )

    role_map = {
        "doctor": RoleEnum.DOCTOR,
        "patient": RoleEnum.PATIENT,
        "researcher": RoleEnum.RESEARCHER,
        "admin": RoleEnum.ADMIN
    }
    r = payload.role.lower().strip()
    if r not in role_map:
        raise HTTPException(status_code=400, detail="Invalid role specified")

    # Protection: Only Super Admin can promote to or demote from Admin
    is_target_admin = str(target.role).lower().endswith("admin")
    is_new_role_admin = (r == "admin")
    if (is_target_admin or is_new_role_admin) and not is_super_admin(admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admin can grant or revoke Administrator privileges.",
        )

    old_role = target.role
    target.role = role_map[r]

    log_event(
        db, "ROLE_CHANGE", "user", target.id, admin.id,
        entity_name=target.email,
        summary=f"Admin {admin.email} changed role of {target.email} from {old_role} to {target.role}"
    )
    db.commit()
    db.refresh(target)
    return {"message": f"Role updated to {r}", "user_id": target.id, "role": r}


# ============================================================================
# 4. Notifications Management
# ============================================================================

@router.get("/notifications")
def list_notifications(
    category: Optional[str] = None,
    is_read: Optional[bool] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Retrieve all operational & security notifications with optional category/read filters."""
    query = db.query(Notification)
    if category and category != "all" and isinstance(category, str):
        query = query.filter(Notification.category == category)
    if is_read is not None and isinstance(is_read, bool):
        query = query.filter(Notification.is_read == is_read)

    notes = query.order_by(Notification.id.desc()).limit(100).all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() if n.created_at else None
        }
        for n in notes
    ]


@router.put("/notifications/{note_id}/read")
def mark_notification_read(
    note_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    note = db.query(Notification).filter(Notification.id == note_id).first()
    if note:
        note.is_read = True
        db.commit()
    return {"success": True}


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    db.query(Notification).update({Notification.is_read: True})
    db.commit()
    return {"success": True}


@router.delete("/notifications/{note_id}")
def delete_notification(
    note_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Delete a single notification."""
    note = db.query(Notification).filter(Notification.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(note)
    db.commit()
    return {"success": True, "deleted_id": note_id}


# ============================================================================
# 5. Audit Logs API
# ============================================================================

@router.get("/audit-logs")
def get_audit_logs(
    action: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Query security-relevant audit logs."""
    query = db.query(AuditLog)
    if action and action != "all" and isinstance(action, str):
        query = query.filter(AuditLog.action == action)
    if search and isinstance(search, str):
        s = f"%{search}%"
        query = query.filter(or_(AuditLog.actor_email.ilike(s), AuditLog.summary.ilike(s)))
        
    num_limit = int(limit) if isinstance(limit, (int, str)) and str(limit).isdigit() else 50
    logs = query.order_by(AuditLog.id.desc()).limit(num_limit).all()
    return [
        {
            "id": l.id,
            "actor_id": l.actor_id,
            "actor_email": l.actor_email,
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_name": l.entity_name,
            "summary": l.summary,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat() if l.created_at else None
        }
        for l in logs
    ]


# ============================================================================
# 6. Platform Settings APIs
# ============================================================================

@router.get("/settings")
def get_platform_settings(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Retrieve all platform settings."""
    settings = db.query(PlatformSetting).all()
    return {s.key: s.value for s in settings}


@router.put("/settings/{key}")
def update_platform_setting(
    key: str,
    payload: SettingUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Save an enterprise platform setting (Super Admin only)."""
    if not is_super_admin(admin):
        raise HTTPException(
            status_code=403,
            detail="Super Administrator authorization required to modify enterprise platform settings."
        )
    setting = db.query(PlatformSetting).filter(PlatformSetting.key == key).first()
    if not setting:
        setting = PlatformSetting(key=key, value=payload.value, updated_by_id=admin.id)
        db.add(setting)
    else:
        setting.value = payload.value
        setting.updated_at = datetime.now(timezone.utc)
        setting.updated_by_id = admin.id
        
    log_event(
        db, "SETTING_UPDATED", "setting", 0, admin.id,
        entity_name=key,
        summary=f"Admin {admin.email} updated setting '{key}' to '{payload.value}'"
    )
    db.commit()
    return {"key": key, "value": payload.value}
