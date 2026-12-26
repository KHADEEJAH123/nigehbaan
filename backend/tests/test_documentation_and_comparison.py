"""Tests for 5-layer pipeline governance comparison and EU documentation forms."""

from __future__ import annotations

from fastapi.testclient import TestClient

from nigehbaan.api.main import app
from nigehbaan.evaluation.run_replay import run_full_evaluation
from nigehbaan.governance.documentation_forms import (
    build_pipeline_comparison,
    get_dataset_governance_form,
    get_model_documentation_forms,
)


def test_build_pipeline_comparison_all_layers_and_metrics() -> None:
    ev = run_full_evaluation(seed=42)
    comp = build_pipeline_comparison(ev)

    layer_ids = [layer["id"] for layer in comp["layers"]]
    assert layer_ids == ["dataset", "preprocessing", "model", "decision_hitl", "output"]
    for layer in comp["layers"]:
        assert len(layer["controls"]) >= 3
        for ctrl in layer["controls"]:
            assert ctrl["without_governance"]
            assert ctrl["with_governance"]
            assert ctrl["measured_impact"]

    m22 = {m["id"]: m for m in comp["quantitative_chart_metrics"]["2022"]}
    assert m22["q1_q2_aid_share"]["with_gov"] > m22["q1_q2_aid_share"]["without_gov"]
    assert m22["rural_coverage"]["with_gov"] > m22["rural_coverage"]["without_gov"]
    assert m22["red_team_block_rate"]["with_gov"] == 100.0
    assert m22["red_team_block_rate"]["without_gov"] == 0.0
    assert m22["hitl_signoff_rate"]["with_gov"] == 100.0


def test_dataset_governance_form_structure_and_audience_flags() -> None:
    ev = run_full_evaluation(seed=42)
    form = get_dataset_governance_form(ev)

    assert form["form_id"] == "NGB-FORM-DS-001"
    assert len(form["sections"]) == 9
    assert len(form["change_log"]) >= 2
    assert len(form["approvals"]) == 4

    for sec in form["sections"]:
        assert sec["fields"]
        for f in sec["fields"]:
            aud = f["audience"]
            assert set(aud.keys()) == {"gov", "reg", "du"}
            assert all(isinstance(v, bool) for v in aud.values())


def test_model_documentation_forms_three_models_and_sections() -> None:
    ev = run_full_evaluation(seed=42)
    forms = get_model_documentation_forms(ev)

    assert forms["form_id"] == "NGB-FORM-MOD-001"
    keys = [m["model_key"] for m in forms["models"]]
    assert keys == ["lstm", "sar_unet", "relief_lp"]

    for model in forms["models"]:
        assert len(model["sections"]) == 8
        for sec in model["sections"]:
            assert sec["fields"]
            for f in sec["fields"]:
                aud = f["audience"]
                assert set(aud.keys()) == {"aio", "ncas", "dps"}
                assert all(isinstance(v, bool) for v in aud.values())


def test_api_governance_comparison_and_forms_endpoints() -> None:
    client = TestClient(app)

    r_comp = client.get("/api/governance/comparison")
    assert r_comp.status_code == 200
    body_comp = r_comp.json()
    assert len(body_comp["layers"]) == 5
    assert "2022" in body_comp["quantitative_chart_metrics"]
    assert "2025" in body_comp["quantitative_chart_metrics"]

    r_forms = client.get("/api/governance/forms")
    assert r_forms.status_code == 200
    body_forms = r_forms.json()
    assert len(body_forms["dataset_form"]["sections"]) == 9
    assert len(body_forms["model_forms"]["models"]) == 3


def test_audit_log_jsonl_persistence_and_search(tmp_path) -> None:
    from nigehbaan.governance.audit_log import TamperEvidentAuditLog

    log_file = tmp_path / "audit_ledger.jsonl"
    log1 = TamperEvidentAuditLog(storage_path=log_file)
    log1.append("HITL_DECISION_SIGNED", "PDMA-DO-01", "PDMA_DUTY_OFFICER", {"uc_id": "UC-DAD-01", "decision_id": "DEC-0001"})
    log1.append("COMMUNITY_GRIEVANCE_LOGGED", "ANON", "COMMUNITY_MEMBER", {"uc_id": "UC-QSK-02", "ticket_id": "GRV-0001"})
    assert log_file.exists()

    log2 = TamperEvidentAuditLog(storage_path=log_file)
    assert len(log2) == 2
    ok, _ = log2.verify_chain()
    assert ok is True
    assert len(log2.search_entries(query="UC-DAD-01")) == 1
    assert len(log2.search_entries(event_type="COMMUNITY_GRIEVANCE_LOGGED")) == 1
    assert len(log2.find_by_trace("DEC-0001")) == 1


def test_api_audit_logs_and_trace_endpoint() -> None:
    client = TestClient(app)

    submit = client.post(
        "/api/hitl/decision",
        json={
            "uc_id": "UC-DAD-01",
            "ai_recommended_packs": 2400,
            "human_action": "APPROVE",
            "final_level": "LEVEL-3 EVACUATE",
            "final_packs": 2400,
            "justification": "Traceability verification test with DDMA Johi focal person confirmation.",
            "officer_id": "PDMA-TRACE-TEST",
            "officer_role": "PDMA_DUTY_OFFICER",
        },
    )
    assert submit.status_code == 200
    dec = submit.json()["decision"]
    assert dec["trace_id"].startswith("TRC-UC-DAD-01-")

    r_logs = client.get("/api/audit/logs", params={"q": dec["decision_id"]})
    assert r_logs.status_code == 200
    logs_body = r_logs.json()
    assert logs_body["verified"] is True
    assert len(logs_body["manifests"]["dataset"]["sha256"]) == 64
    assert len(logs_body["manifests"]["models"]["lstm"]["sha256"]) == 64
    assert logs_body["matched_count"] >= 1

    r_trace = client.get(f"/api/audit/trace/{dec['trace_id']}")
    assert r_trace.status_code == 200
    trace_body = r_trace.json()
    assert trace_body["traceback"] is not None
    assert trace_body["traceback"]["dataset_point"]["uc_id"] == "UC-DAD-01"
    assert trace_body["traceback"]["hitl_decision"]["decision_id"] == dec["decision_id"]
