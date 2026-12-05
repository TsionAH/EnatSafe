"""Load untracked local backend/.env into process env (never logs values)."""

from __future__ import annotations

import os
from pathlib import Path


def load_backend_dotenv() -> bool:
    """
    Load key=value pairs from backend/.env if present.

    Existing non-empty environment variables win. Returns True when the file
    existed (whether or not any keys were applied).
    """
    env_path = Path(__file__).resolve().parents[2] / ".env"
    if not env_path.is_file():
        return False

    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        if not key:
            continue
        value = value.strip().strip('"').strip("'")
        if os.environ.get(key, "").strip():
            continue
        os.environ[key] = value
    return True
