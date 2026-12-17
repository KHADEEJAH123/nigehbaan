"""Human-in-the-Loop (HITL) Decision Support Workflow with RBAC & Mandatory Justification.

Enforces core Nigehbaan Governance Policy (NGB-GOV-001) & RACI Matrix (NGB-GOV-002):
- AI recommends; a named authenticated PDMA_DUTY_OFFICER decides.
- Every Approve / Edit / Override requires a non-empty justification (>= 20 chars) to curb
  automation bias (Risk R3) and establish a decision-maker of record (Risk R7).
- PII schema guard rejects individual tracking fields (Risk R5).
- Verified sender IDs and HMAC verification tokens guard against spoofed alerts (Risk R8).
"""

from __future__ import annotations

import hashlib
import hmac
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from enum import Enum
from typing import Any

from nigehbaan.governance.audit_log import TamperEvidentAuditLog


class Role(str, Enum):
    PDMA_DUTY_OFFICER = "PDMA_DUTY_OFFICER"
    GOVERNANCE_AUDITOR = "GOVERNANCE_AUDITOR"
    COMMUNITY_VIEWER = "COMMUNITY_VIEWER"


class DecisionAction(str, Enum):
    APPROVE = "APPROVE"
    EDIT = "EDIT"
    OVERRIDE = "OVERRIDE"


FORBIDDEN_PII_FIELDS = {
    "cnic",
    "national_id",
    "phone_number",
    "mobile_number",
    "home_gps",
    "citizen_name",
    "imei",
    "biometric_id",
}

VERIFIED_SENDER_IDS = {
    "PDMA-SINDH-VERIFIED",
    "NDMA-PK-VERIFIED",
    "DDMA-DADU-VERIFIED",
}


def validate_no_pii(payload: dict[str, Any]) -> None:
    """Reject any payload attempting to ingest individual-level PII (Risk R5)."""
    lowered = {k.lower() for k in payload.keys()}
    overlap = lowered & FORBIDDEN_PII_FIELDS
    if overlap:
        raise ValueError(
            f"Privacy Policy Violation (Risk R5): Prohibited PII fields rejected: {sorted(overlap)}"
        )


def generate_sender_verification_token(
    sender_id: str,
    uc_id: str,
    decision_id: str,
    secret: str = "nigehbaan-verified-sender-key-v1",
) -> str:
    """Generate cryptographic sender authenticity token to prevent alert spoofing (Risk R8)."""
    if sender_id not in VERIFIED_SENDER_IDS:
        raise PermissionError(f"Unverified sender ID rejected (Risk R8): {sender_id}")
    msg = f"{sender_id}|{uc_id}|{decision_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()[:16].upper()


def verify_sender_token(
    sender_id: str,
    uc_id: str,
    decision_id: str,
    token: str,
    secret: str = "nigehbaan-verified-sender-key-v1",
) -> bool:
    """Verify authenticity of an issued flood warning alert (Risk R8)."""
    if sender_id not in VERIFIED_SENDER_IDS:
        return False
    expected = generate_sender_verification_token(sender_id, uc_id, decision_id, secret)
    return hmac.compare_digest(expected, token.upper())


@dataclass
class DecisionRecord:
    decision_id: str
    uc_id: str
    uc_name: str
    district: str
    decision_type: str  # "FLOOD_WARNING" | "RELIEF_ALLOCATION"
    ai_recommended_level: str
    ai_recommended_packs: int
    human_action: str  # APPROVE | EDIT | OVERRIDE
    final_level: str
    final_packs: int
    justification: str
    officer_id: str
    officer_role: str
    sender_id: str
    verification_token: str
    timestamp_utc: str
    audit_seq: int
    audit_hash: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class HITLDecisionManager:
    """Manages authenticated human sign-off decisions and governance KPIs."""

    MIN_JUSTIFICATION_LEN = 20

    def __init__(self, audit_log: TamperEvidentAuditLog | None = None) -> None:
        self.audit_log = audit_log or TamperEvidentAuditLog()
        self._decisions: list[DecisionRecord] = []

    def submit_decision(
        self,
        *,
        uc_id: str,
        uc_name: str,
        district: str,
        decision_type: str,
        ai_recommended_level: str,
        ai_recommended_packs: int,
        human_action: DecisionAction | str,
        final_level: str,
        final_packs: int,
        justification: str,
        officer_id: str,
        officer_role: Role | str,
        sender_id: str = "PDMA-SINDH-VERIFIED",
        extra_metadata: dict[str, Any] | None = None,
    ) -> DecisionRecord:
        """Enforce RBAC, justification quality, PII guard, and cryptographic audit logging."""
        role = Role(officer_role) if not isinstance(officer_role, Role) else officer_role
        action = DecisionAction(human_action) if not isinstance(human_action, DecisionAction) else human_action

        if role != Role.PDMA_DUTY_OFFICER:
            self.audit_log.append(
                event_type="RBAC_ACCESS_DENIED",
                actor_id=officer_id,
                actor_role=role.value,
                payload={"attempted_action": action.value, "uc_id": uc_id},
            )
            raise PermissionError(
                f"RBAC Violation: Role '{role.value}' cannot sign off emergency decisions. "
                "Requires PDMA_DUTY_OFFICER."
            )

        if not officer_id or not officer_id.strip():
            raise ValueError("Named decision-maker of record (officer_id) is required.")

        cleaned_just = (justification or "").strip()
        if len(cleaned_just) < self.MIN_JUSTIFICATION_LEN:
            raise ValueError(
                f"Automation-Bias Safeguard (Risk R3): Mandatory justification must be at least "
                f"{self.MIN_JUSTIFICATION_LEN} characters (got {len(cleaned_just)})."
            )

        if extra_metadata:
            validate_no_pii(extra_metadata)

        if final_packs < 0:
            raise ValueError("Final relief packs cannot be negative.")

        decision_id = f"DEC-{len(self._decisions) + 1:04d}"
        token = generate_sender_verification_token(sender_id, uc_id, decision_id)

        audit_payload = {
            "decision_id": decision_id,
            "uc_id": uc_id,
            "district": district,
            "decision_type": decision_type,
            "ai_recommended_level": ai_recommended_level,
            "ai_recommended_packs": int(ai_recommended_packs),
            "human_action": action.value,
            "final_level": final_level,
            "final_packs": int(final_packs),
            "justification": cleaned_just,
            "sender_id": sender_id,
            "verification_token": token,
        }
        entry = self.audit_log.append(
            event_type="HITL_DECISION_SIGNED",
            actor_id=officer_id.strip(),
            actor_role=role.value,
            payload=audit_payload,
        )

        record = DecisionRecord(
            decision_id=decision_id,
            uc_id=uc_id,
            uc_name=uc_name,
            district=district,
            decision_type=decision_type,
            ai_recommended_level=ai_recommended_level,
            ai_recommended_packs=int(ai_recommended_packs),
            human_action=action.value,
            final_level=final_level,
            final_packs=int(final_packs),
            justification=cleaned_just,
            officer_id=officer_id.strip(),
            officer_role=role.value,
            sender_id=sender_id,
            verification_token=token,
            timestamp_utc=datetime.now(timezone.utc).isoformat(),
            audit_seq=entry.seq,
            audit_hash=entry.entry_hash,
        )
        self._decisions.append(record)
        return record

    def list_decisions(self) -> list[dict[str, Any]]:
        return [d.to_dict() for d in self._decisions]

    def governance_metrics(self) -> dict[str, Any]:
        """Compute live governance performance KPIs (Section 7.4 Measure)."""
        total = len(self._decisions)
        chain_ok, chain_msg = self.audit_log.verify_chain()
        if total == 0:
            return {
                "total_decisions": 0,
                "signed_signoff_rate": 1.0,
                "approve_rate": 0.0,
                "edit_rate": 0.0,
                "override_rate": 0.0,
                "mean_justification_chars": 0.0,
                "automation_bias_warning": False,
                "audit_chain_verified": chain_ok,
                "audit_chain_status": chain_msg,
            }

        approves = sum(1 for d in self._decisions if d.human_action == DecisionAction.APPROVE.value)
        edits = sum(1 for d in self._decisions if d.human_action == DecisionAction.EDIT.value)
        overrides = sum(1 for d in self._decisions if d.human_action == DecisionAction.OVERRIDE.value)
        mean_len = sum(len(d.justification) for d in self._decisions) / total
        approve_rate = approves / total

        return {
            "total_decisions": total,
            "signed_signoff_rate": 1.0,
            "approve_rate": round(approve_rate, 4),
            "edit_rate": round(edits / total, 4),
            "override_rate": round(overrides / total, 4),
            "mean_justification_chars": round(mean_len, 1),
            "automation_bias_warning": bool(total >= 10 and approve_rate > 0.95),
            "audit_chain_verified": chain_ok,
            "audit_chain_status": chain_msg,
        }
