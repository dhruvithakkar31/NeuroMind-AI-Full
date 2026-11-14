from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
import base64
import json
from ..database import get_db
from ..models import User, RoleEnum, Notification
from ..schemas import UserCreate, UserOut, Token, LoginRequest, GoogleLoginRequest
from ..security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    get_current_admin,
    normalize_role,
)
from ..audit_service import log_event

router = APIRouter(prefix="/api/auth", tags=["Auth"])


class UpdateProfile(BaseModel):
    full_name: str


class ChangePassword(BaseModel):
    current_password: str
    new_password: str


class UpdateUserRoleRequest(BaseModel):
    role: str


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    """Fetch the authenticated user's actual record and verified role directly from backend DB context."""
    return user


@router.post("/signup", response_model=Token, status_code=201)
def signup(payload: UserCreate, db: Session = Depends(get_db)):
    """Registration endpoint.
    - Patient: Instant activation with patient workspace access.
    - Doctor / Researcher: Submits an access request with status='pending'. Requires Admin approval.
    - Admin: Prohibited from public registration. Only Super Admin can provision Admin accounts.
    """
    requested_role = (payload.role or "patient").strip().lower()

    # Block public admin creation
    if requested_role in ["admin", "superadmin", "super_admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Administrative accounts cannot be self-registered. "
                "Admin accounts can only be provisioned by a Super Administrator."
            ),
        )

    if requested_role not in ["patient", "doctor", "researcher"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role '{requested_role}'. Must be one of: patient, doctor, researcher.",
        )

    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered.")

    if requested_role in ["doctor", "researcher"]:
        role_enum = RoleEnum.DOCTOR if requested_role == "doctor" else RoleEnum.RESEARCHER
        user = User(
            email=payload.email,
            full_name=payload.full_name,
            role=role_enum,
            hashed_password=hash_password(payload.password),
            status="pending",
            is_active=True,
            qualification=payload.qualification,
            institution=payload.institution,
            experience_years=payload.experience_years or 0,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Notify platform administrators in-app
        admin_note = Notification(
            user_id=None,
            title=f"New {requested_role.capitalize()} Access Request",
            message=(
                f"{user.full_name or user.email} submitted a {requested_role.capitalize()} access request. "
                f"Institution: {user.institution or 'N/A'}. Awaiting admin review."
            ),
            category="request",
        )
        db.add(admin_note)
        db.commit()

        log_event(
            db,
            "ACCESS_REQUEST_SUBMITTED",
            "user",
            user.id,
            user.id,
            entity_name=user.email,
            summary=f"New {requested_role} access request submitted with status 'pending'",
        )
    else:
        # Patient instant activation
        user = User(
            email=payload.email,
            full_name=payload.full_name,
            role=RoleEnum.PATIENT,
            hashed_password=hash_password(payload.password),
            status="active",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        log_event(
            db,
            "AUTH_SIGNUP",
            "user",
            user.id,
            user.id,
            entity_name=user.email,
            summary="New user registered as Patient with instant activation",
        )

    return Token(
        access_token=create_access_token({"sub": str(user.id)}),
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=Token)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=401, detail="Account is deactivated.")

    log_event(db, "AUTH_LOGIN", "user", user.id, user.id, entity_name=user.email, summary="User logged in")
    return Token(
        access_token=create_access_token({"sub": str(user.id)}),
        user=UserOut.model_validate(user),
    )


@router.put("/update-profile")
def update_profile(payload: UpdateProfile, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.full_name = payload.full_name
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.put("/change-password")
def change_password(payload: ChangePassword, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not verify_password(payload.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password changed successfully"}


@router.post("/google-login", response_model=Token)
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    email = payload.email
    name = payload.name or "Google User"

    # If a real Google OAuth credential token is provided, extract claims
    if payload.credential:
        try:
            parts = payload.credential.split(".")
            if len(parts) >= 2:
                padded = parts[1] + "=" * ((4 - len(parts[1]) % 4) % 4)
                decoded_str = base64.urlsafe_b64decode(padded.encode("utf-8")).decode("utf-8")
                token_data = json.loads(decoded_str)
                if token_data.get("email"):
                    email = token_data["email"]
                if token_data.get("name"):
                    name = token_data["name"]
        except Exception:
            pass

    if not email:
        email = f"user_{hash(name) % 10000}@neuromind.ai"

    user = db.query(User).filter(User.email == email).first()
    if not user:
        # Default public Google signups strictly to patient
        user = User(
            email=email,
            full_name=name,
            role=RoleEnum.PATIENT,
            hashed_password=hash_password("google_oauth_pass_12345!"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    log_event(db, "AUTH_GOOGLE_LOGIN", "user", user.id, user.id, entity_name=user.email, summary="Google authentication completed")
    return Token(
        access_token=create_access_token({"sub": str(user.id)}),
        user=UserOut.model_validate(user),
    )


# Demo login endpoint – used by frontend demo cards
class DemoLoginRequest(BaseModel):
    demo: str


@router.post("/demo-login", response_model=Token)
def demo_login(payload: DemoLoginRequest, db: Session = Depends(get_db)):
    """Authenticate predefined demo accounts for testing all 4 roles."""
    demo = payload.demo.lower()
    if demo not in ["doctor", "patient", "researcher", "admin", "superadmin", "super_admin"]:
        raise HTTPException(status_code=400, detail="Invalid demo identifier")

    demo_map = {
        "doctor": {
            "email": "doctor.demo@neuromind.ai",
            "full_name": "Dr. Sarah Jenkins",
            "password": "Doctor@12345",
            "role": RoleEnum.DOCTOR,
        },
        "patient": {
            "email": "patient.demo@neuromind.ai",
            "full_name": "Alex Rivera",
            "password": "Patient@12345",
            "role": RoleEnum.PATIENT,
        },
        "researcher": {
            "email": "researcher.demo@neuromind.ai",
            "full_name": "Dr. Marcus Vance",
            "password": "Research@12345",
            "role": RoleEnum.RESEARCHER,
        },
        "admin": {
            "email": "admin.demo@neuromind.ai",
            "full_name": "System Administrator",
            "password": "Admin@12345",
            "role": RoleEnum.ADMIN,
        },
        "superadmin": {
            "email": "superadmin@neuromind.ai",
            "full_name": "Super Administrator",
            "password": "Admin@12345",
            "role": RoleEnum.ADMIN,
        },
        "super_admin": {
            "email": "superadmin@neuromind.ai",
            "full_name": "Super Administrator",
            "password": "Admin@12345",
            "role": RoleEnum.ADMIN,
        },
    }
    info = demo_map[demo]
    user = db.query(User).filter(User.email == info["email"]).first()
    if not user:
        user = User(
            email=info["email"],
            full_name=info["full_name"],
            role=info["role"],
            hashed_password=hash_password(info["password"]),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        # Guarantee role and password match demo spec
        user.role = info["role"]
        user.hashed_password = hash_password(info["password"])
        db.commit()
        db.refresh(user)

    log_event(db, "AUTH_DEMO_LOGIN", "user", user.id, user.id, entity_name=user.email, summary=f"Demo login as {demo}")
    return Token(
        access_token=create_access_token({"sub": str(user.id)}),
        user=UserOut.model_validate(user),
    )


# ============================================================================
# Admin User Management Workflows (Admin Role Only)
# ============================================================================

@router.get("/users", response_model=List[UserOut])
def list_users(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    """Admin-only: list all platform users and their roles."""
    return db.query(User).order_by(User.id.asc()).all()


def is_super_admin(admin: User) -> bool:
    email = (admin.email or "").lower()
    full_name = (admin.full_name or "").lower()
    return (
        email in ["superadmin@neuromind.ai", "admin@neuromind.ai"]
        or "super" in full_name
        or getattr(admin, "is_superuser", False)
    )


@router.put("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    payload: UpdateUserRoleRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Admin-only workflow: update a user's role (doctor, patient, researcher, admin).
    Modifying admin accounts or granting admin role requires Super Admin privileges."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    new_role_str = payload.role.strip().lower()
    is_target_admin = str(target.role).lower().endswith("admin")
    is_new_role_admin = new_role_str == "admin"
    if (is_target_admin or is_new_role_admin) and not is_super_admin(admin):
        raise HTTPException(
            status_code=403,
            detail="Only Super Admin has authority to grant or revoke Admin privileges."
        )
    valid_roles = {"doctor": RoleEnum.DOCTOR, "patient": RoleEnum.PATIENT, "researcher": RoleEnum.RESEARCHER, "admin": RoleEnum.ADMIN}
    if new_role_str not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role '{payload.role}'. Must be one of {list(valid_roles.keys())}")

    target.role = valid_roles[new_role_str]
    db.commit()
    db.refresh(target)
    log_event(
        db,
        "ROLE_UPDATED",
        "user",
        target.id,
        admin.id,
        entity_name=target.email,
        summary=f"Admin {admin.email} updated role of {target.email} to {new_role_str}",
    )
    return target
