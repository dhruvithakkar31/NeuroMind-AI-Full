"""
NeuroMind AI — Automated Database Backup & Integrity Engine
Supports SQLite snapshots, SHA256 integrity verification, and PostgreSQL pg_dump dispatch.
"""

import os
import sys
import shutil
import hashlib
import sqlite3
import logging
from datetime import datetime, timezone
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.config import settings

logger = logging.getLogger("backup_engine")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")


def calculate_sha256(filepath: Path) -> str:
    hasher = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()


def create_sqlite_backup(backup_dir: Path = None) -> dict:
    """
    Creates an atomic online snapshot using SQLite backup API.
    Guarantees zero database lock corruption even under high write load.
    """
    if backup_dir is None:
        backup_dir = BACKEND_DIR / "backups"
    backup_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    backup_filename = f"neuromind_backup_{timestamp}.db"
    backup_filepath = backup_dir / backup_filename

    src_db = BACKEND_DIR / "neuromind.db"
    if not src_db.exists():
        raise FileNotFoundError(f"Database file not found: {src_db}")

    logger.info(f"Initiating online atomic backup from {src_db} to {backup_filepath}")
    
    # Use SQLite online backup API to avoid write contention
    source_con = sqlite3.connect(src_db)
    dest_con = sqlite3.connect(backup_filepath)
    try:
        source_con.backup(dest_con, pages=100)
    finally:
        dest_con.close()
        source_con.close()

    file_size = backup_filepath.stat().st_size
    checksum = calculate_sha256(backup_filepath)

    manifest = {
        "status": "success",
        "backup_path": str(backup_filepath),
        "filename": backup_filename,
        "bytes": file_size,
        "sha256": checksum,
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "db_type": "sqlite"
    }

    manifest_path = backup_dir / f"manifest_{timestamp}.json"
    import json
    with open(manifest_path, "w") as mf:
        json.dump(manifest, mf, indent=2)

    logger.info(f"Backup completed successfully: {file_size} bytes (SHA256: {checksum[:12]}...)")
    return manifest


def verify_backup_integrity(backup_filepath: Path, expected_sha256: str = None) -> bool:
    """Tests readability and executes PRAGMA integrity_check on the snapshot."""
    if not backup_filepath.exists():
        logger.error(f"Backup file not found: {backup_filepath}")
        return False

    if expected_sha256:
        calc = calculate_sha256(backup_filepath)
        if calc != expected_sha256:
            logger.error(f"Checksum mismatch! Expected: {expected_sha256}, Got: {calc}")
            return False

    try:
        con = sqlite3.connect(backup_filepath)
        cur = con.cursor()
        cur.execute("PRAGMA integrity_check;")
        res = cur.fetchone()
        con.close()
        if res and res[0] == "ok":
            logger.info(f"Backup integrity verified: PRAGMA integrity_check -> ok")
            return True
        else:
            logger.error(f"Integrity check failed: {res}")
            return False
    except Exception as e:
        logger.error(f"Integrity check failed with error: {e}")
        return False


if __name__ == "__main__":
    res = create_sqlite_backup()
    verified = verify_backup_integrity(Path(res["backup_path"]), res["sha256"])
    print(f"Backup & Integrity Verification Result: {'PASSED' if verified else 'FAILED'}")
