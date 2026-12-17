"""Generate publication-quality IEEE figures (300 DPI PDF + PNG) from evaluation_results.json.

Figures adhere to IEEE Conference Proceedings Author Guidelines:
- Readable in black-and-white print (distinct hatching, markers, line styles + colorblind-safe palette).
- Clean 8-9pt Times-compatible typography sized specifically for IEEE single/double-column widths.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.patches as mpatches
import matplotlib.pyplot as plt
import numpy as np


def _configure_ieee_style() -> None:
    plt.rcParams.update(
        {
            "font.family": "serif",
            "font.serif": ["Times New Roman", "DejaVu Serif", "Liberation Serif"],
            "font.size": 8.5,
            "axes.titlesize": 9.0,
            "axes.labelsize": 8.5,
            "xtick.labelsize": 7.5,
            "ytick.labelsize": 7.5,
            "legend.fontsize": 7.5,
            "axes.spines.top": False,
            "axes.spines.right": False,
            "figure.dpi": 300,
        }
    )


def plot_fig1_architecture(out_dir: Path) -> None:
    """Two-column IEEE architecture diagram: 5-stage AI Pipeline under Governance Layer."""
    fig, ax = plt.subplots(figsize=(7.1, 2.75))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 4.1)
    ax.axis("off")

    # Outer Governance Layer banner
    gov_bg = mpatches.FancyBboxPatch(
        (0.12, 2.65), 9.76, 1.32,
        boxstyle="round,pad=0.06,rounding_size=0.10",
        facecolor="#E8F3EC", edgecolor="#1B5E3A", linewidth=1.2,
    )
    ax.add_patch(gov_bg)
    ax.text(
        5.0, 3.76,
        "AI GOVERNANCE LAYER  (NIST AI RMF 1.0  •  ISO/IEC 42001:2023  •  Pakistan National AI Policy 2025)",
        ha="center", va="center", fontsize=8.3, fontweight="bold", color="#124027",
    )

    pillars = [
        ("GOVERN", "AI Policy, RACI Roles,\nOversight Committee,\nDecommission Rules"),
        ("MAP", "Sindh Context, AIA,\nGender/Gauge Gap Audit,\nDatasheets"),
        ("MEASURE", "Disaggregated POD/IoU,\nConformal 90% Bands,\nRed-Team & Drift CI"),
        ("MANAGE", "Living Risk Register,\nHITL Sign-Off, Signed\nHash-Chain Audit Log"),
    ]
    for i, (title, body) in enumerate(pillars):
        x0 = 0.28 + i * 2.40
        box = mpatches.FancyBboxPatch(
            (x0, 2.76), 2.22, 0.84,
            boxstyle="round,pad=0.04,rounding_size=0.07",
            facecolor="white", edgecolor="#2E7D52", linewidth=0.9,
        )
        ax.add_patch(box)
        ax.text(x0 + 1.11, 3.43, title, ha="center", va="center", fontsize=7.8, fontweight="bold", color="#1B5E3A")
        ax.text(x0 + 1.11, 3.04, body, ha="center", va="center", fontsize=6.7, color="#222222", linespacing=1.18)
        # Dashed governance drop arrows to pipeline
        ax.annotate(
            "", xy=(x0 + 1.11, 2.30), xytext=(x0 + 1.11, 2.65),
            arrowprops=dict(arrowstyle="->", linestyle="--", color="#2E7D52", lw=0.9),
        )

    # 4 Main operational stages
    stages = [
        ("1. Aggregate Data", "ERA5-Land, GPM IMERG\nSentinel-1 SAR, Census\nSoVI (Zero PII Guard)", "#F7F9FC", "#355C7D"),
        ("2. Governed Models", "LSTM 1-5d + Conformal\nU-Net SAR (Rural/Urban)\nFairness LP Optimiser", "#F7F9FC", "#355C7D"),
        ("3. Human Sign-Off", "PDMA Duty Officer\nApprove/Edit/Override\nJustification + SHA-256", "#FFF7E6", "#B36B00"),
        ("4. Inclusive Alerts", "Urdu/Sindhi SMS + IVR\nLHW & Mosque Cascade\nVerified Sender HMAC", "#F7F9FC", "#355C7D"),
    ]
    for i, (title, body, fc, ec) in enumerate(stages):
        x0 = 0.28 + i * 2.40
        box = mpatches.FancyBboxPatch(
            (x0, 1.05), 2.22, 1.22,
            boxstyle="round,pad=0.04,rounding_size=0.07",
            facecolor=fc, edgecolor=ec, linewidth=1.1 if i == 2 else 0.9,
        )
        ax.add_patch(box)
        ax.text(x0 + 1.11, 2.06, title, ha="center", va="center", fontsize=7.8, fontweight="bold", color=ec)
        ax.text(x0 + 1.11, 1.50, body, ha="center", va="center", fontsize=6.8, color="#222222", linespacing=1.22)
        if i < 3:
            ax.annotate(
                "", xy=(x0 + 2.40, 1.66), xytext=(x0 + 2.22, 1.66),
                arrowprops=dict(arrowstyle="->", color="#222222", lw=1.1),
            )

    # Stage 5 Feedback & Redress loop
    fb = mpatches.FancyBboxPatch(
        (0.28, 0.12), 9.44, 0.62,
        boxstyle="round,pad=0.04,rounding_size=0.07",
        facecolor="#F3EEF8", edgecolor="#5B3A82", linewidth=0.95,
    )
    ax.add_patch(fb)
    ax.text(
        5.0, 0.54,
        "5. Feedback, Contestability & Continuous CI/CD Governance",
        ha="center", va="center", fontsize=7.7, fontweight="bold", color="#4A2D6E",
    )
    ax.text(
        5.0, 0.28,
        "Urdu/Sindhi Community Grievance Channel  •  Field Reach Audits  •  PSI Drift Retraining  •  GitHub Actions Fairness & Red-Team Gates",
        ha="center", va="center", fontsize=6.8, color="#222222",
    )
    # Loop arrows from stage 4 down to 5 and 5 back up to stage 2
    ax.annotate("", xy=(8.60, 0.74), xytext=(8.60, 1.05), arrowprops=dict(arrowstyle="->", color="#5B3A82", lw=1.0))
    ax.annotate("", xy=(3.79, 1.05), xytext=(3.79, 0.74), arrowprops=dict(arrowstyle="->", color="#5B3A82", lw=1.0))

    fig.tight_layout(pad=0.2)
    for ext in ("pdf", "png"):
        fig.savefig(out_dir / f"fig1_architecture.{ext}", bbox_inches="tight")
    plt.close(fig)


def plot_fig2_hydrograph(results: dict, out_dir: Path) -> None:
    """Single-column IEEE hydrograph: 2022 Dadu (Johi) 3-day lead LSTM + 90% conformal band vs GloFAS."""
    series = results["replay_2022"]["dadu_johi_hydrograph"]
    days = np.array([s["day_idx"] for s in series])
    true_q = np.array([s["true_m3s"] for s in series])
    pred_q = np.array([s["pred_m3s"] for s in series])
    lo90 = np.array([s["lo90_m3s"] for s in series])
    hi90 = np.array([s["hi90_m3s"] for s in series])
    glofas_q = np.array([s["glofas_m3s"] for s in series])
    thresh = series[0]["threshold_m3s"]

    fig, ax = plt.subplots(figsize=(3.48, 2.25))
    ax.fill_between(days, lo90, hi90, color="#6BAED6", alpha=0.30, label="LSTM 90% Conformal Band")
    ax.plot(days, true_q, color="#111111", linewidth=1.35, label="Observed Discharge")
    ax.plot(days, pred_q, color="#08519C", linestyle="--", linewidth=1.2, label="Nigehbaan LSTM (3d lead)")
    ax.plot(days, glofas_q, color="#D95F02", linestyle=":", linewidth=1.1, label="GloFAS Baseline")
    ax.axhline(thresh, color="#CB181D", linestyle="-.", linewidth=0.95, label=f"Flood Threshold ({int(thresh)} m³/s)")

    ax.set_xlabel("Monsoon Season Day Index (Jun–Oct 2022)")
    ax.set_ylabel("Discharge Proxy (m³/s)")
    ax.set_title("Dadu Pilot (Johi UC): 2022 3-Day Lead Replay", fontweight="bold")
    ax.grid(True, linestyle="--", alpha=0.35, linewidth=0.5)
    ax.legend(loc="upper left", frameon=True, framealpha=0.9, fontsize=6.6)

    fig.tight_layout(pad=0.3)
    for ext in ("pdf", "png"):
        fig.savefig(out_dir / f"fig2_hydrograph_dadu.{ext}", bbox_inches="tight")
    plt.close(fig)


def plot_fig3_fairness_and_sar(results: dict, out_dir: Path) -> None:
    """Two-column IEEE figure: (a) Sparse vs High-Gauge GloFAS vs Nigehbaan skill; (b) SAR Rural vs Urban IoU."""
    f22_gov = results["replay_2022"]["fairness_governed"]
    f25_gov = results["replay_2025"]["fairness_governed"]
    sar22 = results["replay_2022"]["sar_unet"]
    sar25 = results["replay_2025"]["sar_unet"]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(7.05, 2.25), gridspec_kw={"width_ratios": [1.35, 1.0]})

    # Panel (a): Sparse/Ungauged vs High-Gauge POD & NSE (GloFAS vs Nigehbaan LSTM, 2022 & 2025)
    labels = ["2022\nSparse POD", "2022\nHigh-G POD", "2025\nSparse POD", "2025\nHigh-G POD", "2022\nNSE", "2025\nNSE"]
    glofas_vals = [
        f22_gov["glofas_benchmark"]["pod_sparse_gauge"],
        f22_gov["glofas_benchmark"]["pod_high_gauge"],
        f25_gov["glofas_benchmark"]["pod_sparse_gauge"],
        f25_gov["glofas_benchmark"]["pod_high_gauge"],
        f22_gov["glofas_benchmark"]["nse"],
        f25_gov["glofas_benchmark"]["nse"],
    ]
    ngb_vals = [
        f22_gov["by_gauge_density"]["Sparse/Ungauged"]["pod"],
        f22_gov["by_gauge_density"]["High-Gauge"]["pod"],
        f25_gov["by_gauge_density"]["Sparse/Ungauged"]["pod"],
        f25_gov["by_gauge_density"]["High-Gauge"]["pod"],
        f22_gov["overall"]["nse"],
        f25_gov["overall"]["nse"],
    ]

    x = np.arange(len(labels))
    w = 0.36
    ax1.bar(x - w / 2, glofas_vals, width=w, color="#BDBDBD", edgecolor="#333333", hatch="//", label="GloFAS Benchmark")
    ax1.bar(x + w / 2, ngb_vals, width=w, color="#1B7837", edgecolor="#111111", label="Nigehbaan Governed LSTM")
    ax1.axhline(0.85, color="#CB181D", linestyle="--", linewidth=0.9, label="Min Policy Threshold (0.85)")

    for i, (u, g) in enumerate(zip(glofas_vals, ngb_vals)):
        ax1.text(i - w / 2, u + 0.008, f"{u:.2f}", ha="center", va="bottom", fontsize=6.0)
        ax1.text(i + w / 2, g + 0.008, f"{g:.2f}", ha="center", va="bottom", fontsize=6.0, fontweight="bold")

    ax1.set_xticks(x)
    ax1.set_xticklabels(labels, fontsize=6.8)
    ax1.set_ylim(0.75, 1.07)
    ax1.set_ylabel("Skill Score (POD / NSE)")
    ax1.set_title("(a) Gauge-Disaggregated POD & NSE (3d Lead)", fontweight="bold")
    ax1.grid(axis="y", linestyle="--", alpha=0.35, linewidth=0.5)
    ax1.legend(loc="lower right", fontsize=6.4, frameon=True)

    # Panel (b): Sentinel-1 SAR U-Net IoU Rural vs Urban (2022 & 2025)
    groups = ["2022 Replay", "2025 Replay"]
    rural_iou = [sar22["rural_iou"], sar25["rural_iou"]]
    urban_iou = [sar22["urban_iou"], sar25["urban_iou"]]
    x2 = np.arange(len(groups))
    ax2.bar(x2 - w / 2, rural_iou, width=w, color="#2166AC", edgecolor="#111111", label="Rural Floodplain Tiles")
    ax2.bar(x2 + w / 2, urban_iou, width=w, color="#F4A582", edgecolor="#333333", hatch="..", label="Urban Tiles (Double-Bounce Flag)")

    for i, (r, u) in enumerate(zip(rural_iou, urban_iou)):
        ax2.text(i - w / 2, r + 0.015, f"{r:.3f}", ha="center", va="bottom", fontsize=6.7, fontweight="bold")
        ax2.text(i + w / 2, u + 0.015, f"{u:.3f}", ha="center", va="bottom", fontsize=6.7)

    ax2.set_xticks(x2)
    ax2.set_xticklabels(groups)
    ax2.set_ylim(0.40, 1.05)
    ax2.set_ylabel("Intersection-over-Union (IoU)")
    ax2.set_title("(b) Sentinel-1 SAR U-Net Disaggregated IoU", fontweight="bold")
    ax2.grid(axis="y", linestyle="--", alpha=0.35, linewidth=0.5)
    ax2.legend(loc="lower right", fontsize=6.7, frameon=True)

    fig.tight_layout(pad=0.45)
    for ext in ("pdf", "png"):
        fig.savefig(out_dir / f"fig3_fairness_disaggregation.{ext}", bbox_inches="tight")
    plt.close(fig)


def plot_fig4_relief_equity(results: dict, out_dir: Path) -> None:
    """Single-column IEEE chart: District coverage under Unconstrained Baseline vs Fairness-Constrained LP."""
    allocs = results["replay_2022"]["relief_optimization"]["allocations"]
    districts = sorted({a["district"] for a in allocs})
    short_labels = {
        "Qambar Shahdadkot": "Q. Shahdadkot",
        "Jacobabad": "Jacobabad",
        "Hyderabad": "Hyderabad",
        "Dadu": "Dadu (Pilot)",
        "Badin": "Badin",
        "Sukkur": "Sukkur",
    }

    base_cov = []
    fair_cov = []
    for d in districts:
        rows = [a for a in allocs if a["district"] == d]
        dem = sum(r["relief_pack_demand"] for r in rows)
        base_cov.append(100.0 * sum(r["baseline_packs"] for r in rows) / max(1, dem))
        fair_cov.append(100.0 * sum(r["fair_packs"] for r in rows) / max(1, dem))

    y = np.arange(len(districts))
    h = 0.36
    fig, ax = plt.subplots(figsize=(3.48, 2.35))
    ax.barh(y - h / 2, base_cov, height=h, color="#D9D9D9", edgecolor="#333333", hatch="///", label="Unconstrained Baseline")
    ax.barh(y + h / 2, fair_cov, height=h, color="#2B8CBE", edgecolor="#111111", label="Nigehbaan Fair LP")
    ax.axvline(22.0, color="#CB181D", linestyle="--", linewidth=0.95, label="Min District Floor (22%)")

    ax.set_yticks(y)
    ax.set_yticklabels([short_labels.get(d, d) for d in districts])
    ax.set_xlabel("District Relief Demand Coverage (%)")
    ax.set_title("2022 Relief Coverage: Baseline vs. Fair LP", fontweight="bold")
    ax.set_xlim(0, 112)
    ax.grid(axis="x", linestyle="--", alpha=0.35, linewidth=0.5)
    ax.legend(loc="lower right", fontsize=6.5, frameon=True)

    fig.tight_layout(pad=0.3)
    for ext in ("pdf", "png"):
        fig.savefig(out_dir / f"fig4_relief_equity.{ext}", bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate IEEE report figures from evaluation JSON.")
    parser.add_argument("--results-json", type=Path, required=True)
    parser.add_argument("--out-dir", type=Path, required=True)
    args = parser.parse_args()

    _configure_ieee_style()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    results = json.loads(args.results_json.read_text(encoding="utf-8"))

    plot_fig1_architecture(args.out_dir)
    plot_fig2_hydrograph(results, args.out_dir)
    plot_fig3_fairness_and_sar(results, args.out_dir)
    plot_fig4_relief_equity(results, args.out_dir)
    print(f"Generated 4 IEEE figures in {args.out_dir}")


if __name__ == "__main__":
    main()
