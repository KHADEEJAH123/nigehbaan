"""Tamper-Evident SHA-256 Hash-Chained and HMAC-Signed Audit Ledger (Risk R7 Mitigation).

Every AI recommendation, duty-officer Approve/Edit/Override action, alert dispatch, and
community grievance is recorded in an append-only cryptographic chain. Modifying, deleting,
or reordering any historical entry immediately invalidates verify_chain().
"""

from __future__ import annotations

import copy
import hashlib
import hmac
import json
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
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

    def __init__(
        self,
        signing_secret: str = "nigehbaan-pdma-sindh-audit-key-v1",
        storage_path: Path | str | None = None,
    ) -> None:
        self._secret = signing_secret.encode("utf-8")
        self._entries: list[AuditEntry] = []
        self.storage_path: Path | None = Path(storage_path) if storage_path else None
        if self.storage_path is not None and self.storage_path.exists():
            self._load_existing()

    def _load_existing(self) -> None:
        if self.storage_path is None:
            return
        for raw_line in self.storage_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line:
                continue
            obj = json.loads(line)
            self._entries.append(AuditEntry(**obj))

    def _persist_entry(self, entry: AuditEntry) -> None:
        if self.storage_path is None:
            return
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)
        with self.storage_path.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry.to_dict(), ensure_ascii=False) + "\n")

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
        frozen_payload = copy.deepcopy(payload)
        entry_hash = self._compute_hash(
            seq, timestamp_utc, event_type, actor_id, actor_role, frozen_payload, prev_hash
        )
        sig = self._sign(entry_hash)
        entry = AuditEntry(
            seq=seq,
            timestamp_utc=timestamp_utc,
            event_type=event_type,
            actor_id=actor_id,
            actor_role=actor_role,
            payload=frozen_payload,
            prev_hash=prev_hash,
            entry_hash=entry_hash,
            hmac_signature=sig,
        )
        self._entries.append(entry)
        self._persist_entry(entry)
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

    def search_entries(self, query: str = "", event_type: str = "") -> list[dict[str, Any]]:
        q = (query or "").strip().lower()
        ev = (event_type or "").strip().upper()
        results: list[dict[str, Any]] = []
        for entry in self._entries:
            if ev and ev != "ALL" and entry.event_type.upper() != ev:
                continue
            if q:
                haystack = " ".join(
                    [
                        str(entry.seq),
                        entry.event_type,
                        entry.actor_id,
                        entry.actor_role,
                        entry.entry_hash,
                        json.dumps(entry.payload, ensure_ascii=False),
                    ]
                ).lower()
                if q not in haystack:
                    continue
            results.append(entry.to_dict())
        return results

    def find_by_trace(self, identifier: str) -> list[dict[str, Any]]:
        needle = (identifier or "").strip().lower()
        if not needle:
            return []
        matched: list[dict[str, Any]] = []
        for entry in self._entries:
            p = entry.payload
            candidates = [
                str(entry.seq),
                entry.entry_hash,
                str(p.get("trace_id", "")),
                str(p.get("decision_id", "")),
                str(p.get("uc_id", "")),
                str(p.get("ticket_id", "")),
                str(p.get("verification_token", "")),
            ]
            if any(needle == c.lower() or (len(needle) >= 4 and needle in c.lower()) for c in candidates):
                matched.append(entry.to_dict())
        return matched

    def __bool__(self) -> bool:
        return True

    def __len__(self) -> int:
        return len(self._entries)
