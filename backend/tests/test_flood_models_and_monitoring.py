"""Tests for Nigehbaan v2.0: 3-Model Flood Detection Suite, Drift, Forensics, Datasets & NDMA/PDMA."""

from __future__ import annotations

from fastapi.testclient import TestClient

from nigehbaan.api.main import app
from nigehbaan.data.dataset_registry import get_dataset_registry
from nigehbaan.data.sindh_districts import get_sindh_districts_summary
from nigehbaan.evaluation.literature_review import get_literature_review
from nigehbaan.models.flood_detection_suite import get_flood_detection_suite, run_live_flood_inference

client = TestClient(app)


def test_sindh_30_districts_geojson():
    res = client.get("/api/districts/sindh?season=2022")
    assert res.status_code == 200
    data = res.json()
    assert data["total_districts"] == 30
    assert data["calamity_hit_2022_count"] == 24
    assert len(data["geojson"]["features"]) == 30
    assert data["hydrology"]["river_indus"]["geometry"]["type"] == "LineString"
    direct = get_sindh_districts_summary()
    assert direct["total_population_2023"] > 50_000_000


def test_dataset_registry_18_fields():
    reg = get_dataset_registry()
    assert reg["total_datasets"] >= 9
    required = {
        "dataset_id",
        "name",
        "original_source",
        "download_url",
        "provider",
        "acquisition_date",
        "publication_date",
        "spatial_coverage",
        "temporal_coverage",
        "resolution",
        "crs",
        "data_format",
        "version",
        "preprocessing_history",
        "missing_value_stats",
        "quality_checks",
        "licensing",
        "sha256_checksum",
        "associated_model_versions",
    }
    for ds in reg["datasets"]:
        assert required.issubset(ds.keys()), f"Missing fields in {ds['dataset_id']}"
    # Confirm official PMD FFD gauge feed is transparently registered
    ds09 = next(d for d in reg["datasets"] if d["dataset_id"] == "DS-09")
    assert ds09["integration_status"] == "LIVE_OFFICIAL_GAUGE_FEED"


def test_literature_review_verified_papers():
    lit = get_literature_review()
    assert lit["total_papers"] >= 10
    for p in lit["papers"]:
        assert p["doi_or_url"].startswith("https://doi.org/")
        assert p["relevance_to_sindh"]
    assert len(lit["selected_models_rationale"]["selected_three"]) == 3


def test_three_model_comparison_dynamic_selection():
    suite = get_flood_detection_suite()
    assert len(suite["models"]) == 3
    ids = {m["model_id"] for m in suite["models"]}
    assert ids == {"spatial_unet_cnn", "xgboost_flood", "random_forest_flood"}
    # Best model must genuinely have the highest composite_score
    scores = {m["model_id"]: m["composite_score"] for m in suite["models"]}
    assert suite["best_model_id"] == max(scores, key=scores.get)
    for m in suite["models"]:
        met = m["metrics"]
        for k in ("accuracy", "precision", "recall", "f1_score", "iou", "dice_score", "fpr", "fnr", "generalization_unseen_iou"):
            assert 0.0 <= met[k] <= 1.0
        assert len(m["artifact_sha256"]) == 64


def test_live_model_predict_governed_vs_ungoverned():
    # Governed inference returns all 9 stages + explanations + audit entry
    res_gov = client.post(
        "/api/models/live-predict",
        json={"uc_id": "UC-DAD-01", "scenario": "historical_2022", "governance_enabled": True},
    )
    assert res_gov.status_code == 200
    g = res_gov.json()
    assert g["stage_9_traceability"]["logged_to_audit_chain"] is True
    assert g["stage_8_risk_and_explanation"]["explanation_available"] is True
    assert len(g["stage_7_flood_mask"]["predicted_mask"]) == 32
    assert g["stage_7_flood_mask"]["ground_truth_comparison"]["available"] is True

    # Ungoverned inference runs same model but skips audit logging & XAI
    res_ung = client.post(
        "/api/models/live-predict",
        json={"uc_id": "UC-DAD-01", "scenario": "live_telemetry", "governance_enabled": False},
    )
    assert res_ung.status_code == 200
    u = res_ung.json()
    assert u["stage_9_traceability"]["logged_to_audit_chain"] is False
    assert u["stage_8_risk_and_explanation"]["explanation_available"] is False
    assert u["stage_7_flood_mask"]["ground_truth_comparison"]["available"] is False

    # XGBoost TreeSHAP exact attributions check
    xgb_inf = run_live_flood_inference(model_id="xgboost_flood", uc_id="UC-DAD-01")
    assert xgb_inf["stage_8_risk_and_explanation"]["top_feature_attributions"][0]["method"] == "Exact TreeSHAP"

    # Dry-season live telemetry (0 mm rain, 0.31 soil wetness) must NOT trigger flood alert
    dry_inf = run_live_flood_inference(
        model_id="random_forest_flood",
        uc_id="UC-DAD-01",
        scenario="live_telemetry",
        rainfall_5d_mm=0.0,
        soil_moisture=0.31,
        governance_enabled=True,
    )
    assert dry_inf["stage_8_risk_and_explanation"]["classification"] == "NO SIGNIFICANT FLOOD"
    assert dry_inf["stage_8_risk_and_explanation"]["risk_category"] == "Low Risk"
    assert dry_inf["stage_7_flood_mask"]["flood_extent_pct"] < 12.0


def test_drift_and_missed_detections_endpoints():
    d_res = client.get("/api/monitoring/drift")
    assert d_res.status_code == 200
    events = d_res.json()["drift_events"]
    assert len(events) >= 2
    assert "9_recommended_action" in events[0]["investigation_9_questions"]

    m_res = client.get("/api/monitoring/missed-detections")
    assert m_res.status_code == 200
    cases = m_res.json()["cases"]
    assert len(cases) >= 4
    assert cases[0]["evidence_metrics"]["double_bounce_delta_db"] is not None


def test_ndma_pdma_overview_and_rbac_intervention():
    ov = client.get("/api/institutional/overview?season=2022")
    assert ov.status_code == 200
    body = ov.json()
    assert body["connector_disclaimer"]["official_api_connected"] is False
    assert body["connector_disclaimer"]["mode"] == "SIMULATED_MOCK_CONNECTOR"

    # Viewer role must be rejected
    bad = client.post(
        "/api/institutional/interventions",
        json={
            "agency": "DDMA Dadu",
            "district": "Dadu",
            "action_type": "BOAT_DEPLOYMENT",
            "units_deployed": "3 boats",
            "note": "Unauthorized viewer attempt test.",
            "officer_id": "VIEWER-01",
            "officer_role": "COMMUNITY_VIEWER",
        },
    )
    assert bad.status_code == 403

    # DDMA officer allowed
    ok = client.post(
        "/api/institutional/interventions",
        json={
            "agency": "DDMA Dadu",
            "district": "Dadu",
            "action_type": "BOAT_DEPLOYMENT",
            "units_deployed": "3 boats",
            "note": "Pre-positioned rescue boats near Johi bridge.",
            "officer_id": "DDMA-DADU-01",
            "officer_role": "DDMA_OFFICER",
        },
    )
    assert ok.status_code == 200
    assert ok.json()["intervention"]["audit_seq"] >= 1


def test_compute_live_realtime_drift_handles_dry_winter_safely():
    import pandas as pd

    from nigehbaan.data.sindh_catalog import generate_monsoon_timeseries
    from nigehbaan.governance.monitoring import compute_live_realtime_drift

    train_df = pd.concat([generate_monsoon_timeseries(2018, seed=42)], ignore_index=True)
    fake_live = {
        "fetched_at_utc": "2026-12-26T10:00:00+00:00",
        "window": {"current_date": "2026-12-26"},
        "union_councils": [
            {"uc_id": "UC-SUK-02", "district": "Sukkur", "current_discharge_m3s": 1126.2},
            {"uc_id": "UC-DAD-01", "district": "Dadu", "current_discharge_m3s": 0.0},
        ],
        "barrages": [
            {"name": "Sukkur Barrage", "discharge_cusecs": 15370, "discharge_m3s": 435.2, "observed_at_pkt": "26-Dec 06 PKT"},
        ],
        "hydrographs": {
            "UC-SUK-02": [
                {"day_idx": d, "precipitation_mm": 0.0, "soil_moisture": 0.25 if d < -7 else 0.22, "true_m3s": 1100.0 + d}
                for d in range(-14, 1)
            ],
            "UC-DAD-01": [
                {"day_idx": d, "precipitation_mm": 0.0, "soil_moisture": 0.30, "true_m3s": 0.0}
                for d in range(-14, 1)
            ],
        },
    }
    res = compute_live_realtime_drift(fake_live, train_df)
    assert len(res["live_events"]) == 2
    assert res["live_events"][0]["event_id"] == "LIVE-WEEK-OVER-WEEK"
    assert res["live_events"][1]["event_id"] == "LIVE-VS-MONSOON-BASELINE"
    assert res["gauge_vs_model_bias"]["model_to_gauge_ratio"] > 2.0
