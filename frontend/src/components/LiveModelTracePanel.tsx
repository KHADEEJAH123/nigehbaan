import React, { useEffect, useMemo, useState } from "react";
import type { GovernanceMode } from "../data/governanceData";
import type { LiveSindhData, LiveUcRow } from "../data/liveClient";

interface Props {
  liveData: LiveSindhData | null;
  loading: boolean;
  governanceMode: GovernanceMode;
  auditEntries: any[];
  initialUcId?: string;
  onJumpToAudit: (ucId: string) => void;
  onJumpToSignOff: (ucId: string) => void;
}

type TraceDirection = "DATA_TO_MODEL" | "MODEL_TO_DATA";
type TableView = "STATIONS" | "DAILY" | "LOGS";

const DATASET_SHA = "77ad1cc35284";
const LSTM_SHA = "9d6d848a9d6e";
const SAR_SHA = "3536e6a7ab3c";
const LP_SHA = "9a195f5e0807";

function computePsiWithSurge(rows: Array<{ rain: number; ratio: number }>): {
  psi: number;
  status: "STABLE" | "WATCH" | "RETRAIN_TRIGGERED";
} {
  // Baseline distribution of seasonal daily/5d intensity bins
  const baseBins = [0.34, 0.25, 0.19, 0.13, 0.09];
  const counts = [0, 0, 0, 0, 0];
  rows.forEach(({ rain, ratio }) => {
    const score = Math.max(rain, ratio * 100);
    if (score < 12) counts[0] += 1;
    else if (score < 35) counts[1] += 1;
    else if (score < 70) counts[2] += 1;
    else if (score < 110) counts[3] += 1;
    else counts[4] += 1;
  });
  const total = Math.max(1, rows.length);
  const eps = 1e-3;
  const psi = baseBins.reduce((sum, p, i) => {
    const q = Math.max(eps, counts[i] / total);
    return sum + (q - p) * Math.log(q / p);
  }, 0);
  const rounded = Number(Math.min(2.5, Math.max(0, psi)).toFixed(3));
  const status = rounded >= 0.2 ? "RETRAIN_TRIGGERED" : rounded >= 0.1 ? "WATCH" : "STABLE";
  return { psi: rounded, status };
}

export const LiveModelTracePanel: React.FC<Props> = ({
  liveData,
  loading,
  governanceMode,
  auditEntries,
  initialUcId,
  onJumpToAudit,
  onJumpToSignOff,
}) => {
  const [direction, setDirection] = useState<TraceDirection>("DATA_TO_MODEL");
  const [selectedUcId, setSelectedUcId] = useState<string>(initialUcId || "UC-DAD-01");
  const [surgePct, setSurgePct] = useState<number>(0);
  const [tableView, setTableView] = useState<TableView>("STATIONS");

  useEffect(() => {
    if (initialUcId) setSelectedUcId(initialUcId);
  }, [initialUcId]);

  const isUngov = governanceMode === "UNGOVERNED";
  const mult = 1 + surgePct / 100;

  const simulatedRows = useMemo(() => {
    if (!liveData) return [];
    const allocLookup = new Map<string, any>(
      (liveData.relief_optimization?.allocations || []).map((a: any) => [a.uc_id, a])
    );

    return liveData.union_councils.map((u: LiveUcRow) => {
      const simRain5d = Number((u.rain_next_5d_mm * mult + (surgePct > 0 ? surgePct * 0.42 : 0)).toFixed(1));
      const simRainNow = Number((u.current_rain_mm * mult + (surgePct > 0 ? surgePct * 0.08 : 0)).toFixed(1));
      const simPeakQ = Number((u.forecast_peak_5d_m3s * (1 + surgePct / 160)).toFixed(1));
      const simCurQ = Number((u.current_discharge_m3s * (1 + surgePct / 180)).toFixed(1));
      const simRatio = Number((simPeakQ / Math.max(1, u.flood_threshold_m3s)).toFixed(3));
      const isPriority = u.wealth_quintile <= 2 || u.gauge_density === "Sparse/Ungauged";
      const threshold = isUngov ? 0.95 : isPriority ? 0.87 : 0.95;

      const simHazard = Number(
        Math.min(1, Math.max(u.hazard_index, simRatio * 0.65 + (simRain5d / 160) * 0.45)).toFixed(3)
      );
      const priorityScore = Number(
        (0.4 * simHazard + 0.25 * u.exposure_index + 0.35 * u.vulnerability_index).toFixed(3)
      );
      const alertLevel =
        simRatio >= threshold || simRain5d >= 120
          ? "LEVEL-3 EVACUATE"
          : simRatio >= 0.6 || simRain5d >= 50
            ? "LEVEL-2 WATCH"
            : "LEVEL-1 NORMAL";

      const alloc = allocLookup.get(u.uc_id);
      const driftScore = Number(
        ((simRain5d / 120) * 0.55 + Math.max(0, simRatio - 0.5) * 0.45).toFixed(3)
      );
      const isDriftDriver = driftScore >= 0.55 || simRatio >= threshold || simRain5d >= 60;

      const hydro = liveData.hydrographs[u.uc_id] || [];
      const latestPt = hydro[Math.min(14, Math.max(0, hydro.length - 1))];
      const baseSpread = latestPt ? Math.max(25, (latestPt.hi90_m3s - latestPt.lo90_m3s) / 2) : u.flood_threshold_m3s * 0.14;
      const bandLo = Number(Math.max(0, simPeakQ - baseSpread * (1 + surgePct / 280)).toFixed(0));
      const bandHi = Number((simPeakQ + baseSpread * (1 + surgePct / 280)).toFixed(0));

      return {
        ...u,
        simRain5d,
        simRainNow,
        simPeakQ,
        simCurQ,
        simRatio,
        threshold,
        simHazard,
        priorityScore,
        alertLevel,
        fairPacks: alloc?.fair_packs ?? 0,
        basePacks: alloc?.baseline_packs ?? 0,
        driftScore,
        isDriftDriver,
        bandLo,
        bandHi,
      };
    });
  }, [liveData, mult, surgePct, isUngov]);

  const livePsi = useMemo(() => {
    if (!simulatedRows.length) return { psi: 0, status: "STABLE" as const };
    if (surgePct === 0 && liveData?.drift_vs_monsoon_baseline) {
      const b = liveData.drift_vs_monsoon_baseline;
      const st: "STABLE" | "WATCH" | "RETRAIN_TRIGGERED" =
        b.psi >= 0.2 ? "RETRAIN_TRIGGERED" : b.psi >= 0.1 ? "WATCH" : "STABLE";
      return { psi: Number(b.psi.toFixed(3)), status: st };
    }
    return computePsiWithSurge(simulatedRows.map((r) => ({ rain: r.simRain5d, ratio: r.simRatio })));
  }, [simulatedRows, surgePct, liveData]);

  if (loading && !liveData) {
    return (
      <div className="card">
        <h2>Loading Live Model &amp; Drift Monitor...</h2>
        <p className="card-subtitle">Fetching real-time Open-Meteo &amp; GloFAS v4 inputs across 24 Sindh stations.</p>
      </div>
    );
  }
  if (!liveData || !simulatedRows.length) return null;

  const selected =
    simulatedRows.find((r) => r.uc_id === selectedUcId) || simulatedRows[0];

  const sortedStations =
    direction === "MODEL_TO_DATA"
      ? [...simulatedRows].sort((a, b) => b.driftScore - a.driftScore)
      : simulatedRows;

  const dailySeries = liveData.hydrographs[selected.uc_id] || [];
  const linkedLogs = auditEntries.filter(
    (e) =>
      e.payload?.uc_id === selected.uc_id ||
      e.payload?.lineage?.dataset_point?.uc_id === selected.uc_id
  );

  const psiColor =
    isUngov
      ? "#b42318"
      : livePsi.status === "RETRAIN_TRIGGERED"
        ? "#b42318"
        : livePsi.status === "WATCH"
          ? "#b45309"
          : "#0b6b46";

  const psiBarPct = Math.min(100, (livePsi.psi / 0.4) * 100);

  return (
    <>
      {/* Section 1: Clean Top Controls */}
      <div className="card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.85rem" }}>
          <div>
            <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span className="live-dot" />
              Real-Time Model Glass-Box &amp; Drift Traceback
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Live data ({liveData.window.current_date}) via {liveData.via === "fastapi" ? "FastAPI Backend" : "Open-Meteo Direct"}. Trace <strong>Data → Model</strong> or reverse <strong>Model/Drift → Data Points</strong>.
            </p>
          </div>

          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${direction === "DATA_TO_MODEL" ? "active" : ""}`}
              onClick={() => setDirection("DATA_TO_MODEL")}
            >
              Data Point → Model
            </button>
            <button
              type="button"
              className={`filter-pill ${direction === "MODEL_TO_DATA" ? "active" : ""}`}
              onClick={() => setDirection("MODEL_TO_DATA")}
            >
              Model / Drift → Data Points
            </button>
          </div>
        </div>

        <div className="form-grid" style={{ marginTop: "0.9rem", alignItems: "end" }}>
          <div className="field">
            <label>Selected Live Station (24 Sindh UCs)</label>
            <select value={selected.uc_id} onChange={(e) => setSelectedUcId(e.target.value)}>
              {sortedStations.map((r) => (
                <option key={r.uc_id} value={r.uc_id}>
                  {r.uc_name} ({r.district}) — {r.alertLevel}{r.isDriftDriver ? " · Drift Driver" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Live Monsoon / Drift Simulator</span>
              <strong style={{ color: surgePct > 0 ? "#b45309" : "#0b6b46" }}>
                {surgePct === 0 ? "Real Live Now (0%)" : `+${surgePct}% Surge`}
              </strong>
            </label>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="range"
                min={0}
                max={250}
                step={10}
                value={surgePct}
                onChange={(e) => setSurgePct(Number(e.target.value))}
                style={{ flex: 1 }}
              />
              {surgePct > 0 && (
                <button type="button" className="btn btn-sm" onClick={() => setSurgePct(0)}>
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: 4-Card Real-Time Pipeline Visibility */}
      <div className={`glassbox-grid ${direction === "MODEL_TO_DATA" ? "reverse-highlight" : ""}`}>
        {/* 1. Data Point */}
        <div className={`glassbox-card ${selected.isDriftDriver ? "hot" : ""}`}>
          <div className="gb-step">1. Live Data Point</div>
          <div className="gb-title">{selected.uc_name}</div>
          <div className="gb-rows">
            <div><span>Rain (24h / 5d)</span><strong>{selected.simRainNow} / {selected.simRain5d} mm</strong></div>
            <div><span>River Flow (Now / Peak)</span><strong>{selected.simCurQ} / {selected.simPeakQ} m³/s</strong></div>
            <div><span>Soil Wetness</span><strong>{Math.round(selected.current_soil_moisture * 100)}%</strong></div>
            <div><span>Danger Threshold (τ)</span><strong>{selected.flood_threshold_m3s} m³/s</strong></div>
            <div><span>Firewall Check</span><strong style={{ color: isUngov ? "#b42318" : "#0b6b46" }}>{isUngov ? "OFF (Unchecked)" : "Valid ✓"}</strong></div>
          </div>
          <div className="gb-foot mono">Dataset v1.0.0 · {DATASET_SHA}…</div>
        </div>

        {/* 2. Live Drift Monitor */}
        <div className={`glassbox-card ${livePsi.status === "RETRAIN_TRIGGERED" || isUngov ? "hot" : ""}`}>
          <div className="gb-step">2. Live Drift (PSI)</div>
          <div className="gb-title" style={{ color: psiColor }}>
            {isUngov ? "Monitor OFF" : `PSI = ${livePsi.psi}`}
          </div>
          {!isUngov && (
            <>
              <div className="hbar-track" style={{ height: "9px", margin: "0.45rem 0 0.35rem" }}>
                <div
                  className={livePsi.status === "RETRAIN_TRIGGERED" ? "hbar-fill-red" : "hbar-fill-green"}
                  style={{ width: `${Math.max(4, psiBarPct)}%`, height: "100%" }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#64748b", marginBottom: "0.5rem" }}>
                <span>0.0</span>
                <span>0.20 Retrain Line</span>
                <span>0.40+</span>
              </div>
            </>
          )}
          <div className="gb-rows">
            <div>
              <span>Status</span>
              <span className={`badge ${isUngov || livePsi.status === "RETRAIN_TRIGGERED" ? "badge-red" : livePsi.status === "WATCH" ? "badge-amber" : "badge-green"}`}>
                {isUngov ? "Silent Drift Risk" : livePsi.status}
              </span>
            </div>
            <div><span>Hot Stations</span><strong>{simulatedRows.filter((r) => r.isDriftDriver).length} / 24</strong></div>
            <div><span>Retrain Rule</span><strong>{livePsi.psi >= 0.2 ? "Triggered ⚠" : "Normal"}</strong></div>
          </div>
          <div className="gb-foot">
            {isUngov
              ? "No alerts when monsoon shifts"
              : "Drag surge slider to test live drift"}
          </div>
        </div>

        {/* 3. Inside the Model */}
        <div className="glassbox-card">
          <div className="gb-step">3. Inside Model (Glass-Box)</div>
          <div className="gb-title">S = {(selected.priorityScore * 100).toFixed(1)} / 100</div>
          <div className="gb-rows">
            <div><span>Flow Ratio (Q / τ)</span><strong>{selected.simRatio.toFixed(2)}× (Trigger {selected.threshold}τ)</strong></div>
            <div>
              <span>90% Uncertainty Band</span>
              <strong style={{ color: isUngov ? "#b42318" : "#1d4ed8" }}>
                {isUngov ? "Hidden" : `${selected.bandLo}–${selected.bandHi} m³/s`}
              </strong>
            </div>
          </div>
          <div style={{ marginTop: "0.5rem", display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.73rem" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Hazard (40%)</span><strong>{(selected.simHazard * 100).toFixed(0)}%</strong>
              </div>
              <div className="hbar-track"><div className="hbar-fill-red" style={{ width: `${selected.simHazard * 100}%` }} /></div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Exposure (25%)</span><strong>{(selected.exposure_index * 100).toFixed(0)}%</strong>
              </div>
              <div className="hbar-track"><div className="hbar-fill-green" style={{ width: `${selected.exposure_index * 100}%`, background: "#2563eb" }} /></div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Vulnerability (35%)</span><strong>{(selected.vulnerability_index * 100).toFixed(0)}%</strong>
              </div>
              <div className="hbar-track"><div className="hbar-fill-green" style={{ width: `${selected.vulnerability_index * 100}%` }} /></div>
            </div>
          </div>
          <div className="gb-foot mono">LSTM {LSTM_SHA} · SAR {SAR_SHA} · LP {LP_SHA}</div>
        </div>

        {/* 4. Output & Linked Logs */}
        <div className="glassbox-card">
          <div className="gb-step">4. Output &amp; Trace Logs</div>
          <div className="gb-title">
            <span className={`badge ${selected.alertLevel.includes("3") ? "badge-red" : selected.alertLevel.includes("2") ? "badge-amber" : "badge-green"}`} style={{ fontSize: "0.82rem" }}>
              {selected.alertLevel}
            </span>
          </div>
          <div className="gb-rows" style={{ marginTop: "0.45rem" }}>
            <div><span>Fair LP Kits</span><strong style={{ color: "#0b6b46" }}>{selected.fairPacks.toLocaleString()}</strong></div>
            <div><span>City-Biased Kits</span><strong style={{ color: "#b42318" }}>{selected.basePacks.toLocaleString()}</strong></div>
            <div><span>Linked Audit Logs</span><strong>{linkedLogs.length} entries</strong></div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.75rem" }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onJumpToAudit(selected.uc_id)}>
              Open Linked Audit Logs →
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onJumpToSignOff(selected.uc_id)}>
              Approve / Override →
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: Bidirectional Inspector Table */}
      <div className="card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.02rem", color: "#0f293d" }}>
              {direction === "MODEL_TO_DATA"
                ? "Reverse Traceback: Which Data Points Drive Model & Drift?"
                : "Forward Trace: Click Any Station to Watch It Flow Through the Model"}
            </h3>
            <p style={{ margin: "0.15rem 0 0", fontSize: "0.78rem", color: "#64748b" }}>
              {direction === "MODEL_TO_DATA"
                ? "Sorted by highest drift/hazard contribution so you immediately see what triggered the model."
                : "Live telemetry rows linked to model math, conformal bounds, and audit logs."}
            </p>
          </div>

          <div className="filter-pills">
            <button type="button" className={`filter-pill ${tableView === "STATIONS" ? "active" : ""}`} onClick={() => setTableView("STATIONS")}>
              All 24 Stations
            </button>
            <button type="button" className={`filter-pill ${tableView === "DAILY" ? "active" : ""}`} onClick={() => setTableView("DAILY")}>
              {selected.uc_name.split(" ")[0]} 20 Daily Rows
            </button>
            <button type="button" className={`filter-pill ${tableView === "LOGS" ? "active" : ""}`} onClick={() => setTableView("LOGS")}>
              Linked Logs ({linkedLogs.length})
            </button>
          </div>
        </div>

        {tableView === "STATIONS" && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Station</th>
                  <th>5d Rain</th>
                  <th>Peak Flow / τ</th>
                  <th>Priority S</th>
                  <th>Alert</th>
                  <th>Drift Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedStations.map((r) => {
                  const isSel = r.uc_id === selected.uc_id;
                  return (
                    <tr
                      key={r.uc_id}
                      className={isSel ? "trace-row-selected" : r.isDriftDriver ? "drift-row-hot" : undefined}
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedUcId(r.uc_id)}
                    >
                      <td>
                        <strong>{r.uc_name}</strong>
                        <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{r.district} · Q{r.wealth_quintile} · {r.gauge_density}</div>
                      </td>
                      <td className="mono">{r.simRain5d} mm</td>
                      <td className="mono">{r.simPeakQ} / {r.flood_threshold_m3s} ({r.simRatio.toFixed(2)}×)</td>
                      <td className="mono"><strong>{(r.priorityScore * 100).toFixed(1)}</strong></td>
                      <td>
                        <span className={`badge ${r.alertLevel.includes("3") ? "badge-red" : r.alertLevel.includes("2") ? "badge-amber" : "badge-green"}`}>
                          {r.alertLevel}
                        </span>
                      </td>
                      <td>
                        {r.isDriftDriver ? (
                          <span className="badge badge-red">Drift Driver</span>
                        ) : (
                          <span className="badge badge-green">Normal</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tableView === "DAILY" && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Rain (mm)</th>
                  <th>Soil Wetness</th>
                  <th>Observed / Flow</th>
                  <th>Forecast (90% Band)</th>
                  <th>Threshold Check</th>
                </tr>
              </thead>
              <tbody>
                {dailySeries.map((pt) => {
                  const simPtRain = Number(((pt.precipitation_mm ?? 0) * mult + (surgePct > 0 ? surgePct * 0.08 : 0)).toFixed(1));
                  const simPtFlow = Number((pt.pred_m3s * (1 + surgePct / 160)).toFixed(1));
                  const hit = simPtFlow / Math.max(1, pt.threshold_m3s) >= selected.threshold;
                  return (
                    <tr key={pt.date} className={hit ? "drift-row-hot" : undefined}>
                      <td className="mono"><strong>{pt.date}</strong></td>
                      <td className="mono">{simPtRain} mm</td>
                      <td className="mono">{Math.round((pt.soil_moisture ?? 0) * 100)}%</td>
                      <td className="mono">{pt.true_m3s.toFixed(1)} m³/s</td>
                      <td className="mono">
                        {simPtFlow} m³/s{" "}
                        {!isUngov && <span style={{ color: "#64748b" }}>({Math.round(pt.lo90_m3s)}–{Math.round(pt.hi90_m3s)})</span>}
                      </td>
                      <td>
                        <span className={`badge ${hit ? "badge-red" : "badge-green"}`}>
                          {hit ? `Exceeds ${selected.threshold}τ` : "Within Limit"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tableView === "LOGS" && (
          linkedLogs.length === 0 ? (
            <div className="info-callout">
              No signed audit log entries for <strong>{selected.uc_id}</strong> yet. Click <strong>Approve / Override →</strong> to create a traced SHA-256 entry.
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Event</th>
                    <th>Actor</th>
                    <th>Details</th>
                    <th>Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {linkedLogs.map((e) => (
                    <tr key={e.seq}>
                      <td className="mono">#{e.seq}</td>
                      <td><span className="badge badge-blue">{e.event_type}</span></td>
                      <td className="mono">{e.actor_id}</td>
                      <td style={{ fontSize: "0.78rem" }}>{e.payload?.justification || e.payload?.description || e.payload?.decision_id || "—"}</td>
                      <td className="mono">{String(e.entry_hash).slice(0, 14)}…</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </>
  );
};
