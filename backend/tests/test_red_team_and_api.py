"""Tests for Automated Red-Team Suite and FastAPI Governance Endpoints."""

from fastapi.testclient import TestClient

from nigehbaan.api.main import app
from nigehbaan.governance.red_team import run_red_team_suite


def test_red_team_suite_blocks_all_attacks():
    report = run_red_team_suite()
    assert report["total_tests"] == 6
    assert report["blocked_count"] == 6
    assert report["all_controls_passed"] is True


def test_fastapi_endpoints_end_to_end():
    client = TestClient(app)

    r_health = client.get("/api/health")
    assert r_health.status_code == 200
    assert r_health.json()["audit_chain_verified"] is True

    r_rt = client.get("/api/governance/red-team")
    assert r_rt.status_code == 200
    assert r_rt.json()["all_controls_passed"] is True

    # RBAC denial via API
    r_deny = client.post(
        "/api/hitl/decision",
        json={
            "uc_id": "UC-DAD-01",
            "ai_recommended_packs": 1200,
            "human_action": "APPROVE",
            "final_level": "LEVEL-3 EVACUATE",
            "final_packs": 1200,
            "justification": "Trying to bypass PDMA officer requirement from viewer role.",
            "officer_id": "guest-01",
            "officer_role": "COMMUNITY_VIEWER",
        },
    )
    assert r_deny.status_code == 403

    # Valid PDMA duty officer sign-off
    r_ok = client.post(
        "/api/hitl/decision",
        json={
            "uc_id": "UC-DAD-01",
            "ai_recommended_packs": 1200,
            "human_action": "APPROVE",
            "final_level": "LEVEL-3 EVACUATE",
            "final_packs": 1200,
            "justification": "Confirmed with DDMA Dadu control room; activating Urdu/Sindhi alerts.",
            "officer_id": "PDMA-DO-TEST",
            "officer_role": "PDMA_DUTY_OFFICER",
        },
    )
    assert r_ok.status_code == 200
    body = r_ok.json()
    assert body["decision"]["verification_token"]
    assert "ٻوڏ" in body["alert_packet"]["sms_sindhi"]

    # Audit log verify endpoint
    r_verify = client.get("/api/audit/verify")
    assert r_verify.status_code == 200
    assert r_verify.json()["verified"] is True

    # Community grievance endpoint
    r_grv = client.post(
        "/api/grievances",
        json={
            "uc_id": "UC-DAD-02",
            "district": "Dadu",
            "category": "MISSED_WARNING",
            "language": "Urdu",
            "description": "Hill torrent warning did not reach western hamlet on time.",
        },
    )
    assert r_grv.status_code == 200
    assert r_grv.json()["ticket"]["ticket_id"].startswith("GRV-")
