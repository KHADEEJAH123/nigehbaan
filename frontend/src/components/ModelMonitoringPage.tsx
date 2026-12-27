import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  EyeOff,
  GitCommit,
  Radio,
  ShieldCheck,
  SplitSquareHorizontal,
} from "lucide-react";
import { SarGridCanvas } from "./SarGridCanvas";
import type { GovernanceMode } from "../data/governanceData";
import type { LiveSindhData } from "../data/liveClient";

interface Props {
  snapshot: any;
  liveData?: LiveSindhData | null;
  apiBase?: string;
  governanceMode: GovernanceMode;
  onChangeGovernanceMode?: (mode: GovernanceMode) => void;
  onGoToAuditLogs?: () => void;
}

export const ModelMonitoringPage: React.FC<Props> = ({
  snapshot,
  liveData,
  apiBase = "http://127.0.0.1:8000",
  governanceMode,
  onChangeGovernanceMode,
  onGoToAuditLogs,
}) => {
  const isUngov = governanceMode === "UNGOVERNED";
  const isCompare = governanceMode === "COMPARE";
  const isGov = governanceMode === "GOVERNED";

  const fnCases: any[] = snapshot.model_comparison?.missed_detection_cases || [];
  const models: any[] = snapshot.model_comparison?.models || [];

  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [gaugeBias, setGaugeBias] = useState<any | null>(null);
  const [loadingLiveDrift, setLoadingLiveDrift] = useState<boolean>(false);
  const [liveDriftError, setLiveDriftError] = useState<string>("");
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [tab, setTab] = useState<"drift" | "missed" | "versions">("drift");
  const [selectedDriftId, setSelectedDriftId] = useState<string>("");
  const [selectedFnId, setSelectedFnId] = useState(fnCases[0]?.case_id || "");

  useEffect(() => {
    let cancelled = false;
    const loadLiveDrift = async () => {
      setLoadingLiveDrift(true);
      setLiveDriftError("");
      try {
        const res = await fetch(`${apiBase}/api/monitoring/live-drift`);
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && Array.isArray(json.live_events) && json.live_events.length > 0) {
            setLiveEvents(json.live_events);
            setGaugeBias(json.gauge_vs_model_bias || null);
            setSelectedDriftId((prev) => prev || json.live_events[0].event_id);
          } else if (!cancelled) {
            setLiveDriftError(`No live drift events returned from ${apiBase}/api/monitoring/live-drift.`);
          }
        } else if (!cancelled) {
          setLiveDriftError(`Backend returned HTTP ${res.status} at ${apiBase}/api/monitoring/live-drift.`);
        }
      } catch (err) {
        if (!cancelled) {
          setLiveDriftError(
            `Could not reach backend (${apiBase}/api/monitoring/live-drift): ${err instanceof Error ? err.message : "network error"}.`,
          );
        }
      } finally {
        if (!cancelled) setLoadingLiveDrift(false);
      }
    };
    void loadLiveDrift();
    return () => {
      cancelled = true;
    };
  }, [apiBase, liveData?.fetched_at_utc, reloadNonce]);

  const allDriftEvents = liveEvents;
  const drift = allDriftEvents.find((e) => e.event_id === selectedDriftId) || allDriftEvents[0];
  const fnCase = fnCases.find((c) => c.case_id === selectedFnId) || fnCases[0];
  const activeGaugeBias = drift ? drift.gauge_vs_model_bias || (drift.is_live ? gaugeBias : null) : null;

  const renderModeBanner = () => {
    if (isGov) {
      return (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            padding: "0.55rem 0.85rem",
            borderRadius: "8px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            fontSize: "0.8rem",
            marginBottom: "0.75rem",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <ShieldCheck size={15} />
            <strong>Pipeline A · WITH GOVERNANCE</strong> — Active PSI/KS Monitoring, PMD FFD Gauge Cross-Check, SAR Forensics &amp; SHA-256 Registry
          </span>
          {onChangeGovernanceMode && (
            <div style={{ display: "flex", gap: "0.35rem" }}>
              <button type="button" className="btn btn-sm" onClick={() => onChangeGovernanceMode("COMPARE")}>
                Compare Side-by-Side
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onChangeGovernanceMode("UNGOVERNED")}>
                Preview Without Governance
              </button>
            </div>
          )}
        </div>
      );
    }
    if (isUngov) {
      return (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            padding: "0.65rem 0.9rem",
            borderRadius: "8px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderLeft: "5px solid #b42318",
            color: "#991b1b",
            fontSize: "0.81rem",
            marginBottom: "0.85rem",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <EyeOff size={15} />
            <strong>Pipeline B · WITHOUT GOVERNANCE</strong> — Blind Deployment: Drift Detection, Gauge Calibration, FN Forensics &amp; Model Versioning are OFF
          </span>
          {onChangeGovernanceMode && (
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-sm" onClick={() => onChangeGovernanceMode("COMPARE")}>
                Compare Side-by-Side
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onChangeGovernanceMode("GOVERNED")}>
                Enable Governance
              </button>
            </div>
          )}
        </div>
      );
    }
    return (
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          padding: "0.6rem 0.9rem",
          borderRadius: "8px",
          background: "#eef2ff",
          border: "1px solid #c7d2fe",
          borderLeft: "5px solid #3730a3",
          color: "#1e1b4b",
          fontSize: "0.8rem",
          marginBottom: "0.85rem",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
          <SplitSquareHorizontal size={15} />
          <strong>SIDE-BY-SIDE COMPARISON</strong> — Same Real Data &amp; Model: <strong>Pipeline B (Blind / Unmonitored)</strong> vs. <strong>Pipeline A (Governed Monitoring)</strong>
        </span>
        {onChangeGovernanceMode && (
          <div style={{ display: "flex", gap: "0.35rem" }}>
            <button type="button" className="btn btn-sm" onClick={() => onChangeGovernanceMode("UNGOVERNED")}>
              Only Without Governance
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onChangeGovernanceMode("GOVERNED")}>
              Only With Governance
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderDriftBarChart = (height: number) => (
    <div style={{ width: "100%", height: `${height}px` }}>
      <ResponsiveContainer>
        <BarChart data={drift.features} margin={{ left: 0, right: 12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="feature" fontSize={10} />
          <YAxis fontSize={11} />
          <Tooltip />
          <ReferenceLine
            y={0.2}
            stroke="#b42318"
            strokeDasharray="4 4"
            label={{ value: "Retrain 0.20", fontSize: 10, fill: "#b42318" }}
          />
          <Bar dataKey="psi" fill={drift.is_live ? "#0b6b46" : "#d97706"} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  const renderGovernedDriftDetails = () => (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
          <h3 style={{ margin: 0, color: "#0f293d" }}>
            Feature Drift — {drift.is_live ? "LIVE Real Data" : "Historical Archive"}
          </h3>
          <span
            className={`badge ${
              drift.overall_status === "RETRAIN_TRIGGERED"
                ? "badge-red"
                : drift.overall_status === "DRIFT_WARNING"
                  ? "badge-amber"
                  : "badge-green"
            }`}
          >
            {drift.overall_status}
          </span>
        </div>
        {!isCompare && renderDriftBarChart(235)}
        <div className="table-wrap" style={{ marginTop: isCompare ? 0 : "0.6rem" }}>
          <table>
            <thead>
              <tr>
                <th>Feature</th>
                <th>Ref Mean</th>
                <th>Cur Mean</th>
                <th>PSI</th>
                <th>KS Stat (p)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {drift.features.map((f: any) => (
                <tr key={f.feature}>
                  <td><strong>{f.label}</strong></td>
                  <td className="mono">{f.ref_mean}</td>
                  <td className="mono">{f.cur_mean}</td>
                  <td className="mono"><strong>{f.psi}</strong></td>
                  <td className="mono">{f.ks_statistic} ({f.ks_pvalue})</td>
                  <td>
                    <span
                      className={`badge ${
                        f.status === "DRIFT_DETECTED"
                          ? "badge-red"
                          : f.status === "WARNING"
                            ? "badge-amber"
                            : "badge-green"
                      }`}
                    >
                      {f.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: 0, marginBottom: "0.5rem", color: "#0f293d" }}>
          9-Point Drift Investigation &amp; Explanation
        </h3>
        <div className="gb-rows" style={{ fontSize: "0.8rem" }}>
          <div><span>1. Affected Model</span><strong className="mono">{drift.investigation_9_questions["1_affected_model"]}</strong></div>
          <div><span>2. Drift Onset / Window</span><strong>{drift.investigation_9_questions["2_drift_onset"]}</strong></div>
          <div><span>3. Features Changed</span><strong>{drift.investigation_9_questions["3_features_changed"].join(", ")}</strong></div>
          <div><span>4. Affected Districts</span><strong>{drift.investigation_9_questions["4_affected_districts"].join(", ")}</strong></div>
          <div><span>5. Statistical Evidence</span><strong>{drift.investigation_9_questions["5_statistical_evidence"]}</strong></div>
          <div><span>6. Dataset Versions</span><strong className="mono">{drift.investigation_9_questions["6_dataset_versions"]}</strong></div>
          <div><span>7. Performance / Calibration</span><strong>{drift.investigation_9_questions["7_performance_change"]}</strong></div>
          <div><span>8. Operational Impact</span><strong>{drift.investigation_9_questions["8_operational_impact"]}</strong></div>
          <div><span>9. Recommended Action</span><strong style={{ color: "#0b6b46" }}>{drift.investigation_9_questions["9_recommended_action"]}</strong></div>
        </div>

        <h4 style={{ margin: "0.9rem 0 0.4rem", fontSize: "0.85rem", color: "#0f293d" }}>
          District Drift Breakdown ({drift.is_live ? "Soil Wetness 7d-vs-7d PSI" : "Rainfall PSI"})
        </h4>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>District</th>
                <th>Ref Rain</th>
                <th>Cur Rain</th>
                <th>PSI</th>
              </tr>
            </thead>
            <tbody>
              {(drift.district_breakdown || []).map((d: any) => (
                <tr key={d.district}>
                  <td><strong>{d.district}</strong></td>
                  <td className="mono">{d.mean_rain_ref_mm} mm</td>
                  <td className="mono">{d.mean_rain_cur_mm} mm</td>
                  <td className="mono">{d.rain_psi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.65rem" }}>
          <div>
            <h2 style={{ margin: 0, color: "#0f293d" }}>Real-Time Drift Monitoring &amp; Missed-Detection Forensics</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Compares <strong>today&apos;s live Open-Meteo / GloFAS / PMD FFD data</strong> week-over-week AND against the 2018–2020 monsoon baseline.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
            <div className="filter-pills">
              <button type="button" className={`filter-pill ${tab === "drift" ? "active" : ""}`} onClick={() => setTab("drift")}>
                <Activity size={13} /> Drift Detection ({allDriftEvents.length})
              </button>
              <button type="button" className={`filter-pill ${tab === "missed" ? "active" : ""}`} onClick={() => setTab("missed")}>
                <AlertOctagon size={13} /> Missed Detections ({fnCases.length})
              </button>
              <button type="button" className={`filter-pill ${tab === "versions" ? "active" : ""}`} onClick={() => setTab("versions")}>
                <GitCommit size={13} /> Model Versions
              </button>
            </div>
            {onGoToAuditLogs && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onGoToAuditLogs}>
                Open SHA-256 Audit Logs <ArrowRight size={12} />
              </button>
            )}
          </div>
        </div>

        {renderModeBanner()}

        {/* Plain-English Basis Explanation */}
        {!isUngov && (
          <div className="alert-box alert-info" style={{ fontSize: "0.78rem", marginBottom: 0 }}>
            <strong>How Drift Is Decided:</strong>{" "}
            We measure <strong>PSI (Population Stability Index)</strong> and the <strong>KS Test (p &lt; 0.01)</strong> on real rainfall, soil wetness, and river flow.{" "}
            <span className="badge badge-green">PSI &lt; 0.10 Stable</span>{" "}
            <span className="badge badge-amber">0.10–0.19 Warning</span>{" "}
            <span className="badge badge-red">PSI ≥ 0.20 Retrain Triggered</span>
            {" "}· Logs &amp; 5-step prediction tracebacks are inside <strong>Traceback &amp; Audit Log</strong> (button above).
          </div>
        )}
      </div>

      {/* DRIFT DETECTION & 9-QUESTION INVESTIGATION */}
      {tab === "drift" && !drift && (
        <div className="card">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
            <p className="card-subtitle" style={{ margin: 0 }}>
              {loadingLiveDrift
                ? `Loading real-time PSI & KS drift telemetry from ${apiBase}…`
                : liveDriftError ||
                  `Live drift telemetry unavailable at ${apiBase}/api/monitoring/live-drift (the Render service may be waking up or rate-limited).`}
            </p>
            {!loadingLiveDrift && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                Retry Live Drift
              </button>
            )}
          </div>
        </div>
      )}
      {tab === "drift" && drift && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center", marginBottom: "0.85rem" }}>
            {loadingLiveDrift && <span className="badge badge-blue">Computing live drift…</span>}
            {allDriftEvents.map((ev) => (
              <button
                key={ev.event_id}
                type="button"
                className={`filter-pill ${drift.event_id === ev.event_id ? "active" : ""}`}
                onClick={() => setSelectedDriftId(ev.event_id)}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
              >
                {ev.is_live && <Radio size={11} color={drift.event_id === ev.event_id ? "#fff" : "#0b6b46"} />}
                {isUngov ? ev.target_label : `${ev.target_label} (PSI ${ev.max_psi})`}
              </button>
            ))}
          </div>

          {/* MODE: WITHOUT GOVERNANCE */}
          {isUngov && (
            <div className="grid-2" style={{ alignItems: "stretch" }}>
              <div className="card" style={{ borderLeft: "5px solid #b42318", borderTop: "1px solid #fecaca" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                  <h3 style={{ margin: 0, color: "#991b1b" }}>What Pipeline B (Without Governance) Sees</h3>
                  <span className="badge badge-red">UNMONITORED</span>
                </div>
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: "8px",
                    padding: "0.9rem",
                    marginBottom: "0.85rem",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "0.72rem", color: "#991b1b", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    Reported Model Status
                  </div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "#7f1d1d", marginTop: "0.2rem" }}>
                    RUNNING (NO MONITORING)
                  </div>
                </div>
                <div className="gb-rows" style={{ fontSize: "0.81rem", marginBottom: "0.85rem" }}>
                  <div><span>PSI / KS Drift Checks</span><strong style={{ color: "#b42318" }}>DISABLED</strong></div>
                  <div><span>PMD FFD Official Gauge Cross-Check</span><strong style={{ color: "#b42318" }}>OFF</strong></div>
                  <div><span>Retrain Gate</span><strong style={{ color: "#b42318" }}>NONE</strong></div>
                  <div><span>Audit Log Entries</span><strong className="mono" style={{ color: "#b42318" }}>0</strong></div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px dashed #cbd5e1",
                    borderRadius: "8px",
                    padding: "1.6rem 1rem",
                    textAlign: "center",
                    color: "#64748b",
                    fontSize: "0.81rem",
                  }}
                >
                  <EyeOff size={22} style={{ marginBottom: "0.35rem", opacity: 0.7 }} />
                  <div>
                    <strong>No drift telemetry collected</strong> — incoming features are fed directly to inference without distribution checks.
                  </div>
                </div>
              </div>

              <div className="card" style={{ borderLeft: "5px solid #d97706", borderTop: "1px solid #fde68a" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                  <h3 style={{ margin: 0, color: "#92400e" }}>What Is Actually Going Wrong Silently</h3>
                  <span className="badge badge-amber">HIDDEN IN THIS MODE</span>
                </div>
                <p style={{ fontSize: "0.81rem", color: "#475569", marginTop: 0 }}>
                  On the exact same real dataset (<strong>{drift.target_label}</strong>), here is what Pipeline B misses completely:
                </p>
                <ul style={{ fontSize: "0.81rem", color: "#334155", lineHeight: 1.65, paddingLeft: "1.2rem", margin: "0 0 0.85rem" }}>
                  <li>
                    Underlying event has real <strong>max PSI {drift.max_psi}</strong> (<strong>{drift.overall_status}</strong>) across{" "}
                    <strong>{drift.features.length} features</strong> — <strong>0 alerts raised</strong>.
                  </li>
                  {activeGaugeBias ? (
                    <li>
                      <strong>{activeGaugeBias.station} Gauge Discrepancy Unchecked:</strong> {activeGaugeBias.explanation} Raw GloFAS values pass through uncalibrated, risking false flood alerts.
                    </li>
                  ) : (
                    <li>
                      <strong>No Official Gauge Calibration:</strong> External model runoff is never cross-checked against measured PMD FFD barrages.
                    </li>
                  )}
                  <li>
                    <strong>0 / 9</strong> root-cause investigation questions answered.
                  </li>
                  <li>
                    <strong>0</strong> PDMA / NDMA notifications and <strong>0</strong> SHA-256 audit entries written.
                  </li>
                </ul>
                {onChangeGovernanceMode && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                    <button type="button" className="btn btn-sm" onClick={() => onChangeGovernanceMode("COMPARE")}>
                      Compare Side-by-Side <ArrowRight size={12} />
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onChangeGovernanceMode("GOVERNED")}>
                      Switch to With Governance <ArrowRight size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODE: COMPARE */}
          {isCompare && (
            <>
              <div className="grid-2" style={{ alignItems: "stretch", marginBottom: "1rem" }}>
                <div className="card" style={{ borderTop: "4px solid #b42318", padding: 0, overflow: "hidden" }}>
                  <div style={{ background: "#fef2f2", padding: "0.65rem 1rem", borderBottom: "1px solid #fecaca", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#991b1b", fontSize: "0.9rem" }}>Pipeline B: WITHOUT Governance (Blind)</strong>
                    <span className="badge badge-red">NO CHECKS</span>
                  </div>
                  <div style={{ padding: "0.9rem 1rem" }}>
                    <div className="gb-rows" style={{ fontSize: "0.79rem", marginBottom: "0.8rem" }}>
                      <div><span>Drift Detection (PSI / KS)</span><strong style={{ color: "#b42318" }}>OFF (0 checks run)</strong></div>
                      <div><span>Status Reported to Operator</span><strong style={{ color: "#991b1b" }}>&quot;OK — Serving Blindly&quot;</strong></div>
                      <div><span>PMD FFD Gauge Cross-Check</span><strong style={{ color: "#b42318" }}>DISABLED (raw GloFAS passed through)</strong></div>
                      <div><span>Retrain Trigger / Human Review</span><strong style={{ color: "#b42318" }}>NONE</strong></div>
                      <div><span>9-Point Root Cause &amp; SHA-256 Log</span><strong style={{ color: "#b42318" }}>Unavailable (0 entries)</strong></div>
                    </div>
                    <div
                      style={{
                        height: "210px",
                        background: "#f1f5f9",
                        border: "1px dashed #cbd5e1",
                        borderRadius: "8px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#64748b",
                        fontSize: "0.82rem",
                        textAlign: "center",
                        padding: "1rem",
                      }}
                    >
                      <EyeOff size={24} style={{ marginBottom: "0.45rem", opacity: 0.65 }} />
                      <strong>No Drift Chart — Telemetry Not Collected</strong>
                      <span style={{ fontSize: "0.74rem", marginTop: "0.25rem" }}>
                        Model keeps serving {drift.target_label} with no PSI/KS monitoring or gauge verification.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ borderTop: "4px solid #0b6b46", padding: 0, overflow: "hidden" }}>
                  <div style={{ background: "#ecfdf5", padding: "0.65rem 1rem", borderBottom: "1px solid #a7f3d0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#065f46", fontSize: "0.9rem" }}>Pipeline A: WITH Governance (Monitored)</strong>
                    <span
                      className={`badge ${
                        drift.overall_status === "RETRAIN_TRIGGERED"
                          ? "badge-red"
                          : drift.overall_status === "DRIFT_WARNING"
                            ? "badge-amber"
                            : "badge-green"
                      }`}
                    >
                      {drift.overall_status}
                    </span>
                  </div>
                  <div style={{ padding: "0.9rem 1rem" }}>
                    <div className="gb-rows" style={{ fontSize: "0.79rem", marginBottom: "0.8rem" }}>
                      <div><span>Drift Detection (PSI / KS)</span><strong style={{ color: "#065f46" }}>ACTIVE ({drift.features.length} features checked · Max PSI {drift.max_psi})</strong></div>
                      <div><span>Status Reported to Operator</span><strong>{drift.overall_status}</strong></div>
                      <div>
                        <span>PMD FFD Gauge Cross-Check</span>
                        <strong style={{ color: activeGaugeBias ? "#b45309" : "#065f46" }}>
                          {activeGaugeBias ? `${activeGaugeBias.station}: Bias Caught (${activeGaugeBias.observed_at_pkt})` : "ACTIVE (Synced with PMD FFD)"}
                        </strong>
                      </div>
                      <div>
                        <span>Retrain Trigger / Human Review</span>
                        <strong style={{ color: drift.overall_status === "RETRAIN_TRIGGERED" ? "#b42318" : "#065f46" }}>
                          {drift.overall_status === "RETRAIN_TRIGGERED" ? "TRIGGERED — Officer Review Required" : "MONITORING — Within Guardrails"}
                        </strong>
                      </div>
                      <div><span>9-Point Root Cause &amp; SHA-256 Log</span><strong style={{ color: "#065f46" }}>9/9 Answered · Logged to Immutable Chain</strong></div>
                    </div>
                    {renderDriftBarChart(210)}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", margin: "0.4rem 0 0.65rem" }}>
                <ShieldCheck size={16} color="#0b6b46" />
                <h3 style={{ margin: 0, color: "#0f293d", fontSize: "0.98rem" }}>
                  Full Governed Evidence (Pipeline A Details)
                </h3>
              </div>

              {activeGaugeBias && (
                <div className="alert-box alert-warning" style={{ fontSize: "0.81rem", marginBottom: "0.9rem" }}>
                  <strong>Real Operational Calibration Drift Caught ({activeGaugeBias.station} · {activeGaugeBias.observed_at_pkt}):</strong>{" "}
                  {activeGaugeBias.explanation}
                </div>
              )}

              {renderGovernedDriftDetails()}
            </>
          )}

          {/* MODE: WITH GOVERNANCE */}
          {isGov && (
            <>
              {activeGaugeBias && (
                <div className="alert-box alert-warning" style={{ fontSize: "0.81rem", marginBottom: "0.9rem" }}>
                  <strong>Real Operational Calibration Drift Caught ({activeGaugeBias.station} · {activeGaugeBias.observed_at_pkt}):</strong>{" "}
                  {activeGaugeBias.explanation}
                </div>
              )}
              {renderGovernedDriftDetails()}
            </>
          )}
        </>
      )}

      {/* MISSED DETECTION (FALSE-NEGATIVE) FORENSIC LAB */}
      {tab === "missed" && fnCase && (
        <div className="grid-2" style={{ gridTemplateColumns: "320px 1fr", alignItems: "start" }}>
          <div className="card">
            <h3 style={{ margin: "0 0 0.5rem", color: "#0f293d" }}>False-Negative Cases</h3>
            <p className="card-subtitle" style={{ fontSize: "0.75rem" }}>
              {isUngov
                ? `Saved flood tiles for ${fnCase.model_name} (ground-truth comparison hidden in Without-Governance mode).`
                : `Real missed flood tiles from the ${fnCase.model_name} test evaluation — ranked by missed pixel count.`}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              {fnCases.map((c) => (
                <button
                  key={c.case_id}
                  type="button"
                  onClick={() => setSelectedFnId(c.case_id)}
                  style={{
                    textAlign: "left",
                    padding: "0.6rem 0.7rem",
                    borderRadius: "8px",
                    border: c.case_id === fnCase.case_id ? "2px solid #b42318" : "1px solid #e2e8f0",
                    background: c.case_id === fnCase.case_id ? "#fef2f2" : "#fff",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "0.82rem", color: "#0f293d" }}>{c.uc_name}</strong>
                    {isUngov ? (
                      <span className="badge" style={{ background: "#e2e8f0", color: "#475569" }}>UNTRACKED</span>
                    ) : (
                      <span className="badge badge-red">{c.missed_pixels} FN px</span>
                    )}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.15rem" }}>
                    {isUngov
                      ? `${c.district} (${c.season}) · ${c.rural_urban}`
                      : `${c.district} (${c.season}) · ${c.rural_urban} · FNR ${(c.fnr * 100).toFixed(1)}%`}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* UNGOVERNED MISSED DETECTION VIEW */}
            {isUngov && (
              <div className="card" style={{ borderLeft: "5px solid #b42318" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <div>
                    <span className="badge badge-red">WITHOUT GOVERNANCE</span>
                    <h3 style={{ margin: "0.3rem 0 0", color: "#991b1b" }}>
                      Uninvestigated False Negatives — {fnCase.uc_name} ({fnCase.district})
                    </h3>
                  </div>
                  <span style={{ fontSize: "0.74rem", color: "#991b1b", fontWeight: 600 }}>
                    No ground-truth audit
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.9rem", alignItems: "stretch", marginBottom: "0.9rem" }}>
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <SarGridCanvas grid={fnCase.predicted_mask} mode="mask" title={`Raw Predicted Mask (${fnCase.predicted_flood_pct}%)`} size={168} />
                  </div>
                  <div
                    style={{
                      background: "#f1f5f9",
                      border: "1px dashed #94a3b8",
                      borderRadius: "8px",
                      padding: "1rem",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                      color: "#475569",
                      fontSize: "0.8rem",
                    }}
                  >
                    <EyeOff size={22} style={{ marginBottom: "0.35rem", opacity: 0.7 }} />
                    <strong>Ground-Truth Overlay &amp; FN Error Mask: NOT TRACKED</strong>
                    <span style={{ fontSize: "0.73rem", color: "#64748b", marginTop: "0.25rem" }}>
                      Only the raw prediction is output; missed flooded pixels are never compared against actual inundation.
                    </span>
                  </div>
                </div>

                <div className="gb-rows" style={{ fontSize: "0.8rem" }}>
                  <div>
                    <span>Missed Flood Pixels</span>
                    <strong style={{ color: "#b42318" }}>
                      Hidden (in reality {fnCase.missed_pixels} flooded pixels missed in {fnCase.uc_name})
                    </strong>
                  </div>
                  <div><span>Error Classification</span><strong style={{ color: "#b42318" }}>None</strong></div>
                  <div><span>Model / Dataset SHA-256</span><strong className="mono" style={{ color: "#b42318" }}>Not Recorded</strong></div>
                  <div><span>Corrective Action</span><strong style={{ color: "#b42318" }}>None (silent miss)</strong></div>
                </div>
              </div>
            )}

            {/* COMPARE MISSED DETECTION VIEW */}
            {isCompare && (
              <div className="grid-2" style={{ alignItems: "stretch" }}>
                <div className="card" style={{ borderTop: "4px solid #b42318", padding: 0, overflow: "hidden" }}>
                  <div style={{ background: "#fef2f2", padding: "0.6rem 0.9rem", borderBottom: "1px solid #fecaca", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#991b1b", fontSize: "0.86rem" }}>Without Governance</strong>
                    <span className="badge badge-red">SILENT MISS</span>
                  </div>
                  <div style={{ padding: "0.85rem 0.9rem" }}>
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: "0.75rem" }}>
                      <SarGridCanvas grid={fnCase.predicted_mask} mode="mask" title={`Raw Predicted (${fnCase.predicted_flood_pct}%)`} size={156} />
                    </div>
                    <div className="gb-rows" style={{ fontSize: "0.78rem" }}>
                      <div><span>Missed Flood Pixels</span><strong style={{ color: "#b42318" }}>Unflagged (Hidden)</strong></div>
                      <div><span>Root Cause</span><strong style={{ color: "#b42318" }}>Unknown</strong></div>
                      <div><span>SHA-256 Lineage</span><strong style={{ color: "#b42318" }}>No lineage recorded</strong></div>
                      <div><span>Retraining Feedback</span><strong style={{ color: "#b42318" }}>None</strong></div>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ borderTop: "4px solid #0b6b46", padding: 0, overflow: "hidden" }}>
                  <div style={{ background: "#ecfdf5", padding: "0.6rem 0.9rem", borderBottom: "1px solid #a7f3d0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#065f46", fontSize: "0.86rem" }}>With Governance (SAR Forensics)</strong>
                    <span className="badge badge-amber">{fnCase.error_category}</span>
                  </div>
                  <div style={{ padding: "0.85rem 0.9rem" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", justifyContent: "center", marginBottom: "0.75rem" }}>
                      <SarGridCanvas grid={fnCase.ground_truth_mask} mode="mask" title={`Actual Flood (${fnCase.actual_flood_pct}%)`} size={142} />
                      <SarGridCanvas grid={fnCase.fn_error_mask} mode="mask" title={`Missed FN Pixels (${fnCase.missed_pixels})`} size={142} />
                    </div>
                    <div className="alert-box alert-warning" style={{ fontSize: "0.76rem", marginBottom: "0.55rem" }}>
                      <strong>Measured Forensic Evidence:</strong> {fnCase.evidence_summary}
                    </div>
                    <div className="gb-rows" style={{ fontSize: "0.77rem" }}>
                      <div><span>Model / Dataset SHA</span><strong className="mono">{String(fnCase.model_sha256).slice(0, 12)}… / {String(fnCase.dataset_sha256).slice(0, 12)}…</strong></div>
                      <div><span>Corrective Action</span><strong style={{ color: "#0b6b46" }}>{fnCase.recommended_corrective_action}</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* GOVERNED FULL FORENSIC VIEW */}
            {isGov && (
              <div className="card" style={{ borderLeft: "5px solid #b42318" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.65rem" }}>
                  <div>
                    <span className="badge badge-red mono">{fnCase.case_id}</span>{" "}
                    <span className="badge badge-amber">{fnCase.error_category}</span>
                    <h3 style={{ margin: "0.3rem 0 0", color: "#0f293d" }}>
                      {fnCase.uc_name} — {fnCase.district} ({fnCase.season})
                    </h3>
                  </div>
                  <span className="mono" style={{ fontSize: "0.73rem", color: "#475569" }}>
                    Model SHA: {String(fnCase.model_sha256).slice(0, 12)}… | Dataset SHA: {String(fnCase.dataset_sha256).slice(0, 12)}…
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.85rem", justifyItems: "center", marginBottom: "0.85rem" }}>
                  <SarGridCanvas grid={fnCase.vv_grid} mode="sar_db" title="SAR VV Input (dB)" size={156} />
                  <SarGridCanvas grid={fnCase.ground_truth_mask} mode="mask" title={`Actual Flood (${fnCase.actual_flood_pct}%)`} size={156} />
                  <SarGridCanvas grid={fnCase.predicted_mask} mode="mask" title={`Predicted (${fnCase.predicted_flood_pct}%)`} size={156} />
                  <SarGridCanvas grid={fnCase.fn_error_mask} mode="mask" title={`Missed FN Pixels (${fnCase.missed_pixels})`} size={156} />
                </div>

                <div className="alert-box alert-warning" style={{ fontSize: "0.8rem" }}>
                  <strong>Measured Forensic Evidence:</strong> {fnCase.evidence_summary}
                </div>

                <div className="gb-rows" style={{ fontSize: "0.79rem", marginBottom: "0.65rem" }}>
                  <div><span>Mean VV on Missed (FN) vs Detected (TP)</span><strong className="mono">{fnCase.evidence_metrics.mean_vv_fn_db} dB vs {fnCase.evidence_metrics.mean_vv_tp_db} dB (Δ {fnCase.evidence_metrics.double_bounce_delta_db} dB)</strong></div>
                  <div><span>Mean Model Confidence on FN Pixels</span><strong className="mono">{(fnCase.mean_fn_confidence * 100).toFixed(1)}% (dist to 0.50: {fnCase.evidence_metrics.threshold_distance})</strong></div>
                  <div><span>Local Radar Speckle Std</span><strong className="mono">{fnCase.evidence_metrics.vv_speckle_std_db} dB</strong></div>
                  <div><span>5-Day Rainfall / Unseen District?</span><strong>{fnCase.evidence_metrics.rain_5d_mm} mm · {fnCase.unseen_geography ? "Yes (Held-Out)" : "No (In-Region)"}</strong></div>
                  <div><span>Recommended Corrective Action</span><strong style={{ color: "#0b6b46" }}>{fnCase.recommended_corrective_action}</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODEL VERSION HISTORY */}
      {tab === "versions" && (
        <>
          {isUngov && (
            <div className="card" style={{ borderLeft: "5px solid #b42318", borderTop: "1px solid #fecaca" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                <h3 style={{ margin: 0, color: "#991b1b" }}>Unversioned Model Deployment (Without Governance)</h3>
                <span className="badge badge-red">NO REGISTRY</span>
              </div>
              <div className="gb-rows" style={{ fontSize: "0.82rem", marginBottom: "0.75rem" }}>
                <div><span>Active Artifact</span><strong className="mono">flood_model_latest.pkl</strong></div>
                <div><span>Version Tag</span><strong style={{ color: "#b42318" }}>untracked</strong></div>
                <div><span>SHA-256 Fingerprint</span><strong className="mono" style={{ color: "#b42318" }}>none</strong></div>
                <div><span>Validation Gate (F1 / IoU / Unseen IoU)</span><strong style={{ color: "#b42318" }}>skipped</strong></div>
                <div><span>Lineage &amp; Rollback</span><strong style={{ color: "#b42318" }}>Cannot trace which model generated past alerts</strong></div>
              </div>
              <div className="alert-box alert-error" style={{ marginBottom: 0, fontSize: "0.8rem" }}>
                When a new script overwrites <span className="mono">flood_model_latest.pkl</span>, all previous weights, checksums, and evaluation records disappear permanently.
              </div>
            </div>
          )}

          {isCompare && (
            <div className="grid-2" style={{ alignItems: "stretch", marginBottom: "1rem" }}>
              <div className="card" style={{ borderTop: "4px solid #b42318", padding: 0, overflow: "hidden" }}>
                <div style={{ background: "#fef2f2", padding: "0.6rem 0.9rem", borderBottom: "1px solid #fecaca", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ color: "#991b1b", fontSize: "0.88rem" }}>Without Governance (Opaque File)</strong>
                  <span className="badge badge-red">UNVERSIONED</span>
                </div>
                <div style={{ padding: "0.9rem" }}>
                  <div className="gb-rows" style={{ fontSize: "0.79rem" }}>
                    <div><span>Artifact</span><strong className="mono">flood_model_latest.pkl</strong></div>
                    <div><span>SHA-256 Checksum</span><strong style={{ color: "#b42318" }}>none</strong></div>
                    <div><span>Validation Gate</span><strong style={{ color: "#b42318" }}>skipped (no F1/IoU proof)</strong></div>
                    <div><span>Rollback Support</span><strong style={{ color: "#b42318" }}>No — overwritten in place</strong></div>
                  </div>
                </div>
              </div>

              <div className="card" style={{ borderTop: "4px solid #0b6b46", padding: 0, overflow: "hidden" }}>
                <div style={{ background: "#ecfdf5", padding: "0.6rem 0.9rem", borderBottom: "1px solid #a7f3d0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ color: "#065f46", fontSize: "0.88rem" }}>With Governance (Verified Registry)</strong>
                  <span className="badge badge-green">{models.length} ARTIFACTS</span>
                </div>
                <div style={{ padding: "0.9rem" }}>
                  <div className="gb-rows" style={{ fontSize: "0.79rem" }}>
                    <div><span>Registered Models</span><strong style={{ color: "#065f46" }}>{models.length} immutable artifacts</strong></div>
                    <div><span>SHA-256 Checksum</span><strong style={{ color: "#065f46" }}>100% fingerprinted</strong></div>
                    <div><span>Validation Gate</span><strong style={{ color: "#065f46" }}>F1, IoU &amp; Unseen-District IoU verified</strong></div>
                    <div><span>Rollback Support</span><strong style={{ color: "#065f46" }}>Yes — exact artifact pinned per alert</strong></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(isGov || isCompare) && (
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
                <h3 style={{ margin: 0, color: "#0f293d" }}>Registered Model Artifacts &amp; SHA-256 Fingerprints</h3>
                <span className="badge badge-green">GOVERNED REGISTRY VERIFIED</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Model ID &amp; Name</th>
                      <th>Version</th>
                      <th>Artifact File</th>
                      <th>Size</th>
                      <th>SHA-256 Checksum</th>
                      <th>F1 / IoU / Unseen IoU</th>
                    </tr>
                  </thead>
                  <tbody>
                    {models.map((m) => (
                      <tr key={m.model_id}>
                        <td><strong>{m.name}</strong><div className="mono" style={{ fontSize: "0.72rem", color: "#64748b" }}>{m.model_id}</div></td>
                        <td className="mono">{m.version}</td>
                        <td className="mono" style={{ fontSize: "0.73rem" }}>{m.artifact_file}</td>
                        <td className="mono">{m.artifact_size_kb} KB</td>
                        <td className="mono" style={{ fontSize: "0.71rem" }}>{String(m.artifact_sha256).slice(0, 18)}…</td>
                        <td className="mono" style={{ fontSize: "0.76rem" }}>
                          {(m.metrics.f1_score * 100).toFixed(1)}% / {(m.metrics.iou * 100).toFixed(1)}% / {(m.metrics.generalization_unseen_iou * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
};
