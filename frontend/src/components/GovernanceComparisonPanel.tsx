import React, { useMemo, useState } from "react";
import {
  buildPipelineComparison,
  type ComparisonSeason,
  type GovernanceMode,
  type PipelineLayerId,
} from "../data/governanceData";
import type { LiveSindhData } from "../data/liveClient";

interface Props {
  governanceMode: GovernanceMode;
  onChangeGovernanceMode: (mode: GovernanceMode) => void;
  snapshot: any;
  liveData: LiveSindhData | null;
  onJumpToForms: (formType: "dataset" | "model") => void;
  onJumpToTab: (tab: "live" | "relief" | "alerts" | "safety" | "forms" | "benchmarks") => void;
}

type LayerKey = Exclude<PipelineLayerId, "all">;

const LAYER_SWITCHES: Array<{
  id: LayerKey;
  label: string;
  hint: string;
  tab: "live" | "relief" | "alerts" | "safety" | "forms" | "benchmarks";
  tabLabel: string;
}> = [
  { id: "dataset", label: "1. Dataset Bias & Zero-PII", hint: "Bias audit + AI 5010 Dataset Form", tab: "forms", tabLabel: "Forms (EU / AI 5010)" },
  { id: "preprocessing", label: "2. Sensor & Privacy Firewall", hint: "Blocks bad sensors, CNIC/phones & drift", tab: "safety", tabLabel: "Safety & Audit" },
  { id: "model", label: "3. Conformal Bands & SAR Check", hint: "90% uncertainty + Rural/Urban IoU flag", tab: "live", tabLabel: "Weather & Floods" },
  { id: "decision", label: "4. Fair Aid LP & Officer Sign-Off", hint: "≥50% Q1–Q2 floor + RBAC + written reason", tab: "relief", tabLabel: "Relief & Approval" },
  { id: "output", label: "5. Verified Alerts & Audit Lock", hint: "Urdu/Sindhi/LHW cascade + SHA-256 chain", tab: "alerts", tabLabel: "Alerts & Outreach" },
];

export const GovernanceComparisonPanel: React.FC<Props> = ({
  governanceMode,
  onChangeGovernanceMode,
  snapshot,
  liveData,
  onJumpToForms,
  onJumpToTab,
}) => {
  const [season, setSeason] = useState<ComparisonSeason>("live");
  const [activeLayerId, setActiveLayerId] = useState<LayerKey>("dataset");
  const [layerOn, setLayerOn] = useState<Record<LayerKey, boolean>>({
    dataset: true,
    preprocessing: true,
    model: true,
    decision: true,
    output: true,
  });

  const { layers, chartMetrics, seasonLabel } = useMemo(
    () => buildPipelineComparison(snapshot, liveData, season),
    [snapshot, liveData, season]
  );

  const activeLayer = layers.find((l) => l.id === activeLayerId) || layers[0];
  const activeMeta = LAYER_SWITCHES.find((s) => s.id === activeLayerId) || LAYER_SWITCHES[0];

  const byId = Object.fromEntries(chartMetrics.map((m) => [m.id, m]));
  const headlineCards = [
    {
      label: "Aid to Poorest Villages (Q1–Q2)",
      without: `${byId.q1_q2_aid_share.without_gov}%`,
      withGov: `${byId.q1_q2_aid_share.with_gov}%`,
      note: "Higher share to vulnerable areas",
    },
    {
      label: "Rural Flood Need Covered",
      without: `${byId.rural_coverage.without_gov}%`,
      withGov: `${byId.rural_coverage.with_gov}%`,
      note: "Prevents city-only relief bias",
    },
    {
      label: "Security Attacks Blocked",
      without: "0 / 6",
      withGov: "6 / 6",
      note: "Spoof, bad sensor, PII & tamper",
    },
    {
      label: "Women & Offline Alert Reach",
      without: `${byId.women_offline_reach.without_gov}%`,
      withGov: `${byId.women_offline_reach.with_gov}%`,
      note: "SMS + Voice + LHW & Mosques",
    },
  ];

  const enabledCount = Object.values(layerOn).filter(Boolean).length;
  const scorePct = enabledCount * 20;

  const setAll = (val: boolean) => {
    setLayerOn({
      dataset: val,
      preprocessing: val,
      model: val,
      decision: val,
      output: val,
    });
    onChangeGovernanceMode(val ? "GOVERNED" : "UNGOVERNED");
  };

  return (
    <>
      {/* Section 1: Clean Title + 4 Headline Impact Cards */}
      <div className="section-head" style={{ marginTop: "0.2rem" }}>
        <div>
          <h2>Pipeline Governance Overview</h2>
          <p>
            See how governance changes every stage of Nigehbaan on <strong>{seasonLabel}</strong>. Use the top-left toggle to switch modes.
          </p>
        </div>
        <span className="badge badge-green">LIVE TELEMETRY MODE</span>
      </div>

      <div className="kpi-grid">
        {headlineCards.map((card) => (
          <div key={card.label} className="kpi-card">
            <div className="kpi-label">{card.label}</div>
            <div className="kpi-value" style={{ fontSize: governanceMode === "COMPARE" ? "1.3rem" : "1.55rem" }}>
              {governanceMode === "COMPARE" && (
                <>
                  <span style={{ color: "#b42318" }}>{card.without}</span>
                  <span style={{ color: "#94a3b8", margin: "0 0.35rem", fontSize: "1.05rem" }}>→</span>
                  <span style={{ color: "#0b6b46" }}>{card.withGov}</span>
                </>
              )}
              {governanceMode === "UNGOVERNED" && <span style={{ color: "#b42318" }}>{card.without}</span>}
              {governanceMode === "GOVERNED" && <span style={{ color: "#0b6b46" }}>{card.withGov}</span>}
            </div>
            <div className="kpi-sub">{card.note}</div>
          </div>
        ))}
      </div>

      {/* Section 2: Clean 5-Step Layer Inspector (1 Layer at a Time) */}
      <div className="card">
        <div className="pipeline-stepper" role="tablist" aria-label="Pipeline layers">
          {LAYER_SWITCHES.map((step) => (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={activeLayerId === step.id}
              className={`step-btn ${activeLayerId === step.id ? "active" : ""}`}
              onClick={() => setActiveLayerId(step.id)}
            >
              <span>{step.label}</span>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", margin: "0.95rem 0 0.7rem" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#0f293d" }}>
              Layer {activeLayer.order}: {activeLayer.title}
            </h3>
            <p style={{ margin: "0.15rem 0 0", fontSize: "0.82rem", color: "#5a6c7d" }}>
              {activeLayer.subtitle}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onJumpToTab(activeMeta.tab)}
            >
              View in {activeMeta.tabLabel} →
            </button>
            {activeLayerId === "dataset" && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => onJumpToForms("dataset")}>
                Open Dataset Form
              </button>
            )}
            {activeLayerId === "model" && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => onJumpToForms("model")}>
                Open Model Form
              </button>
            )}
          </div>
        </div>

        <div className="table-wrap">
          <table className="clean-compare-table">
            <thead>
              <tr>
                <th style={{ width: "22%" }}>Check</th>
                {governanceMode !== "GOVERNED" && (
                  <th style={{ width: governanceMode === "COMPARE" ? "30%" : "58%", color: "#b42318" }}>
                    Without Governance
                  </th>
                )}
                {governanceMode !== "UNGOVERNED" && (
                  <th style={{ width: governanceMode === "COMPARE" ? "30%" : "58%", color: "#0b6b46" }}>
                    With Governance
                  </th>
                )}
                <th style={{ width: "18%" }}>
                  {governanceMode === "UNGOVERNED" ? "Risk" : "Measured Impact"}
                </th>
              </tr>
            </thead>
            <tbody>
              {activeLayer.controls.map((ctrl) => (
                <tr key={ctrl.control_id}>
                  <td>
                    <strong style={{ color: "#0f293d" }}>{ctrl.name}</strong>
                    <div style={{ fontSize: "0.73rem", color: "#64748b", marginTop: "0.15rem" }}>
                      {ctrl.framework}
                    </div>
                  </td>
                  {governanceMode !== "GOVERNED" && (
                    <td className="cell-ungov">{ctrl.without_governance}</td>
                  )}
                  {governanceMode !== "UNGOVERNED" && (
                    <td className="cell-gov">{ctrl.with_governance}</td>
                  )}
                  <td>
                    {governanceMode === "UNGOVERNED" ? (
                      <span className="badge badge-red">Exposed ({ctrl.risk_ref})</span>
                    ) : (
                      <span className="badge badge-green">{ctrl.measured_impact}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.85rem", paddingTop: "0.7rem", borderTop: "1px solid #f1f5f9", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
            Official compliance documentation templates:
          </span>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-sm" onClick={() => onJumpToForms("dataset")}>
              Dataset Governance Form (AI 5010)
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onJumpToForms("model")}>
              EU Model Documentation Form
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: Clean Horizontal Comparison Bars + Compact 5-Switch Simulator */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <h3 style={{ margin: "0 0 0.2rem", fontSize: "1rem", color: "#0f293d" }}>
            Before vs. After Governance ({seasonLabel})
          </h3>
          <p className="card-subtitle" style={{ marginBottom: "0.9rem" }}>
            Red shows raw un-governed pipeline; green shows full Nigehbaan safeguards.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
            {chartMetrics.map((m) => (
              <div key={m.id} className="hbar-item">
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.81rem", marginBottom: "0.28rem" }}>
                  <strong style={{ color: "#1e293b" }}>{m.label}</strong>
                  <span>
                    {governanceMode !== "GOVERNED" && (
                      <span style={{ color: "#b42318", fontWeight: 700 }}>{m.without_gov}%</span>
                    )}
                    {governanceMode === "COMPARE" && <span style={{ color: "#94a3b8" }}> → </span>}
                    {governanceMode !== "UNGOVERNED" && (
                      <span style={{ color: "#0b6b46", fontWeight: 700 }}>{m.with_gov}%</span>
                    )}
                  </span>
                </div>
                {governanceMode !== "GOVERNED" && (
                  <div className="hbar-track" style={{ marginBottom: governanceMode === "COMPARE" ? "4px" : 0 }}>
                    <div className="hbar-fill-red" style={{ width: `${Math.max(2, m.without_gov)}%` }} />
                  </div>
                )}
                {governanceMode !== "UNGOVERNED" && (
                  <div className="hbar-track">
                    <div className="hbar-fill-green" style={{ width: `${Math.max(2, m.with_gov)}%` }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem" }}>
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#0f293d" }}>Try Turning Layers ON / OFF</h3>
            <div style={{ display: "flex", gap: "0.35rem" }}>
              <button type="button" className="btn btn-sm" onClick={() => setAll(true)}>All ON</button>
              <button type="button" className="btn btn-sm" onClick={() => setAll(false)}>All OFF</button>
            </div>
          </div>

          <div className="sim-meter">
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.3rem" }}>
              <span style={{ color: "#475569", fontWeight: 600 }}>Governance Score</span>
              <strong style={{ color: scorePct === 100 ? "#0b6b46" : scorePct >= 60 ? "#b45309" : "#b42318" }}>
                {scorePct}% ({enabledCount}/5 layers active)
              </strong>
            </div>
            <div className="hbar-track" style={{ height: "10px" }}>
              <div
                className={scorePct >= 60 ? "hbar-fill-green" : "hbar-fill-red"}
                style={{ width: `${scorePct}%`, height: "100%" }}
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.8rem" }}>
            {LAYER_SWITCHES.map((sw) => {
              const isOn = layerOn[sw.id];
              return (
                <button
                  key={sw.id}
                  type="button"
                  className={`sim-row ${isOn ? "on" : "off"}`}
                  onClick={() => setLayerOn((prev) => ({ ...prev, [sw.id]: !prev[sw.id] }))}
                >
                  <div style={{ textAlign: "left" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.83rem", color: "#0f293d" }}>{sw.label}</div>
                    <div style={{ fontSize: "0.73rem", color: "#64748b" }}>{sw.hint}</div>
                  </div>
                  <span className={`toggle-pill ${isOn ? "on" : "off"}`}>{isOn ? "ON" : "OFF"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
