"""Authentication and security utilities for NeuroMind AI.

Provides:
  - Password hashing/verification (bcrypt)
  - JWT access token create/decode
  - FastAPI dependency `get_current_user` for protected routes
  - Role checking dependencies (`require_roles`, `get_current_admin`, `get_current_doctor`, `get_current_researcher`, `get_current_patient`)
  - Request helpers for audit logging (IP, User-Agent)
"""

from __future__ import annotations

import bcrypt
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from jose import jwt, JWTError
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import User, RoleEnum


# OAuth2 token URL — must match the login route in routers/auth.py
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


# ============================================================================
# Password hashing (bcrypt)
# ============================================================================

def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt. Returns a UTF-8 string."""
    if not password:
        raise ValueError("password must not be empty")
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """Return True if `plain` matches `hashed` (bcrypt).
    Returns False on any failure (bad hash, wrong type, etc.)."""
    if not plain or not hashed:
        return False
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except (ValueError, TypeError, AttributeError):
        # Invalid hash format, wrong types, etc. — never raise, just deny.
        return False


# ============================================================================
# JWT tokens
# ============================================================================

def create_access_token(data: dict, expires_minutes: Optional[int] = None) -> str:
    """Create a signed JWT with expiration. `data` must include `sub` (user id)."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode.update({
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    })
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> Optional[dict]:
    """Decode a JWT. Returns the payload dict, or None on any error."""
    if not token:
        return None
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError:
        return None
    except Exception:
        # Catch-all so callers don't crash on malformed tokens
        return None


# ============================================================================
# FastAPI dependencies & Role-Based Access Control (RBAC)
# ============================================================================

def normalize_role(role: Any) -> str:
    """Normalize role string or enum to lowercase string."""
    if role is None:
        return ""
    if hasattr(role, "value"):
        return str(role.value).lower()
    return str(role).lower()


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency that returns the authenticated User, or raises 401."""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token subject",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is deactivated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_roles(*allowed_roles: str):
    """Factory creating a FastAPI dependency enforcing one of the allowed roles.
    Returns HTTP 403 Forbidden if current user's role is not authorized or account is pending/suspended."""
    normalized_allowed = {r.lower() for r in allowed_roles}

    async def _role_checker(user: User = Depends(get_current_user)) -> User:
        user_status = getattr(user, "status", "active")
        if user_status == "pending":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account is pending administrator approval. Workspace access is restricted until verified.",
            )
        if user_status in ["suspended", "rejected"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: account status is {user_status}.",
            )

        user_role = normalize_role(user.role)
        if user_role not in normalized_allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: role '{user_role}' not authorized for this resource. Required: {list(normalized_allowed)}",
            )
        return user

    return _role_checker


async def get_current_admin(user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have active ADMIN role."""
    user_status = getattr(user, "status", "active")
    if user_status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Admin account is {user_status}",
        )
    if normalize_role(user.role) != RoleEnum.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return user


async def get_current_doctor(user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have active DOCTOR role."""
    user_status = getattr(user, "status", "active")
    if user_status == "pending":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctor clinical privileges pending administrator approval.",
        )
    if user_status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Doctor account is {user_status}",
        )
    if normalize_role(user.role) != RoleEnum.DOCTOR.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctor clinical privileges required",
        )
    return user


async def get_current_researcher(user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have active RESEARCHER role."""
    user_status = getattr(user, "status", "active")
    if user_status == "pending":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Researcher privileges pending administrator approval.",
        )
    if user_status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Researcher account is {user_status}",
        )
    if normalize_role(user.role) != RoleEnum.RESEARCHER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Researcher privileges required",
        )
    return user


async def get_current_patient(user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have active PATIENT role."""
    user_status = getattr(user, "status", "active")
    if user_status in ["suspended", "rejected"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Patient account is {user_status}",
        )
    if normalize_role(user.role) != RoleEnum.PATIENT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patient privileges required",
        )
    return user


# ============================================================================
# Request helpers — useful for audit logging
# ============================================================================

def get_client_ip(request: Request) -> Optional[str]:
    """Extract client IP from a FastAPI Request, respecting X-Forwarded-For."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return None


def get_user_agent(request: Request) -> Optional[str]:
    """Extract User-Agent header, capped to 255 chars (matches DB column width)."""
    ua = request.headers.get("user-agent")
    return ua[:255] if ua else None
