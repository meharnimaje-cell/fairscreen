"""Application configuration with safe defaults for local college demos."""
from __future__ import annotations

import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
INSTANCE_DIR = BASE_DIR / "instance"
UPLOAD_DIR = INSTANCE_DIR / "uploads"
DB_PATH = Path(os.environ.get("FAIRSCREEN_DB_PATH", str(INSTANCE_DIR / "fairscreen.db")))
SECRET_FILE = INSTANCE_DIR / ".secret_key"

MODEL_VERSION = "fairscreen-flask-v1.0"
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 12  # 12 hours
DEFAULT_RETENTION_DAYS = 30
DEFAULT_WEIGHTS = {"skills": 45, "projects": 25, "experience": 15, "education": 15}
DEFAULT_THRESHOLD = 68


def ensure_dirs() -> None:
    INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def load_secret_key() -> str:
    env_key = os.environ.get("FAIRSCREEN_SECRET_KEY")
    if env_key:
        return env_key
    ensure_dirs()
    if SECRET_FILE.exists():
        stored = SECRET_FILE.read_text(encoding="utf-8").strip()
        if len(stored) >= 32:
            return stored
    generated = secrets.token_hex(32)
    SECRET_FILE.write_text(generated, encoding="utf-8")
    return generated
