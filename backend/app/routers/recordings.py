import os, uuid, logging
from pathlib import Path
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..config import settings
from ..models import Recording, User
from ..security import get_current_user, require_roles, normalize_role
from ..schemas import RecordingOut
from ..audit_service import log_event

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/recordings", tags=["Recordings"])

ALLOWED_EXTENSIONS = {".edf", ".bdf", ".fif", ".vhdr", ".set"}


def _safe_filename(name: str) -> str:
    """Generate a safe unique filename while preserving the original extension."""
    base = os.path.basename(name).replace(" ", "_")
    return f"{uuid.uuid4().hex[:8]}_{base}"


def _detect_modality(ch_types: list) -> str:
    """Detect dominant modality from channel types."""
    types = set(t.lower() for t in ch_types)
    has = {t: t in types for t in ["eeg", "ecg", "emg", "eog"]}
    count = sum(has.values())
    if count > 1:
        return "mixed"
    for t in ["eeg", "ecg", "emg", "eog"]:
        if has[t]:
            return t
    return "unknown"


def _verify_owner(rec: Recording, user: User) -> None:
    """Enforce data isolation:
    - Patients can ONLY access their own records.
    - Researchers and Doctors can access their own uploaded records or shared demo records (owner_id is None).
    - Unauthorized cross-record access raises 403 Forbidden.
    """
    role = normalize_role(user.role)
    if role == "patient":
        if rec.owner_id != user.id:
            raise HTTPException(403, "Not authorized: Patients may only retrieve their own health records.")
    elif role in ["doctor", "researcher"]:
        if rec.owner_id is not None and rec.owner_id != user.id:
            raise HTTPException(403, "Not authorized: Cross-user recording access denied.")
    elif role == "admin":
        pass  # Admin audit inspection
    elif rec.owner_id != user.id:
        raise HTTPException(403, "Not authorized to access this recording.")


@router.post("/upload", response_model=RecordingOut, status_code=201)
async def upload(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor", "researcher")),
):
    """Upload an EEG recording (.edf, .bdf, .fif, etc.).
    Restricted to Doctor and Researcher roles."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in settings.allowed_extensions_list:
        raise HTTPException(415, f"Extension '{ext}' not allowed.")

    safe = _safe_filename(file.filename)
    dest = Path(settings.RECORDINGS_DIR) / safe

    # Ensure parent directory exists
    dest.parent.mkdir(parents=True, exist_ok=True)

    # Save file
    size = 0
    try:
        with dest.open("wb") as out:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > settings.MAX_UPLOAD_MB * 1024 * 1024:
                    dest.unlink(missing_ok=True)
                    raise HTTPException(413, "File too large.")
                out.write(chunk)
    except HTTPException:
        raise
    except Exception as e:
        dest.unlink(missing_ok=True)
        logger.exception(f"Failed to save upload {file.filename}")
        raise HTTPException(500, f"Save error: {e}")

    # Parse with MNE — multi-format support (BUG-01 fix)
    try:
        import mne
        ext = os.path.splitext(str(dest))[1].lower()

        def _load_raw_any(path: str, extension: str):
            """Dispatch to the correct MNE reader based on file extension."""
            if extension == ".edf":
                return mne.io.read_raw_edf(path, preload=False, verbose="ERROR")
            elif extension == ".bdf":
                return mne.io.read_raw_bdf(path, preload=False, verbose="ERROR")
            elif extension == ".fif":
                return mne.io.read_raw_fif(path, preload=False, verbose="ERROR", allow_maxshield=False)
            elif extension == ".vhdr":
                return mne.io.read_raw_brainvision(path, preload=False, verbose="ERROR")
            elif extension == ".set":
                return mne.io.read_raw_eeglab(path, preload=False, verbose="ERROR")
            elif extension == ".gdf":
                return mne.io.read_raw_gdf(path, preload=False, verbose="ERROR")
            else:
                # Fallback: try mne.io.read_raw generic if available
                if hasattr(mne.io, "read_raw"):
                    return mne.io.read_raw(path, preload=False, verbose="ERROR")
                raise ValueError(f"Unsupported file extension: {extension}")

        raw = _load_raw_any(str(dest), ext)
        ch_types = list(raw.get_channel_types())
        rec = Recording(
            filename=file.filename,
            storage_path=str(dest.resolve()),  # store absolute path
            file_size_mb=round(size / 1048576, 2),
            modality=_detect_modality(ch_types),
            n_channels=len(raw.ch_names),
            sample_rate=float(raw.info["sfreq"]),
            duration_sec=float(raw.n_times / raw.info["sfreq"]),
            channel_names=list(raw.ch_names),
            channel_types=ch_types,
            annotations_count=len(raw.annotations) if hasattr(raw, "annotations") else 0,
            owner_id=current.id,
        )
    except Exception as e:
        dest.unlink(missing_ok=True)
        logger.exception(f"MNE parse failed for {dest}")
        raise HTTPException(422, f"MNE parse error: {e}")

    db.add(rec)
    db.commit()
    db.refresh(rec)
    log_event(
        db, "DATA_UPLOADED", "recording", rec.id, current.id,
        entity_name=rec.filename,
        summary=f"Uploaded recording '{rec.filename}' ({rec.n_channels} ch, {rec.modality})",
        metadata_json={
            "file_size_mb": rec.file_size_mb,
            "modality": rec.modality,
            "n_channels": rec.n_channels,
        },
    )
    return rec


@router.get("", response_model=list[RecordingOut])
def list_all(
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """List recordings with strict role-based data isolation:
    - Patients see ONLY their own records.
    - Doctors and Researchers see their uploaded records + shared records.
    - Admins see all for platform audit.
    """
    role = normalize_role(current.role)
    q = db.query(Recording)
    if role == "patient":
        q = q.filter(Recording.owner_id == current.id)
    elif role in ["doctor", "researcher"]:
        q = q.filter((Recording.owner_id == current.id) | (Recording.owner_id == None))
    elif role == "admin":
        pass
    else:
        q = q.filter(Recording.owner_id == current.id)

    return q.order_by(Recording.created_at.desc()).all()


@router.get("/{rid}", response_model=RecordingOut)
def get_one(
    rid: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Get a single recording by ID (strictly enforces data ownership)."""
    r = db.query(Recording).filter(Recording.id == rid).first()
    if not r:
        raise HTTPException(404, "Recording not found")
    _verify_owner(r, current)
    return r


@router.delete("/{rid}", status_code=204)
def delete_one(
    rid: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Delete a recording (owner or admin only). Removes file from disk + DB row."""
    r = db.query(Recording).filter(Recording.id == rid).first()
    if not r:
        raise HTTPException(404, "Recording not found")
    _verify_owner(r, current)

    # Remove file from disk (warn but don't fail if missing)
    try:
        if r.storage_path and os.path.exists(r.storage_path):
            os.remove(r.storage_path)
    except Exception as e:
        logger.warning(f"Could not delete file {r.storage_path}: {e}")

    log_event(
        db, "DATA_DELETED", "recording", r.id, current.id,
        entity_name=r.filename,
        summary=f"Deleted recording '{r.filename}'",
    )
    db.delete(r)
    db.commit()
    return None


@router.get("/{rid}/channels")
def get_channels(
    rid: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Get available channels + metadata for a recording (owner or authorized role only)."""
    r = db.query(Recording).filter(Recording.id == rid).first()
    if not r:
        raise HTTPException(404, "Recording not found")
    _verify_owner(r, current)

    return {
        "recording_id": r.id,
        "filename": r.filename,
        "modality": r.modality,
        "sample_rate": r.sample_rate,
        "duration_sec": r.duration_sec,
        "n_channels_total": r.n_channels,
        "channel_names": r.channel_names or [],
        "channel_types": r.channel_types or [],
        "annotations_count": r.annotations_count,
        "file_exists": os.path.exists(r.storage_path) if r.storage_path else False,
    }
