"""Real-Time Alert Dispatcher (ntfy.sh Mobile/Web Push, Discord/Slack Webhooks, Telegram Bot).

Every real-time dispatch is logged to Nigehbaan's tamper-evident SHA-256 audit ledger.
"""

from __future__ import annotations

import ipaddress
import os
import re
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlparse

import httpx

from nigehbaan.governance.audit_log import TamperEvidentAuditLog

NTFY_PUBLISH_URL = "https://ntfy.sh/"
_TOPIC_RE = re.compile(r"^[A-Za-z0-9_-]{3,64}$")


@dataclass
class DispatchTargets:
    ntfy_topic: str | None = None
    webhook_url: str | None = None
    telegram_bot_token: str | None = None
    telegram_chat_id: str | None = None

    @classmethod
    def with_env_defaults(
        cls,
        *,
        ntfy_topic: str | None = None,
        webhook_url: str | None = None,
        telegram_bot_token: str | None = None,
        telegram_chat_id: str | None = None,
    ) -> DispatchTargets:
        return cls(
            ntfy_topic=(ntfy_topic or os.getenv("NIGEHBAAN_NTFY_TOPIC") or "").strip() or None,
            webhook_url=(webhook_url or os.getenv("NIGEHBAAN_WEBHOOK_URL") or "").strip() or None,
            telegram_bot_token=(telegram_bot_token or os.getenv("NIGEHBAAN_TELEGRAM_BOT_TOKEN") or "").strip() or None,
            telegram_chat_id=(telegram_chat_id or os.getenv("NIGEHBAAN_TELEGRAM_CHAT_ID") or "").strip() or None,
        )

    def has_any(self) -> bool:
        return bool(
            self.ntfy_topic
            or self.webhook_url
            or (self.telegram_bot_token and self.telegram_chat_id)
        )


def validate_ntfy_topic(topic: str) -> str:
    clean = topic.strip()
    if not _TOPIC_RE.match(clean):
        raise ValueError(
            "Invalid ntfy topic. Use 3–64 characters of letters, numbers, '-' or '_' (no spaces or URLs)."
        )
    return clean


def validate_webhook_url(url: str) -> str:
    clean = url.strip()
    parsed = urlparse(clean)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError("Webhook URL must be a valid https:// URL.")
    host = (parsed.hostname or "").lower()
    if host in {"localhost", "127.0.0.1", "0.0.0.0", "::1"}:
        raise ValueError("Localhost webhook targets are not permitted.")
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise ValueError("Private or link-local IP webhook targets are not permitted.")
    except ValueError as exc:
        if "not permitted" in str(exc):
            raise
    return clean


def dispatch_realtime_alert(
    *,
    title: str,
    message: str,
    urdu_summary: str = "",
    warning_level: str = "LEVEL-3 EVACUATE",
    verification_token: str = "DEMO-VERIFIED",
    uc_name: str = "Dadu Pilot",
    district: str = "Dadu",
    targets: DispatchTargets,
    audit_log: TamperEvidentAuditLog | None = None,
    timeout_s: float = 12.0,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Push a real-time alert to configured ntfy.sh, webhook (Discord/Slack), and Telegram channels."""
    if not targets.has_any():
        raise ValueError(
            "No real-time receiver configured. Provide an ntfy_topic, webhook_url, or Telegram bot_token + chat_id."
        )

    deliveries: list[dict[str, Any]] = []
    priority_num = 5 if "LEVEL-3" in warning_level.upper() else 4 if "LEVEL-2" in warning_level.upper() else 3
    full_body = f"{message}\n\n{urdu_summary}".strip() if urdu_summary else message

    owns_client = client is None
    http = client or httpx.Client(timeout=timeout_s)
    try:
        if targets.ntfy_topic:
            topic = validate_ntfy_topic(targets.ntfy_topic)
            try:
                resp = http.post(
                    NTFY_PUBLISH_URL,
                    json={
                        "topic": topic,
                        "title": title,
                        "message": full_body,
                        "priority": priority_num,
                        "tags": ["warning", "droplet", "sindh"],
                    },
                )
                resp.raise_for_status()
                deliveries.append(
                    {
                        "channel": "ntfy",
                        "target": f"https://ntfy.sh/{topic}",
                        "ok": True,
                        "status_code": resp.status_code,
                    }
                )
            except httpx.HTTPError as exc:
                deliveries.append(
                    {"channel": "ntfy", "target": topic, "ok": False, "error": str(exc)}
                )

        if targets.webhook_url:
            hook = validate_webhook_url(targets.webhook_url)
            discord_slack_payload = {
                "username": "Nigehbaan Flood Alert",
                "content": f"**{title}**\n{full_body}",
                "text": f"*{title}*\n{full_body}",
                "nigehbaan": {
                    "uc_name": uc_name,
                    "district": district,
                    "warning_level": warning_level,
                    "verification_token": verification_token,
                },
            }
            try:
                resp = http.post(hook, json=discord_slack_payload)
                resp.raise_for_status()
                deliveries.append(
                    {
                        "channel": "webhook",
                        "target": urlparse(hook).netloc,
                        "ok": True,
                        "status_code": resp.status_code,
                    }
                )
            except httpx.HTTPError as exc:
                deliveries.append(
                    {"channel": "webhook", "target": urlparse(hook).netloc, "ok": False, "error": str(exc)}
                )

        if targets.telegram_bot_token and targets.telegram_chat_id:
            tg_url = f"https://api.telegram.org/bot{targets.telegram_bot_token}/sendMessage"
            try:
                resp = http.post(
                    tg_url,
                    json={
                        "chat_id": targets.telegram_chat_id,
                        "text": f"{title}\n\n{full_body}",
                    },
                )
                resp.raise_for_status()
                deliveries.append(
                    {
                        "channel": "telegram",
                        "target": f"chat:{targets.telegram_chat_id}",
                        "ok": True,
                        "status_code": resp.status_code,
                    }
                )
            except httpx.HTTPError as exc:
                deliveries.append(
                    {"channel": "telegram", "target": f"chat:{targets.telegram_chat_id}", "ok": False, "error": str(exc)}
                )
    finally:
        if owns_client:
            http.close()

    any_ok = any(d["ok"] for d in deliveries)
    if audit_log is not None:
        audit_log.append(
            event_type="REALTIME_ALERT_DISPATCHED",
            actor_id="NIGEHBAAN_DISPATCHER",
            actor_role="SYSTEM",
            payload={
                "uc_name": uc_name,
                "district": district,
                "warning_level": warning_level,
                "verification_token": verification_token,
                "deliveries": deliveries,
            },
        )

    return {
        "dispatched": any_ok,
        "deliveries": deliveries,
    }
