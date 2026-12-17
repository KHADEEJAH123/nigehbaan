"""Offline tests for real-time alert dispatcher (ntfy.sh, Webhook, Telegram) & API endpoints."""

from __future__ import annotations

import json
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from nigehbaan.api import main as api_main
from nigehbaan.governance.audit_log import TamperEvidentAuditLog
from nigehbaan.governance.dispatcher import (
    DispatchTargets,
    dispatch_realtime_alert,
    validate_ntfy_topic,
    validate_webhook_url,
)


def _mock_dispatch_transport(recorded: list[dict[str, Any]]) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        recorded.append(
            {
                "url": str(request.url),
                "body": json.loads(request.content.decode("utf-8")),
            }
        )
        return httpx.Response(200, json={"ok": True, "id": "msg-123"})

    return httpx.MockTransport(handler)


def test_dispatch_realtime_alert_all_channels_and_audit():
    recorded: list[dict[str, Any]] = []
    audit = TamperEvidentAuditLog()
    targets = DispatchTargets(
        ntfy_topic="nigehbaan-sindh-test",
        webhook_url="https://discord.com/api/webhooks/123/abc",
        telegram_bot_token="123456:TESTTOKEN",
        telegram_chat_id="-100999",
    )
    with httpx.Client(transport=_mock_dispatch_transport(recorded)) as client:
        res = dispatch_realtime_alert(
            title="Test Flood Alert",
            message="Evacuate Johi immediately.",
            urdu_summary="فوری محفوظ مقام پر منتقل ہوں۔",
            targets=targets,
            audit_log=audit,
            client=client,
        )

    assert res["dispatched"] is True
    assert len(res["deliveries"]) == 3
    assert all(d["ok"] for d in res["deliveries"])
    assert len(recorded) == 3
    assert recorded[0]["body"]["topic"] == "nigehbaan-sindh-test"
    assert "discord.com" in recorded[1]["url"]
    assert "api.telegram.org" in recorded[2]["url"]
    ok, _ = audit.verify_chain()
    assert ok is True
    assert len(audit) == 1


def test_dispatcher_rejects_invalid_topics_and_ssrf_urls():
    with pytest.raises(ValueError):
        validate_ntfy_topic("bad topic with spaces")
    with pytest.raises(ValueError):
        validate_webhook_url("http://localhost:8000/hook")
    with pytest.raises(ValueError):
        validate_webhook_url("https://169.254.169.254/latest/meta-data")


def test_api_alerts_test_and_hitl_autodispatch(monkeypatch):
    recorded: list[dict[str, Any]] = []

    def fake_dispatch(**kwargs):
        with httpx.Client(transport=_mock_dispatch_transport(recorded)) as client:
            kwargs["client"] = client
            return dispatch_realtime_alert(**kwargs)

    monkeypatch.setattr(api_main, "dispatch_realtime_alert", fake_dispatch)
    client = TestClient(api_main.app)

    r_test = client.post("/api/alerts/test", json={"ntfy_topic": "nigehbaan-test-room"})
    assert r_test.status_code == 200
    assert r_test.json()["dispatched"] is True
    assert recorded[-1]["body"]["topic"] == "nigehbaan-test-room"

    r_hitl = client.post(
        "/api/hitl/decision",
        json={
            "uc_id": "UC-DAD-01",
            "ai_recommended_packs": 1200,
            "human_action": "APPROVE",
            "final_level": "LEVEL-3 EVACUATE",
            "final_packs": 1200,
            "justification": "Confirmed live river surge with DDMA Dadu; pushing real-time alert.",
            "officer_id": "PDMA-DO-01",
            "officer_role": "PDMA_DUTY_OFFICER",
            "notify_ntfy_topic": "nigehbaan-dadu-live",
        },
    )
    assert r_hitl.status_code == 200
    body = r_hitl.json()
    assert body["realtime_dispatch"]["dispatched"] is True
    assert recorded[-1]["body"]["topic"] == "nigehbaan-dadu-live"
