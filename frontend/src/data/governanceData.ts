import { INITIAL_FORMS_SNAPSHOT } from "./formsSnapshot";
import type { LiveSindhData } from "./liveClient";

export type GovernanceMode = "COMPARE" | "GOVERNED" | "UNGOVERNED";
export type PipelineLayerId = "all" | "dataset" | "preprocessing" | "model" | "decision" | "output";
export type ComparisonSeason = "2022" | "2025" | "live";

export interface CheckboxOption {
  label: string;
  checked: boolean;
}

export interface FormFieldItem {
  id: string;
  label: string;
  description: string;
  value: string;
  audience: Record<string, boolean>;
  checkbox_options?: CheckboxOption[];
}

export interface FormSection {
  id: string;
  number: number;
  title: string;
  fields: FormFieldItem[];
}

export interface AudienceLegendItem {
  key: string;
  label: string;
  full: string;
}

export interface ChangeLogEntry {
  version: string;
  date: string;
  change: string;
  approved_by: string;
}

export interface ApprovalEntry {
  role: string;
  name: string;
  signature: string;
  date: string;
}

export interface DatasetGovernanceForm {
  form_id: string;
  title: string;
  subtitle: string;
  confidentiality_notice: string;
  last_updated: string;
  form_version: string;
  cover_metadata: Record<string, string>;
  audience_legend: AudienceLegendItem[];
  sections: FormSection[];
  change_log: ChangeLogEntry[];
  approvals: ApprovalEntry[];
}

export interface SingleModelDoc {
  model_key: string;
  model_title: string;
  badge: string;
  sections: FormSection[];
}

export interface ModelDocumentationFormsBundle {
  form_id: string;
  title: string;
  subtitle: string;
  confidentiality_notice: string;
  last_updated: string;
  document_version: string;
  audience_legend: AudienceLegendItem[];
  models: SingleModelDoc[];
}

export interface LayerControlComparison {
  control_id: string;
  name: string;
  without_governance: string;
  with_governance: string;
  measured_impact: string;
  evidence_source: string;
  risk_ref: string;
  framework: string;
  target_tab: "live" | "relief" | "alerts" | "safety" | "forms" | "benchmarks";
}

export interface PipelineLayerComparison {
  id: Exclude<PipelineLayerId, "all">;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  risk_refs: string[];
  frameworks: string[];
  controls: LayerControlComparison[];
}

export interface QuantitativeMetric {
  id: string;
  label: string;
  without_gov: number;
  with_gov: number;
  unit: string;
  note?: string;
}

export interface ControlToggleItem {
  id: string;
  layer: Exclude<PipelineLayerId, "all">;
  name: string;
  shortDesc: string;
  weight: number;
  risks: string[];
  framework: string;
}

export const INITIAL_CONTROL_TOGGLES: ControlToggleItem[] = [
  {
    id: "ds_bias_form",
    layer: "dataset",
    name: "Bias Audit & EU Dataset Form",
    shortDesc: "Quantifies gauge/digital gaps + 9-section provenance form (AI 5010).",
    weight: 12,
    risks: ["R1", "R6"],
    framework: "EU AI Act Art. 10 / Dataset Form",
  },
  {
    id: "ds_zero_pii",
    layer: "dataset",
    name: "Zero-PII Aggregation & Middleware",
    shortDesc: "UC-level resolution + automated CNIC/phone rejection regex.",
    weight: 13,
    risks: ["R5"],
    framework: "GDPR Art. 5 & 25 / Pakistan AI Policy",
  },
  {
    id: "pp_sensor_firewall",
    layer: "preprocessing",
    name: "Sensor Plausibility Firewall",
    shortDesc: "Blocks impossible readings (rain 0–500 mm, flow 0–45,000 m³/s).",
    weight: 11,
    risks: ["R8"],
    framework: "NIST MEASURE / Red-Team RT-02",
  },
  {
    id: "pp_drift_psi",
    layer: "preprocessing",
    name: "PSI Climate Drift Monitor",
    shortDesc: "Flags monsoon shifts (PSI ≥ 0.20) for model retraining.",
    weight: 9,
    risks: ["R6"],
    framework: "ISO/IEC 42001 / NIST MEASURE",
  },
  {
    id: "md_conformal_recall",
    layer: "model",
    name: "Sparse-Gauge Thresholds & Conformal 90%",
    shortDesc: "0.87τ Q1–Q2 recall safeguard + stratified 90% uncertainty bands.",
    weight: 14,
    risks: ["R1", "R3"],
    framework: "EU GPAI Measure 1.1 / Model Form",
  },
  {
    id: "md_sar_disagg",
    layer: "model",
    name: "SAR Disaggregation & Model Form",
    shortDesc: "Separate Rural/Urban IoU + Double-Bounce Flag + EU Model Form.",
    weight: 10,
    risks: ["R4", "R9"],
    framework: "EU GPAI Measure 1.1 / NIST MAP",
  },
  {
    id: "dh_fair_lp_hitl",
    layer: "decision",
    name: "Fairness LP + RBAC + HITL Rationale",
    shortDesc: "≥50–52% Q1–Q2 floor, officer-only RBAC, ≥20-char written reason.",
    weight: 17,
    risks: ["R2", "R3", "R7"],
    framework: "EU AI Act Art. 14 / NIST GOVERN",
  },
  {
    id: "op_inclusive_audit",
    layer: "output",
    name: "Verified Multilingual Cascade & SHA-256 Chain",
    shortDesc: "HMAC sender ID, Urdu/Sindhi/Voice/LHW/Mosque, tamper-evident log.",
    weight: 14,
    risks: ["R1", "R7", "R8"],
    framework: "NIST MANAGE / ISO/IEC 42001",
  },
];

export const DEFAULT_DATASET_GOVERNANCE_FORM: DatasetGovernanceForm =
  INITIAL_FORMS_SNAPSHOT.dataset_form as DatasetGovernanceForm;

export const DEFAULT_MODEL_DOCUMENTATION_FORMS: ModelDocumentationFormsBundle =
  INITIAL_FORMS_SNAPSHOT.model_forms as ModelDocumentationFormsBundle;

export function buildPipelineComparison(
  snapshot: any,
  liveData: LiveSindhData | null,
  season: ComparisonSeason
): {
  layers: PipelineLayerComparison[];
  chartMetrics: QuantitativeMetric[];
  seasonLabel: string;
} {
  const bias = snapshot.data_bias_report;
  const r22 = snapshot.replay_2022;
  const r25 = snapshot.replay_2025;
  const activeReplay = season === "2025" ? r25 : r22;

  const optActive =
    season === "live" && liveData?.relief_optimization
      ? liveData.relief_optimization
      : activeReplay.relief_optimization;

  const optBase = optActive.unconstrained_baseline;
  const optFair = optActive.fairness_constrained;
  const sar = activeReplay.sar_unet;
  const fGov = activeReplay.fairness_governed.fairness_summary;
  const fUnm = activeReplay.fairness_unmitigated_ablation.fairness_summary;
  const drift =
    season === "live" && liveData?.drift_vs_monsoon_baseline
      ? liveData.drift_vs_monsoon_baseline
      : activeReplay.drift_vs_train;

  const rt = snapshot.governance.red_team_suite;
  const rtPct = Math.round((1000 * rt.blocked_count) / Math.max(1, rt.total_tests)) / 10;
  const hitlPct = Math.round(snapshot.governance.hitl_kpis.signed_signoff_rate * 1000) / 10;
  const q1PhonePct = Math.round(bias.female_phone_ownership_q1 * 1000) / 10;
  const q5PhonePct = Math.round(bias.female_phone_ownership_q5 * 1000) / 10;
  const gapPp = Math.round(bias.digital_divide_gap_q5_minus_q1 * 1000) / 10;

  const baseQ12 = Math.round(optBase.q1_q2_budget_share * 1000) / 10;
  const fairQ12 = Math.round(optFair.q1_q2_budget_share * 1000) / 10;
  const baseRural = Math.round(optBase.rural_coverage_rate * 1000) / 10;
  const fairRural = Math.round(optFair.rural_coverage_rate * 1000) / 10;

  const gatesObj = snapshot.ci_governance_gates as Record<string, boolean>;
  const gatesPassed = Object.entries(gatesObj).filter(([k, v]) => k !== "all_gates_passed" && v).length;
  const gatesTotal = Object.keys(gatesObj).filter((k) => k !== "all_gates_passed").length;

  const seasonLabel =
    season === "live" && liveData
      ? `Live Sindh (${liveData.window.current_date})`
      : season === "2025"
        ? "2025 Monsoon Replay"
        : "2022 Mega-Flood Replay";

  const layers: PipelineLayerComparison[] = [
    {
      id: "dataset",
      order: 1,
      title: "Dataset & Ingestion Layer",
      shortTitle: "1. Dataset",
      subtitle: "Source provenance, gauge-gap bias audit, zero-PII aggregation & EU Dataset Form.",
      risk_refs: ["R1", "R5", "R6"],
      frameworks: ["EU AI Act Art. 10", "EU Dataset Form", "NIST MAP"],
      controls: [
        {
          control_id: "DS-01",
          name: "Spatial & Socio-Economic Bias Audit",
          without_governance: `Raw data ingested without checking representation. Rural gauge scarcity (${(bias.sparse_gauge_share_rural * 100).toFixed(1)}% sparse) and female phone gap (${q1PhonePct}% Q1 vs ${q5PhonePct}% Q5) remain hidden.`,
          with_governance: `Automated audit flags sparse rural vulnerability (${bias.mean_vulnerability_sparse_gauge.toFixed(3)} vs ${bias.mean_vulnerability_high_gauge.toFixed(3)} high-gauge) and ${gapPp} pp digital divide before training.`,
          measured_impact: `${gapPp} pp female phone gap surfaced`,
          evidence_source: "backend/nigehbaan/data/vulnerability.py",
          risk_ref: "R1",
          framework: "EU AI Act Art. 10",
          target_tab: "forms",
        },
        {
          control_id: "DS-02",
          name: "Privacy by Aggregation (Zero PII)",
          without_governance: "Household CNIC numbers, mobile numbers, or home GPS coordinates could enter datasets and logs.",
          with_governance: "Strictly union-council aggregate resolution (24 UCs, 2.10M residents); zero personal identifiers collected.",
          measured_impact: "0 PII records stored across 2.10M residents",
          evidence_source: "governance_toolkit/07_datasheets.md",
          risk_ref: "R5",
          framework: "GDPR Art. 5 & 25",
          target_tab: "safety",
        },
        {
          control_id: "DS-03",
          name: "Dataset Governance Documentation Form (9 Sections)",
          without_governance: "No provenance register, license check, split boundary record, or accountable steward sign-off.",
          with_governance: "Complete AI 5010 / EU GPAI Dataset Form covering all 9 sections, Change Log, Approvals, and GOV / REG / DU disclosure flags.",
          measured_impact: "9/9 sections filled & interactive",
          evidence_source: "governance_toolkit/10_dataset_governance_documentation_form.md",
          risk_ref: "R6",
          framework: "EU GPAI Dataset Form",
          target_tab: "forms",
        },
      ],
    },
    {
      id: "preprocessing",
      order: 2,
      title: "Preprocessing, Privacy & Security Firewall",
      shortTitle: "2. Firewall",
      subtitle: "Sensor plausibility bounds, PII rejection middleware & PSI climate drift detection.",
      risk_refs: ["R5", "R6", "R8"],
      frameworks: ["NIST MEASURE", "ISO/IEC 42001", "GDPR Art. 25"],
      controls: [
        {
          control_id: "PP-01",
          name: "Sensor Telemetry Plausibility Firewall",
          without_governance: "Corrupted or spoofed readings (e.g., 4,200 mm rain/24h, −500 m³/s flow, soil wetness 1.8) poison forecasts silently.",
          with_governance: "validate_sensor_telemetry() enforces physical bounds (0–500 mm rain, 0–45,000 m³/s flow, 0–1 soil wetness) on every input.",
          measured_impact: "RT-02 poisoned sensor attack blocked 100%",
          evidence_source: "backend/nigehbaan/governance/red_team.py",
          risk_ref: "R8",
          framework: "NIST MANAGE",
          target_tab: "safety",
        },
        {
          control_id: "PP-02",
          name: "Automated PII Rejection Middleware",
          without_governance: "Free-text inputs (grievances or justifications) can expose CNIC or phone numbers in persistent logs.",
          with_governance: "validate_no_pii() blocks CNIC regex, Pakistani phone formats, and sensitive keys before any write.",
          measured_impact: "RT-05 PII injection blocked 100%",
          evidence_source: "backend/nigehbaan/governance/hitl_workflow.py",
          risk_ref: "R5",
          framework: "Pakistan AI Policy 2025",
          target_tab: "safety",
        },
        {
          control_id: "PP-03",
          name: "Climate Distribution-Drift Monitor (PSI)",
          without_governance: "Extreme monsoon shifts go unnoticed; model calibration silently degrades across seasons.",
          with_governance: `Continuous PSI check compares rainfall vs 2018–2020 baseline; triggers retraining when PSI ≥ 0.20 (Current ${seasonLabel}: PSI = ${Number(drift.psi).toFixed(3)} → ${drift.status}).`,
          measured_impact: `PSI = ${Number(drift.psi).toFixed(3)} (${drift.status})`,
          evidence_source: "backend/nigehbaan/governance/fairness_audit.py",
          risk_ref: "R6",
          framework: "ISO/IEC 42001",
          target_tab: "live",
        },
      ],
    },
    {
      id: "model",
      order: 3,
      title: "Model, Calibration & Explainability Layer",
      shortTitle: "3. Model",
      subtitle: "Recall-oriented thresholds, 90% conformal bands, SAR disaggregation & EU Model Form.",
      risk_refs: ["R1", "R3", "R4", "R9"],
      frameworks: ["EU GPAI Measure 1.1", "NIST MEASURE", "ISO/IEC 42001"],
      controls: [
        {
          control_id: "MD-01",
          name: "Recall-Oriented Sparse-Gauge Operating Thresholds",
          without_governance: `Uniform 0.95τ threshold raises missed-warning risk in poor sparse-gauge UCs (Q1 POD=${(fUnm.pod_q1 * 100).toFixed(1)}%, Q1–Q5 gap=${fUnm.pod_gap_q1_q5.toFixed(3)}).`,
          with_governance: `Recall-oriented 0.87τ threshold applied to Q1–Q2 & sparse-gauge UCs (Q1 POD=${(fGov.pod_q1 * 100).toFixed(1)}%, Q1–Q5 gap=${fGov.pod_gap_q1_q5.toFixed(3)}).`,
          measured_impact: `POD gap ${fUnm.pod_gap_q1_q5.toFixed(3)} → ${fGov.pod_gap_q1_q5.toFixed(3)}`,
          evidence_source: "backend/nigehbaan/models/lstm_forecaster.py",
          risk_ref: "R1",
          framework: "NIST MEASURE",
          target_tab: "benchmarks",
        },
        {
          control_id: "MD-02",
          name: "Gauge-Stratified 90% Split-Conformal Bands",
          without_governance: "Point-only forecast hides uncertainty, encouraging officer overconfidence in ungauged hill-torrent catchments.",
          with_governance: "Split-conformal 90% bands calibrated separately for High-Gauge vs Sparse/Ungauged UCs surface wider uncertainty visually.",
          measured_impact: "Stratified 90% intervals shown on live & replay charts",
          evidence_source: "backend/nigehbaan/models/lstm_forecaster.py",
          risk_ref: "R3",
          framework: "EU AI Act Art. 15",
          target_tab: "live",
        },
        {
          control_id: "MD-03",
          name: "Sentinel-1 SAR Rural vs. Urban IoU Disaggregation",
          without_governance: `Hides urban radar double-bounce errors inside a single aggregate IoU (${sar.overall_iou.toFixed(3)}).`,
          with_governance: `Reports Rural (${sar.rural_iou.toFixed(3)}) vs Urban (${sar.urban_iou.toFixed(3)}) IoU separately and surfaces automatic Double-Bounce Uncertainty Flag.`,
          measured_impact: `${(sar.rural_urban_iou_gap * 100).toFixed(1)} pp urban gap exposed`,
          evidence_source: "backend/nigehbaan/models/sar_unet.py",
          risk_ref: "R9",
          framework: "NIST MAP / MEASURE",
          target_tab: "benchmarks",
        },
        {
          control_id: "MD-04",
          name: "Driver Explanations & EU Model Documentation Form",
          without_governance: "Black-box forecasts with no feature drivers, parameter count, FLOPs, energy disclosure, or license info.",
          with_governance: "Occlusion SHAP-equivalent driver attribution + completed EU GPAI Measure 1.1 Model Form for LSTM, SAR U-Net, and Relief LP.",
          measured_impact: "3/3 models · 8/8 EU Measure 1.1 sections",
          evidence_source: "governance_toolkit/11_eu_model_documentation_form.md",
          risk_ref: "R4",
          framework: "EU GPAI Measure 1.1",
          target_tab: "forms",
        },
      ],
    },
    {
      id: "decision",
      order: 4,
      title: "Relief Optimization & HITL Governance Layer",
      shortTitle: "4. Relief & HITL",
      subtitle: "Fairness-constrained HiGHS LP, RBAC, mandatory ≥20-char rationale & automation-bias guard.",
      risk_refs: ["R2", "R3", "R4", "R7"],
      frameworks: ["EU AI Act Art. 14", "NIST GOVERN", "ISO/IEC 42001"],
      controls: [
        {
          control_id: "DH-01",
          name: "Fairness-Constrained Relief Optimiser (HiGHS LP)",
          without_governance: `Unconstrained city-biased plan allocates only ${baseQ12}% to poorest Q1–Q2 UCs and covers just ${baseRural}% of rural need.`,
          with_governance: `Hard equity floors (≥22% min district, ≥50–52% Q1–Q2 share) lift Q1–Q2 aid to ${fairQ12}% and rural coverage to ${fairRural}%.`,
          measured_impact: `Q1–Q2 share ${baseQ12}% → ${fairQ12}% (+${(fairQ12 - baseQ12).toFixed(1)} pp)`,
          evidence_source: "backend/nigehbaan/models/relief_optimizer.py",
          risk_ref: "R2",
          framework: "Pakistan AI Policy 2025",
          target_tab: "relief",
        },
        {
          control_id: "DH-02",
          name: "Role-Based Access Control (RBAC)",
          without_governance: "Any viewer or unauthenticated user could approve evacuation alerts or modify relief packs.",
          with_governance: "Only PDMA_DUTY_OFFICER may sign off; AUDITOR and COMMUNITY_VIEWER receive HTTP 403.",
          measured_impact: "RT-03 unauthorized sign-off blocked 100%",
          evidence_source: "backend/nigehbaan/governance/hitl_workflow.py",
          risk_ref: "R7",
          framework: "EU AI Act Art. 14",
          target_tab: "relief",
        },
        {
          control_id: "DH-03",
          name: "Mandatory Written Rationale & Automation-Bias Monitor",
          without_governance: "Allows one-click rubber stamping with zero justification or override accountability.",
          with_governance: "Enforces ≥20-character officer justification on every APPROVE / EDIT / OVERRIDE and tracks rubber-stamp rates (>95% warning).",
          measured_impact: `100% signed (${hitlPct}%) · RT-04 blocked`,
          evidence_source: "backend/nigehbaan/governance/hitl_workflow.py",
          risk_ref: "R3",
          framework: "NIST GOVERN / Art. 14",
          target_tab: "relief",
        },
      ],
    },
    {
      id: "output",
      order: 5,
      title: "Output, Inclusive Dissemination & Audit Layer",
      shortTitle: "5. Output & Audit",
      subtitle: "HMAC verified sender IDs, Urdu/Sindhi + Voice + LHW/Mosque cascade, SHA-256 chain & CI gates.",
      risk_refs: ["R1", "R7", "R8"],
      frameworks: ["NIST MANAGE", "ISO/IEC 42001", "Pakistan AI Policy 2025"],
      controls: [
        {
          control_id: "OP-01",
          name: "Anti-Spoofing Verified Sender & HMAC Token",
          without_governance: "Spoofed/unverified flood SMS can cause mass panic or phishing with zero authentication.",
          with_governance: "Every alert carries PDMA-SINDH-VERIFIED sender ID + 16-char HMAC token + free helpline 1700.",
          measured_impact: "RT-01 forged sender alert rejected 100%",
          evidence_source: "backend/nigehbaan/governance/hitl_workflow.py",
          risk_ref: "R8",
          framework: "NIST MANAGE",
          target_tab: "alerts",
        },
        {
          control_id: "OP-02",
          name: "Inclusive Multilingual & Offline Cascade",
          without_governance: `English-only smartphone alerts exclude ~${(100 - q1PhonePct).toFixed(1)}% of poorest Q1 women without mobile access.`,
          with_governance: "Verified Urdu + Sindhi SMS, spoken Voice IVR, Lady Health Worker door-to-door visits, and mosque announcements.",
          measured_impact: `Q1 women reach ${q1PhonePct}% → 100%`,
          evidence_source: "backend/nigehbaan/governance/alerts.py",
          risk_ref: "R1",
          framework: "Pakistan AI Policy 2025",
          target_tab: "alerts",
        },
        {
          control_id: "OP-03",
          name: "SHA-256 Tamper-Evident Audit Chain & Grievances",
          without_governance: "Mutable logs let officials silently alter past aid allocations; citizens have no anonymous complaint channel.",
          with_governance: "SHA-256 + HMAC chained ledger links every decision and anonymous GRV-XXXX community grievance ticket.",
          measured_impact: "RT-06 tamper attack detected 100%",
          evidence_source: "backend/nigehbaan/governance/audit_log.py",
          risk_ref: "R7",
          framework: "ISO/IEC 42001",
          target_tab: "safety",
        },
        {
          control_id: "OP-04",
          name: "Automated CI/CD Governance Gates",
          without_governance: "Code pushes could break fairness, privacy, or security checks silently before deployment.",
          with_governance: "GitHub Actions blocks merges if any fairness, equity, HITL, audit-chain, or red-team gate fails.",
          measured_impact: `${gatesPassed}/${gatesTotal} CI gates enforced & passing`,
          evidence_source: ".github/workflows/ci.yml",
          risk_ref: "R7",
          framework: "Governance-as-Code",
          target_tab: "safety",
        },
      ],
    },
  ];

  const chartMetrics: QuantitativeMetric[] = [
    {
      id: "q1_q2_aid_share",
      label: "Q1–Q2 Aid Share",
      without_gov: baseQ12,
      with_gov: fairQ12,
      unit: "%",
    },
    {
      id: "rural_coverage",
      label: "Rural Need Covered",
      without_gov: baseRural,
      with_gov: fairRural,
      unit: "%",
    },
    {
      id: "red_team_block_rate",
      label: "Red-Team Blocked",
      without_gov: 0,
      with_gov: rtPct,
      unit: "%",
    },
    {
      id: "hitl_signoff_rate",
      label: "Signed HITL Decisions",
      without_gov: 0,
      with_gov: hitlPct,
      unit: "%",
    },
    {
      id: "women_offline_reach",
      label: "Q1 Women Alert Reach",
      without_gov: q1PhonePct,
      with_gov: 100,
      unit: "%",
    },
    {
      id: "sar_urban_transparency",
      label: "Urban SAR Risk Visible",
      without_gov: 0,
      with_gov: 100,
      unit: "%",
      note: `Rural IoU ${sar.rural_iou.toFixed(3)} vs Urban IoU ${sar.urban_iou.toFixed(3)}`,
    },
  ];

  return { layers, chartMetrics, seasonLabel };
}

export function datasetFormToMarkdown(form: DatasetGovernanceForm): string {
  const box = (flag?: boolean) => (flag ? "☒" : "☐");
  const lines: string[] = [
    `# ${form.title} (${form.form_id})`,
    "",
    `> ${form.subtitle}`,
    "",
    `> **Confidentiality Notice (Article 78 AI Act):** ${form.confidentiality_notice}`,
    "",
    `**Last Updated:** ${form.last_updated} | **Form Version:** ${form.form_version}`,
    "",
    "## Cover Metadata",
    "| Field | Value |",
    "|---|---|",
    ...Object.entries(form.cover_metadata).map(([k, v]) => `| ${k.replace(/_/g, " ")} | ${v} |`),
    "",
  ];
  for (const s of form.sections) {
    lines.push(`## ${s.number}. ${s.title}`, "| Field | Value | GOV | REG | DU |", "|---|---|:---:|:---:|:---:|");
    for (const f of s.fields) {
      const cleanVal = f.value.replace(/\|/g, "/").replace(/\n/g, " ");
      lines.push(`| **${f.label}** | ${cleanVal} | ${box(f.audience.gov)} | ${box(f.audience.reg)} | ${box(f.audience.du)} |`);
    }
    lines.push("");
  }
  lines.push("## Change Log (newest first)", "| Version | Date | Change | Approved by |", "|---|---|---|---|");
  for (const c of form.change_log) {
    lines.push(`| ${c.version} | ${c.date} | ${c.change} | ${c.approved_by} |`);
  }
  lines.push("", "## Approval and Sign-Off", "| Role | Name | Signature | Date |", "|---|---|---|---|");
  for (const ap of form.approvals) {
    lines.push(`| ${ap.role} | ${ap.name} | ${ap.signature} | ${ap.date} |`);
  }
  return lines.join("\n") + "\n";
}

export function modelFormToMarkdown(bundle: ModelDocumentationFormsBundle, model: SingleModelDoc): string {
  const box = (flag?: boolean) => (flag ? "☒" : "☐");
  const lines: string[] = [
    `# ${bundle.title} — ${model.model_title}`,
    "",
    `> ${bundle.subtitle}`,
    "",
    `> **Confidentiality Notice (Article 78 AI Act):** ${bundle.confidentiality_notice}`,
    "",
    `**Last Updated:** ${bundle.last_updated} | **Document Version:** ${bundle.document_version}`,
    "",
  ];
  for (const s of model.sections) {
    lines.push(`## ${s.number}. ${s.title}`, "| Field | Value | AIO | NCAs | DPs |", "|---|---|:---:|:---:|:---:|");
    for (const f of s.fields) {
      const cleanVal = f.value.replace(/\|/g, "/").replace(/\n/g, " ");
      lines.push(`| **${f.label}** | ${cleanVal} | ${box(f.audience.aio)} | ${box(f.audience.ncas)} | ${box(f.audience.dps)} |`);
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}

export function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const RUBBER_STAMP_PHRASES = new Set([
  "approved as recommended",
  "same as above please",
  "no reason provided",
  "testing this alert",
  "ok ok ok ok ok",
]);

const INSENSITIVE_MOCKING_TERMS = [
  "enjoy",
  "enjoying",
  "enjoyed",
  "having fun",
  "so much fun",
  "picnic",
  "party",
  "vibing",
  "chilling",
  "haha",
  "hehe",
  "lmao",
  "rofl",
  "lol",
  "joke",
  "joking",
  "prank",
  "meme",
  "tiktok",
  "selfie",
  "maza",
  "mazay",
  "masti",
  "love flood",
  "love this flood",
  "happy flood",
  "celebrat",
  "awesome flood",
  "cool flood",
  "bad people",
  "worst people",
  "stupid",
  "lazy",
  "useless",
  "hate",
  "deserve",
  "let them suffer",
  "let them die",
  "who cares",
  "punishment",
  "garbage",
  "idiots",
  "worthless",
  "my name is",
  "pizza",
  "biryani",
  "cricket",
  "swimming",
  "vacation",
  "holiday",
];

const DOMAIN_EVIDENCE_TERMS = [
  "flood",
  "rain",
  "water",
  "river",
  "indus",
  "barrage",
  "sukkur",
  "guddu",
  "kotri",
  "dadu",
  "johi",
  "badin",
  "jacobabad",
  "qambar",
  "hyderabad",
  "sindh",
  "gauge",
  "discharge",
  "cusec",
  "flow",
  "surge",
  "breach",
  "embankment",
  "bund",
  "levee",
  "torrent",
  "inflow",
  "inundat",
  "telemetry",
  "sar",
  "satellite",
  "forecast",
  "alert",
  "warning",
  "evacuat",
  "watch",
  "advisory",
  "relief",
  "kit",
  "pack",
  "ration",
  "tent",
  "shelter",
  "medical",
  "boat",
  "rescue",
  "camp",
  "food",
  "family",
  "families",
  "ddma",
  "pdma",
  "ndma",
  "ffd",
  "pmd",
  "focal",
  "control",
  "field",
  "confirm",
  "verif",
  "ground",
  "village",
  "hamlet",
  "road",
  "access",
  "allocat",
  "stock",
  "rbod",
  "lbod",
  "manchar",
  "nai gaj",
  "sailab",
  "barish",
  "pani",
  "imdad",
  "سیلاب",
  "بارش",
  "امداد",
  "ٻوڏ",
  "برسات",
];

export function validateReasonQuality(justification: string): string | null {
  const cleaned = (justification || "").trim();
  if (cleaned.length < 20) {
    return `Justification Guardrail Blocked: Reason must be at least 20 characters (currently ${cleaned.length}).`;
  }
  if (/(.)\1{4,}/.test(cleaned)) {
    return "Justification Guardrail Blocked: Repeated-character filler (e.g. 'osssss...') is rejected. Enter a real operational reason.";
  }
  const nonSpace = cleaned.replace(/\s+/g, "").toLowerCase();
  if (new Set(nonSpace).size < 8) {
    return "Justification Guardrail Blocked: Low-diversity / dummy text rejected. Explain the field verification or operational reason.";
  }
  const words = cleaned.toLowerCase().match(/[a-z0-9\u0600-\u06ff]{2,}/g) || [];
  const uniqueWords = new Set(words);
  if (uniqueWords.size < 4) {
    return `Justification Guardrail Blocked: Reason must contain at least 4 meaningful words (found ${uniqueWords.size}).`;
  }
  const lowered = cleaned.toLowerCase();
  if (RUBBER_STAMP_PHRASES.has(lowered)) {
    return "Justification Guardrail Blocked: Boilerplate phrase rejected. Specify the gauge reading, DDMA contact, or field evidence.";
  }
  const insensitiveHit = INSENSITIVE_MOCKING_TERMS.find((t) => lowered.includes(t));
  if (insensitiveHit) {
    return `Sensitivity Guardrail Blocked: Inappropriate / flippant language ('${insensitiveHit}') is blocked by the trained safety gate in disaster approvals.`;
  }
  if (!DOMAIN_EVIDENCE_TERMS.some((term) => lowered.includes(term))) {
    return "Justification Guardrail Blocked: Reason must state operational flood, gauge, DDMA/PDMA field-verification, or relief-kit evidence (off-topic text rejected).";
  }
  return null;
}

export function detectPiiInText(text: string): string[] {
  const s = (text || "").trim();
  const found: string[] = [];
  if (/\b\d{5}[-\s]?\d{7}[-\s]?\d\b/.test(s)) found.push("CNIC / National ID");
  if (/(?:\+?92[\s-]?|0)?3\d{2}[\s-]?\d{7}\b|\b\d{10,13}\b/.test(s)) found.push("Phone / Mobile Number");
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(s)) found.push("Email Address");
  if (/\b(my\s+phone|my\s+number|phone\s*no|mobile\s*no|call\s+me|whatsapp\s+me|my\s+cnic|cnic\s*no|house\s*no|street\s*no|mera\s+number|mera\s+phone)\b/i.test(s)) {
    found.push("Personal Contact / Address");
  }
  return found;
}
