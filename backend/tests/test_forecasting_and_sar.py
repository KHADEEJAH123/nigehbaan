"""Tests for Nigehbaan LSTM Rainfall-Runoff Forecaster, Conformal Calibration, and SAR U-Net."""

import pandas as pd

from nigehbaan.data.sindh_catalog import generate_monsoon_timeseries, get_sindh_union_councils
from nigehbaan.governance.fairness_audit import run_disaggregated_fairness_audit
from nigehbaan.models.lstm_forecaster import ForecastConfig, NigehbaanLSTMForecaster
from nigehbaan.models.sar_unet import Sentinel1UNetMapper


def test_lstm_forecaster_skill_uncertainty_and_fairness():
    train_df = pd.concat(
        [generate_monsoon_timeseries(y, seed=42) for y in (2018, 2019, 2020)],
        ignore_index=True,
    )
    cal_df = generate_monsoon_timeseries(2021, seed=42)
    test_2022 = generate_monsoon_timeseries(2022, seed=42)

    model = NigehbaanLSTMForecaster(ForecastConfig(epochs=20, seed=42))
    fit_info = model.fit(train_df, cal_df)
    assert fit_info["train_windows"] > 1000
    assert model.is_fitted

    pred = model.predict_season(test_2022, fairness_aware_thresholds=True)
    # Conformal bounds ordering invariant
    assert (pred["lo90_d3_m3s"] <= pred["pred_d3_m3s"] + 1e-6).all()
    assert (pred["pred_d3_m3s"] <= pred["hi90_d3_m3s"] + 1e-6).all()

    audit = run_disaggregated_fairness_audit(pred, horizon=3)
    assert audit["overall"]["nse"] > 0.70
    assert audit["overall"]["pod"] >= 0.85
    assert audit["fairness_summary"]["fairness_gate_passed"] is True
    assert audit["fairness_summary"]["pod_gap_q1_q5"] <= 0.12

    # SHAP/occlusion attributions returned for Dadu pilot
    shap = model.explain_forecast(test_2022, "UC-DAD-01", target_day_idx=74, horizon_idx=2)
    assert len(shap) == 7
    assert any(abs(item["contribution_m3s"]) > 0 for item in shap)


def test_sar_unet_rural_urban_disaggregation():
    profiles = get_sindh_union_councils()
    mapper = Sentinel1UNetMapper(seed=42)
    mapper.fit(profiles)
    sev = {p.uc_id: 0.65 for p in profiles}
    res = mapper.evaluate_season(2022, sev, profiles)

    assert res["rural_iou"] > 0.75
    assert res["urban_iou"] > 0.50
    # Rural open water should outperform urban double-bounce radar tiles
    assert res["rural_iou"] > res["urban_iou"]
    urban_tiles = [t for t in res["tiles"] if t["rural_urban"] == "Urban"]
    assert all(t["urban_double_bounce_flag"] is True for t in urban_tiles)
