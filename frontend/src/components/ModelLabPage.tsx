import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Cpu, Play, ShieldCheck } from "lucide-react";
import type { GovernanceMode } from "../data/governanceData";
import type { LiveSindhData } from "../data/liveClient";

interface Props {
  snapshot: any;
  liveData?: LiveSindhData | null;
  apiBase: string;
  backendConnected: boolean;
  governanceMode: GovernanceMode;
  selectedUcId: string;
  onSelectUc: (ucId: string) => void;
  onPredictionLogged: (result: any) => void;
  onGoToTrace: (predictionId: string) => void;
}

type LabTab = "live_demo" | "comparison";

const MODEL_COLORS: Record<string, string> = {
  random_forest_flood: "#0b6b46",
  xgboost_flood: "#d97706",
  spatial_unet_cnn: "#1d4ed8",
};

const RESEARCH_2022_2026_MAP: Record<string, { paper: string; govSummary: string }> = {
  random_forest_flood: {
    paper: "Waleed & Sajjad (Wiley JFRM 2025) — Pakistan flood ML scalability benchmark",
    govSummary: "Lowest missed floods (FNR) + fast CPU inference (~60 ms) + stable across unseen Sindh districts.",
  },
  xgboost_flood: {
    paper: "Waleed & Sajjad (Wiley JFRM 2025) — Pakistan gradient-boosted susceptibility",
    govSummary: "Built-in Exact TreeSHAP explainability; slightly higher missed-flood rate than Random Forest.",
  },
  spatial_unet_cnn: {
    paper: "Roth et al. (NHESS 2023 Pakistan SAR) & Bountos et al. (NeurIPS 2024 Kuro Siwo)",
    govSummary: "Good spatial water-boundary masks, but heavier compute and more boundary false negatives.",
  },
};

export const ModelLabPage: React.FC<Props> = ({
  snapshot,
  liveData,
  apiBase,
  backendConnected,
  governanceMode,
  selectedUcId,
  onSelectUc,
  onPredictionLogged,
  onGoToTrace,
}) => {
  const [cachedMc, setCachedMc] = useState<any | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBase}/api/models/comparison`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.models) setCachedMc(json);
      })
      .catch(() => {
        // Keep snapshot fallback cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  const mc = cachedMc || snapshot.model_comparison;
  const models: any[] = mc?.models || [];
  const isUngov = governanceMode === "UNGOVERNED";

  const [tab, setTab] = useState<LabTab>("live_demo");
  const [chosenModelId, setChosenModelId] = useState<string>(mc?.best_model_id || "random_forest_flood");
  const [scenario, setScenario] = useState<string>("live_telemetry");
  const [rain5d, setRain5d] = useState<number>(0);
  const [soil, setSoil] = useState<number>(0.31);
  const [useAutoThreshold, setUseAutoThreshold] = useState<boolean>(true);
  const [manualThreshold, setManualThreshold] = useState<number>(0.45);

  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  const ucOptions = useMemo(() => {
    return liveData?.relief_optimization?.allocations || snapshot.replay_2025?.relief_optimization?.allocations || [];
  }, [liveData, snapshot]);

  useEffect(() => {
    if (scenario !== "live_telemetry" || !liveData) return;
    const liveUc = liveData.union_councils.find((u) => u.uc_id === selectedUcId) || liveData.union_councils[0];
    if (liveUc) {
      setRain5d(Math.round(liveUc.rain_next_5d_mm));
      setSoil(Number(liveUc.current_soil_moisture.toFixed(2)));
    }
  }, [scenario, liveData, selectedUcId]);

  const runPrediction = async () => {
    setRunning(true);
    setRunError(null);
    try {
      const payload = {
        model_id: chosenModelId,
        uc_id: selectedUcId,
        scenario,
        vv_shift_db: 0,
        vh_shift_db: 0,
        rainfall_5d_mm: rain5d,
        soil_moisture: soil,
        hand_offset_m: 0,
        apply_speckle_filter: true,
        threshold: useAutoThreshold ? null : manualThreshold,
        governance_enabled: !isUngov,
        custom_vv_grid: null,
        custom_vh_grid: null,
      };
      const res = await fetch(`${apiBase}/api/models/live-predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setRunError(json.detail || `Inference failed (HTTP ${res.status}).`);
        return;
      }
      setResult(json);
      if (json.governance_enabled) {
        onPredictionLogged(json);
      }
    } catch {
      setRunError(
        `Backend API (${apiBase}) is unreachable. Start FastAPI ('uvicorn nigehbaan.api.main:app --port 8000') to execute live inference on the real trained model artifact.`
      );
    } finally {
      setRunning(false);
    }
  };

  const metricBarData = useMemo(() => {
    return [
      { metric: "Accuracy", ...Object.fromEntries(models.map((m) => [m.model_id, Number((m.metrics.accuracy * 100).toFixed(1))])) },
      { metric: "Flood Recall", ...Object.fromEntries(models.map((m) => [m.model_id, Number((m.metrics.recall * 100).toFixed(1))])) },
      { metric: "Unseen District", ...Object.fromEntries(models.map((m) => [m.model_id, Number((m.metrics.generalization_unseen_iou * 100).toFixed(1))])) },
      { metric: "Overall Score", ...Object.fromEntries(models.map((m) => [m.model_id, Number((m.composite_score * 100).toFixed(1))])) },
    ];
  }, [models]);

  const bestModel = models.find((m) => m.model_id === mc?.best_model_id);

  return (
    <>
      {/* Sub-navigation + Dynamic Best Model Banner */}
      <div className="card" style={{ marginBottom: "1rem", borderLeft: "5px solid #0b6b46" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.25rem" }}>
              <span className="badge badge-green"><Award size={12} /> Active on Live Sindh Data: {mc?.best_model_name}</span>
              <span className="badge badge-blue mono">Cached Score: {mc?.best_model_score}</span>
              <span className={`badge ${backendConnected ? "badge-green" : "badge-amber"}`}>
                {backendConnected ? "Cached Model Ready (comparison_report_v1.json)" : "API Offline — Start Port 8000"}
              </span>
            </div>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Winner selected from <strong>2022–2026 Flood AI models</strong> on identical Sindh test data, cached cleanly, and now powering Tab 1 live predictions.
            </p>
          </div>
          <div className="filter-pills">
            <button type="button" className={`filter-pill ${tab === "live_demo" ? "active" : ""}`} onClick={() => setTab("live_demo")}>
              <Play size={13} /> Live Model Demo (#1 Winner)
            </button>
            <button type="button" className={`filter-pill ${tab === "comparison" ? "active" : ""}`} onClick={() => setTab("comparison")}>
              <Cpu size={13} /> Model Comparison (2022–2026 &amp; Governance)
            </button>
          </div>
        </div>
      </div>

      {/* TAB A: LIVE 4-STEP MODEL INFERENCE DEMO */}
      {tab === "live_demo" && (
        <div className="grid-2" style={{ gridTemplateColumns: "330px 1fr", alignItems: "start" }}>
          <div className="card">
            <h3 style={{ margin: "0 0 0.25rem", color: "#0f293d" }}>Step 1: Input Parameters</h3>
            <p className="card-subtitle" style={{ fontSize: "0.76rem" }}>
              Executes the <strong>actual saved model artifact</strong> on FastAPI — no hardcoded outputs.
            </p>

            <div className="field" style={{ marginBottom: "0.6rem" }}>
              <label>Trained Model Artifact</label>
              <select value={chosenModelId} onChange={(e) => setChosenModelId(e.target.value)}>
                {models.map((m) => (
                  <option key={m.model_id} value={m.model_id}>
                    {m.name}{m.model_id === mc?.best_model_id ? " ★ Best" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="field" style={{ marginBottom: "0.6rem" }}>
              <label>Sindh Union Council (Location)</label>
              <select value={selectedUcId} onChange={(e) => onSelectUc(e.target.value)}>
                {ucOptions.map((u: any) => (
                  <option key={u.uc_id} value={u.uc_id}>
                    {u.district} — {u.uc_name} ({u.rural_urban}, Q{u.wealth_quintile})
                  </option>
                ))}
              </select>
            </div>

            <div className="field" style={{ marginBottom: "0.6rem" }}>
              <label>Input Scene Mode</label>
              <select
                value={scenario}
                onChange={(e) => {
                  const next = e.target.value;
                  setScenario(next);
                  if (next === "live_telemetry" && liveData) {
                    const liveUc = liveData.union_councils.find((u) => u.uc_id === selectedUcId) || liveData.union_councils[0];
                    if (liveUc) {
                      setRain5d(Math.round(liveUc.rain_next_5d_mm));
                      setSoil(Number(liveUc.current_soil_moisture.toFixed(2)));
                    }
                  } else if (next === "custom_stress") {
                    setRain5d(140);
                    setSoil(0.8);
                  }
                }}
              >
                <option value="live_telemetry">Today&apos;s Real Live Open-Meteo Inputs</option>
                <option value="custom_stress">Custom High-Rain Stress Test (Manual Sliders)</option>
              </select>
              {liveData && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginTop: "0.35rem", width: "100%" }}
                  onClick={() => {
                    const liveUc = liveData.union_councils.find((u) => u.uc_id === selectedUcId) || liveData.union_councils[0];
                    if (liveUc) {
                      setScenario("live_telemetry");
                      setRain5d(Math.round(liveUc.rain_next_5d_mm));
                      setSoil(Number(liveUc.current_soil_moisture.toFixed(2)));
                    }
                  }}
                >
                  Reset to Today&apos;s Real Live Rain &amp; Soil
                </button>
              )}
            </div>

            <div className="field" style={{ marginBottom: "0.5rem" }}>
              <label>5-Day Rainfall (mm): <strong>{rain5d}</strong></label>
              <input type="range" min={0} max={280} step={5} value={rain5d} onChange={(e) => setRain5d(Number(e.target.value))} />
            </div>

            <div className="field" style={{ marginBottom: "0.5rem" }}>
              <label>Soil Wetness Index: <strong>{soil.toFixed(2)}</strong></label>
              <input type="range" min={0.1} max={0.98} step={0.02} value={soil} onChange={(e) => setSoil(Number(e.target.value))} />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", marginBottom: "0.65rem", cursor: "pointer" }}>
              <input type="checkbox" checked={useAutoThreshold} onChange={(e) => setUseAutoThreshold(e.target.checked)} />
              Auto Governance Threshold (0.42 Q1–Q2 / 0.50 std)
            </label>

            {!useAutoThreshold && (
              <div className="field" style={{ marginBottom: "0.6rem" }}>
                <label>Manual Threshold: <strong>{manualThreshold.toFixed(2)}</strong></label>
                <input type="range" min={0.15} max={0.85} step={0.05} value={manualThreshold} onChange={(e) => setManualThreshold(Number(e.target.value))} />
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}
              onClick={() => void runPrediction()}
              disabled={running}
            >
              <Play size={15} /> {running ? "Executing Model..." : "Run Prediction (Live Backend)"}
            </button>

            <div style={{ marginTop: "0.55rem", fontSize: "0.72rem", color: isUngov ? "#b42318" : "#0b6b46" }}>
              Mode: {isUngov ? "WITHOUT Governance (Unlogged, Firewall OFF)" : "WITH Governance (Bounds check + SHA-256 Logged)"}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {runError && <div className="alert-box alert-error">{runError}</div>}

            {!result ? (
              <div className="card" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
                <Cpu size={36} color="#0b6b46" />
                <h3 style={{ margin: "0.7rem 0 0.3rem", color: "#0f293d" }}>Ready for Live Inference</h3>
                <p className="card-subtitle" style={{ maxWidth: "460px", margin: "0 auto 1rem" }}>
                  Click <strong>&quot;Run Prediction (Live Backend)&quot;</strong> to execute the actual trained <strong>{models.find((m) => m.model_id === chosenModelId)?.name}</strong> model on live weather inputs and inspect its risk classification, feature drivers, and SHA-256 audit traceability.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => void runPrediction()} disabled={running}>
                  Run Live Prediction Now →
                </button>
              </div>
            ) : (
              <>
                {/* Output Summary Card */}
                <div className="card" style={{ borderLeft: `5px solid ${result.stage_8_risk_and_explanation.risk_category === "Critical Risk" ? "#b42318" : result.stage_8_risk_and_explanation.risk_category === "High Risk" ? "#d97706" : "#0b6b46"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem", marginBottom: "0.75rem" }}>
                    <div>
                      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                        <span className="badge badge-blue mono">{result.prediction_id}</span>
                        <span className="badge badge-amber">{result.data_source_label}</span>
                        <span className={`badge ${result.stage_9_traceability.logged_to_audit_chain ? "badge-green" : "badge-red"}`}>
                          {result.stage_9_traceability.status}
                        </span>
                      </div>
                      <h3 style={{ margin: "0.35rem 0 0", color: "#0f293d" }}>
                        Step 2: {result.stage_8_risk_and_explanation.classification} — {result.stage_8_risk_and_explanation.risk_category}
                      </h3>
                    </div>
                    {result.stage_9_traceability.logged_to_audit_chain && (
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => onGoToTrace(result.prediction_id)}>
                        <ShieldCheck size={13} /> Trace Prediction in Audit Log →
                      </button>
                    )}
                  </div>

                  <div className="kpi-grid" style={{ marginBottom: 0 }}>
                    <div className="kpi-card">
                      <div className="kpi-label">Flood Extent</div>
                      <div className="kpi-value">{result.stage_7_flood_mask.flood_extent_pct}%</div>
                      <div className="kpi-sub">{result.stage_7_flood_mask.flooded_pixels} / 1,024 px (~{result.stage_7_flood_mask.estimated_affected_km2} km²)</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Mean / Max Prob</div>
                      <div className="kpi-value">{(result.stage_6_probability_map.mean_probability * 100).toFixed(1)}%</div>
                      <div className="kpi-sub">Max: {(result.stage_6_probability_map.max_probability * 100).toFixed(1)}% · Conf: {(result.stage_6_probability_map.prediction_confidence * 100).toFixed(1)}%</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Inference Time</div>
                      <div className="kpi-value">{result.stage_5_inference.inference_time_ms} ms</div>
                      <div className="kpi-sub">Threshold: {result.stage_5_inference.threshold_used}</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Ground-Truth IoU</div>
                      <div className="kpi-value">
                        {result.stage_7_flood_mask.ground_truth_comparison.available
                          ? `${(result.stage_7_flood_mask.ground_truth_comparison.iou * 100).toFixed(1)}%`
                          : "N/A"}
                      </div>
                      <div className="kpi-sub">
                        {result.stage_7_flood_mask.ground_truth_comparison.available
                          ? `F1 ${(result.stage_7_flood_mask.ground_truth_comparison.f1_score * 100).toFixed(1)}% · FNR ${(result.stage_7_flood_mask.ground_truth_comparison.fnr * 100).toFixed(1)}%`
                          : "GT unavailable for custom/live input"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feature Explanation & Traceability */}
                <div className="grid-2" style={{ alignItems: "start" }}>
                  <div className="card">
                    <h3 style={{ margin: "0 0 0.45rem", color: "#0f293d" }}>Step 3: Feature Explanation (XAI)</h3>
                    {result.stage_8_risk_and_explanation.explanation_available ? (
                      <div style={{ width: "100%", height: "235px" }}>
                        <ResponsiveContainer>
                          <BarChart data={result.stage_8_risk_and_explanation.top_feature_attributions} layout="vertical" margin={{ left: 10, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis type="number" fontSize={11} />
                            <YAxis dataKey="feature" type="category" width={115} fontSize={10} />
                            <Tooltip />
                            <Bar dataKey="contribution" fill="#0b6b46" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="alert-box alert-error" style={{ marginBottom: 0 }}>
                        Explainability disabled in <strong>Without Governance</strong> mode. Switch to With Governance or Compare to inspect SHAP/occlusion drivers.
                      </div>
                    )}
                  </div>

                  <div className="card">
                    <h3 style={{ margin: "0 0 0.45rem", color: "#0f293d" }}>Step 4: Model Info &amp; SHA-256 Traceability</h3>
                    <div className="gb-rows" style={{ fontSize: "0.79rem" }}>
                      <div><span>Model Executed</span><strong className="mono">{result.stage_5_inference.model_id}@{result.stage_5_inference.model_version}</strong></div>
                      <div><span>Artifact SHA-256</span><strong className="mono">{String(result.stage_5_inference.artifact_sha256).slice(0, 14)}…</strong></div>
                      <div><span>Input Tensor Shape</span><strong className="mono">[{result.stage_4_model_input.shape.join(", ")}] ({result.stage_4_model_input.dtype})</strong></div>
                      <div><span>Threshold Rule</span><strong>{result.stage_5_inference.threshold_policy}</strong></div>
                      <div><span>Dataset Version</span><strong className="mono">{result.stage_9_traceability.dataset_id}@{result.stage_9_traceability.dataset_version}</strong></div>
                      <div><span>Firewall Check</span><strong>{result.stage_1_raw_input.firewall_message}</strong></div>
                      <div><span>Audit Log Entry</span><strong className="mono">{result.stage_9_traceability.audit_seq ? `#${result.stage_9_traceability.audit_seq} (${String(result.stage_9_traceability.audit_hash).slice(0, 10)}…)` : "NOT LOGGED (Ungoverned)"}</strong></div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB B: SIR-READY MODEL COMPARISON (2022-2026 RESEARCH + TRACEABILITY & GOVERNANCE) */}
      {tab === "comparison" && (
        <>
          <div className="card" style={{ borderLeft: "5px solid #0b6b46" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.4rem" }}>
              <h3 style={{ margin: 0, color: "#0f293d" }}>
                Which AI Model Is Best for Live Sindh Flood Data? (2022–2026 Cached Benchmark)
              </h3>
              <span className="badge badge-green">Cached: artifacts/models/comparison_report_v1.json</span>
            </div>
            <p className="card-subtitle" style={{ marginBottom: "0.75rem" }}>
              We compared top <strong>2022–2026 Flood AI models</strong> on the <strong>exact same Sindh data</strong> (including held-out unseen districts {mc?.splits?.test_unseen_geography?.districts?.join(" & ")}), cached the results, and automatically deployed <strong>{mc?.best_model_name}</strong> onto our live Open-Meteo feed because it misses the fewest floods while staying fast and fully traceable.
            </p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Model &amp; 2022–2026 Research Basis</th>
                    <th>Accuracy &amp; Missed Floods</th>
                    <th>Explainability &amp; SHA-256 Traceability</th>
                    <th>Governance &amp; Live Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {[...models]
                    .sort((a, b) => b.composite_score - a.composite_score)
                    .map((m) => {
                      const isBest = m.model_id === mc?.best_model_id;
                      const info = RESEARCH_2022_2026_MAP[m.model_id] || {
                        paper: "2022–2026 Flood AI Benchmark",
                        govSummary: "Evaluated on identical Sindh benchmark.",
                      };
                      return (
                        <tr key={m.model_id} style={{ background: isBest ? "#f0fdf4" : undefined }}>
                          <td style={{ minWidth: "220px" }}>
                            <strong style={{ color: isBest ? "#0b6b46" : "#0f293d" }}>
                              {m.name} {isBest ? "★" : ""}
                            </strong>
                            <div style={{ fontSize: "0.74rem", color: "#475569", marginTop: "0.15rem" }}>{info.paper}</div>
                          </td>
                          <td className="mono" style={{ fontSize: "0.8rem" }}>
                            <div><strong>{(m.metrics.accuracy * 100).toFixed(1)}%</strong> Accuracy</div>
                            <div style={{ color: isBest ? "#0b6b46" : "#b42318", fontWeight: 700 }}>
                              {(m.metrics.fnr * 100).toFixed(1)}% Missed Floods (FNR)
                            </div>
                            <div style={{ fontSize: "0.71rem", color: "#64748b" }}>Speed: {m.metrics.inference_time_ms} ms/tile</div>
                          </td>
                          <td style={{ fontSize: "0.76rem", minWidth: "210px" }}>
                            <div><strong>XAI:</strong> {m.metrics.explainability_method}</div>
                            <div><strong>Data:</strong> <span className="mono">DS-01@1.1.0</span></div>
                            <div><strong>Hash:</strong> <span className="mono">{String(m.artifact_sha256 || "").slice(0, 12)}…</span></div>
                          </td>
                          <td style={{ fontSize: "0.77rem", minWidth: "200px" }}>
                            <div style={{ marginBottom: "0.2rem" }}>
                              <span className={`badge ${isBest ? "badge-green" : "badge-amber"}`}>
                                {isBest ? "#1 ACTIVE ON LIVE DATA" : `Score ${m.composite_score}`}
                              </span>
                            </div>
                            <span style={{ color: "#334155" }}>{info.govSummary}</span>
                          </td>
                        </tr>
                      );
                    })}
                  <tr>
                    <td>
                      <strong>Prithvi-EO-2.0 ViT (300M) &amp; Flood Hub LSTM</strong>
                      <div style={{ fontSize: "0.74rem", color: "#475569", marginTop: "0.15rem" }}>
                        Szwarcman et al. (2024 arXiv) &amp; Nearing et al. (Nature 2024)
                      </div>
                    </td>
                    <td style={{ fontSize: "0.77rem", color: "#475569" }}>
                      Heavy GPU ViT (optical clouded in monsoon) / River-flow sequence forecaster
                    </td>
                    <td style={{ fontSize: "0.76rem", color: "#475569" }}>
                      Not compatible with low-cost local CPU live SAR tiles (or forecasts discharge instead)
                    </td>
                    <td>
                      <span className="badge badge-blue">Referenced Context Only</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <h3 style={{ margin: "0 0 0.45rem", color: "#0f293d" }}>Simple Accuracy &amp; Safety Chart (%)</h3>
              <p className="card-subtitle" style={{ fontSize: "0.76rem" }}>
                Easy comparison for viva: higher bar = better detection &amp; better unseen-district stability.
              </p>
              <div style={{ width: "100%", height: "250px" }}>
                <ResponsiveContainer>
                  <BarChart data={metricBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="metric" interval={0} fontSize={11} />
                    <YAxis domain={[75, 100]} fontSize={11} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    {models.map((m) => (
                      <Bar
                        key={m.model_id}
                        dataKey={m.model_id}
                        name={m.model_id === "random_forest_flood" ? "Random Forest" : m.model_id === "xgboost_flood" ? "XGBoost" : "Spatial U-Net CNN"}
                        fill={MODEL_COLORS[m.model_id] || "#334155"}
                        radius={[3, 3, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ borderLeft: "5px solid #0f293d" }}>
              <h3 style={{ margin: "0 0 0.5rem", color: "#0f293d" }}>How Governance &amp; Traceability Work Here</h3>
              <div className="gb-rows" style={{ fontSize: "0.82rem" }}>
                <div>
                  <span>1. Fair Cached Selection</span>
                  <strong>All 3 trained on identical Sindh splits; best model cached &amp; auto-picked ({bestModel?.name}).</strong>
                </div>
                <div>
                  <span>2. Live Data Protection</span>
                  <strong>Before {bestModel?.name} predicts on Open-Meteo data, bounds firewall + PMD FFD gauge check prevent false winter alarms.</strong>
                </div>
                <div>
                  <span>3. Explainable Outputs</span>
                  <strong>Every live prediction shows top drivers (Rain, Soil, SAR VV/VH, HAND elevation) — zero black box.</strong>
                </div>
                <div>
                  <span>4. Full Traceability</span>
                  <strong>Each prediction locks Prediction ID → Model SHA-256 (<span className="mono">{String(bestModel?.artifact_sha256 || "").slice(0, 10)}…</span>) → Dataset DS-01 → Audit Log.</strong>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};
