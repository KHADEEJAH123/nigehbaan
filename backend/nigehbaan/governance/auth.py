"""Role-Based Access Control (RBAC) & Signed Session Authentication (Risk R7).

Provides verifiable HMAC-SHA256 session tokens and explicit permission matrices
for the 6 Nigehbaan disaster-management roles:
- PDMA_DUTY_OFFICER
- NDMA_ADMINISTRATOR
- DDMA_OFFICER
- ML_ENGINEER
- GOVERNANCE_AUDITOR
- COMMUNITY_VIEWER

All credentials below are clearly labeled MVP demonstration accounts.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from typing import Any

from nigehbaan.governance.hitl_workflow import Role

_AUTH_SECRET = b"nigehbaan-rbac-session-key-v1"

ROLE_PERMISSIONS: dict[str, dict[str, bool]] = {
    Role.PDMA_DUTY_OFFICER.value: {
        "can_approve_relief": True,
        "can_dispatch_alerts": True,
        "can_log_intervention": True,
        "can_run_models": True,
        "can_view_audit": True,
        "can_submit_grievance": True,
    },
    Role.NDMA_ADMINISTRATOR.value: {
        "can_approve_relief": False,
        "can_dispatch_alerts": False,
        "can_log_intervention": True,
        "can_run_models": True,
        "can_view_audit": True,
        "can_submit_grievance": True,
    },
    Role.DDMA_OFFICER.value: {
        "can_approve_relief": False,
        "can_dispatch_alerts": False,
        "can_log_intervention": True,
        "can_run_models": True,
        "can_view_audit": True,
        "can_submit_grievance": True,
    },
    Role.ML_ENGINEER.value: {
        "can_approve_relief": False,
        "can_dispatch_alerts": False,
        "can_log_intervention": False,
        "can_run_models": True,
        "can_view_audit": True,
        "can_submit_grievance": True,
    },
    Role.GOVERNANCE_AUDITOR.value: {
        "can_approve_relief": False,
        "can_dispatch_alerts": False,
        "can_log_intervention": False,
        "can_run_models": False,
        "can_view_audit": True,
        "can_submit_grievance": True,
    },
    Role.COMMUNITY_VIEWER.value: {
        "can_approve_relief": False,
        "can_dispatch_alerts": False,
        "can_log_intervention": False,
        "can_run_models": False,
        "can_view_audit": True,
        "can_submit_grievance": True,
    },
}

DEMO_ACCOUNTS: list[dict[str, Any]] = [
    {
        "officer_id": "PDMA-SINDH-DO-04",
        "passcode": "pdma@sindh",
        "requires_passcode": True,
        "display_name": "PDMA Duty Officer",
        "role": Role.PDMA_DUTY_OFFICER.value,
        "agency": "PDMA Sindh",
        "scope": "Approve relief kits, dispatch emergency alerts & manage live flood response",
    },
    {
        "officer_id": "CITIZEN-PUBLIC",
        "passcode": "",
        "requires_passcode": False,
        "display_name": "Public Citizen",
        "role": Role.COMMUNITY_VIEWER.value,
        "agency": "Public Portal",
        "scope": "Read-only live flood gauges/alerts & anonymous community issue reporting (no passcode)",
    },
]


def list_public_roles() -> list[dict[str, Any]]:
    """Return MVP role directory with permissions for UI Sign-In."""
    return [
        {
            "officer_id": acc["officer_id"],
            "display_name": acc["display_name"],
            "role": acc["role"],
            "agency": acc["agency"],
            "scope": acc["scope"],
            "requires_passcode": bool(acc.get("requires_passcode", True)),
            "demo_passcode": acc["passcode"] if acc.get("requires_passcode", True) else None,
            "permissions": ROLE_PERMISSIONS[acc["role"]],
        }
        for acc in DEMO_ACCOUNTS
    ]


def _sign_payload(raw_b64: str) -> str:
    return hmac.new(_AUTH_SECRET, raw_b64.encode("utf-8"), hashlib.sha256).hexdigest()


def issue_session_token(acc: dict[str, Any], ttl_seconds: int = 8 * 3600) -> str:
    claims = {
        "officer_id": acc["officer_id"],
        "display_name": acc["display_name"],
        "role": acc["role"],
        "agency": acc["agency"],
        "exp": int(time.time()) + ttl_seconds,
    }
    raw_b64 = base64.urlsafe_b64encode(json.dumps(claims, separators=(",", ":")).encode("utf-8")).decode("ascii")
    sig = _sign_payload(raw_b64)
    return f"NGB.{raw_b64}.{sig}"


def verify_session_token(token: str) -> dict[str, Any]:
    """Verify signed session token and return authenticated claims + RBAC permissions."""
    parts = (token or "").strip().split(".")
    if len(parts) != 3 or parts[0] != "NGB":
        raise PermissionError("Invalid authentication token format.")
    _, raw_b64, sig = parts
    expected = _sign_payload(raw_b64)
    if not hmac.compare_digest(expected, sig):
        raise PermissionError("Authentication token signature mismatch (tampered session).")
    claims = json.loads(base64.urlsafe_b64decode(raw_b64.encode("ascii")).decode("utf-8"))
    if int(claims.get("exp", 0)) < int(time.time()):
        raise PermissionError("Session expired. Please sign in again.")
    role_name = str(claims.get("role", ""))
    if role_name not in ROLE_PERMISSIONS:
        raise PermissionError(f"Unknown RBAC role in session: {role_name}")
    return {
        "officer_id": claims["officer_id"],
        "display_name": claims["display_name"],
        "role": role_name,
        "agency": claims["agency"],
        "permissions": ROLE_PERMISSIONS[role_name],
    }


def authenticate_user(username: str, passcode: str, audit_log: Any | None = None) -> dict[str, Any]:
    """Authenticate an officer ID + passcode and record sign-in/failure in audit ledger."""
    uid = (username or "").strip().upper()
    pw = passcode or ""
    matched = next((a for a in DEMO_ACCOUNTS if a["officer_id"].upper() == uid), None)

    needs_pw = bool(matched.get("requires_passcode", True)) if matched is not None else True
    if matched is None or (needs_pw and not hmac.compare_digest(matched["passcode"], pw)):
        if audit_log is not None:
            audit_log.append(
                event_type="LOGIN_FAILED",
                actor_id=uid or "UNKNOWN_USER",
                actor_role="UNAUTHENTICATED",
                payload={"attempted_officer_id": uid, "reason": "Invalid officer ID or passcode"},
            )
        raise PermissionError(f"Invalid credentials for Officer ID '{uid or '(empty)'}'.")

    token = issue_session_token(matched)
    if audit_log is not None:
        audit_log.append(
            event_type="USER_SIGNED_IN",
            actor_id=matched["officer_id"],
            actor_role=matched["role"],
            payload={"display_name": matched["display_name"], "agency": matched["agency"]},
        )

    return {
        "token": token,
        "user": {
            "officer_id": matched["officer_id"],
            "display_name": matched["display_name"],
            "role": matched["role"],
            "agency": matched["agency"],
            "scope": matched["scope"],
            "permissions": ROLE_PERMISSIONS[matched["role"]],
        },
    }
