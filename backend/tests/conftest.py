"""Pytest configuration isolating audit logs from live backend runtime storage."""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

_PYTEST_AUDIT_DIR = Path(tempfile.mkdtemp(prefix="nigehbaan_pytest_audit_"))
os.environ.setdefault("NIGEHBAAN_AUDIT_LOG_PATH", str(_PYTEST_AUDIT_DIR / "audit_ledger.jsonl"))
