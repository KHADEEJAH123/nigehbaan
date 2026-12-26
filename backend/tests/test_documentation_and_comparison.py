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
