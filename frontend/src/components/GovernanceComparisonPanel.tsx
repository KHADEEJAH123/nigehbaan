import React, { useMemo, useState } from "react";
import {
  buildPipelineComparison,
  INITIAL_CONTROL_TOGGLES,
  type ComparisonSeason,
  type GovernanceMode,
  type PipelineLayerId,
  type QuantitativeMetric,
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

const ComparisonBarChart: React.FC<{
  metrics: QuantitativeMetric[];
  mode: GovernanceMode;
  seasonLabel: string;
}> = ({ metrics, mode, seasonLabel }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 820;
  const H = 290;
  const padL = 48;
  const padR = 20;
  const padT = 28;
  const padB = 64;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const groupW = innerW / metrics.length;
  const sy = (val: number) => padT + innerH - (Math.min(100, Math.max(0, val)) / 100) * innerH;
  const hovered = hoverIdx !== null ? metrics[hoverIdx] : null;

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1rem", color: "#0f293d" }}>
            Measured Impact: With vs. Without Governance ({seasonLabel})
          </h3>
          <p style={{ margin: "0.15rem 0 0", fontSize: "0.78rem", color: "#5a6c7d" }}>
            Hover any metric pair to inspect the exact measured delta from Nigehbaan replay &amp; red-team runs.
          </p>
        </div>
        {hovered ? (
          <div style={{ fontSize: "0.78rem", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", padding: "0.3rem 0.65rem" }}>
            <strong>{hovered.label}:</strong>{" "}
            <span style={{ color: "#b42318", fontWeight: 700 }}>{hovered.without_gov}%</span> →{" "}
            <span style={{ color: "#0b6b46", fontWeight: 700 }}>{hovered.with_gov}%</span>{" "}
            <strong>(+{(hovered.with_gov - hovered.without_gov).toFixed(1)} pp)</strong>
            {hovered.note ? ` · ${hovered.note}` : ""}
          </div>
        ) : (
          <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.76rem", color: "#5a6c7d" }}>
            {mode !== "GOVERNED" && (
              <span><strong style={{ color: "#dc2626" }}>▮</strong> Without Governance</span>
            )}
            {mode !== "UNGOVERNED" && (
              <span><strong style={{ color: "#0b6b46" }}>▮</strong> With Governance</span>
            )}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block", cursor: "pointer" }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = sy(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="#64748b">
                {tick}%
              </text>
            </g>
          );
        })}

        {metrics.map((m, idx) => {
          const cx = padL + idx * groupW + groupW / 2;
          const isHover = hoverIdx === idx;
          const showBoth = mode === "COMPARE";
          const barW = showBoth ? Math.min(34, groupW * 0.3) : Math.min(48, groupW * 0.44);

          const xWithout = showBoth ? cx - barW - 3 : cx - barW / 2;
          const xWith = showBoth ? cx + 3 : cx - barW / 2;

          const yWithout = sy(m.without_gov);
          const hWithout = Math.max(3, padT + innerH - yWithout);

          const yWith = sy(m.with_gov);
          const hWith = Math.max(3, padT + innerH - yWith);

          const words = m.label.split(" ");
          const mid = Math.ceil(words.length / 2);
          const line1 = words.slice(0, mid).join(" ");
          const line2 = words.slice(mid).join(" ");

          return (
            <g key={m.id} onMouseEnter={() => setHoverIdx(idx)}>
              <rect
                x={padL + idx * groupW + 2}
                y={padT - 8}
                width={groupW - 4}
                height={innerH + 14}
                rx={6}
                fill={isHover ? "#f1f5f9" : "transparent"}
              />

              {mode !== "GOVERNED" && (
                <>
                  <rect
                    x={xWithout}
                    y={yWithout}
                    width={barW}
                    height={hWithout}
                    rx={4}
                    fill={isHover ? "#b91c1c" : "#dc2626"}
                    fillOpacity={0.88}
                  />
                  <text x={xWithout + barW / 2} y={yWithout - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#b42318">
                    {m.without_gov}%
                  </text>
                </>
              )}

              {mode !== "UNGOVERNED" && (
                <>
                  <rect
                    x={xWith}
                    y={yWith}
                    width={barW}
                    height={hWith}
                    rx={4}
                    fill={isHover ? "#065f46" : "#0b6b46"}
                    fillOpacity={0.92}
                  />
                  <text x={xWith + barW / 2} y={yWith - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0b6b46">
                    {m.with_gov}%
                  </text>
                </>
              )}

              <text x={cx} y={H - 36} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1e293b">
                {line1}
              </text>
              {line2 && (
                <text x={cx} y={H - 22} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1e293b">
                  {line2}
                </text>
              )}
              {showBoth && (
                <text x={cx} y={H - 8} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0b6b46">
                  +{(m.with_gov - m.without_gov).toFixed(1)} pp
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const GovernanceComparisonPanel: React.FC<Props> = ({
  governanceMode,
  onChangeGovernanceMode,
  snapshot,
  liveData,
  onJumpToForms,
  onJumpToTab,
}) => {
  const [season, setSeason] = useState<ComparisonSeason>("2022");
  const [selectedLayer, setSelectedLayer] = useState<PipelineLayerId>("all");
  const [enabledControls, setEnabledControls] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(INITIAL_CONTROL_TOGGLES.map((c) => [c.id, governanceMode !== "UNGOVERNED"]))
  );

  const comparison = useMemo(
    () => buildPipelineComparison(snapshot, liveData, season),
    [snapshot, liveData, season]
  );

  const activeLayerList = useMemo(
    () =>
      selectedLayer === "all"
        ? comparison.layers
        : comparison.layers.filter((l) => l.id === selectedLayer),
    [comparison.layers, selectedLayer]
  );

  const toggleControl = (id: string) => {
    setEnabledControls((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllControls = (enabled: boolean) => {
    setEnabledControls(Object.fromEntries(INITIAL_CONTROL_TOGGLES.map((c) => [c.id, enabled])));
    onChangeGovernanceMode(enabled ? "GOVERNED" : "UNGOVERNED");
  };

  const activeWeight = INITIAL_CONTROL_TOGGLES.reduce(
    (sum, c) => sum + (enabledControls[c.id] ? c.weight : 0),
    0
  );
  const activeCount = INITIAL_CONTROL_TOGGLES.filter((c) => enabledControls[c.id]).length;
  const mitigatedRiskSet = new Set<string>();
  INITIAL_CONTROL_TOGGLES.forEach((c) => {
    if (enabledControls[c.id]) {
      c.risks.forEach((r) => mitigatedRiskSet.add(r));
    }
  });
  const totalRisks = 9;
  const readinessLabel =
    activeWeight >= 95
      ? "Audit Ready ✓"
      : activeWeight >= 60
        ? "Partial Controls"
        : "Exposed / Non-Compliant";
  const readinessColor =
    activeWeight >= 95 ? "#0b6b46" : activeWeight >= 60 ? "#b45309" : "#b42318";

  return (
    <>
      {/* Top Interactive Control Hero */}
      <div className="card" style={{ borderColor: governanceMode === "UNGOVERNED" ? "#fca5a5" : governanceMode === "GOVERNED" ? "#86efac" : "#93c5fd" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div style={{ flex: "1 1 380px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
              <span className={`badge ${governanceMode === "UNGOVERNED" ? "badge-red" : governanceMode === "GOVERNED" ? "badge-green" : "badge-blue"}`}>
                {governanceMode === "COMPARE"
                  ? "SIDE-BY-SIDE COMPARISON"
                  : governanceMode === "GOVERNED"
                    ? "GOVERNED PIPELINE ACTIVE"
                    : "UNGOVERNED BASELINE ACTIVE"}
              </span>
              <span className="badge badge-teal">NIST AI RMF · ISO 42001 · EU GPAI · PK AI Policy</span>
            </div>
            <h2 style={{ margin: "0.15rem 0 0.35rem", fontSize: "1.35rem" }}>
              End-to-End Pipeline Governance Dashboard
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Switch the dropdown to compare the entire Nigehbaan pipeline <strong>with vs. without governance</strong> — from Dataset Ingestion &amp; Privacy Firewalls through LSTM/SAR Models, Relief Optimization, HITL Approvals, and Inclusive Outputs.
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem", alignItems: "center" }}>
            <select
              className="role-select"
              aria-label="Pipeline Governance Mode"
              value={governanceMode}
              onChange={(e) => {
                const next = e.target.value as GovernanceMode;
                onChangeGovernanceMode(next);
                if (next === "GOVERNED") {
                  setEnabledControls(Object.fromEntries(INITIAL_CONTROL_TOGGLES.map((c) => [c.id, true])));
                } else if (next === "UNGOVERNED") {
                  setEnabledControls(Object.fromEntries(INITIAL_CONTROL_TOGGLES.map((c) => [c.id, false])));
                }
              }}
              style={{ fontWeight: 700, borderWidth: "2px", borderColor: governanceMode === "UNGOVERNED" ? "#dc2626" : governanceMode === "GOVERNED" ? "#0b6b46" : "#1d4ed8" }}
            >
              <option value="COMPARE">Compare: With vs. Without Governance</option>
              <option value="GOVERNED">With Governance (All Controls ON)</option>
              <option value="UNGOVERNED">Without Governance (Raw Baseline)</option>
            </select>

            <div className="filter-pills">
              {(["2022", "2025", "live"] as ComparisonSeason[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-pill ${season === s ? "active" : ""}`}
                  onClick={() => setSeason(s)}
                >
                  {s === "2022" ? "2022 Flood" : s === "2025" ? "2025 Monsoon" : "Live Sindh"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.85rem", paddingTop: "0.75rem", borderTop: "1px solid #e2e8f0" }}>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => onJumpToForms("dataset")}>
            Open Dataset Governance Form (AI 5010)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onJumpToForms("model")}>
            Open EU Model Documentation Form (Measure 1.1)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onJumpToTab("safety")}>
            Test Sensor Firewall &amp; Audit Chain
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onJumpToTab("relief")}>
            Inspect Fair Aid LP &amp; HITL Sign-Off
          </button>
        </div>
      </div>

      {/* Interactive 5-Layer Pipeline Flow Strip */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#0f293d" }}>Interactive 5-Layer Pipeline Architecture</h3>
            <p style={{ margin: "0.1rem 0 0", fontSize: "0.78rem", color: "#5a6c7d" }}>
              Click any layer below to isolate and inspect its governance controls vs. ungoverned failure modes.
            </p>
          </div>
          <button
            type="button"
            className={`filter-pill ${selectedLayer === "all" ? "active" : ""}`}
            onClick={() => setSelectedLayer("all")}
          >
            Show All 5 Layers
          </button>
        </div>

        <div className="pipeline-flow">
          {comparison.layers.map((layer, idx) => {
            const isActive = selectedLayer === layer.id;
            const layerToggles = INITIAL_CONTROL_TOGGLES.filter((c) => c.layer === layer.id);
            const layerOnCount = layerToggles.filter((c) => enabledControls[c.id]).length;
            const modeClass =
              governanceMode === "UNGOVERNED"
                ? "node-ungov"
                : governanceMode === "GOVERNED"
                  ? "node-gov"
                  : "node-compare";

            return (
              <React.Fragment key={layer.id}>
                <button
                  type="button"
                  className={`pipeline-node ${modeClass} ${isActive ? "selected" : ""}`}
                  onClick={() => setSelectedLayer(isActive ? "all" : layer.id)}
                >
                  <div className="node-top">
                    <span className="node-step">Layer {layer.order}</span>
                    <span className={`badge ${layerOnCount === layerToggles.length ? "badge-green" : layerOnCount === 0 ? "badge-red" : "badge-amber"}`}>
                      {governanceMode === "UNGOVERNED" ? "NO CTRL" : `${layer.controls.length} ctrls`}
                    </span>
                  </div>
                  <div className="node-title">{layer.shortTitle}</div>
                  <div className="node-risks">Risks: {layer.risk_refs.join(", ")}</div>
                </button>
                {idx < comparison.layers.length - 1 && (
                  <span className="pipeline-arrow" aria-hidden="true">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Live Governance Control Simulator KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Simulated Governance Score</div>
          <div className="kpi-value" style={{ color: readinessColor }}>{activeWeight}%</div>
          <div className="kpi-sub">Weighted across 5 pipeline layers</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Pipeline Controls</div>
          <div className="kpi-value">{activeCount} / {INITIAL_CONTROL_TOGGLES.length}</div>
          <div className="kpi-sub">Toggle switches below to simulate risk</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Register Risks Mitigated</div>
          <div className="kpi-value" style={{ color: mitigatedRiskSet.size === totalRisks ? "#0b6b46" : "#b45309" }}>
            {mitigatedRiskSet.size} / {totalRisks}
          </div>
          <div className="kpi-sub">
            {mitigatedRiskSet.size > 0
              ? `Covered: ${Array.from(mitigatedRiskSet).sort().join(", ")}`
              : "All R1–R9 risks currently exposed"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Compliance Readiness</div>
          <div className="kpi-value" style={{ fontSize: "1.18rem", color: readinessColor }}>{readinessLabel}</div>
          <div className="kpi-sub">EU GPAI · NIST · ISO 42001 · PK Policy</div>
        </div>
      </div>

      {/* Grouped Bar Chart + Simulator Grid */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <ComparisonBarChart
            metrics={comparison.chartMetrics}
            mode={governanceMode}
            seasonLabel={comparison.seasonLabel}
          />
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1rem", color: "#0f293d" }}>Interactive Governance Control Simulator</h3>
              <p style={{ margin: "0.1rem 0 0", fontSize: "0.78rem", color: "#5a6c7d" }}>
                Toggle individual controls ON/OFF to see which risks become exposed.
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.35rem" }}>
              <button type="button" className="btn btn-sm" onClick={() => setAllControls(true)}>Enable All</button>
              <button type="button" className="btn btn-sm" onClick={() => setAllControls(false)}>Disable All</button>
            </div>
          </div>

          <div className="toggle-grid">
            {INITIAL_CONTROL_TOGGLES.map((ctrl) => {
              const isOn = Boolean(enabledControls[ctrl.id]);
              return (
                <button
                  key={ctrl.id}
                  type="button"
                  className={`toggle-card ${isOn ? "on" : "off"}`}
                  onClick={() => toggleControl(ctrl.id)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                    <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "#0f293d", textAlign: "left" }}>
                      {ctrl.name}
                    </span>
                    <span className={`toggle-pill ${isOn ? "on" : "off"}`}>
                      {isOn ? "ON" : "OFF"}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.73rem", color: "#5a6c7d", textAlign: "left", marginTop: "0.25rem" }}>
                    {ctrl.shortDesc}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.69rem", marginTop: "0.35rem", color: "#475569" }}>
                    <span>{ctrl.framework}</span>
                    <strong>Risks: {ctrl.risks.join(", ")}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detailed Layer-by-Layer Comparison Cards */}
      {activeLayerList.map((layer) => (
        <div key={layer.id} className="card">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.8rem" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.08rem", color: "#0f293d" }}>
                Layer {layer.order}: {layer.title}
              </h3>
              <p style={{ margin: "0.15rem 0 0", fontSize: "0.81rem", color: "#5a6c7d" }}>
                {layer.subtitle}
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {layer.frameworks.map((fw) => (
                <span key={fw} className="badge badge-blue">{fw}</span>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {layer.controls.map((ctrl) => (
              <div key={ctrl.control_id} className="control-compare-card">
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                    <span className="mono" style={{ fontWeight: 700, fontSize: "0.78rem", color: "#1e3a5f" }}>{ctrl.control_id}</span>
                    <strong style={{ fontSize: "0.92rem", color: "#0f293d" }}>{ctrl.name}</strong>
                    <span className="badge badge-amber">Risk {ctrl.risk_ref}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                    <span className="badge badge-green">{ctrl.measured_impact}</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onJumpToTab(ctrl.target_tab)}
                    >
                      Inspect Live ↗
                    </button>
                  </div>
                </div>

                <div className={governanceMode === "COMPARE" ? "compare-split" : ""}>
                  {governanceMode !== "GOVERNED" && (
                    <div className="compare-box-ungov">
                      <div className="compare-box-label red">✗ Without Governance (Failure Mode)</div>
                      <p style={{ margin: 0, fontSize: "0.82rem" }}>{ctrl.without_governance}</p>
                    </div>
                  )}
                  {governanceMode !== "UNGOVERNED" && (
                    <div className="compare-box-gov">
                      <div className="compare-box-label green">✓ With Governance (Enforced Control)</div>
                      <p style={{ margin: 0, fontSize: "0.82rem" }}>{ctrl.with_governance}</p>
                      <div style={{ fontSize: "0.71rem", color: "#475569", marginTop: "0.35rem" }}>
                        Evidence: <span className="mono">{ctrl.evidence_source}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
};
