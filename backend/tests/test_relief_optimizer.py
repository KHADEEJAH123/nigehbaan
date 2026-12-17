"""Tests for Cutter Social Vulnerability Index, Priority Scoring, and Fairness-Constrained LP."""

import numpy as np

from nigehbaan.data.vulnerability import analyze_data_gaps_and_bias, compute_vulnerability_table
from nigehbaan.models.relief_optimizer import (
    compute_priority_scores,
    optimize_relief_allocation,
    run_weight_sensitivity_analysis,
)


def test_vulnerability_and_data_gap_audit():
    vdf = compute_vulnerability_table()
    assert len(vdf) == 24
    assert (vdf["vulnerability_index"] >= 0.0).all()
    assert (vdf["vulnerability_index"] <= 1.0).all()

    bias = analyze_data_gaps_and_bias(vdf)
    assert bias["pilot_dadu_ucs"] == 8
    # Digital divide in Pakistan: wealthier Q5 has substantially higher female phone ownership than Q1
    assert bias["digital_divide_gap_q5_minus_q1"] > 0.25
    assert bias["mean_vulnerability_sparse_gauge"] > bias["mean_vulnerability_high_gauge"]


def test_fairness_constrained_relief_optimizer():
    vdf = compute_vulnerability_table()
    vdf["forecast_exceedance_norm"] = np.where(vdf["district"].isin(["Dadu", "Qambar Shahdadkot"]), 0.88, 0.62)
    vdf["sar_inundation_pct"] = np.where(vdf["district"].isin(["Dadu", "Qambar Shahdadkot"]), 52.0, 28.0)
    vdf["sar_inundation_norm"] = vdf["sar_inundation_pct"] / 75.0

    scored = compute_priority_scores(vdf)
    assert len(scored["plain_language_explanation"].iloc[0]) > 40

    opt = optimize_relief_allocation(
        scored,
        total_relief_packs=28000,
        min_district_coverage_floor=0.22,
        min_q1_q2_budget_share=0.52,
    )
    fair = opt["fairness_constrained"]
    base = opt["unconstrained_baseline"]

    assert fair["districts_zero_allocation"] == 0
    assert fair["min_district_coverage_rate"] >= 0.219
    assert fair["q1_q2_budget_share"] >= base["q1_q2_budget_share"]
    assert fair["q1_q2_coverage_rate"] >= 0.90 or fair["q1_q2_budget_share"] >= 0.48

    sens = run_weight_sensitivity_analysis(vdf)
    assert len(sens) == 4
    assert sens[0]["spearman_rho_vs_default"] == 1.0
