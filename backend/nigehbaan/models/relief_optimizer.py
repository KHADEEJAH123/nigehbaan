"""Equitable, Explainable Relief-Prioritisation and Fairness-Constrained Optimiser.

Design aligned with Section 7.3 & Risk R2 of the Nigehbaan Proposal:
- Deliberately interpretable priority score (no black-box allocation):
      S_i = w_H * Hazard_i + w_E * Exposure_i + w_V * Vulnerability_i
- Linear Programming (HiGHS) allocation comparing:
  (1) Unconstrained Efficiency Baseline (maximises population-weighted exposure/hazard only,
      which systematically crowds out sparse rural union councils in favour of dense cities), vs.
  (2) Nigehbaan Fairness-Constrained Optimiser enforcing:
      - Minimum coverage floor per affected district (prevents district neglect)
      - Minimum allocation share (>= 45%) to Q1-Q2 high-vulnerability union councils
      - Per-UC realistic demand caps
- Plain-language explanation generated for every union council recommendation.
- Weight sensitivity analysis quantifying rank stability (Spearman rho) across stakeholder presets.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from scipy.optimize import linprog
from scipy.stats import spearmanr


@dataclass(frozen=True)
class PriorityWeights:
    hazard: float = 0.40
    exposure: float = 0.25
    vulnerability: float = 0.35

    def validate(self) -> None:
        total = self.hazard + self.exposure + self.vulnerability
        if not np.isclose(total, 1.0, atol=1e-6):
            raise ValueError(f"Priority weights must sum to 1.0, got {total:.4f}")


def compute_priority_scores(
    uc_table: pd.DataFrame,
    weights: PriorityWeights | None = None,
) -> pd.DataFrame:
    """Compute transparent Hazard x Exposure x Vulnerability priority scores and explanations."""
    w = weights or PriorityWeights()
    w.validate()
    df = uc_table.copy()

    # Hazard combines forecast peak exceedance ratio and mapped SAR inundation fraction
    df["hazard_index"] = np.clip(
        0.55 * df["forecast_exceedance_norm"] + 0.45 * df["sar_inundation_norm"],
        0.0,
        1.0,
    ).round(4)

    df["priority_score"] = (
        w.hazard * df["hazard_index"]
        + w.exposure * df["exposure_index"]
        + w.vulnerability * df["vulnerability_index"]
    ).round(4)

    # Demand in relief packs (1 family relief pack per ~25 affected residents)
    affected_pop = df["population"] * np.clip(df["sar_inundation_pct"] / 100.0, 0.05, 0.85)
    df["estimated_affected_pop"] = affected_pop.round(0).astype(int)
    df["relief_pack_demand"] = np.maximum(200, (affected_pop / 25.0).round(0)).astype(int)

    # Plain-language explanation per union council
    explanations: list[str] = []
    for _, row in df.iterrows():
        c_h = w.hazard * row["hazard_index"]
        c_e = w.exposure * row["exposure_index"]
        c_v = w.vulnerability * row["vulnerability_index"]
        drivers = sorted(
            [
                ("flood hazard & SAR inundation", c_h),
                ("social vulnerability (housing, literacy & digital gap)", c_v),
                ("exposed population size", c_e),
            ],
            key=lambda x: x[1],
            reverse=True,
        )
        top_driver, second_driver = drivers[0][0], drivers[1][0]
        gauge_note = (
            "Sparsely gauged catchment (recall-priority safeguard active)."
            if row["gauge_density"] == "Sparse/Ungauged"
            else "Barrage-gauged basin."
        )
        explanations.append(
            f"Ranked primarily due to {top_driver} ({drivers[0][1]:.2f}) and "
            f"{second_driver} ({drivers[1][1]:.2f}); estimated {int(row['estimated_affected_pop']):,} "
            f"affected residents (Wealth Q{int(row['wealth_quintile'])}, {row['rural_urban']}). {gauge_note}"
        )

    df["plain_language_explanation"] = explanations
    df = df.sort_values("priority_score", ascending=False).reset_index(drop=True)
    df["priority_rank"] = np.arange(1, len(df) + 1)
    return df


def optimize_relief_allocation(
    scored_df: pd.DataFrame,
    total_relief_packs: int = 35000,
    min_district_coverage_floor: float = 0.20,
    min_q1_q2_budget_share: float = 0.50,
) -> dict[str, Any]:
    """Solve both Unconstrained Baseline and Nigehbaan Fairness-Constrained LP allocations."""
    df = scored_df.copy().reset_index(drop=True)
    n = len(df)
    demand = df["relief_pack_demand"].to_numpy(dtype=float)
    effective_budget = float(min(total_relief_packs, int(demand.sum())))

    # --- 1. Unconstrained Efficiency Baseline (urban/exposure-heavy without fairness floors) ---
    # Typical pure-exposure/asset triage weights population density & hazard without vulnerability floor
    baseline_utility = (
        0.55 * df["exposure_index"].to_numpy()
        + 0.45 * df["hazard_index"].to_numpy()
    )
    res_base = linprog(
        c=-baseline_utility,
        A_ub=np.ones((1, n)),
        b_ub=np.array([effective_budget]),
        bounds=[(0.0, float(d)) for d in demand],
        method="highs",
    )
    if not res_base.success:
        raise RuntimeError(f"Baseline LP failed: {res_base.message}")
    alloc_base = np.round(res_base.x, 0)

    # --- 2. Nigehbaan Fairness-Constrained LP Optimiser ---
    # Objective: maximise priority_score-weighted relief packs
    priority_util = df["priority_score"].to_numpy(dtype=float)
    A_ub_rows: list[np.ndarray] = [np.ones(n, dtype=float)]
    b_ub_vals: list[float] = [effective_budget]

    # Constraint A: Minimum coverage floor for every affected district
    # sum_{i in dist} x_i >= floor * demand_dist  <=>  -sum_{i in dist} x_i <= -floor * demand_dist
    districts = sorted(df["district"].unique())
    total_floor_needed = 0.0
    for dist in districts:
        mask = (df["district"] == dist).to_numpy(dtype=float)
        dist_demand = float(np.sum(demand * mask))
        floor_packs = min(dist_demand, min_district_coverage_floor * dist_demand)
        total_floor_needed += floor_packs
        A_ub_rows.append(-mask)
        b_ub_vals.append(-floor_packs)

    # Guard feasibility if budget is smaller than sum of floors
    if total_floor_needed > effective_budget * 0.90:
        scale = (effective_budget * 0.85) / max(1.0, total_floor_needed)
        for k in range(1, len(b_ub_vals)):
            b_ub_vals[k] *= scale

    # Constraint B: Minimum share of relief packs to Q1-Q2 most vulnerable union councils
    q12_mask = (df["wealth_quintile"] <= 2).to_numpy(dtype=float)
    q12_demand = float(np.sum(demand * q12_mask))
    q12_min_packs = min(q12_demand * 0.95, min_q1_q2_budget_share * effective_budget)
    A_ub_rows.append(-q12_mask)
    b_ub_vals.append(-q12_min_packs)

    res_fair = linprog(
        c=-priority_util,
        A_ub=np.vstack(A_ub_rows),
        b_ub=np.array(b_ub_vals, dtype=float),
        bounds=[(0.0, float(d)) for d in demand],
        method="highs",
    )
    if not res_fair.success:
        raise RuntimeError(f"Fairness-constrained LP failed: {res_fair.message}")
    alloc_fair = np.round(res_fair.x, 0)

    df["baseline_packs"] = alloc_base.astype(int)
    df["fair_packs"] = alloc_fair.astype(int)
    df["baseline_coverage_pct"] = np.round(100.0 * df["baseline_packs"] / df["relief_pack_demand"], 2)
    df["fair_coverage_pct"] = np.round(100.0 * df["fair_packs"] / df["relief_pack_demand"], 2)

    def summarize(col: str) -> dict[str, Any]:
        total_alloc = max(1.0, float(df[col].sum()))
        q12 = df[df["wealth_quintile"] <= 2]
        rural = df[df["rural_urban"] == "Rural"]
        urban = df[df["rural_urban"] == "Urban"]
        dist_cov = [
            float(g[col].sum() / max(1.0, g["relief_pack_demand"].sum()))
            for _, g in df.groupby("district")
        ]
        rural_cov = float(rural[col].sum() / max(1.0, rural["relief_pack_demand"].sum()))
        urban_cov = float(urban[col].sum() / max(1.0, urban["relief_pack_demand"].sum()))
        priority_efficiency = float(np.sum(df[col] * df["priority_score"]))
        return {
            "total_packs_allocated": int(df[col].sum()),
            "q1_q2_budget_share": round(float(q12[col].sum() / total_alloc), 4),
            "q1_q2_coverage_rate": round(float(q12[col].sum() / max(1.0, q12["relief_pack_demand"].sum())), 4),
            "rural_coverage_rate": round(rural_cov, 4),
            "urban_coverage_rate": round(urban_cov, 4),
            "rural_to_urban_parity_ratio": round(rural_cov / max(1e-6, urban_cov), 4),
            "min_district_coverage_rate": round(float(min(dist_cov)), 4),
            "districts_zero_allocation": int(sum(1 for c in dist_cov if c < 0.01)),
            "weighted_priority_utility": round(priority_efficiency, 2),
        }

    base_summary = summarize("baseline_packs")
    fair_summary = summarize("fair_packs")
    efficiency_retention = round(
        fair_summary["weighted_priority_utility"] / max(1e-6, base_summary["weighted_priority_utility"]),
        4,
    )

    return {
        "budget_packs": int(effective_budget),
        "constraints": {
            "min_district_coverage_floor": min_district_coverage_floor,
            "min_q1_q2_budget_share": min_q1_q2_budget_share,
        },
        "unconstrained_baseline": base_summary,
        "fairness_constrained": fair_summary,
        "priority_utility_ratio_fair_vs_base": efficiency_retention,
        "allocations": df[
            [
                "priority_rank",
                "uc_id",
                "uc_name",
                "district",
                "rural_urban",
                "gauge_density",
                "wealth_quintile",
                "hazard_index",
                "exposure_index",
                "vulnerability_index",
                "priority_score",
                "estimated_affected_pop",
                "relief_pack_demand",
                "baseline_packs",
                "fair_packs",
                "baseline_coverage_pct",
                "fair_coverage_pct",
                "plain_language_explanation",
            ]
        ].to_dict(orient="records"),
    }


def run_weight_sensitivity_analysis(uc_table: pd.DataFrame) -> list[dict[str, Any]]:
    """Stress-test priority rank stability across stakeholder weight presets (Objective 5)."""
    presets = [
        ("Balanced Governance (Default)", PriorityWeights(0.40, 0.25, 0.35)),
        ("Hazard-First Hydrology", PriorityWeights(0.55, 0.20, 0.25)),
        ("Equity-First Humanitarian", PriorityWeights(0.30, 0.15, 0.55)),
        ("Exposure-Weighted Urban", PriorityWeights(0.35, 0.45, 0.20)),
    ]
    base_df = compute_priority_scores(uc_table, presets[0][1]).set_index("uc_id")
    base_ranks = base_df["priority_rank"]

    results: list[dict[str, Any]] = []
    for name, w in presets:
        scored = compute_priority_scores(uc_table, w).set_index("uc_id")
        aligned = scored.loc[base_ranks.index]
        rho, _ = spearmanr(base_ranks.to_numpy(), aligned["priority_rank"].to_numpy())
        top5 = scored.sort_values("priority_rank").head(5)
        q12_in_top5 = int((top5["wealth_quintile"] <= 2).sum())
        results.append(
            {
                "scenario": name,
                "weights": {"hazard": w.hazard, "exposure": w.exposure, "vulnerability": w.vulnerability},
                "spearman_rho_vs_default": round(float(rho), 4),
                "q1_q2_count_in_top5": q12_in_top5,
                "top_3_ucs": top5["uc_name"].head(3).tolist(),
            }
        )
    return results
