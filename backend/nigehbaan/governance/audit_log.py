"""Tamper-Evident SHA-256 Hash-Chained and HMAC-Signed Audit Ledger (Risk R7 Mitigation).

Every AI recommendation, duty-officer Approve/Edit/Override action, alert dispatch, and
community grievance is recorded in an append-only cryptographic chain. Modifying, deleting,
or reordering any historical entry immediately invalidates verify_chain().
"""

from __future__ import annotations

import hashlib
import hmac
import json
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from typing import Any

GENESIS_HASH = "0" * 64


@dataclass
class AuditEntry:
    seq: int
    timestamp_utc: str
    event_type: str
    actor_id: str
    actor_role: str
    payload: dict[str, Any]
    prev_hash: str
    entry_hash: str
    hmac_signature: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class TamperEvidentAuditLog:
    """Append-only SHA-256 hash-chained & HMAC-SHA256 signed audit log."""

    def __init__(self, signing_secret: str = "nigehbaan-pdma-sindh-audit-key-v1") -> None:
        self._secret = signing_secret.encode("utf-8")
        self._entries: list[AuditEntry] = []

    @staticmethod
    def _canonical_json(obj: dict[str, Any]) -> str:
        return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)

    def _compute_hash(
        self,
        seq: int,
        timestamp_utc: str,
        event_type: str,
        actor_id: str,
        actor_role: str,
        payload: dict[str, Any],
        prev_hash: str,
    ) -> str:
        body = {
            "seq": seq,
            "timestamp_utc": timestamp_utc,
            "event_type": event_type,
            "actor_id": actor_id,
            "actor_role": actor_role,
            "payload": payload,
            "prev_hash": prev_hash,
        }
        return hashlib.sha256(self._canonical_json(body).encode("utf-8")).hexdigest()

    def _sign(self, entry_hash: str) -> str:
        return hmac.new(self._secret, entry_hash.encode("utf-8"), hashlib.sha256).hexdigest()

    def append(
        self,
        event_type: str,
        actor_id: str,
        actor_role: str,
        payload: dict[str, Any],
    ) -> AuditEntry:
        seq = len(self._entries) + 1
        timestamp_utc = datetime.now(timezone.utc).isoformat()
        prev_hash = self._entries[-1].entry_hash if self._entries else GENESIS_HASH
        entry_hash = self._compute_hash(
            seq, timestamp_utc, event_type, actor_id, actor_role, payload, prev_hash
        )
        sig = self._sign(entry_hash)
        entry = AuditEntry(
            seq=seq,
            timestamp_utc=timestamp_utc,
            event_type=event_type,
            actor_id=actor_id,
            actor_role=actor_role,
            payload=payload,
            prev_hash=prev_hash,
            entry_hash=entry_hash,
            hmac_signature=sig,
        )
        self._entries.append(entry)
        return entry

    def verify_chain(self) -> tuple[bool, str]:
        """Verify cryptographic continuity and HMAC authenticity across all audit entries."""
        expected_prev = GENESIS_HASH
        for idx, entry in enumerate(self._entries, start=1):
            if entry.seq != idx:
                return False, f"Sequence mismatch at index {idx}: found seq={entry.seq}"
            if entry.prev_hash != expected_prev:
                return False, f"Broken hash chain at seq={entry.seq}"
            recomputed = self._compute_hash(
                entry.seq,
                entry.timestamp_utc,
                entry.event_type,
                entry.actor_id,
                entry.actor_role,
                entry.payload,
                entry.prev_hash,
            )
            if recomputed != entry.entry_hash:
                return False, f"Payload tamper detected at seq={entry.seq}"
            expected_sig = self._sign(entry.entry_hash)
            if not hmac.compare_digest(expected_sig, entry.hmac_signature):
                return False, f"Invalid HMAC signature at seq={entry.seq}"
            expected_prev = entry.entry_hash
        return True, f"Verified {len(self._entries)} tamper-evident audit entries."

    def list_entries(self) -> list[dict[str, Any]]:
        return [e.to_dict() for e in self._entries]

    def __len__(self) -> int:
        return len(self._entries)
