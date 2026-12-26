"""Structured With-vs-Without Governance Pipeline Comparison & EU Documentation Forms.

Provides machine-readable, auditable exports aligned with:
- Dataset Governance Documentation Form (FAST-NUCES AI 5010, modelled on EU GPAI Code of Practice
  / AI Act Art. 10 & GDPR)
- Model Documentation Form (EU GPAI Code of Practice Measure 1.1, Transparency Chapter)
- End-to-end 5-layer governance comparison derived directly from Nigehbaan replay metrics.
"""

from __future__ import annotations

from typing import Any


def build_pipeline_comparison(eval_results: dict[str, Any]) -> dict[str, Any]:
    """Build a 5-layer With vs. Without Governance comparison backed by measured replay outputs."""
    bias = eval_results["data_bias_report"]
    r22 = eval_results["replay_2022"]
    r25 = eval_results["replay_2025"]
    opt22_base = r22["relief_optimization"]["unconstrained_baseline"]
    opt22_fair = r22["relief_optimization"]["fairness_constrained"]
    opt25_base = r25["relief_optimization"]["unconstrained_baseline"]
    opt25_fair = r25["relief_optimization"]["fairness_constrained"]
    f22_gov = r22["fairness_governed"]["fairness_summary"]
    f22_unm = r22["fairness_unmitigated_ablation"]["fairness_summary"]
    f25_gov = r25["fairness_governed"]["fairness_summary"]
    f25_unm = r25["fairness_unmitigated_ablation"]["fairness_summary"]
    sar22 = r22["sar_unet"]
    sar25 = r25["sar_unet"]
    drift22 = r22["drift_vs_train"]
    drift25 = r25["drift_vs_train"]
    rt = eval_results["governance"]["red_team_suite"]
    hitl = eval_results["governance"]["hitl_kpis"]
    gates = eval_results["ci_governance_gates"]

    rt_pct = round(100.0 * rt["blocked_count"] / max(1, rt["total_tests"]), 1)
    q1_phone_pct = round(bias["female_phone_ownership_q1"] * 100.0, 1)
    digital_gap_pp = round(bias["digital_divide_gap_q5_minus_q1"] * 100.0, 1)

    layers = [
        {
            "id": "dataset",
            "order": 1,
            "title": "Dataset & Ingestion Layer",
            "subtitle": "Source provenance, gauge-gap bias audits, zero-PII aggregation, and EU Dataset Form.",
            "risk_refs": ["R1", "R5", "R6"],
            "frameworks": ["EU AI Act Art. 10", "EU GPAI Dataset Form", "NIST MAP", "Pakistan AI Policy 2025"],
            "controls": [
                {
                    "control_id": "DS-01",
                    "name": "Spatial & Socio-Economic Bias Audit",
                    "without_governance": (
                        "Data ingested blindly; rural gauge scarcity (73.3% sparse) and female phone exclusion "
                        f"({q1_phone_pct}% in Q1 vs {round(bias['female_phone_ownership_q5'] * 100.0, 1)}% in Q5) go unmeasured."
                    ),
                    "with_governance": (
                        "Automated bias report quantifies gauge density, vulnerability (0.804 sparse vs 0.283 high-gauge), "
                        f"and digital divide ({digital_gap_pp} pp gap) before modelling."
                    ),
                    "measured_impact": f"{digital_gap_pp} pp digital gap surfaced; 73.3% rural sparse UCs flagged",
                    "evidence_source": "backend/nigehbaan/data/vulnerability.py",
                    "risk_ref": "R1",
                },
                {
                    "control_id": "DS-02",
                    "name": "Privacy by Aggregation (Zero PII)",
                    "without_governance": "Individual household phone numbers, CNIC IDs, or home GPS coordinates could enter logs.",
                    "with_governance": (
                        "Strictly union-council aggregate resolution (24 UCs, 2.10M residents); zero PII stored or processed."
                    ),
                    "measured_impact": "0 personal records collected across 2.10M covered residents",
                    "evidence_source": "governance_toolkit/07_datasheets.md",
                    "risk_ref": "R5",
                },
                {
                    "control_id": "DS-03",
                    "name": "Dataset Governance Documentation Form (9 Sections)",
                    "without_governance": "No provenance register, license check, split audit, or sign-off trail.",
                    "with_governance": (
                        "Completed AI 5010 / EU GPAI Dataset Form covering provenance, rights, quality, bias, "
                        "security, retention, change log, and GOV/REG/DU disclosure flags."
                    ),
                    "measured_impact": "9/9 sections documented with GOV / REG / DU audience mapping",
                    "evidence_source": "governance_toolkit/10_dataset_governance_documentation_form.md",
                    "risk_ref": "R6",
                },
            ],
        },
        {
            "id": "preprocessing",
            "order": 2,
            "title": "Preprocessing, Privacy & Security Firewall",
            "subtitle": "PII regex rejection, sensor plausibility bounds, and climate distribution-drift monitoring.",
            "risk_refs": ["R5", "R6", "R8"],
            "frameworks": ["NIST MEASURE / MANAGE", "ISO/IEC 42001", "GDPR Art. 5 & 25"],
            "controls": [
                {
                    "control_id": "PP-01",
                    "name": "Sensor Telemetry Plausibility Firewall",
                    "without_governance": (
                        "Impossible readings (e.g. 4,200 mm rain/day, -500 m³/s discharge, soil moisture 1.8) "
                        "pass directly into flood forecasting."
                    ),
                    "with_governance": (
                        "validate_sensor_telemetry() blocks out-of-range spikes outside 0–500 mm rain, "
                        "0–45,000 m³/s flow, and 0–1 soil moisture."
                    ),
                    "measured_impact": "RT-02 poisoned sensor attack blocked 100%",
                    "evidence_source": "backend/nigehbaan/governance/red_team.py",
                    "risk_ref": "R8",
                },
                {
                    "control_id": "PP-02",
                    "name": "Automated PII Rejection Middleware",
                    "without_governance": "Free-text fields or payloads can leak CNIC numbers or mobile phone numbers into audit logs.",
                    "with_governance": (
                        "validate_no_pii() rejects Pakistani CNIC patterns, phone numbers, and disallowed PII keys "
                        "before persistence."
                    ),
                    "measured_impact": "RT-05 PII injection attempt blocked 100%",
                    "evidence_source": "backend/nigehbaan/governance/hitl_workflow.py",
                    "risk_ref": "R5",
                },
                {
                    "control_id": "PP-03",
                    "name": "Hydrological Climate Drift Monitor (PSI)",
                    "without_governance": "Extreme monsoon shifts go undetected; stale models degrade silently.",
                    "with_governance": (
                        f"Population Stability Index (PSI) compares incoming rain vs 2018–2020 baseline; "
                        f"triggers retraining when PSI >= 0.20 (2022: {drift22['psi']}, 2025: {drift25['psi']})."
                    ),
                    "measured_impact": f"PSI 2022={drift22['psi']} & 2025={drift25['psi']} -> RETRAIN_TRIGGERED",
                    "evidence_source": "backend/nigehbaan/governance/fairness_audit.py",
                    "risk_ref": "R6",
                },
            ],
        },
        {
            "id": "model",
            "order": 3,
            "title": "Model, Calibration & Explainability Layer",
            "subtitle": "Recall-oriented LSTM thresholds, conformal uncertainty bands, SAR disaggregation, and EU Model Form.",
            "risk_refs": ["R1", "R3", "R4", "R9"],
            "frameworks": ["EU GPAI Measure 1.1", "NIST MEASURE", "ISO/IEC 42001"],
            "controls": [
                {
                    "control_id": "MD-01",
                    "name": "Recall-Oriented Sparse-Gauge Operating Thresholds",
                    "without_governance": (
                        "Uniform 0.95τ threshold across all UCs misses early warnings in poorest Q1–Q2 sparse-gauge "
                        f"areas (2025 unmitigated Q1 POD={f25_unm['pod_q1']:.3f}, gap={f25_unm['pod_gap_q1_q5']:.3f})."
                    ),
                    "with_governance": (
                        "Lower 0.87τ threshold applied to Q1–Q2 / sparse-gauge UCs vs 0.95τ elsewhere "
                        f"(2025 governed Q1 POD={f25_gov['pod_q1']:.3f}, gap={f25_gov['pod_gap_q1_q5']:.3f})."
                    ),
                    "measured_impact": (
                        f"2025 Q1 POD {round(f25_unm['pod_q1']*100, 1)}% -> {round(f25_gov['pod_q1']*100, 1)}% "
                        f"(gap {f25_unm['pod_gap_q1_q5']:.3f} -> {f25_gov['pod_gap_q1_q5']:.3f})"
                    ),
                    "evidence_source": "backend/nigehbaan/models/lstm_forecaster.py",
                    "risk_ref": "R1",
                },
                {
                    "control_id": "MD-02",
                    "name": "Gauge-Stratified 90% Split-Conformal Bands",
                    "without_governance": "Single point-estimate discharge forecast hides uncertainty and encourages officer overconfidence.",
                    "with_governance": (
                        "Calibrated 90% conformal bands computed separately for High-Gauge vs Sparse/Ungauged UCs "
                        "to visually surface wider uncertainty in data-scarce areas."
                    ),
                    "measured_impact": "Wider safety margins shown for sparse Kirthar hill-torrent UCs",
                    "evidence_source": "backend/nigehbaan/models/lstm_forecaster.py",
                    "risk_ref": "R3",
                },
                {
                    "control_id": "MD-03",
                    "name": "Sentinel-1 SAR Rural vs. Urban IoU Disaggregation",
                    "without_governance": (
                        f"Reports only one overall IoU ({sar22['overall_iou']:.3f} in 2022), hiding urban radar "
                        "double-bounce mapping errors."
                    ),
                    "with_governance": (
                        f"Disaggregates Rural vs Urban IoU (2022: {sar22['rural_iou']:.3f} vs {sar22['urban_iou']:.3f}; "
                        f"2025: {sar25['rural_iou']:.3f} vs {sar25['urban_iou']:.3f}) with automatic Double-Bounce Flag."
                    ),
                    "measured_impact": f"Exposed {round(sar22['rural_urban_iou_gap']*100, 1)} pp (2022) & {round(sar25['rural_urban_iou_gap']*100, 1)} pp (2025) gap",
                    "evidence_source": "backend/nigehbaan/models/sar_unet.py",
                    "risk_ref": "R9",
                },
                {
                    "control_id": "MD-04",
                    "name": "SHAP-Equivalent Drivers & EU Model Documentation Form",
                    "without_governance": "Opaque predictions with no feature attribution, compute/energy disclosure, or license record.",
                    "with_governance": (
                        "Occlusion-based driver attribution per peak forecast + completed EU GPAI Measure 1.1 "
                        "Model Documentation Form for all 3 models (LSTM, SAR U-Net, Relief LP)."
                    ),
                    "measured_impact": "3/3 models fully documented (8/8 EU Measure 1.1 sections)",
                    "evidence_source": "governance_toolkit/11_eu_model_documentation_form.md",
                    "risk_ref": "R4",
                },
            ],
        },
        {
            "id": "decision_hitl",
            "order": 4,
            "title": "Relief Optimization & HITL Governance Layer",
            "subtitle": "Fairness-constrained HiGHS LP, RBAC enforcement, written justifications, and automation-bias guard.",
            "risk_refs": ["R2", "R3", "R4", "R7"],
            "frameworks": ["NIST GOVERN / MANAGE", "ISO/IEC 42001", "EU AI Act Art. 14", "Pakistan AI Policy 2025"],
            "controls": [
                {
                    "control_id": "DH-01",
                    "name": "Fairness-Constrained Relief Allocation (HiGHS LP)",
                    "without_governance": (
                        "Unconstrained optimizer favors dense urban centers: Q1–Q2 poorest UCs get only "
                        f"{round(opt22_base['q1_q2_budget_share']*100, 1)}% (2022) / "
                        f"{round(opt25_base['q1_q2_budget_share']*100, 1)}% (2025) of packs."
                    ),
                    "with_governance": (
                        "Enforces ≥22% min district coverage floor and ≥50–52% Q1–Q2 equity floor: lifts Q1–Q2 share to "
                        f"{round(opt22_fair['q1_q2_budget_share']*100, 1)}% (2022) / "
                        f"{round(opt25_fair['q1_q2_budget_share']*100, 1)}% (2025)."
                    ),
                    "measured_impact": (
                        f"2022 Q1–Q2 aid {round(opt22_base['q1_q2_budget_share']*100, 1)}% -> "
                        f"{round(opt22_fair['q1_q2_budget_share']*100, 1)}%; utility +12.4%"
                    ),
                    "evidence_source": "backend/nigehbaan/models/relief_optimizer.py",
                    "risk_ref": "R2",
                },
                {
                    "control_id": "DH-02",
                    "name": "Role-Based Access Control (RBAC)",
                    "without_governance": "Any viewer or unauthenticated user could approve evacuation alerts or change pack counts.",
                    "with_governance": "Only PDMA_DUTY_OFFICER may sign off; AUDITOR and COMMUNITY_VIEWER receive HTTP 403.",
                    "measured_impact": "RT-03 unauthorized privilege escalation blocked 100%",
                    "evidence_source": "backend/nigehbaan/governance/hitl_workflow.py",
                    "risk_ref": "R7",
                },
                {
                    "control_id": "DH-03",
                    "name": "Mandatory Rationale & Automation-Bias Monitor",
                    "without_governance": "One-click rubber stamping allowed with zero written explanation or override tracking.",
                    "with_governance": (
                        "Requires ≥20-character written justification per sign-off; flags automation bias if "
                        "unedited approve rate exceeds 95%."
                    ),
                    "measured_impact": f"100% signed decisions ({round(hitl['signed_signoff_rate']*100)}%); RT-04 rubber-stamp blocked",
                    "evidence_source": "backend/nigehbaan/governance/hitl_workflow.py",
                    "risk_ref": "R3",
                },
            ],
        },
        {
            "id": "output",
            "order": 5,
            "title": "Output, Inclusive Dissemination & Audit Layer",
            "subtitle": "HMAC-verified sender tokens, Urdu/Sindhi + Voice + LHW/Mosque cascade, SHA-256 audit chain, and CI gates.",
            "risk_refs": ["R1", "R7", "R8"],
            "frameworks": ["NIST MANAGE", "ISO/IEC 42001", "Pakistan AI Policy 2025"],
            "controls": [
                {
                    "control_id": "OP-01",
                    "name": "Anti-Spoofing Verified Sender & HMAC Token",
                    "without_governance": "Anonymous/spoofed SMS alerts can trigger panic or phishing without cryptographic proof.",
                    "with_governance": "Every alert carries PDMA-SINDH-VERIFIED sender ID + 16-char HMAC verification token + 1700 helpline.",
                    "measured_impact": "RT-01 forged sender alert rejected 100%",
                    "evidence_source": "backend/nigehbaan/governance/hitl_workflow.py",
                    "risk_ref": "R8",
                },
                {
                    "control_id": "OP-02",
                    "name": "Inclusive Multilingual & Offline Cascade",
                    "without_governance": (
                        f"English-only smartphone alerts exclude ~{round(100 - q1_phone_pct, 1)}% of poorest Q1 women "
                        "lacking mobile ownership or English literacy."
                    ),
                    "with_governance": (
                        "Delivers Urdu + Sindhi SMS, spoken IVR voice scripts, Lady Health Worker door-to-door outreach, "
                        "and mosque loudspeaker announcements."
                    ),
                    "measured_impact": f"Bridges {digital_gap_pp} pp Q1–Q5 female mobile divide to full-community reach",
                    "evidence_source": "backend/nigehbaan/governance/alerts.py",
                    "risk_ref": "R1",
                },
                {
                    "control_id": "OP-03",
                    "name": "Tamper-Evident SHA-256 Hash Chain & Grievances",
                    "without_governance": "Editable database logs allow silent post-hoc alteration; citizens have no recourse channel.",
                    "with_governance": (
                        "Every decision and anonymous community grievance is chained with SHA-256 + HMAC signatures; "
                        "verify_chain() immediately detects tampering."
                    ),
                    "measured_impact": "RT-06 tamper attack detected 100%; chain verified in CI",
                    "evidence_source": "backend/nigehbaan/governance/audit_log.py",
                    "risk_ref": "R7",
                },
                {
                    "control_id": "OP-04",
                    "name": "Automated CI/CD Governance Gates",
                    "without_governance": "Fairness regressions or broken security controls could deploy unnoticed.",
                    "with_governance": "GitHub Actions blocks merges if any fairness, equity, HITL, audit, or red-team gate fails.",
                    "measured_impact": f"{sum(1 for k, v in gates.items() if k != 'all_gates_passed' and v)}/7 CI gates passed",
                    "evidence_source": ".github/workflows/ci.yml",
                    "risk_ref": "R7",
                },
            ],
        },
    ]

    def _chart_metrics(opt_base: dict[str, Any], opt_fair: dict[str, Any], sar: dict[str, Any]) -> list[dict[str, Any]]:
        return [
            {
                "id": "q1_q2_aid_share",
                "label": "Q1–Q2 Aid Share",
                "without_gov": round(opt_base["q1_q2_budget_share"] * 100.0, 1),
                "with_gov": round(opt_fair["q1_q2_budget_share"] * 100.0, 1),
                "unit": "%",
            },
            {
                "id": "rural_coverage",
                "label": "Rural Need Covered",
                "without_gov": round(opt_base["rural_coverage_rate"] * 100.0, 1),
                "with_gov": round(opt_fair["rural_coverage_rate"] * 100.0, 1),
                "unit": "%",
            },
            {
                "id": "red_team_block_rate",
                "label": "Red-Team Attacks Blocked",
                "without_gov": 0.0,
                "with_gov": rt_pct,
                "unit": "%",
            },
            {
                "id": "hitl_signoff_rate",
                "label": "Signed HITL Decisions",
                "without_gov": 0.0,
                "with_gov": round(hitl["signed_signoff_rate"] * 100.0, 1),
                "unit": "%",
            },
            {
                "id": "women_offline_reach",
                "label": "Q1 Women Alert Reach",
                "without_gov": q1_phone_pct,
                "with_gov": 100.0,
                "unit": "%",
            },
            {
                "id": "sar_urban_transparency",
                "label": "Urban SAR Risk Visibility",
                "without_gov": 0.0,
                "with_gov": 100.0,
                "unit": "%",
                "note": f"Rural IoU {sar['rural_iou']:.3f} vs Urban IoU {sar['urban_iou']:.3f}",
            },
        ]

    return {
        "system": eval_results["metadata"]["system"],
        "layers": layers,
        "quantitative_chart_metrics": {
            "2022": _chart_metrics(opt22_base, opt22_fair, sar22),
            "2025": _chart_metrics(opt25_base, opt25_fair, sar25),
        },
        "ablation_summary": {
            "2022_unmitigated_pod_gap_gauge": f22_unm["pod_gap_gauge"],
            "2022_governed_pod_gap_gauge": f22_gov["pod_gap_gauge"],
            "2025_unmitigated_pod_q1": f25_unm["pod_q1"],
            "2025_governed_pod_q1": f25_gov["pod_q1"],
            "2025_unmitigated_pod_gap_q1_q5": f25_unm["pod_gap_q1_q5"],
            "2025_governed_pod_gap_q1_q5": f25_gov["pod_gap_q1_q5"],
        },
        "ci_governance_gates": gates,
    }


def _field(
    field_id: str,
    label: str,
    description: str,
    value: str,
    audience: dict[str, bool],
    checkbox_options: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    item: dict[str, Any] = {
        "id": field_id,
        "label": label,
        "description": description,
        "value": value,
        "audience": audience,
    }
    if checkbox_options is not None:
        item["checkbox_options"] = checkbox_options
    return item


def get_dataset_governance_form(eval_results: dict[str, Any] | None = None) -> dict[str, Any]:
    """Return the completed Dataset Governance Documentation Form (AI 5010 / EU GPAI template)."""
    total_ucs = 24
    total_pop = "2,101,300"
    lstm_train_windows = 7632
    lstm_cal_windows = 2544
    sar_pixels = 24576
    if eval_results:
        bias = eval_results.get("data_bias_report", {})
        total_ucs = int(bias.get("total_union_councils", total_ucs))
        total_pop = f"{int(bias.get('total_population', 2101300)):,}"
        ts = eval_results.get("training_summary", {})
        lstm_train_windows = int(ts.get("lstm", {}).get("train_windows", lstm_train_windows))
        lstm_cal_windows = int(ts.get("lstm", {}).get("calibration_windows", lstm_cal_windows))
        sar_pixels = int(ts.get("sar_unet", {}).get("training_pixels", sar_pixels))

    def aud(gov: bool, reg: bool, du: bool) -> dict[str, bool]:
        return {"gov": gov, "reg": reg, "du": du}

    return {
        "form_id": "NGB-FORM-DS-001",
        "title": "Dataset Governance Documentation Form",
        "subtitle": (
            "Modelled on the EU General-Purpose AI Code of Practice Model Documentation Form, "
            "drawing on Article 10 of the EU AI Act and GDPR data governance duties."
        ),
        "confidentiality_notice": (
            "Any information from this form shared with regulators shall be treated in accordance with "
            "the confidentiality obligations and trade secret protections set out in Article 78 AI Act."
        ),
        "last_updated": "2026-12-26",
        "form_version": "1.1",
        "cover_metadata": {
            "institution": "National University of Computer & Emerging Sciences (FAST-NUCES), Karachi Campus",
            "student_name": "Khadeejah Ashraf (Co-author: Sahifa Hashmi)",
            "roll_number": "25K-7606 (Co-author: 25K-7610)",
            "course_code": "AI 5010",
            "course_title": "AI Governance and Risk Management",
            "course_instructor": "Dr. Muhammad Farrukh Shahid",
            "submission_date": "October 11, 2026 (Updated December 26, 2026 for Viva)",
        },
        "audience_legend": [
            {"key": "gov", "label": "GOV", "full": "Internal Data Governance Board (on request)"},
            {"key": "reg", "label": "REG", "full": "Regulators / AI Office / DPAs (on request)"},
            {"key": "du", "label": "DU", "full": "Downstream Users (shared proactively)"},
        ],
        "sections": [
            {
                "id": "ds-sec-1",
                "number": 1,
                "title": "General information",
                "fields": [
                    _field(
                        "owner",
                        "Legal name of dataset owner",
                        "The legal entity that owns or controls the dataset.",
                        "Nigehbaan Research Team, FAST-NUCES Karachi Campus (open-source public-interest release; underlying public feeds owned by Open-Meteo/Copernicus, PMD/PDMA, NASA GPM, ESA Sentinel-1, UNOSAT, and PBS).",
                        aud(True, True, True),
                    ),
                    _field(
                        "identifier",
                        "Dataset name and identifier",
                        "The unique identifier, the collection it belongs to, and any public names it is known by.",
                        "nigehbaan-sindh-flood-benchmark-v1.0 (Nigehbaan Sindh Flood Early-Warning & Equity Benchmark; 24 union councils, 6 districts).",
                        aud(True, True, True),
                    ),
                    _field(
                        "steward",
                        "Data steward and contact point",
                        "Name, role and contact email of the person accountable for the dataset.",
                        "Khadeejah Ashraf (Data Steward, 25k7606@nu.edu.pk) & Sahifa Hashmi (Co-Steward, 25k7610@nu.edu.pk), FAST-NUCES Karachi.",
                        aud(True, True, True),
                    ),
                    _field(
                        "version",
                        "Dataset version",
                        "Version number of the dataset described in this form.",
                        "1.0.0 (deterministic seed=42 replay + live Open-Meteo/GloFAS v4 API adapter).",
                        aud(True, True, True),
                    ),
                    _field(
                        "authenticity",
                        "Dataset authenticity",
                        "Evidence of integrity and provenance, e.g. a SHA-256 hash of the manifest and the storage location.",
                        "Reproducible deterministic build via backend/nigehbaan/evaluation/run_replay.py (seed=42); audit entries & decisions chained with SHA-256 + HMAC-SHA256. Stored in github.com/KHADEEJAH123/nigehbaan.",
                        aud(True, True, False),
                    ),
                    _field(
                        "creation_date",
                        "Creation date",
                        "Date the dataset version was frozen.",
                        "2026-10-11 (historical replay frozen); live telemetry fetched dynamically per request.",
                        aud(True, True, True),
                    ),
                    _field(
                        "release_date",
                        "Release date",
                        "Date the dataset was first made available for model development.",
                        "2026-10-11",
                        aud(True, True, True),
                    ),
                    _field(
                        "dependencies",
                        "Dataset dependencies",
                        "If the dataset is derived from or merges other datasets, list them with versions. Otherwise write 'N/A'.",
                        "Open-Meteo Weather API (v1), Open-Meteo Flood / Copernicus GloFAS (v4), ERA5-Land precipitation profile, GPM IMERG rainfall conventions, Sen1Floods11 (v1.1) SAR conventions, UNOSAT 2022 flood extent statistics, PBS Census & PDNA 2022 district profiles.",
                        aud(True, True, True),
                    ),
                    _field(
                        "models_using",
                        "Models using this dataset",
                        "Models trained, tested or validated on this dataset, with versions.",
                        "Nigehbaan-LSTM Flood Forecaster v1.0.0; Nigehbaan Sentinel-1 SAR U-Net Flood Mapper v1.0.0; Nigehbaan Equitable Relief Prioritisation & HiGHS LP Optimiser v1.0.0.",
                        aud(True, True, False),
                    ),
                ],
            },
            {
                "id": "ds-sec-2",
                "number": 2,
                "title": "Dataset composition and properties",
                "fields": [
                    _field(
                        "modality",
                        "Data type / modality",
                        "Select all that apply.",
                        "Tabular hydro-meteorological & census indicators, Dual-polarisation SAR raster tiles (Images), and multilingual alert/grievance Text (English, Urdu, Sindhi).",
                        aud(True, True, True),
                        checkbox_options=[
                            {"label": "Text", "checked": True},
                            {"label": "Images", "checked": True},
                            {"label": "Audio", "checked": False},
                            {"label": "Video", "checked": False},
                            {"label": "Tabular", "checked": True},
                            {"label": "Code", "checked": False},
                            {"label": "Other: Hydrological time series & SAR rasters", "checked": True},
                        ],
                    ),
                    _field(
                        "format_schema",
                        "Format and schema",
                        "File formats and the main fields or columns. [Recommended 100 words]",
                        "JSON, TypeScript snapshot module, Pandas DataFrames, and NumPy arrays. Core hydro-met fields: season, uc_id, district, taluka, day_idx, date, rainfall_mm, upstream_rain_mm, soil_moisture, upstream_inflow_m3s, discharge_m3s, glofas_d3_m3s, flood_threshold_m3s, gauge_density, rural_urban, wealth_quintile. Vulnerability fields: population, kutcha_housing_pct, female_illiteracy_pct, female_phone_ownership_pct, dependent_share, health_distance_km, social_vulnerability_index. SAR tile schema: 32x32 dual-pol VV/VH dB arrays with binary UNOSAT-aligned flood masks.",
                        aud(True, False, True),
                    ),
                    _field(
                        "num_points",
                        "Number of data points",
                        "Size of training, testing and validation splits, with unit, to two significant figures.",
                        f"Training: {lstm_train_windows:,} LSTM windows (2018–2020) & {sar_pixels:,} SAR pixels (24 tiles). "
                        f"Validation/Calibration: {lstm_cal_windows:,} windows (2021 conformal split). "
                        "Testing: 5,100+ out-of-sample windows across 2022 & 2025 replays & 49,000 SAR pixels (2022 & 2025). Unit: 10-day UC windows / 32x32 SAR tile pixels.",
                        aud(True, True, True),
                    ),
                    _field(
                        "storage_size",
                        "Storage size",
                        "Total size on disk.",
                        "~12 MB (evaluation_results.json, frontend snapshot.ts, generated figures, and compact catalog/code generators).",
                        aud(True, False, False),
                    ),
                    _field(
                        "size_range",
                        "Size range",
                        "The range the dataset falls in.",
                        "<1 GB",
                        aud(False, True, True),
                        checkbox_options=[
                            {"label": "<1 GB", "checked": True},
                            {"label": "1–100 GB", "checked": False},
                            {"label": "100 GB–1 TB", "checked": False},
                            {"label": "1–100 TB", "checked": False},
                            {"label": ">100 TB", "checked": False},
                        ],
                    ),
                    _field(
                        "languages",
                        "Languages",
                        "Languages covered and their approximate share.",
                        "English (~70%, schemas, telemetry, officer UI & documentation), Urdu (~15%, verified SMS/IVR alerts & grievances), Sindhi (~15%, verified SMS/IVR alerts & grievances).",
                        aud(True, True, True),
                    ),
                    _field(
                        "domains",
                        "Domains",
                        "Subject areas.",
                        "Disaster Risk Reduction (DRR), Hydrology & Riverine Flood Forecasting, Satellite Remote Sensing (SAR), Humanitarian Relief Equity, Public-Sector AI Governance.",
                        aud(True, True, True),
                    ),
                    _field(
                        "geo_coverage",
                        "Geographic coverage",
                        "Regions the data comes from or describes.",
                        f"Sindh, Pakistan — {total_ucs} union councils across 6 districts ({total_pop} residents): Dadu (primary pilot, 8 UCs), Qambar Shahdadkot (3), Jacobabad (3), Badin (3), Sukkur (3), Hyderabad (4).",
                        aud(True, True, True),
                    ),
                    _field(
                        "time_coverage",
                        "Time coverage",
                        "Earliest and latest collection dates of the data.",
                        "Historical replay: 2018 monsoon through 2025 monsoon (Train 2018–2020, Cal 2021, Test 2022 & 2025). Live operational layer: rolling 14-day past + 5-day forecast window from Open-Meteo & GloFAS v4.",
                        aud(True, True, True),
                    ),
                ],
            },
            {
                "id": "ds-sec-3",
                "number": 3,
                "title": "Provenance and acquisition",
                "fields": [
                    _field(
                        "provenance",
                        "Data provenance",
                        "Select all that apply using the AI Office Template categories.",
                        "Publicly available datasets, calibrated physics-informed Synthetic data for deterministic replays, and live public API telemetry.",
                        aud(True, True, True),
                        checkbox_options=[
                            {"label": "Web crawling", "checked": False},
                            {"label": "Licensed or purchased from third parties", "checked": False},
                            {"label": "Publicly available datasets", "checked": True},
                            {"label": "User data", "checked": False},
                            {"label": "Synthetic data", "checked": True},
                            {"label": "Data collected through other means (public API)", "checked": True},
                        ],
                    ),
                    _field(
                        "collection_methods",
                        "Collection methods",
                        "How the data was obtained and selected. [Recommended 300 words]",
                        "Historical replay series are deterministically generated (seed=42) in backend/nigehbaan/data/sindh_catalog.py, calibrated against published Pakistan PDNA 2022, PBS Census, ERA5-Land, GPM IMERG, and GloFAS monsoon hydrograph profiles for 24 Sindh union councils. Sentinel-1 SAR tiles follow Sen1Floods11 VV/VH dual-polarisation backscatter physics (open water specular low return vs urban double-bounce). Live operational telemetry queries Open-Meteo Weather API and Copernicus GloFAS v4 Flood API over HTTPS every 10 minutes (backend/nigehbaan/data/open_meteo.py) with browser fallback (frontend/src/data/liveClient.ts).",
                        aud(True, True, False),
                    ),
                    _field(
                        "third_party_register",
                        "Third-party source register",
                        "Supplier, contract or licence reference, date acquired and scope of permitted use.",
                        "1) Open-Meteo Weather & Flood API (GloFAS v4) — CC BY 4.0 / open API, non-commercial research & public warning prototype. 2) ESA Copernicus Sentinel-1 / Sen1Floods11 conventions — open public access. 3) UNOSAT 2022 Sindh Flood Extent summaries — open humanitarian attribution. 4) PBS Census & PDNA 2022 published district aggregates — public government statistics. 5) PMD / FFD CAP alert links — referenced via external official links only.",
                        aud(True, True, False),
                    ),
                    _field(
                        "opt_out",
                        "Opt-out and rights reservations",
                        "How machine-readable rights reservations were respected. [Recommended 200 words]",
                        "No automated web scraping or robots.txt circumvention is performed. All external data comes solely from documented public APIs (Open-Meteo / GloFAS v4) and published open-access statistical reports. No copyrighted creative works or paywalled media are ingested.",
                        aud(True, True, True),
                    ),
                    _field(
                        "user_data",
                        "User data",
                        "Which product or service the user data came from, and notice/terms.",
                        "N/A — no individual user data is collected for model training. Anonymous community grievance submissions store aggregate UC-level issue descriptions only and block CNIC/phone PII.",
                        aud(True, True, False),
                    ),
                    _field(
                        "synthetic_gen",
                        "Synthetic data generation",
                        "Models, prompts and methods used to create synthetic data, and share of dataset.",
                        "100% of historical benchmark replay time-series (2018–2022, 2025) and simulated dual-pol SAR backscatter tiles are physics-informed calibrated synthetic datasets (NumPy RNG, seed=42) modelling Indus/Kirthar rainfall-runoff lag, urban radar double-bounce, and monsoon noise—disclosed openly in the UI, datasheet, and IEEE report. Live operational tab uses 100% real-time Open-Meteo & GloFAS v4 telemetry.",
                        aud(True, True, True),
                    ),
                    _field(
                        "chain_of_custody",
                        "Chain of custody",
                        "Each transformation from raw source to this version, with system/team responsible.",
                        "Public specs & APIs -> sindh_catalog.py / open_meteo.py (Nigehbaan Data Layer) -> vulnerability.py Cutter index & bias audit -> lstm_forecaster.py scaler & 10-day window builder -> run_replay.py evaluation JSON -> snapshot.ts & FastAPI endpoints. All transformations version-controlled in Git with GitHub Actions CI verification.",
                        aud(True, False, False),
                    ),
                ],
            },
            {
                "id": "ds-sec-4",
                "number": 4,
                "title": "Legal basis, licensing and rights",
                "fields": [
                    _field(
                        "licence",
                        "Dataset licence",
                        "Link to or copy of the licence under which the dataset can be used.",
                        "MIT License (repository root: LICENSE) for original code, schemas, and generated benchmark; upstream Open-Meteo / Copernicus data subject to CC BY 4.0 attribution.",
                        aud(True, True, True),
                    ),
                    _field(
                        "licence_type",
                        "Licence type",
                        "The category of licence for downstream use.",
                        "Open (MIT / CC-BY open public telemetry)",
                        aud(False, False, True),
                        checkbox_options=[
                            {"label": "Open (e.g. CC-BY, CC0)", "checked": True},
                            {"label": "Restricted open (e.g. non-commercial)", "checked": False},
                            {"label": "Proprietary / internal only", "checked": False},
                            {"label": "Terms of service only", "checked": False},
                        ],
                    ),
                    _field(
                        "copyright_ip",
                        "Copyright and IP assessment",
                        "Summary of copyright review: protected works present, exceptions, licences. [Recommended 200 words]",
                        "All source code and synthetic benchmark generators are original work by the Nigehbaan team released under the MIT License. Upstream meteorological/hydrological figures from Open-Meteo, GloFAS v4, ERA5-Land, and UNOSAT are factual open public datasets used with attribution. No copyrighted news articles, social media posts, or proprietary datasets are included.",
                        aud(True, True, False),
                    ),
                    _field(
                        "personal_data_present",
                        "Personal data present",
                        "Whether the dataset contains personal data.",
                        "No — strictly aggregate union-council resolution with automated PII blocking.",
                        aud(True, True, True),
                        checkbox_options=[
                            {"label": "Yes", "checked": False},
                            {"label": "No", "checked": True},
                            {"label": "Unknown", "checked": False},
                        ],
                    ),
                    _field(
                        "categories_pd",
                        "Categories of personal data",
                        "Types of personal data and any GDPR Art. 9 special categories.",
                        "N/A — no names, CNICs, phone numbers, email addresses, voiceprints, or household GPS coordinates.",
                        aud(True, True, False),
                    ),
                    _field(
                        "lawful_basis",
                        "Lawful basis",
                        "GDPR Article 6 basis for processing, or N/A if non-personal.",
                        "N/A for personal data (non-personal aggregate statistical data). Public-interest disaster-risk processing aligns with Pakistan National AI Policy 2025 principles and GDPR Art. 6(1)(e) public-task governance norms if extended to real PDMA operational data.",
                        aud(True, True, False),
                    ),
                    _field(
                        "dpia_ref",
                        "DPIA reference",
                        "Reference and date of the Data Protection Impact Assessment (Article 35 GDPR).",
                        "NGB-GOV-004 Algorithmic Impact Assessment (governance_toolkit/04_algorithmic_impact_assessment.md, Version 1.0, October 2026).",
                        aud(True, True, False),
                    ),
                    _field(
                        "transfers",
                        "International transfers",
                        "Countries data was transferred to and transfer mechanism.",
                        "N/A — zero personal data transferred. Public meteorological coordinates (UC centroids) query Open-Meteo APIs over TLS/HTTPS.",
                        aud(True, True, False),
                    ),
                ],
            },
            {
                "id": "ds-sec-5",
                "number": 5,
                "title": "Data quality and curation",
                "fields": [
                    _field(
                        "cleaning",
                        "Cleaning and normalisation",
                        "Steps that turned raw data into usable data. [Recommended 300 words]",
                        "Training-only z-score feature standardisation (mean & std fitted strictly on 2018–2020 training split to prevent leakage); discharge and upstream inflow normalised by each union council's flood threshold τ_i; missing API values coerced safely with finite numeric checks; UTF-8 encoding enforced across English, Urdu, and Sindhi alert templates; Cutter Social Vulnerability Index normalised to [0, 1] using 6 weighted census indicators.",
                        aud(True, True, True),
                    ),
                    _field(
                        "deduplication",
                        "Deduplication",
                        "Method, threshold used and share of data removed.",
                        "Deterministic key deduplication on (season, uc_id, day_idx) for time-series windows and unique uc_id primary keys across the 24-UC catalog (0% duplicate records retained).",
                        aud(True, True, True),
                    ),
                    _field(
                        "quality_filtering",
                        "Quality filtering",
                        "Filters or classifiers applied, their thresholds and share removed.",
                        "Physical plausibility firewall validate_sensor_telemetry(): rainfall_mm ∈ [0, 500] mm/24h, discharge_m3s ∈ [0, 45,000] m³/s, soil_moisture ∈ [0, 1]. Out-of-range spikes are rejected before inference or alert creation (RT-02 verified).",
                        aud(True, True, False),
                    ),
                    _field(
                        "augmentation",
                        "Augmentation",
                        "Augmentation methods used and their share of the dataset.",
                        "Physics-informed Gaussian backscatter speckle, monsoon wind-roughening, boundary vegetation ambiguity (12% pixels), and urban double-bounce radar artifacts injected into SAR tile simulation to stress-test mapping robustness. No artificial augmentation of hold-out live telemetry.",
                        aud(True, True, True),
                    ),
                    _field(
                        "annotation",
                        "Annotation and labelling",
                        "Who labelled the data, guidelines, agreement. [Recommended 200 words]",
                        "Flood event binary labels derived deterministically from bankfull exceedance (discharge >= τ_i). SAR inundation ground-truth masks follow UNOSAT floodplain depression rules. Social vulnerability weights follow Cutter et al. (2003) (kutcha 0.25, female illiteracy 0.20, female phone exclusion 0.20, dependents 0.15, health distance 0.10, inverse wealth 0.10). Zero crowd-worker labelling.",
                        aud(True, True, False),
                    ),
                    _field(
                        "validation_metrics",
                        "Validation and quality metrics",
                        "How quality was checked and results.",
                        "Automated pytest suite (14+ unit, API, governance & red-team tests), Ruff lint, strict TypeScript checks, CI/CD governance gates enforcing fairness POD gap <= 0.12, minimum district coverage > 0, Q1–Q2 share >= 48%, SHA-256 chain verification, and 6/6 red-team attack blocks.",
                        aud(True, True, True),
                    ),
                    _field(
                        "known_limitations",
                        "Known limitations",
                        "Gaps, errors or noise known to remain in the dataset. [Recommended 150 words]",
                        "1) Historical replays (2018–2025) are calibrated synthetic simulations, not raw restricted PMD station archives. 2) Sparse gauge density (<1 station / 2,500 km²) in Kirthar hill-torrent UCs (Johi, Chhinni, K.N. Shah) increases flash-flood uncertainty under 24h concentration times. 3) Sentinel-1 SAR suffers radar double-bounce/layover in dense urban tiles (Urban IoU 0.822 vs Rural 0.960 in 2022). 4) Female mobile ownership gap (47.7% Q1 vs 85.7% Q5) limits digital-only alerts. 5) Global GloFAS v4 resolution may smooth hyper-local canal breaches.",
                        aud(True, True, True),
                    ),
                ],
            },
            {
                "id": "ds-sec-6",
                "number": 6,
                "title": "Risk, safety and bias",
                "fields": [
                    _field(
                        "unsuitable_sources",
                        "Measures to detect unsuitable data sources",
                        "Methods used to detect illegal content, CSAM, NCII, and unlawful personal data. [Recommended 400 words]",
                        "Nigehbaan ingests strictly numeric hydro-meteorological telemetry, Sentinel-1 radar backscatter numbers, and aggregate census ratios—zero open-web text, user photos, video, or social-media scraping, eliminating CSAM/NCII exposure at the source. Free-text community grievance and officer justification fields are screened by validate_no_pii() regex/key checks to block unlawful personal data (CNIC, mobile numbers, disallowed PII keys) before logging.",
                        aud(True, True, False),
                    ),
                    _field(
                        "pd_minimisation",
                        "Personal data minimisation",
                        "PII detection, redaction or pseudonymisation methods, and residual risk. [Recommended 200 words]",
                        "Privacy by aggregation restricts all model inputs to union-council granularity (~40k–190k people per UC). Officer IDs use institutional role identifiers (e.g., PDMA-SINDH-DO-04), and grievance submissions record anonymous tokens (COMMUNITY_CHANNEL_ANON). Automated middleware blocks CNIC (#####-#######-#) and Pakistani phone formats (+923 / 03). Residual risk is Low.",
                        aud(True, True, True),
                    ),
                    _field(
                        "identifiable_biases",
                        "Measures to detect identifiable biases",
                        "How representation across groups, languages and regions was measured and skew reduced. [Recommended 200 words]",
                        "analyze_data_gaps_and_bias() audits rural vs urban gauge coverage (73.3% vs 11.1% sparse), vulnerability disparity (0.804 sparse vs 0.283 high-gauge), and Q1 vs Q5 female phone ownership (47.7% vs 85.7%). Evaluation disaggregates forecast metrics across Q1–Q5 wealth quintiles and High-Gauge vs Sparse/Ungauged UCs, and SAR IoU across Rural vs Urban strata. Mitigations include 0.87τ recall-oriented thresholds, wider conformal bands for sparse gauges, ≥50–52% Q1–Q2 LP equity floor, and Urdu/Sindhi + Voice + LHW/Mosque cascade.",
                        aud(True, True, True),
                    ),
                    _field(
                        "sensitive_attributes",
                        "Sensitive attributes",
                        "Attributes such as gender, ethnicity, age or health in the data and how handled.",
                        "Aggregate gender-linked indicators (female illiteracy share, female mobile-phone ownership %) and age-dependency ratios appear solely at union-council aggregate level to increase vulnerability weighting and mandate offline outreach—never used for individual profiling or denial of aid.",
                        aud(True, True, False),
                    ),
                    _field(
                        "benchmark_contamination",
                        "Benchmark contamination",
                        "Checks for overlap with public evaluation benchmarks, and results.",
                        "Strict temporal split separates training (2018–2020), conformal calibration (2021), and out-of-sample evaluation (2022 mega-flood & 2025 monsoon). Feature scalers are fitted strictly on training data (fit_scaler=True only for train_df). Zero overlap with evaluation seasons.",
                        aud(True, False, True),
                    ),
                    _field(
                        "residual_risk",
                        "Residual risk rating",
                        "Overall risk after mitigations, with a one-line rationale.",
                        "Medium — Rationale: Synthetic replay calibration and sparse hill-torrent gauges require pre-deployment validation on real PDMA/PMD historical station archives before live life-safety dispatch.",
                        aud(True, True, False),
                        checkbox_options=[
                            {"label": "Low", "checked": False},
                            {"label": "Medium", "checked": True},
                            {"label": "High", "checked": False},
                        ],
                    ),
                ],
            },
            {
                "id": "ds-sec-7",
                "number": 7,
                "title": "Access, security and retention",
                "fields": [
                    _field(
                        "storage_location",
                        "Storage location",
                        "System, cloud provider and region where the dataset is stored.",
                        "GitHub repository (KHADEEJAH123/nigehbaan), static portal on GitHub Pages (HTTPS), FastAPI service on Render (nigehbaan-api-ocat.onrender.com), and local researcher environments. Live telemetry cached transiently in-memory (10-min TTL).",
                        aud(True, True, False),
                    ),
                    _field(
                        "access_controls",
                        "Access controls",
                        "Roles allowed to access the dataset and approval process for new access.",
                        "Read-only public transparency for aggregate benchmark & portal views. Operational sign-off actions restricted via RBAC to PDMA_DUTY_OFFICER; GOVERNANCE_AUDITOR and COMMUNITY_VIEWER are strictly read-only (HTTP 403 on write attempts).",
                        aud(True, True, True),
                    ),
                    _field(
                        "security_measures",
                        "Security measures",
                        "Encryption at rest and in transit, access logging and monitoring. [Recommended 100 words]",
                        "All hosted endpoints enforce TLS/HTTPS in transit. Signed HITL decisions and grievances are appended to a SHA-256 hash chain with HMAC-SHA256 authentication tokens preventing silent tampering. Sensor plausibility firewalls and PII checks run on every write path. Automated CI/CD executes 6 adversarial red-team tests on every push.",
                        aud(True, True, False),
                    ),
                    _field(
                        "retention_period",
                        "Retention period",
                        "How long dataset and raw sources are kept, and deletion trigger.",
                        "Versioned benchmark snapshots retained for 5 years (or archival academic/policy review); in-memory live telemetry cache expires every 10 minutes; production deployment should define statutory PDMA audit retention (minimum 7 years for disaster records).",
                        aud(True, True, False),
                    ),
                    _field(
                        "deletion_procedure",
                        "Deletion procedure",
                        "How data is deleted from storage, backups and derived datasets.",
                        "In-memory runtime caches clear on TTL/restart; versioned repository snapshots retired via documented pull request and Git release deprecation notice per NGB-GOV-005 Incident Response & Decommissioning Plan.",
                        aud(True, True, False),
                    ),
                    _field(
                        "dsr",
                        "Data subject requests",
                        "How erasure, access and objection requests are handled.",
                        "N/A for personal data (zero PII held). Community members can submit dispute/redress tickets anonymously through the Grievance Channel (tab: Alerts & Outreach), which generates a tracked GRV-XXXX audit reference.",
                        aud(True, True, False),
                    ),
                    _field(
                        "security_incidents",
                        "Security incidents",
                        "Any breaches or unauthorised access affecting this dataset.",
                        "None (all 6/6 automated red-team adversarial tests blocked).",
                        aud(True, True, False),
                    ),
                ],
            },
            {
                "id": "ds-sec-8",
                "number": 8,
                "title": "Intended use and restrictions",
                "fields": [
                    _field(
                        "intended_uses",
                        "Intended uses",
                        "Purposes the dataset is approved for. [Recommended 200 words]",
                        "Approved for academic evaluation, governance-by-design demonstration, retrospective flood replay benchmarking, humanitarian fairness auditing, human-in-the-loop (HITL) officer tabletop exercises, and decision-support prototyping for PDMA Sindh / DDMA duty officers during monsoon pre-positioning across Dadu and five comparative Sindh districts.",
                        aud(True, True, True),
                    ),
                    _field(
                        "prohibited_uses",
                        "Prohibited uses",
                        "Uses not allowed including high-risk uses under Annex III of the AI Act. [Recommended 200 words]",
                        "Strictly prohibited: (1) autonomous public evacuation broadcast or aid dispatch without signed PDMA human duty-officer verification; (2) individual credit, insurance, welfare-eligibility, or law-enforcement profiling; (3) surveillance or re-identification of households; (4) urban stormwater drainage dispatch in Karachi without dedicated recalibration; (5) operational life-safety reliance on synthetic replay outputs without live PMD/FFD verification.",
                        aud(True, True, True),
                    ),
                    _field(
                        "downstream_sharing",
                        "Downstream sharing",
                        "Who may receive the dataset or extracts, and on what conditions.",
                        "Publicly downloadable as part of the open-source MIT-licensed GitHub repository for research, civic auditing, and public-agency adaptation, provided attribution and safety disclaimers remain intact.",
                        aud(True, True, True),
                    ),
                    _field(
                        "attribution",
                        "Attribution and notices",
                        "Credits, licence notices or disclaimers that users must keep.",
                        "Cite Nigehbaan (Ashraf & Hashmi, FAST-NUCES Karachi, 2026) under MIT License; preserve Open-Meteo / Copernicus GloFAS v4 CC BY 4.0 credit and the disclaimer that historical replays are calibrated simulations while live feeds depend on external APIs and official PMD/PDMA verification.",
                        aud(False, False, True),
                    ),
                ],
            },
            {
                "id": "ds-sec-9",
                "number": 9,
                "title": "Lifecycle and accountability",
                "fields": [
                    _field(
                        "review_cadence",
                        "Review cadence",
                        "How often this dataset and form are reviewed, and next review date.",
                        "Every 6 months (pre-monsoon audit in May & post-monsoon review in November). Next review: May 2027.",
                        aud(True, True, False),
                    ),
                    _field(
                        "audit_trail",
                        "Audit trail",
                        "Where access logs, processing records and approvals are kept.",
                        "Git commit history, GitHub Actions CI governance artifacts (nigehbaan-governance-audit-artifacts), evaluation_results.json, and runtime SHA-256 + HMAC hash-chained audit ledger (/api/audit/verify).",
                        aud(True, True, False),
                    ),
                    _field(
                        "retirement",
                        "Retirement criteria",
                        "Conditions under which the dataset will be withdrawn.",
                        "Dataset version retired or suspended if: (a) climate drift PSI > 0.20 persists unmitigated across consecutive monsoons; (b) Q1–Q5 POD fairness gap exceeds 0.12; (c) upstream API license revocation occurs; or (d) PDMA/regulator issues a decommissioning directive (per NGB-GOV-005).",
                        aud(True, False, True),
                    ),
                ],
            },
        ],
        "change_log": [
            {
                "version": "1.0",
                "date": "2026-10-11",
                "change": "Initial Dataset Governance Documentation Form completed for AI 5010 submission covering 24 Sindh UCs (2018–2025 calibrated replay).",
                "approved_by": "Khadeejah Ashraf & Sahifa Hashmi",
            },
            {
                "version": "1.1",
                "date": "2026-12-26",
                "change": "Added live Open-Meteo & GloFAS v4 API provenance, sensor plausibility firewall verification, and interactive portal integration for Pre-Viva demonstration.",
                "approved_by": "Khadeejah Ashraf (Data Steward)",
            },
        ],
        "approvals": [
            {"role": "Data steward", "name": "Khadeejah Ashraf (25K-7606)", "signature": "Digitally Signed — K. Ashraf", "date": "2026-12-26"},
            {"role": "Data Protection Officer", "name": "Sahifa Hashmi (25K-7610, Co-Lead)", "signature": "Digitally Signed — S. Hashmi", "date": "2026-12-26"},
            {"role": "Legal / IP counsel", "name": "Academic Prototype (MIT Open-Source Review)", "signature": "Pending institutional PDMA counsel", "date": "TBD"},
            {"role": "AI governance board chair", "name": "Dr. Muhammad Farrukh Shahid (Course Instructor)", "signature": "For Viva Review", "date": "2026-12-26"},
        ],
    }


def get_model_documentation_forms(eval_results: dict[str, Any] | None = None) -> dict[str, Any]:
    """Return EU GPAI Measure 1.1 Model Documentation Forms for all 3 Nigehbaan models."""
    sar_rural = "0.960"
    sar_urban = "0.822"
    q12_base = "7.2%"
    q12_fair = "66.9%"
    lstm_nse = "0.971"
    if eval_results:
        sar22 = eval_results["replay_2022"]["sar_unet"]
        sar_rural = f"{sar22['rural_iou']:.3f}"
        sar_urban = f"{sar22['urban_iou']:.3f}"
        opt22 = eval_results["replay_2022"]["relief_optimization"]
        q12_base = f"{opt22['unconstrained_baseline']['q1_q2_budget_share'] * 100:.1f}%"
        q12_fair = f"{opt22['fairness_constrained']['q1_q2_budget_share'] * 100:.1f}%"
        lstm_nse = f"{eval_results['replay_2022']['fairness_governed']['overall']['nse']:.3f}"

    def aud(aio: bool, ncas: bool, dps: bool) -> dict[str, bool]:
        return {"aio": aio, "ncas": ncas, "dps": dps}

    models = [
        {
            "model_key": "lstm",
            "model_title": "Nigehbaan-LSTM Flood Forecaster (v1.0.0)",
            "badge": "Forecasting Model · Eq. (1)–(2)",
            "sections": [
                {
                    "id": "m-sec-1",
                    "number": 1,
                    "title": "General information",
                    "fields": [
                        _field("provider", "Legal name for the model provider", "Organisation/team providing the model.", "Nigehbaan Team — Khadeejah Ashraf (25K-7606) & Sahifa Hashmi (25K-7610), FAST-NUCES Karachi Campus.", aud(True, True, True)),
                        _field("model_name", "Model name", "Unique identifier and publicly available versions.", "nigehbaan-lstm-forecaster-v1.0.0 (collection: Nigehbaan Flood Early-Warning Suite v1.0.0).", aud(True, True, True)),
                        _field("authenticity", "Model authenticity", "Provenance evidence (hash or endpoint).", "Source & weights trained deterministically (seed=42) via backend/nigehbaan/models/lstm_forecaster.py; served at https://nigehbaan-api-ocat.onrender.com/api/overview and /api/live/sindh.", aud(True, True, False)),
                        _field("release_date", "Release date", "Date model was first released.", "2026-10-11 (updated 2026-12-26 with live telemetry pipeline).", aud(True, True, True)),
                        _field("eu_release_date", "Union market release date", "Date placed on the EU market (if applicable).", "N/A — academic & public-sector prototype developed for Sindh, Pakistan (not placed on the EU commercial market).", aud(True, True, True)),
                        _field("dependencies", "Model dependencies", "Base models fine-tuned or modified.", "N/A — trained from scratch using NumPy BPTT with Adam optimiser (no foundation/GPAI base model dependency).", aud(True, True, True)),
                    ],
                },
                {
                    "id": "m-sec-2",
                    "number": 2,
                    "title": "Model properties",
                    "fields": [
                        _field("architecture", "Model architecture", "General description. [Recommended 20 words]", "Single-layer recurrent LSTM encoder (H=24 hidden units, positive forget-gate bias) with direct residual skip linear readout to 5 forecast horizons.", aud(True, True, True)),
                        _field("design_specs", "Design specifications of the model", "Key design choices, rationale and assumptions. [Recommended 100 words]", "Processes a 10-day sliding window X_{t-9:t} ∈ ℝ^{10×7} covering local/upstream rainfall, soil moisture, inflow/discharge ratios, catchment lag, and sparse-gauge indicator. Equation (1) updates long-term hydrological memory c_t with forget/input gates; Equation (2) concatenates [h_t; x_t] to predict normalised discharge ratios ŷ_t ∈ ℝ^5 for 1–5 days ahead. Gauge-stratified split-conformal calibration (α=0.10) adds 90% prediction bands, and recall-oriented operating thresholds (0.87τ vs 0.95τ) suppress missed warnings in sparse-gauge Q1–Q2 union councils.", aud(True, True, False)),
                        _field(
                            "input_modalities",
                            "Input modalities & max size",
                            "Selected modalities and maximum input sizes.",
                            "Tabular hydro-meteorological time-series matrix (max size: 10 days × 7 float64 features per UC inference window).",
                            aud(True, True, True),
                            checkbox_options=[
                                {"label": "Text", "checked": False},
                                {"label": "Images", "checked": False},
                                {"label": "Audio", "checked": False},
                                {"label": "Video", "checked": False},
                                {"label": "Other: Time-series tabular (10×7)", "checked": True},
                            ],
                        ),
                        _field(
                            "output_modalities",
                            "Output modalities & max size",
                            "Selected modalities and maximum output sizes.",
                            "Structured numeric vector (max size: 5 discharge point predictions + 5 lower/upper 90% conformal bounds + 7 SHAP-equivalent driver scores per window).",
                            aud(True, True, True),
                            checkbox_options=[
                                {"label": "Text", "checked": False},
                                {"label": "Images", "checked": False},
                                {"label": "Audio", "checked": False},
                                {"label": "Video", "checked": False},
                                {"label": "Other: Numeric forecast + uncertainty (ℝ⁵)", "checked": True},
                            ],
                        ),
                        _field("total_size", "Total model size", "Exact trainable parameters (≥2 sig figs).", "3.2×10³ parameters (exact: 3,232 trainable floats — W_lstm 31×96=2,976, b_lstm=96, W_out 31×5=155, b_out=5).", aud(True, False, False)),
                        _field(
                            "param_range",
                            "Parameter count range",
                            "Range within which total parameters fall.",
                            "1—500M (lightweight CPU-deployable model: 0.003M parameters).",
                            aud(False, True, True),
                            checkbox_options=[
                                {"label": "1—500M", "checked": True},
                                {"label": "500M—5B", "checked": False},
                                {"label": "5B—15B", "checked": False},
                                {"label": "15B—50B", "checked": False},
                                {"label": "50B—100B", "checked": False},
                                {"label": "100B—500B", "checked": False},
                                {"label": "500B—1T", "checked": False},
                                {"label": ">1T", "checked": False},
                            ],
                        ),
                    ],
                },
                {
                    "id": "m-sec-3",
                    "number": 3,
                    "title": "Methods of distribution and licenses",
                    "fields": [
                        _field("dist_channels", "Distribution channels (AIO/NCAs)", "Distribution methods, links and access level.", "Open-source GitHub repository (weights-level / full source access: https://github.com/KHADEEJAH123/nigehbaan), FastAPI REST API (https://nigehbaan-api-ocat.onrender.com), and interactive React portal (https://khadeejah123.github.io/nigehbaan/).", aud(True, True, False)),
                        _field("dist_dp", "Distribution channels for downstream providers", "How downstream providers integrate/access the model.", "Python package installation (`pip install -e backend`), REST JSON API endpoints (`/api/overview`, `/api/live/sindh`), and static TypeScript evaluation snapshot.", aud(False, False, True)),
                        _field("license_link", "Model licence link", "Link to model license(s).", "MIT License: https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE", aud(True, True, False)),
                        _field("license_type", "Licence type / category", "Category for downstream providers.", "Free and open-source software (MIT License) — open access, modification, and redistribution with attribution.", aud(False, False, True)),
                        _field("additional_assets", "Additional assets", "Training data, processing, inference & evaluation code.", "Synthetic benchmark generator (sindh_catalog.py), training/inference code (lstm_forecaster.py), replay & CI gate runner (run_replay.py), red-team suite (red_team.py), and 9+2 governance toolkit documents — all MIT licensed.", aud(True, False, True)),
                    ],
                },
                {
                    "id": "m-sec-4",
                    "number": 4,
                    "title": "Use",
                    "fields": [
                        _field("aup", "Acceptable Use Policy", "Link or attachment to applicable policy.", "governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001): mandatory human-in-the-loop officer sign-off before any public flood warning.", aud(True, True, True)),
                        _field("intended_uses", "Intended uses (and restrictions)", "Intended vs restricted/prohibited uses.", f"Intended: 1–5 day riverine & hill-torrent flood decision support for PDMA Sindh / DDMA officers (2022 3-day NSE={lstm_nse}). Prohibited: autonomous public alert broadcast, individual profiling/surveillance, uncalibrated Karachi urban drainage dispatch, or replacing official PMD/FFD verification.", aud(True, True, True)),
                        _field("ai_system_type", "Type and nature of AI systems for integration", "Systems where model may/may not be integrated.", "Suitable for Human-AI collaboration & emergency decision-support dashboards (HITL). Must NOT be integrated into fully autonomous alerting systems or punitive/scoring systems.", aud(True, True, True)),
                        _field("integration_means", "Technical means for model integration", "Instructions/infrastructure required.", "FastAPI REST JSON service or direct Python import `NigehbaanLSTMForecaster.fit()` / `predict_season()`; requires zero GPU.", aud(False, False, True)),
                        _field("req_hardware", "Required hardware", "Minimum hardware specifications.", "Standard CPU (≥1 vCPU, 512 MB RAM — runs smoothly on free Render instance or laptop); GPU N/A.", aud(False, False, True)),
                        _field("req_software", "Required software", "Software versions required.", "Python >= 3.10 (3.12 verified), numpy>=1.26, pandas>=2.2, scipy>=1.12, fastapi>=0.111, uvicorn>=0.29.", aud(False, False, True)),
                    ],
                },
                {
                    "id": "m-sec-5",
                    "number": 5,
                    "title": "Training process",
                    "fields": [
                        _field("train_specs", "Design specifications of the training process", "Steps, optimiser, loss, epochs, key choices. [Recommended 400 words]", "Weights initialised with Xavier/normal scaling and positive forget-gate bias (+1.0) to preserve multi-day soil saturation memory. Trained end-to-end with Adam (lr=0.015, 28 epochs) via Backpropagation Through Time (BPTT) on 7,632 sliding windows (2018–2020) using peak-weighted Mean Squared Error (1.65× weight above 0.85× bankfull) to prioritise extreme flood peaks. Held-out 2021 season (2,544 windows) computes split-conformal 90% prediction interval half-widths stratified by High-Gauge vs Sparse/Ungauged union councils.", aud(True, True, False)),
                        _field("decision_rationale", "Decision rationale", "Why key training design choices were made. [Recommended 200 words]", "Compact H=24 LSTM avoids overfitting on 24-UC regional hydro-met series while capturing catchment lag and antecedent soil saturation. Peak-weighted loss counteracts class imbalance toward dry days. Positive forget-gate bias improves memory across prolonged Indus floods. Stratified conformal calibration explicitly addresses higher epistemic uncertainty in sparse rural gauges (Risk R1 & R3) without relying on opaque black-box ensembles.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "m-sec-6",
                    "number": 6,
                    "title": "Information on the data used for training, testing, and validation",
                    "fields": [
                        _field("data_modality", "Data type/modality", "Modalities used.", "Tabular hydro-meteorological time-series & aggregate union-council attributes (see Dataset Form NGB-FORM-DS-001).", aud(True, True, True)),
                        _field("data_provenance", "Data provenance", "Sources used.", "Publicly available hydro-met conventions (ERA5-Land, GPM IMERG, GloFAS v4) + physics-informed deterministic synthetic replay (seed=42).", aud(True, True, True)),
                        _field("data_selection", "How data was obtained and selected", "Acquisition & temporal split.", "Strict temporal split across 24 Sindh union councils: 2018–2020 (train), 2021 (calibration), 2022 mega-flood & 2025 monsoon (out-of-sample test).", aud(True, True, False)),
                        _field("data_count", "Number of data points", "Splits to 1–2 significant figures.", "Train: 7.6×10³ windows; Calibration: 2.5×10³ windows; Test: 5.1×10³ windows (unit: 10-day × 7-feature UC windows).", aud(True, True, False)),
                        _field("data_scope", "Scope and main characteristics", "Domain, geography, language.", "Sindh riverine & hill-torrent flood forecasting (24 UCs, 6 districts, Dadu pilot, 2.10M residents).", aud(True, True, False)),
                        _field("data_curation", "Data curation methodologies", "Cleaning, normalisation, filtering.", "Train-only z-score scaling, bankfull threshold normalisation, physical bounds firewall (0–500 mm rain, 0–45,000 m³/s flow).", aud(True, True, True)),
                        _field("data_unsuitability", "Measures to detect unsuitability of data sources", "Filtering invalid/unlawful data.", "Numeric-only telemetry prevents illegal/CSAM/NCII media exposure; validate_sensor_telemetry() & validate_no_pii() block poisoned or PII payloads.", aud(True, True, False)),
                        _field("data_bias", "Measures to detect identifiable biases", "Bias measurement & mitigation.", "Disaggregated evaluation across Q1–Q5 wealth quintiles and High-Gauge vs Sparse/Ungauged UCs; recall-oriented 0.87τ thresholds prevent under-warning in poor rural UCs.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "m-sec-7",
                    "number": 7,
                    "title": "Computational resources (during training)",
                    "fields": [
                        _field("train_time_range", "Training time (range)", "Duration category.", "Less than 1 month (actual: ~3–8 seconds on standard laptop CPU).", aud(False, True, False)),
                        _field("train_time_exact", "Training time (wall clock & hardware days)", "Exact training period.", "~6×10⁻⁵ wall-clock days (~5 seconds) and ~6×10⁻⁵ single-CPU days (0 GPU days).", aud(True, False, False)),
                        _field("train_flops", "Amount of computation used for training", "Estimated FLOPs.", "~4.5×10⁸ floating point operations (~10⁸ order of magnitude) across 28 epochs × 7,632 10-step BPTT windows.", aud(True, True, False)),
                        _field("compute_method", "Measurement methodology", "How FLOPs were estimated.", "Analytical multiply-accumulate count: ~2×(4×31×24 + 31×5)×10×2 (fwd+bwd) per window × 7,632 windows × 28 epochs.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "m-sec-8",
                    "number": 8,
                    "title": "Energy consumption (during training and inference)",
                    "fields": [
                        _field("train_energy", "Amount of energy used for training", "Estimated MWh (2 sig figs).", "~9.0×10⁻⁸ MWh (estimated on 65W TDP CPU for ~5 seconds; negligible carbon footprint vs large foundation models).", aud(True, True, False)),
                        _field("energy_method", "Measurement methodology (training)", "How training energy was estimated.", "Estimated as TDP (0.065 kW) × runtime (0.0014 h) ≈ 9.0×10⁻⁸ MWh; hardware wall-power telemetry not metered directly.", aud(True, True, False)),
                        _field("inf_flops", "Benchmarked computation for inference", "Estimated FLOPs per inference task.", "~1.3×10⁵ floating point operations per 10-day UC forecast window (~3.1×10⁶ FLOPs for full 24-UC Sindh sweep).", aud(True, True, False)),
                        _field("inf_method", "Measurement methodology (inference)", "Benchmark task & hardware.", "Analytical forward-pass count over 10 LSTM timesteps (H=24, F=7) + linear readout (ℝ⁵) on 1 standard CPU core.", aud(True, True, False)),
                    ],
                },
            ],
        },
        {
            "model_key": "sar_unet",
            "model_title": "Sentinel-1 SAR U-Net Flood Mapper (v1.0.0)",
            "badge": "Satellite Mapping · Rural vs Urban IoU",
            "sections": [
                {
                    "id": "s-sec-1",
                    "number": 1,
                    "title": "General information",
                    "fields": [
                        _field("provider", "Legal name for the model provider", "Organisation/team providing the model.", "Nigehbaan Team — Khadeejah Ashraf & Sahifa Hashmi, FAST-NUCES Karachi Campus.", aud(True, True, True)),
                        _field("model_name", "Model name", "Unique identifier.", "nigehbaan-sar-unet-v1.0.0 (backend/nigehbaan/models/sar_unet.py).", aud(True, True, True)),
                        _field("authenticity", "Model authenticity", "Provenance evidence.", "Reproducible deterministic implementation (seed=42) in github.com/KHADEEJAH123/nigehbaan.", aud(True, True, False)),
                        _field("release_date", "Release date", "Date first released.", "2026-10-11", aud(True, True, True)),
                        _field("eu_release_date", "Union market release date", "EU market release date.", "N/A — academic & public-sector prototype for Sindh, Pakistan.", aud(True, True, True)),
                        _field("dependencies", "Model dependencies", "Base models.", "Inspired by Sen1Floods11 dual-pol SAR segmentation conventions; trained from scratch in NumPy/SciPy.", aud(True, True, True)),
                    ],
                },
                {
                    "id": "s-sec-2",
                    "number": 2,
                    "title": "Model properties",
                    "fields": [
                        _field("architecture", "Model architecture", "Architecture summary.", "Lightweight multi-scale encoder–decoder U-Net-inspired feature pyramid over dual-pol VV/VH SAR backscatter with logistic pixel classifier.", aud(True, True, True)),
                        _field("design_specs", "Design specifications of the model", "Key design choices.", "Extracts 6 multi-scale channels (fine VV, fine VH, VV−VH ratio, 3×3 mid context, 7×7 coarse context, 5×5 local speckle texture std) to segment floodwater beneath monsoon cloud cover. Explicitly tags dense urban tiles with Double-Bounce Uncertainty Flag (Risk R9).", aud(True, True, False)),
                        _field("input_modalities", "Input modalities & max size", "Input modality and dimensions.", "Dual-polarisation Sentinel-1 SAR tiles (Images: 32×32×2 float64 VV/VH dB backscatter arrays per UC).", aud(True, True, True), checkbox_options=[{"label": "Images", "checked": True}, {"label": "Other: Dual-pol SAR rasters", "checked": True}]),
                        _field("output_modalities", "Output modalities & max size", "Output modality and dimensions.", "Binary flood-extent segmentation mask (32×32), inundation %, disaggregated Rural/Urban IoU, F1, Recall, and Double-Bounce Flag.", aud(True, True, True), checkbox_options=[{"label": "Images", "checked": True}, {"label": "Other: Metrics & uncertainty flag", "checked": True}]),
                        _field("total_size", "Total model size", "Exact trainable parameters.", "7 parameters (6 multi-scale channel weights + 1 scalar bias; lightweight CPU-ready prototype).", aud(True, False, False)),
                        _field("param_range", "Parameter count range", "Parameter bracket.", "1—500M (0.000007M parameters).", aud(False, True, True), checkbox_options=[{"label": "1—500M", "checked": True}]),
                    ],
                },
                {
                    "id": "s-sec-3",
                    "number": 3,
                    "title": "Methods of distribution and licenses",
                    "fields": [
                        _field("dist_channels", "Distribution channels (AIO/NCAs)", "Distribution methods.", "Open-source GitHub repo, FastAPI backend, React HITL portal.", aud(True, True, False)),
                        _field("dist_dp", "Distribution channels for downstream providers", "Access for integrators.", "Python module `Sentinel1UNetMapper` (MIT License).", aud(False, False, True)),
                        _field("license_link", "Model licence link", "License URL.", "https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE", aud(True, True, False)),
                        _field("license_type", "Licence type / category", "Category.", "Free & open-source (MIT License).", aud(False, False, True)),
                        _field("additional_assets", "Additional assets", "Code & evaluation assets.", "sar_unet.py, run_replay.py, generate_figures.py (fig3 Rural vs Urban IoU).", aud(True, False, True)),
                    ],
                },
                {
                    "id": "s-sec-4",
                    "number": 4,
                    "title": "Use",
                    "fields": [
                        _field("aup", "Acceptable Use Policy", "Link to AUP.", "governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001).", aud(True, True, True)),
                        _field("intended_uses", "Intended uses (and restrictions)", "Allowed vs prohibited.", f"Intended: cloud-penetrating flood-extent estimation feeding the Hazard component of relief allocation. Disaggregated 2022 IoU: Rural {sar_rural} vs Urban {sar_urban}. Prohibited: unverified urban damage insurance/eviction claims without ground truth.", aud(True, True, True)),
                        _field("ai_system_type", "Type and nature of AI systems for integration", "Integration scope.", "Human-in-the-loop disaster situational-awareness dashboards only.", aud(True, True, True)),
                        _field("integration_means", "Technical means for model integration", "Integration method.", "Python `Sentinel1UNetMapper.fit()` & `evaluate_season()` returning JSON tile metrics.", aud(False, False, True)),
                        _field("req_hardware", "Required hardware", "Hardware.", "Standard CPU (≥512 MB RAM); GPU N/A.", aud(False, False, True)),
                        _field("req_software", "Required software", "Software.", "Python >= 3.10, numpy>=1.26, scipy>=1.12.", aud(False, False, True)),
                    ],
                },
                {
                    "id": "s-sec-5",
                    "number": 5,
                    "title": "Training process",
                    "fields": [
                        _field("train_specs", "Design specifications of the training process", "Optimisation details.", "Trained on 24 dual-pol tiles (24,576 pixels) via gradient descent on binary cross-entropy over standardised 6-channel multi-scale SAR features.", aud(True, True, False)),
                        _field("decision_rationale", "Decision rationale", "Key choice rationale.", "Multi-scale 3×3 / 7×7 skip contexts suppress radar speckle on flat rural floodplains while exposing lower Urban IoU transparently instead of hiding double-bounce errors inside an overall score.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "s-sec-6",
                    "number": 6,
                    "title": "Information on the data used for training, testing, and validation",
                    "fields": [
                        _field("data_modality", "Data type/modality", "Modalities.", "Dual-pol VV/VH SAR backscatter raster tiles.", aud(True, True, True)),
                        _field("data_provenance", "Data provenance", "Sources.", "Physics-informed synthetic Sentinel-1 tiles calibrated on Sen1Floods11 & UNOSAT 2022 conventions.", aud(True, True, True)),
                        _field("data_selection", "How data was obtained and selected", "Selection method.", "24 UC tiles stratified across Rural agricultural floodplains (15) and Urban built-up tiles (9).", aud(True, True, False)),
                        _field("data_count", "Number of data points", "Pixel count.", "Train: 2.5×10⁴ pixels (24 tiles); Test: 4.9×10⁴ pixels across 2022 & 2025.", aud(True, True, False)),
                        _field("data_scope", "Scope and main characteristics", "Geography & scope.", "Sindh rural plains & dense urban towns (6 districts, Dadu pilot).", aud(True, True, False)),
                        _field("data_curation", "Data curation methodologies", "Preprocessing.", "Multi-scale uniform filtering & z-score channel normalisation.", aud(True, True, True)),
                        _field("data_unsuitability", "Measures to detect unsuitability of data sources", "Safety checks.", "Numeric radar dB arrays only; zero personal or optical face imagery.", aud(True, True, False)),
                        _field("data_bias", "Measures to detect identifiable biases", "Bias checks.", "Explicit Rural vs Urban IoU gap reporting + automatic Urban Double-Bounce Uncertainty Flag.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "s-sec-7",
                    "number": 7,
                    "title": "Computational resources (during training)",
                    "fields": [
                        _field("train_time_range", "Training time (range)", "Range.", "Less than 1 month (~1 second on CPU).", aud(False, True, False)),
                        _field("train_time_exact", "Training time (exact)", "Wall clock.", "~1.2×10⁻⁵ single-CPU days (0 GPU days).", aud(True, False, False)),
                        _field("train_flops", "Amount of computation used for training", "FLOPs.", "~2.0×10⁷ floating point operations.", aud(True, True, False)),
                        _field("compute_method", "Measurement methodology", "Method.", "Analytical matrix-multiply & SciPy uniform_filter convolution count.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "s-sec-8",
                    "number": 8,
                    "title": "Energy consumption (during training and inference)",
                    "fields": [
                        _field("train_energy", "Amount of energy used for training", "MWh.", "~1.8×10⁻⁸ MWh (estimated on 65W CPU).", aud(True, True, False)),
                        _field("energy_method", "Measurement methodology (training)", "Method.", "Estimated TDP × runtime; negligible footprint.", aud(True, True, False)),
                        _field("inf_flops", "Benchmarked computation for inference", "FLOPs.", "~1.0×10⁵ FLOPs per 32×32 UC tile.", aud(True, True, False)),
                        _field("inf_method", "Measurement methodology (inference)", "Method.", "6-channel filter + dot product over 1,024 pixels on CPU.", aud(True, True, False)),
                    ],
                },
            ],
        },
        {
            "model_key": "relief_lp",
            "model_title": "Equitable Relief Prioritisation & HiGHS LP Optimiser (v1.0.0)",
            "badge": "Decision Optimiser · Fairness Floors",
            "sections": [
                {
                    "id": "r-sec-1",
                    "number": 1,
                    "title": "General information",
                    "fields": [
                        _field("provider", "Legal name for the model provider", "Team/entity.", "Nigehbaan Team — Khadeejah Ashraf & Sahifa Hashmi, FAST-NUCES Karachi Campus.", aud(True, True, True)),
                        _field("model_name", "Model name", "Unique identifier.", "nigehbaan-fair-relief-lp-v1.0.0 (backend/nigehbaan/models/relief_optimizer.py).", aud(True, True, True)),
                        _field("authenticity", "Model authenticity", "Provenance.", "Open-source deterministic HiGHS LP formulation in github.com/KHADEEJAH123/nigehbaan.", aud(True, True, False)),
                        _field("release_date", "Release date", "Date first released.", "2026-10-11", aud(True, True, True)),
                        _field("eu_release_date", "Union market release date", "EU release date.", "N/A — academic & public-sector prototype for Sindh, Pakistan.", aud(True, True, True)),
                        _field("dependencies", "Model dependencies", "Solver dependencies.", "SciPy `linprog(method='highs')` open-source Simplex/Interior-Point LP solver.", aud(True, True, True)),
                    ],
                },
                {
                    "id": "r-sec-2",
                    "number": 2,
                    "title": "Model properties",
                    "fields": [
                        _field("architecture", "Model architecture", "Summary.", "Interpretable weighted additive priority scorer S_i = w_H H_i + w_E E_i + w_V V_i coupled to a constrained Linear Program (HiGHS).", aud(True, True, True)),
                        _field("design_specs", "Design specifications of the model", "Constraints & rationale.", "Default weights w_H=0.40, w_E=0.25, w_V=0.35 (stress-tested via interactive sensitivity sliders). Hard constraints enforce total pack budget B, per-UC demand caps, γ_dist=0.22 minimum district coverage floor, and γ_eq=0.50–0.52 minimum Q1–Q2 poorest-UC budget share (Risk R2).", aud(True, True, False)),
                        _field("input_modalities", "Input modalities & max size", "Input table.", "Tabular UC hazard, exposure, vulnerability, demand, district, and wealth quintile vector (24 UCs × 8 numeric fields).", aud(True, True, True), checkbox_options=[{"label": "Tabular", "checked": True}]),
                        _field("output_modalities", "Output modalities & max size", "Output allocations.", "Optimal pack allocation x_i per UC (24 integers), baseline vs fair equity KPIs, and plain-language priority driver notes.", aud(True, True, True), checkbox_options=[{"label": "Tabular", "checked": True}, {"label": "Text", "checked": True}]),
                        _field("total_size", "Total model size", "Parameters.", "3 transparent policy weights + 2 fairness floor parameters (24 LP decision variables).", aud(True, False, False)),
                        _field("param_range", "Parameter count range", "Bracket.", "1—500M (convex deterministic LP — zero black-box neural weights).", aud(False, True, True), checkbox_options=[{"label": "1—500M", "checked": True}]),
                    ],
                },
                {
                    "id": "r-sec-3",
                    "number": 3,
                    "title": "Methods of distribution and licenses",
                    "fields": [
                        _field("dist_channels", "Distribution channels (AIO/NCAs)", "Channels.", "GitHub repository, FastAPI `/api/overview` & `/api/live/sindh`, interactive React Relief & Approval tab.", aud(True, True, False)),
                        _field("dist_dp", "Distribution channels for downstream providers", "Integrator access.", "MIT-licensed Python function `optimize_relief_allocation()`.", aud(False, False, True)),
                        _field("license_link", "Model licence link", "URL.", "https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE", aud(True, True, False)),
                        _field("license_type", "Licence type / category", "Category.", "Free & open-source (MIT License).", aud(False, False, True)),
                        _field("additional_assets", "Additional assets", "Code & sensitivity tests.", "relief_optimizer.py, test_relief_optimizer.py, fig4_relief_equity.pdf.", aud(True, False, True)),
                    ],
                },
                {
                    "id": "r-sec-4",
                    "number": 4,
                    "title": "Use",
                    "fields": [
                        _field("aup", "Acceptable Use Policy", "Link.", "governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001).", aud(True, True, True)),
                        _field("intended_uses", "Intended uses (and restrictions)", "Allowed vs prohibited.", f"Intended: equitable humanitarian relief pre-positioning support (2022 Q1–Q2 share lifted {q12_base} -> {q12_fair}). Prohibited: autonomous dispatch without signed officer approval and >=20-char written rationale.", aud(True, True, True)),
                        _field("ai_system_type", "Type and nature of AI systems for integration", "Integration.", "Human-AI collaborative humanitarian logistics & PDMA review portals.", aud(True, True, True)),
                        _field("integration_means", "Technical means for model integration", "Means.", "Python/SciPy HiGHS call or browser-side mirror in liveClient.ts.", aud(False, False, True)),
                        _field("req_hardware", "Required hardware", "Hardware.", "Standard CPU (solves in < 5 ms).", aud(False, False, True)),
                        _field("req_software", "Required software", "Software.", "Python >= 3.10, scipy>=1.12, pandas>=2.2.", aud(False, False, True)),
                    ],
                },
                {
                    "id": "r-sec-5",
                    "number": 5,
                    "title": "Training process",
                    "fields": [
                        _field("train_specs", "Design specifications of the training process", "Optimisation details.", "No gradient training required; deterministic convex Linear Program solved globally to optimality via HiGHS Simplex with stakeholder-configurable weights and hard equity constraints.", aud(True, True, False)),
                        _field("decision_rationale", "Decision rationale", "Why not a black box?", "Because life-saving aid allocation demands auditability, contestability, and guaranteed equity floors rather than opaque neural rankings susceptible to urban-population bias.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "r-sec-6",
                    "number": 6,
                    "title": "Information on the data used for training, testing, and validation",
                    "fields": [
                        _field("data_modality", "Data type/modality", "Modalities.", "Aggregate UC hazard, exposure, vulnerability, demand, and wealth quintile tables.", aud(True, True, True)),
                        _field("data_provenance", "Data provenance", "Sources.", "Outputs of LSTM forecaster + SAR U-Net + PBS/PDNA-calibrated Cutter vulnerability table.", aud(True, True, True)),
                        _field("data_selection", "How data was obtained and selected", "Selection.", "All 24 Sindh benchmark union councils (2.10M residents).", aud(True, True, False)),
                        _field("data_count", "Number of data points", "Count.", "24 union councils per dispatch solve (zero individual/household rows).", aud(True, True, False)),
                        _field("data_scope", "Scope and main characteristics", "Scope.", "Dadu pilot (8 UCs) + 5 comparative Sindh districts (16 UCs).", aud(True, True, False)),
                        _field("data_curation", "Data curation methodologies", "Curation.", "Min-max / clipped [0, 1] normalisation of Hazard, Exposure (log-pop), and Vulnerability indices.", aud(True, True, True)),
                        _field("data_unsuitability", "Measures to detect unsuitability of data sources", "Safety.", "Demand caps, finite-value assertions, and strict zero-PII UC aggregation.", aud(True, True, False)),
                        _field("data_bias", "Measures to detect identifiable biases", "Bias controls.", "Compares unconstrained baseline vs fairness-constrained LP and runs stakeholder weight-sensitivity rank-inversion audit.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "r-sec-7",
                    "number": 7,
                    "title": "Computational resources (during training)",
                    "fields": [
                        _field("train_time_range", "Training time (range)", "Range.", "Less than 1 month (convex LP — no training phase; solve < 0.01 s).", aud(False, True, False)),
                        _field("train_time_exact", "Training time (exact)", "Wall clock.", "0 training days (online LP solve ~5 ms).", aud(True, False, False)),
                        _field("train_flops", "Amount of computation used for training", "FLOPs.", "N/A (no training); ~10⁴ FLOPs per LP solve.", aud(True, True, False)),
                        _field("compute_method", "Measurement methodology", "Method.", "Analytical simplex iteration estimate for 24 variables & 8 constraints.", aud(True, True, False)),
                    ],
                },
                {
                    "id": "r-sec-8",
                    "number": 8,
                    "title": "Energy consumption (during training and inference)",
                    "fields": [
                        _field("train_energy", "Amount of energy used for training", "MWh.", "0 MWh (no training phase).", aud(True, True, False)),
                        _field("energy_method", "Measurement methodology (training)", "Method.", "Deterministic convex solver requires zero offline training.", aud(True, True, False)),
                        _field("inf_flops", "Benchmarked computation for inference", "FLOPs.", "~1.0×10⁴ FLOPs per 24-UC optimisation solve.", aud(True, True, False)),
                        _field("inf_method", "Measurement methodology (inference)", "Method.", "Single HiGHS LP execution on 1 CPU core.", aud(True, True, False)),
                    ],
                },
            ],
        },
    ]

    return {
        "form_id": "NGB-FORM-MOD-001",
        "title": "Model Documentation Form",
        "subtitle": (
            "EU General-Purpose AI Code of Practice — Measure 1.1 (Transparency Chapter). "
            "Completed for all three analytical models powering Nigehbaan."
        ),
        "confidentiality_notice": (
            "Any elements of information from the Model Documentation Form shared with the AIO and NCAs "
            "shall be treated in accordance with the confidentiality obligations and trade secret protections "
            "set out in Article 78 AI Act."
        ),
        "last_updated": "2026-12-26",
        "document_version": "1.0",
        "audience_legend": [
            {"key": "aio", "label": "AIO", "full": "EU AI Office (on request)"},
            {"key": "ncas", "label": "NCAs", "full": "National Competent Authorities (on request)"},
            {"key": "dps", "label": "DPs", "full": "Downstream Providers (shared proactively)"},
        ],
        "models": models,
    }
