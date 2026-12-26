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

    # Stock cap guardrail via API (30,000 kits > 28,000 provincial stock -> 422 + audited)
    r_over_stock = client.post(
        "/api/hitl/decision",
        json={
            "uc_id": "UC-DAD-01",
            "ai_recommended_packs": 1200,
            "human_action": "EDIT",
            "final_level": "LEVEL-3 EVACUATE",
            "final_packs": 30000,
            "justification": "Confirmed extreme breach with DDMA Dadu control room; requesting emergency dispatch of 30,000 kits.",
            "officer_id": "PDMA-DO-TEST",
            "officer_role": "PDMA_DUTY_OFFICER",
        },
    )
    assert r_over_stock.status_code == 422
    assert "Stock Cap Guardrail Blocked" in r_over_stock.json()["detail"]

    r_stock = client.get("/api/hitl/stock")
    assert r_stock.status_code == 200
    assert r_stock.json()["total_stock_packs"] == 28000

    # Auth & RBAC Sign-In endpoints
    r_bad_login = client.post("/api/auth/login", json={"username": "PDMA-SINDH-DO-04", "password": "wrong-password"})
    assert r_bad_login.status_code == 401

    r_citizen_login = client.post("/api/auth/login", json={"username": "CITIZEN-PUBLIC", "password": ""})
    assert r_citizen_login.status_code == 200
    citizen_token = r_citizen_login.json()["token"]

    # Spoofing officer_role in body while passing Citizen's signed session token must be blocked (403)
    r_spoof_with_token = client.post(
        "/api/hitl/decision",
        headers={"X-Auth-Token": citizen_token},
        json={
            "uc_id": "UC-DAD-01",
            "ai_recommended_packs": 1000,
            "human_action": "APPROVE",
            "final_level": "LEVEL-3 EVACUATE",
            "final_packs": 1000,
            "justification": "Confirmed with DDMA Dadu control room; activating Urdu/Sindhi alerts.",
            "officer_id": "PDMA-SINDH-DO-04",
            "officer_role": "PDMA_DUTY_OFFICER",
        },
    )
    assert r_spoof_with_token.status_code == 403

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
