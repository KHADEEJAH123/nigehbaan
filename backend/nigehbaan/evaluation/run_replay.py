"""End-to-end Retrospective Replay Runner for Nigehbaan (2022 & 2025 Sindh Floods).

Trains the Nigehbaan LSTM Forecaster on 2018-2020 Sindh hydro-meteorological sequences,
calibrates split-conformal 90% intervals on 2021, evaluates out-of-sample on the 2022 and 2025
monsoon flood replays, runs Sentinel-1 SAR U-Net mapping, solves fairness-constrained vs.
unconstrained relief allocation, runs drift/fairness/red-team audits, and exports reproducible
JSON artifacts for both the IEEE paper and the interactive HITL Web Portal.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from nigehbaan.data.dataset_registry import get_dataset_registry
from nigehbaan.data.sindh_catalog import generate_monsoon_timeseries, get_sindh_union_councils
from nigehbaan.data.sindh_districts import get_sindh_districts_summary
from nigehbaan.data.vulnerability import analyze_data_gaps_and_bias, compute_vulnerability_table
from nigehbaan.evaluation.literature_review import get_literature_review
from nigehbaan.governance.alerts import GrievanceChannel, generate_inclusive_alert_packet
from nigehbaan.governance.audit_log import TamperEvidentAuditLog
from nigehbaan.governance.fairness_audit import (
    compute_psi_drift,
    evaluate_group_metrics,
    run_disaggregated_fairness_audit,
)
from nigehbaan.governance.hitl_workflow import DecisionAction, HITLDecisionManager, Role
from nigehbaan.governance.institutional import build_institutional_overview
from nigehbaan.governance.monitoring import compute_multifeature_drift_report
from nigehbaan.governance.red_team import run_red_team_suite
from nigehbaan.models.flood_detection_suite import get_flood_detection_suite
from nigehbaan.models.lstm_forecaster import ForecastConfig, NigehbaanLSTMForecaster
from nigehbaan.models.relief_optimizer import (
    compute_priority_scores,
    optimize_relief_allocation,
    run_weight_sensitivity_analysis,
)
from nigehbaan.models.sar_unet import Sentinel1UNetMapper


def run_full_evaluation(seed: int = 42) -> dict[str, Any]:
    """Execute complete reproducible Nigehbaan training, replay, and governance audit."""
    profiles = get_sindh_union_councils()
    vuln_df = compute_vulnerability_table(profiles)
    bias_report = analyze_data_gaps_and_bias(vuln_df)

    # 1. Build multi-season datasets (Train: 2018-2020, Cal: 2021, Replay Test: 2022 & 2025)
    train_df = pd.concat(
        [generate_monsoon_timeseries(yr, seed=seed) for yr in (2018, 2019, 2020)],
        ignore_index=True,
    )
    cal_df = generate_monsoon_timeseries(2021, seed=seed)
    replay_2022_df = generate_monsoon_timeseries(2022, seed=seed)
    replay_2025_df = generate_monsoon_timeseries(2025, seed=seed)

    # 2. Fit & Calibrate Nigehbaan LSTM Forecaster
    forecaster = NigehbaanLSTMForecaster(ForecastConfig(seed=seed))
    train_info = forecaster.fit(train_df, cal_df)

    # Predict 2022 & 2025 with fairness-aware thresholds AND unmitigated ablation
    pred_2022_gov = forecaster.predict_season(replay_2022_df, fairness_aware_thresholds=True)
    pred_2022_unmit = forecaster.predict_season(replay_2022_df, fairness_aware_thresholds=False)
    pred_2025_gov = forecaster.predict_season(replay_2025_df, fairness_aware_thresholds=True)
    pred_2025_unmit = forecaster.predict_season(replay_2025_df, fairness_aware_thresholds=False)

    # Horizon skill sweep (1 to 5 days lead) for 2022 & 2025
    horizon_skill_2022 = {
        f"d{h}": evaluate_group_metrics(pred_2022_gov, horizon=h) for h in (1, 2, 3, 4, 5)
    }
    horizon_skill_2025 = {
        f"d{h}": evaluate_group_metrics(pred_2025_gov, horizon=h) for h in (1, 2, 3, 4, 5)
    }

    # Disaggregated fairness audits at 3-day lead (core early-warning planning horizon)
    fairness_2022 = run_disaggregated_fairness_audit(pred_2022_gov, horizon=3)
    fairness_2022_unmit = run_disaggregated_fairness_audit(pred_2022_unmit, horizon=3)
    fairness_2025 = run_disaggregated_fairness_audit(pred_2025_gov, horizon=3)
    fairness_2025_unmit = run_disaggregated_fairness_audit(pred_2025_unmit, horizon=3)

    # SHAP-style feature attributions for Dadu pilot peak flood day (UC-DAD-01 Johi)
    johi_2022 = pred_2022_gov[pred_2022_gov["uc_id"] == "UC-DAD-01"].sort_values("day_idx")
    peak_day_idx = int(johi_2022.loc[johi_2022["true_d3_m3s"].idxmax(), "day_idx"])
    shap_johi = forecaster.explain_forecast(replay_2022_df, "UC-DAD-01", peak_day_idx, horizon_idx=2)

    # 3. Sentinel-1 SAR U-Net Flood-Extent Mapping
    sar_mapper = Sentinel1UNetMapper(seed=seed)
    sar_train_info = sar_mapper.fit(profiles)

    def build_peak_severity(pred_df: pd.DataFrame) -> dict[str, float]:
        sev: dict[str, float] = {}
        for uc_id, grp in pred_df.groupby("uc_id"):
            peak_ratio = float((grp["true_d1_m3s"] / grp["flood_threshold_m3s"]).max())
            sev[str(uc_id)] = float(np.clip((peak_ratio - 0.55) / 1.15, 0.08, 0.95))
        return sev

    sar_2022 = sar_mapper.evaluate_season(2022, build_peak_severity(pred_2022_gov), profiles)
    sar_2025 = sar_mapper.evaluate_season(2025, build_peak_severity(pred_2025_gov), profiles)

    # 4. Equitable Relief Prioritisation & Constrained LP Optimiser (2022 & 2025)
    def build_relief_table(pred_df: pd.DataFrame, sar_res: dict[str, Any]) -> pd.DataFrame:
        sar_map = {t["uc_id"]: t["pred_inundation_pct"] for t in sar_res["tiles"]}
        peak_exc = (
            pred_df.groupby("uc_id")
            .apply(
                lambda g: float((g["pred_d3_m3s"] / g["flood_threshold_m3s"]).max()),
                include_groups=False,
            )
            .to_dict()
        )
        tbl = vuln_df.copy()
        tbl["peak_forecast_ratio"] = tbl["uc_id"].map(peak_exc)
        tbl["forecast_exceedance_norm"] = np.clip((tbl["peak_forecast_ratio"] - 0.6) / 1.1, 0.0, 1.0)
        tbl["sar_inundation_pct"] = tbl["uc_id"].map(sar_map)
        tbl["sar_inundation_norm"] = np.clip(tbl["sar_inundation_pct"] / 75.0, 0.0, 1.0)
        return tbl

    relief_tbl_2022 = build_relief_table(pred_2022_gov, sar_2022)
    scored_2022 = compute_priority_scores(relief_tbl_2022)
    opt_2022 = optimize_relief_allocation(
        scored_2022,
        total_relief_packs=32000,
        min_district_coverage_floor=0.22,
        min_q1_q2_budget_share=0.52,
    )
    sensitivity_2022 = run_weight_sensitivity_analysis(relief_tbl_2022)

    relief_tbl_2025 = build_relief_table(pred_2025_gov, sar_2025)
    scored_2025 = compute_priority_scores(relief_tbl_2025)
    opt_2025 = optimize_relief_allocation(
        scored_2025,
        total_relief_packs=28000,
        min_district_coverage_floor=0.22,
        min_q1_q2_budget_share=0.50,
    )

    # 5. Hydrological Climate Drift Monitor (PSI + KS Two-Sample: 2018-2020 train vs 2022 & 2025)
    drift_2022 = compute_psi_drift(
        train_df["rainfall_mm"].to_numpy(), replay_2022_df["rainfall_mm"].to_numpy()
    )
    drift_2025 = compute_psi_drift(
        train_df["rainfall_mm"].to_numpy(), replay_2025_df["rainfall_mm"].to_numpy()
    )

    # 5b. Three-Model Flood Detection Suite (Spatial U-Net CNN vs XGBoost vs Random Forest)
    flood_suite = get_flood_detection_suite()
    best_id = flood_suite["best_model_id"]
    best_ver = "1.0.0"

    drift_inv_2022 = compute_multifeature_drift_report(
        train_df,
        replay_2022_df,
        target_label="2022 Mega-Flood",
        model_id=best_id,
        model_version=best_ver,
        dataset_ref_version="sindh-hydro-2018-2020@1.0.0",
        dataset_cur_version="sindh-hydro-2022@1.0.0",
        perf_delta_summary=(
            f"LSTM 3d NSE={fairness_2022['overall']['nse']:.3f}, POD={fairness_2022['overall']['pod']:.3f} "
            f"(Unmitigated Q1 POD={fairness_2022_unmit['fairness_summary']['pod_q1']:.3f} vs Governed={fairness_2022['fairness_summary']['pod_q1']:.3f})"
        ),
        onset_date="2022-07-31 (mid-monsoon cloudburst intensification)",
    )
    drift_inv_2025 = compute_multifeature_drift_report(
        train_df,
        replay_2025_df,
        target_label="2025 Monsoon Replay",
        model_id=best_id,
        model_version=best_ver,
        dataset_ref_version="sindh-hydro-2018-2020@1.0.0",
        dataset_cur_version="sindh-hydro-2025@1.0.0",
        perf_delta_summary=(
            f"LSTM 3d NSE={fairness_2025['overall']['nse']:.3f}, POD={fairness_2025['overall']['pod']:.3f} "
            f"(Unmitigated Q1 POD={fairness_2025_unmit['fairness_summary']['pod_q1']:.3f} vs Governed={fairness_2025['fairness_summary']['pod_q1']:.3f})"
        ),
        onset_date="2025-07-28 (multi-pulse Indus & hill-torrent wave)",
    )

    sindh_districts_2022 = get_sindh_districts_summary(season="2022")
    dataset_reg = get_dataset_registry()
    lit_review = get_literature_review()
    inst_overview_2022 = build_institutional_overview(season="2022")

    # 6. Automated Red-Team Security & Governance Suite
    red_team = run_red_team_suite()

    # 7. Simulated Tabletop HITL Exercise & Inclusive Multilingual Alert Generation
    audit_log = TamperEvidentAuditLog()
    hitl = HITLDecisionManager(audit_log)
    grievances = GrievanceChannel(audit_log)

    tabletop_actions = [
        (
            "UC-DAD-01",
            DecisionAction.APPROVE,
            "LEVEL-3 EVACUATE",
            None,
            "Confirmed Nai Gaj hill-torrent inflow surge with DDMA Johi; activating LHW & mosque evacuation cascade.",
        ),
        (
            "UC-DAD-02",
            DecisionAction.EDIT,
            "LEVEL-3 EVACUATE",
            1.15,
            "Increased pack allocation by 15% after UC focal person reported road cut-off near Chhinni bridge.",
        ),
        (
            "UC-DAD-03",
            DecisionAction.APPROVE,
            "LEVEL-3 EVACUATE",
            None,
            "Consistent with RBOD water level telemetry and UNOSAT inundation footprint in K.N. Shah.",
        ),
        (
            "UC-DAD-07",
            DecisionAction.OVERRIDE,
            "LEVEL-2 WATCH",
            0.85,
            "Downgraded from Level-3 to Level-2 Watch: Dadu ring bund reinforced and SAR urban double-bounce flag verified.",
        ),
        (
            "UC-QSK-01",
            DecisionAction.APPROVE,
            "LEVEL-3 EVACUATE",
            None,
            "Verified extreme rainfall anomaly with sparse gauge safeguard; dispatching verified Sindhi voice alerts.",
        ),
        (
            "UC-JAC-01",
            DecisionAction.EDIT,
            "LEVEL-2 WATCH",
            1.10,
            "Added 10% buffer medical & shelter kits for Q1 rural hamlets lacking direct road access in Thul.",
        ),
    ]

    alloc_by_uc = {row["uc_id"]: row for row in opt_2022["allocations"]}
    profile_by_uc = {p.uc_id: p for p in profiles}
    sample_alerts = []

    for uc_id, action, final_lvl, mult, just in tabletop_actions:
        rec = alloc_by_uc[uc_id]
        ai_packs = int(rec["fair_packs"])
        final_packs = int(round(ai_packs * mult)) if mult else ai_packs
        dec = hitl.submit_decision(
            uc_id=uc_id,
            uc_name=rec["uc_name"],
            district=rec["district"],
            decision_type="FLOOD_WARNING_AND_RELIEF",
            ai_recommended_level="LEVEL-3 EVACUATE",
            ai_recommended_packs=ai_packs,
            human_action=action,
            final_level=final_lvl,
            final_packs=final_packs,
            justification=just,
            officer_id="PDMA-SINDH-DO-04",
            officer_role=Role.PDMA_DUTY_OFFICER,
        )
        p = profile_by_uc[uc_id]
        uc_peak = pred_2022_gov[pred_2022_gov["uc_id"] == uc_id].sort_values("true_d3_m3s").iloc[-1]
        sample_alerts.append(
            generate_inclusive_alert_packet(
                uc_id=uc_id,
                uc_name=p.uc_name,
                district=p.district,
                warning_level=final_lvl,
                lead_days=3,
                expected_peak_m3s=float(uc_peak["pred_d3_m3s"]),
                uncertainty_lo_m3s=float(uc_peak["lo90_d3_m3s"]),
                uncertainty_hi_m3s=float(uc_peak["hi90_d3_m3s"]),
                female_phone_ownership_pct=p.female_phone_ownership_pct,
                sender_id=dec.sender_id,
                verification_token=dec.verification_token,
            ).to_dict()
        )

    grievances.submit_grievance(
        uc_id="UC-DAD-02",
        district="Dadu",
        category="DISSEMINATION_BARRIER",
        language="Sindhi",
        description="Women-headed households in Chhinni west hamlet received SMS late; requested earlier mosque & LHW announcement.",
    )
    grievances.submit_grievance(
        uc_id="UC-QSK-02",
        district="Qambar Shahdadkot",
        category="INEQUITABLE_RELIEF",
        language="Urdu",
        description="Qubo Saeed Khan border villages request verification of boat access and drinking water pack allocation.",
    )

    # Hydrograph series for Dadu Pilot UC-DAD-01 (2022 & 2025) for plots & web portal
    def extract_series(pred_df: pd.DataFrame, uc_id: str) -> list[dict[str, Any]]:
        sub = pred_df[pred_df["uc_id"] == uc_id].sort_values("day_idx")
        return [
            {
                "day_idx": int(r["day_idx"]),
                "date": str(r["date"]),
                "true_m3s": float(r["true_d3_m3s"]),
                "pred_m3s": float(r["pred_d3_m3s"]),
                "lo90_m3s": float(r["lo90_d3_m3s"]),
                "hi90_m3s": float(r["hi90_d3_m3s"]),
                "glofas_m3s": float(r["glofas_d3_m3s"]),
                "threshold_m3s": float(r["flood_threshold_m3s"]),
                "alert_issued": int(r["alert_d3"]),
            }
            for _, r in sub.iterrows()
        ]

    # Overall CI Governance Gate Verdict
    governance_kpis = hitl.governance_metrics()
    ci_gates = {
        "fairness_2022_passed": fairness_2022["fairness_summary"]["fairness_gate_passed"],
        "fairness_2025_passed": fairness_2025["fairness_summary"]["fairness_gate_passed"],
        "relief_min_district_floor_passed": opt_2022["fairness_constrained"]["districts_zero_allocation"] == 0,
        "relief_q1_q2_equity_passed": opt_2022["fairness_constrained"]["q1_q2_budget_share"] >= 0.48,
        "hitl_100pct_signoff_passed": governance_kpis["signed_signoff_rate"] == 1.0,
        "audit_hash_chain_passed": governance_kpis["audit_chain_verified"],
        "red_team_100pct_blocked": red_team["all_controls_passed"],
    }
    ci_gates["all_gates_passed"] = all(ci_gates.values())

    return {
        "metadata": {
            "system": "Nigehbaan v1.0.0",
            "pilot_district": "Dadu, Sindh, Pakistan",
            "benchmark_districts": sorted(vuln_df["district"].unique().tolist()),
            "seed": seed,
            "frameworks": ["NIST AI RMF 1.0", "ISO/IEC 42001:2023", "Pakistan National AI Policy 2025"],
        },
        "data_bias_report": bias_report,
        "training_summary": {
            "lstm": train_info,
            "sar_unet": sar_train_info,
        },
        "replay_2022": {
            "horizon_skill": horizon_skill_2022,
            "fairness_governed": fairness_2022,
            "fairness_unmitigated_ablation": fairness_2022_unmit,
            "sar_unet": sar_2022,
            "relief_optimization": opt_2022,
            "weight_sensitivity": sensitivity_2022,
            "drift_vs_train": drift_2022,
            "dadu_johi_hydrograph": extract_series(pred_2022_gov, "UC-DAD-01"),
            "dadu_kns_hydrograph": extract_series(pred_2022_gov, "UC-DAD-03"),
            "dadu_johi_shap_drivers": shap_johi,
        },
        "replay_2025": {
            "horizon_skill": horizon_skill_2025,
            "fairness_governed": fairness_2025,
            "fairness_unmitigated_ablation": fairness_2025_unmit,
            "sar_unet": sar_2025,
            "relief_optimization": opt_2025,
            "drift_vs_train": drift_2025,
            "dadu_johi_hydrograph": extract_series(pred_2025_gov, "UC-DAD-01"),
        },
        "governance": {
            "hitl_kpis": governance_kpis,
            "tabletop_decisions": hitl.list_decisions(),
            "audit_log_entries": audit_log.list_entries(),
            "sample_multilingual_alerts": sample_alerts,
            "community_grievances": grievances.list_grievances(),
            "red_team_suite": red_team,
        },
        "model_comparison": flood_suite,
        "literature_review": lit_review,
        "dataset_registry": dataset_reg,
        "sindh_districts": sindh_districts_2022,
        "drift_investigations": [drift_inv_2022, drift_inv_2025],
        "institutional_overview": inst_overview_2022,
        "ci_governance_gates": ci_gates,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Nigehbaan retrospective replay & governance audit.")
    parser.add_argument(
        "--out-json",
        type=Path,
        default=Path("evaluation_results.json"),
        help="Path to write full evaluation JSON output.",
    )
    parser.add_argument(
        "--frontend-snapshot",
        type=Path,
        default=None,
        help="Optional path to export TypeScript snapshot module for the React web portal.",
    )
    parser.add_argument(
        "--enforce-gates",
        action="store_true",
        help="Exit with non-zero status if any AI governance/fairness CI gate fails.",
    )
    args = parser.parse_args()

    results = run_full_evaluation(seed=42)
    args.out_json.parent.mkdir(parents=True, exist_ok=True)
    args.out_json.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")

    if args.frontend_snapshot is not None:
        args.frontend_snapshot.parent.mkdir(parents=True, exist_ok=True)
        ts_content = (
            "// Auto-generated from backend/nigehbaan/evaluation/run_replay.py (deterministic seed=42)\n"
            "/* eslint-disable */\n"
            f"export const EVALUATION_SNAPSHOT = {json.dumps(results, indent=2, ensure_ascii=False)} as const;\n"
        )
        args.frontend_snapshot.write_text(ts_content, encoding="utf-8")

    gates = results["ci_governance_gates"]
    print("=== NIGEHBAAN AI GOVERNANCE & EVALUATION SUMMARY ===")
    f22 = results["replay_2022"]["fairness_governed"]
    f25 = results["replay_2025"]["fairness_governed"]
    opt22 = results["replay_2022"]["relief_optimization"]
    print(
        f"2022 Replay (3-day lead): NSE={f22['overall']['nse']:.3f}, KGE={f22['overall']['kge']:.3f}, "
        f"POD={f22['overall']['pod']:.3f}, POD Gap(Q1-Q5)={f22['fairness_summary']['pod_gap_q1_q5']:.3f}"
    )
    print(
        f"2025 Replay (3-day lead): NSE={f25['overall']['nse']:.3f}, KGE={f25['overall']['kge']:.3f}, "
        f"POD={f25['overall']['pod']:.3f}, POD Gap(Q1-Q5)={f25['fairness_summary']['pod_gap_q1_q5']:.3f}"
    )
    print(
        f"SAR U-Net 2022 IoU: Rural={results['replay_2022']['sar_unet']['rural_iou']:.3f}, "
        f"Urban={results['replay_2022']['sar_unet']['urban_iou']:.3f}"
    )
    print(
        f"Relief Equity 2022: Q1-Q2 Share Base={opt22['unconstrained_baseline']['q1_q2_budget_share']:.3f} -> "
        f"Fair={opt22['fairness_constrained']['q1_q2_budget_share']:.3f} | "
        f"Min District Cov Base={opt22['unconstrained_baseline']['min_district_coverage_rate']:.3f} -> "
        f"Fair={opt22['fairness_constrained']['min_district_coverage_rate']:.3f}"
    )
    print(f"Red-Team Suite: {results['governance']['red_team_suite']['blocked_count']}/{results['governance']['red_team_suite']['total_tests']} attacks blocked")
    print(f"All CI Governance Gates Passed: {gates['all_gates_passed']}")

    if args.enforce_gates and not gates["all_gates_passed"]:
        failed = [k for k, v in gates.items() if not v]
        raise SystemExit(f"CI GOVERNANCE GATE FAILED: {failed}")


if __name__ == "__main__":
    main()
