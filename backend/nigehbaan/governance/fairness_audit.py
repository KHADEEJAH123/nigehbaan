"""Disaggregated Fairness Auditing and Hydrological Drift Monitoring (NIST AI RMF Measure/Manage).

Computes:
- Forecast skill (NSE, KGE, POD, FAR, CSI) disaggregated by:
  1. Socio-economic wealth quintile (Q1-Q5)
  2. Hydrological gauge density (Sparse/Ungauged vs. High-Gauge)
  3. Rural vs. Urban status
  4. Pilot Dadu District vs. Provincial Sindh
- Fairness gap checks (e.g., |POD(Q1) - POD(Q5)| <= 0.12 CI gate)
- Conformal 90% prediction interval empirical coverage verification
- Population Stability Index (PSI) input drift detector for Risk R6 retraining triggers
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from nigehbaan.models.lstm_forecaster import (
    compute_kge,
    compute_nse,
    compute_warning_metrics,
)


def evaluate_group_metrics(df: pd.DataFrame, horizon: int = 3) -> dict[str, Any]:
    """Evaluate forecast skill, warning metrics, and 90% conformal coverage on a slice."""
    y_true = df[f"true_d{horizon}_m3s"].to_numpy(dtype=float)
    y_pred = df[f"pred_d{horizon}_m3s"].to_numpy(dtype=float)
    lo = df[f"lo90_d{horizon}_m3s"].to_numpy(dtype=float)
    hi = df[f"hi90_d{horizon}_m3s"].to_numpy(dtype=float)
    y_evt = df[f"true_flood_d{horizon}"].to_numpy(dtype=int)
    y_alt = df[f"alert_d{horizon}"].to_numpy(dtype=int)

    warn = compute_warning_metrics(y_evt, y_alt)
    coverage90 = float(np.mean((y_true >= lo) & (y_true <= hi))) if len(df) > 0 else 0.0

    return {
        "n_samples": int(len(df)),
        "flood_days": int(np.sum(y_evt)),
        "nse": compute_nse(y_true, y_pred),
        "kge": compute_kge(y_true, y_pred),
        "pod": warn["pod"],
        "far": warn["far"],
        "csi": warn["csi"],
        "interval_90_coverage": round(coverage90, 4),
    }


def run_disaggregated_fairness_audit(
    pred_df: pd.DataFrame,
    horizon: int = 3,
    pod_gap_threshold: float = 0.12,
) -> dict[str, Any]:
    """Run full disaggregated fairness audit across quintiles, gauge density, and rural-urban."""
    overall = evaluate_group_metrics(pred_df, horizon=horizon)

    # GloFAS benchmark on the same horizon (d1 or d3)
    glofas_col = f"glofas_d{horizon}_m3s" if f"glofas_d{horizon}_m3s" in pred_df.columns else "glofas_d3_m3s"
    glofas_alert_col = f"glofas_alert_d{horizon}" if f"glofas_alert_d{horizon}" in pred_df.columns else "glofas_alert_d3"
    glofas_warn = compute_warning_metrics(
        pred_df[f"true_flood_d{horizon}"].to_numpy(dtype=int),
        pred_df[glofas_alert_col].to_numpy(dtype=int),
    )
    glofas_benchmark = {
        "nse": compute_nse(pred_df[f"true_d{horizon}_m3s"].to_numpy(), pred_df[glofas_col].to_numpy()),
        "kge": compute_kge(pred_df[f"true_d{horizon}_m3s"].to_numpy(), pred_df[glofas_col].to_numpy()),
        "pod": glofas_warn["pod"],
        "far": glofas_warn["far"],
        "csi": glofas_warn["csi"],
    }

    by_quintile: dict[str, dict[str, Any]] = {}
    for q in sorted(pred_df["wealth_quintile"].unique()):
        by_quintile[f"Q{int(q)}"] = evaluate_group_metrics(
            pred_df[pred_df["wealth_quintile"] == q], horizon=horizon
        )

    by_gauge: dict[str, dict[str, Any]] = {}
    for g_label in ["Sparse/Ungauged", "High-Gauge"]:
        sub = pred_df[pred_df["gauge_density"] == g_label]
        if len(sub) > 0:
            by_gauge[g_label] = evaluate_group_metrics(sub, horizon=horizon)

    by_rural_urban: dict[str, dict[str, Any]] = {}
    for ru in ["Rural", "Urban"]:
        sub = pred_df[pred_df["rural_urban"] == ru]
        if len(sub) > 0:
            by_rural_urban[ru] = evaluate_group_metrics(sub, horizon=horizon)

    pilot_dadu = evaluate_group_metrics(pred_df[pred_df["is_pilot_district"]], horizon=horizon)

    pod_q1 = by_quintile.get("Q1", {}).get("pod", 1.0)
    pod_q5 = by_quintile.get("Q5", {}).get("pod", 1.0)
    pod_gap_q1_q5 = round(abs(pod_q1 - pod_q5), 4)

    pod_sparse = by_gauge.get("Sparse/Ungauged", {}).get("pod", 1.0)
    pod_high = by_gauge.get("High-Gauge", {}).get("pod", 1.0)
    pod_gap_gauge = round(abs(pod_sparse - pod_high), 4)

    # Also compute GloFAS POD gap between Sparse and High-Gauge to show Nigehbaan's equity improvement
    glofas_sparse_sub = pred_df[pred_df["gauge_density"] == "Sparse/Ungauged"]
    glofas_high_sub = pred_df[pred_df["gauge_density"] == "High-Gauge"]
    glofas_pod_sparse = compute_warning_metrics(
        glofas_sparse_sub[f"true_flood_d{horizon}"].to_numpy(dtype=int),
        glofas_sparse_sub[glofas_alert_col].to_numpy(dtype=int),
    )["pod"]
    glofas_pod_high = compute_warning_metrics(
        glofas_high_sub[f"true_flood_d{horizon}"].to_numpy(dtype=int),
        glofas_high_sub[glofas_alert_col].to_numpy(dtype=int),
    )["pod"]

    gate_passed = bool(pod_gap_q1_q5 <= pod_gap_threshold and pod_sparse >= 0.85)

    return {
        "horizon_days": horizon,
        "overall": overall,
        "pilot_dadu": pilot_dadu,
        "glofas_benchmark": {
            **glofas_benchmark,
            "pod_sparse_gauge": glofas_pod_sparse,
            "pod_high_gauge": glofas_pod_high,
            "pod_gap_gauge": round(abs(glofas_pod_sparse - glofas_pod_high), 4),
        },
        "by_wealth_quintile": by_quintile,
        "by_gauge_density": by_gauge,
        "by_rural_urban": by_rural_urban,
        "fairness_summary": {
            "pod_q1": pod_q1,
            "pod_q5": pod_q5,
            "pod_gap_q1_q5": pod_gap_q1_q5,
            "pod_sparse_gauge": pod_sparse,
            "pod_high_gauge": pod_high,
            "pod_gap_gauge": pod_gap_gauge,
            "policy_threshold": pod_gap_threshold,
            "fairness_gate_passed": gate_passed,
        },
    }


def compute_psi_drift(reference: np.ndarray, current: np.ndarray, bins: int = 10) -> dict[str, Any]:
    """Compute Population Stability Index (PSI) to detect climate/hydrological drift (Risk R6)."""
    ref = np.asarray(reference, dtype=float)
    cur = np.asarray(current, dtype=float)
    quantiles = np.linspace(0.0, 1.0, bins + 1)
    edges = np.unique(np.quantile(ref, quantiles))
    if len(edges) < 3:
        edges = np.linspace(float(ref.min()), float(ref.max()) + 1e-6, bins + 1)
    edges[0] = -np.inf
    edges[-1] = np.inf

    ref_hist, _ = np.histogram(ref, bins=edges)
    cur_hist, _ = np.histogram(cur, bins=edges)

    eps = 1e-4
    ref_pct = np.maximum(ref_hist / max(1, len(ref)), eps)
    cur_pct = np.maximum(cur_hist / max(1, len(cur)), eps)
    psi = float(np.sum((cur_pct - ref_pct) * np.log(cur_pct / ref_pct)))

    if psi >= 0.20:
        status = "RETRAIN_TRIGGERED"
    elif psi >= 0.10:
        status = "DRIFT_WARNING"
    else:
        status = "STABLE"

    return {
        "psi": round(psi, 4),
        "status": status,
        "retrain_required": psi >= 0.20,
    }
