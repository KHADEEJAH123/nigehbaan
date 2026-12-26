import React, { useMemo, useState } from "react";
import { HydrographChart } from "./HydrographChart";
import { describeWeatherCode, type LiveSindhData, type LiveUcRow } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

interface Props {
  liveData: LiveSindhData | null;
  loading: boolean;
  error: string | null;
  governanceMode: GovernanceMode;
  auditEntries: any[];
  selectedUcId: string;
  onSelectUc: (ucId: string) => void;
  onRefresh: () => void;
  onGoToRelief: (ucId: string) => void;
  onGoToTrace: (ucId: string) => void;
}

const DATASET_SHA = "77ad1cc3";
const LSTM_SHA = "9d6d848a";

function computePsi(rows: Array<{ rain: number; ratio: number }>): {
  psi: number;
  status: "STABLE" | "WATCH" | "DRIFT";
} {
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
  return {
    psi: rounded,
    status: rounded >= 0.2 ? "DRIFT" : rounded >= 0.1 ? "WATCH" : "STABLE",
  };
}

export const SimpleFloodModelTab: React.FC<Props> = ({
  liveData,
  loading,
  error,
  governanceMode,
  auditEntries,
  selectedUcId,
  onSelectUc,
  onRefresh,
  onGoToRelief,
  onGoToTrace,
}) => {
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");
  const [surgePct, setSurgePct] = useState<number>(0);
  const [sortByDrift, setSortByDrift] = useState<boolean>(false);

  const isUngov = governanceMode === "UNGOVERNED";
  const mult = 1 + surgePct / 100;

  const rows = useMemo(() => {
    if (!liveData) return [];
    const allocMap = new Map<string, any>(
      (liveData.relief_optimization?.allocations || []).map((a: any) => [a.uc_id, a])
    );

    return liveData.union_councils.map((u: LiveUcRow) => {
      const rain5d = Number((u.rain_next_5d_mm * mult + (surgePct > 0 ? surgePct * 0.42 : 0)).toFixed(1));
      const rainNow = Number((u.current_rain_mm * mult + (surgePct > 0 ? surgePct * 0.08 : 0)).toFixed(1));
      const peakQ = Number((u.forecast_peak_5d_m3s * (1 + surgePct / 160)).toFixed(0));
      const ratio = Number((peakQ / Math.max(1, u.flood_threshold_m3s)).toFixed(2));
      const priorityUc = u.wealth_quintile <= 2 || u.gauge_density === "Sparse/Ungauged";
      const trigger = isUngov ? 0.95 : priorityUc ? 0.87 : 0.95;
      const hazard = Number(Math.min(1, Math.max(u.hazard_index, ratio * 0.65 + (rain5d / 160) * 0.45)).toFixed(3));
      const score = Number((0.4 * hazard + 0.25 * u.exposure_index + 0.35 * u.vulnerability_index).toFixed(3));
      const alertLevel =
        ratio >= trigger || rain5d >= 120
          ? "EVACUATE"
          : ratio >= 0.6 || rain5d >= 50
            ? "WATCH"
            : "NORMAL";
      const driftScore = Number(((rain5d / 120) * 0.55 + Math.max(0, ratio - 0.5) * 0.45).toFixed(3));
      const hot = driftScore >= 0.55 || ratio >= trigger || rain5d >= 60;
      const alloc = allocMap.get(u.uc_id);
      const hydro = liveData.hydrographs[u.uc_id] || [];
      const ref = hydro[Math.min(14, Math.max(0, hydro.length - 1))];
      const spread = ref ? Math.max(25, (ref.hi90_m3s - ref.lo90_m3s) / 2) : u.flood_threshold_m3s * 0.14;
      const lo90 = Math.max(0, Math.round(peakQ - spread * (1 + surgePct / 280)));
      const hi90 = Math.round(peakQ + spread * (1 + surgePct / 280));
      return {
        ...u,
        rain5d,
        rainNow,
        peakQ,
        ratio,
        trigger,
        hazard,
        score,
        alertLevel,
        driftScore,
        hot,
        lo90,
        hi90,
        fairPacks: alloc?.fair_packs ?? 0,
        basePacks: alloc?.baseline_packs ?? 0,
      };
    });
  }, [liveData, mult, surgePct, isUngov]);

  const livePsi = useMemo(() => {
    if (!rows.length) return { psi: 0, status: "STABLE" as const };
    if (surgePct === 0 && liveData?.drift_vs_monsoon_baseline) {
      const psi = Number(liveData.drift_vs_monsoon_baseline.psi.toFixed(3));
      return {
        psi,
        status: (psi >= 0.2 ? "DRIFT" : psi >= 0.1 ? "WATCH" : "STABLE") as "STABLE" | "WATCH" | "DRIFT",
      };
    }
    return computePsi(rows.map((r) => ({ rain: r.rain5d, ratio: r.ratio })));
  }, [rows, surgePct, liveData]);

  if (loading && !liveData) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "2.5rem" }}>
        <h2 style={{ marginTop: 0 }}>Loading Live Sindh Weather &amp; River Data...</h2>
        <p className="card-subtitle">Fetching Open-Meteo &amp; GloFAS v4 telemetry for 24 Sindh union councils.</p>
      </div>
    );
  }

  if (error && !liveData) {
    return (
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Could Not Load Live Weather Data</h2>
        <p style={{ color: "#b42318", fontWeight: 600 }}>{error}</p>
        <button type="button" className="btn btn-primary" onClick={onRefresh}>Try Again</button>
      </div>
    );
  }

  if (!liveData || !rows.length) return null;

  const districts = Array.from(new Set(rows.map((r) => r.district)));
  const selected = rows.find((r) => r.uc_id === selectedUcId) || rows[0];
  const wx = describeWeatherCode(selected.current_weather_code ?? 0);
  const hydroSeries = liveData.hydrographs[selected.uc_id] || [];
  const linkedLogs = auditEntries.filter(
    (e) => e.payload?.uc_id === selected.uc_id || e.payload?.lineage?.dataset_point?.uc_id === selected.uc_id
  ).length;

  const tableRows = rows
    .filter((r) => districtFilter === "ALL" || r.district === districtFilter)
    .sort((a, b) => (sortByDrift ? b.driftScore - a.driftScore : a.uc_id.localeCompare(b.uc_id)));

  const alertBadge =
    selected.alertLevel === "EVACUATE" ? "badge-red" : selected.alertLevel === "WATCH" ? "badge-amber" : "badge-green";

  return (
    <>
      {/* Block 1: Simple Station Picker, Live Stats & Drift Slider */}
      <div className="card simple-hero-card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div style={{ flex: "1 1 320px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.4rem" }}>
              <span className="badge badge-green"><span className="live-dot" /> Live · {liveData.window.current_date}</span>
              <span className={`badge ${isUngov ? "badge-red" : "badge-blue"}`}>
                {governanceMode === "UNGOVERNED"
                  ? "Without Governance"
                  : governanceMode === "GOVERNED"
                    ? "With Governance"
                    : "Compare Mode"}
              </span>
            </div>
            <h2 style={{ margin: "0 0 0.35rem", fontSize: "1.35rem", color: "#0f293d" }}>
              {selected.uc_name} <span style={{ fontWeight: 500, color: "#64748b", fontSize: "1rem" }}>({selected.district})</span>
            </h2>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
              <select
                className="role-select"
                value={selected.uc_id}
                onChange={(e) => onSelectUc(e.target.value)}
                aria-label="Choose Sindh station"
                style={{ minWidth: "280px" }}
              >
                {rows.map((r) => (
                  <option key={r.uc_id} value={r.uc_id}>
                    {r.district} — {r.uc_name} ({r.alertLevel})
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-sm" onClick={onRefresh}>↻ Refresh</button>
            </div>
          </div>

          <div style={{ flex: "1 1 260px", maxWidth: "360px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0.7rem 0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "0.3rem" }}>
              <strong>Test Monsoon Surge / Drift</strong>
              <span style={{ color: surgePct > 0 ? "#b45309" : "#0b6b46", fontWeight: 700 }}>
                {surgePct === 0 ? "Real Live" : `+${surgePct}%`}
              </span>
            </div>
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
                <button type="button" className="btn btn-sm" onClick={() => setSurgePct(0)}>Reset</button>
              )}
            </div>
            <div style={{ fontSize: "0.71rem", color: "#64748b", marginTop: "0.2rem" }}>
              Slide right to test how live PSI drift &amp; warnings react.
            </div>
          </div>
        </div>

        <div className="kpi-grid" style={{ marginTop: "1rem", marginBottom: 0 }}>
          <div className="kpi-card">
            <div className="kpi-label">Weather Right Now</div>
            <div className="kpi-value">{wx.icon} {selected.current_temp_c ?? "--"}°C</div>
            <div className="kpi-sub">{wx.label} · Humidity {selected.current_humidity_pct ?? 0}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">5-Day Rainfall</div>
            <div className="kpi-value">{selected.rain5d} mm</div>
            <div className="kpi-sub">Soil wetness: {Math.round(selected.current_soil_moisture * 100)}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Peak River Flow vs Limit</div>
            <div className="kpi-value">{selected.peakQ} <span style={{ fontSize: "0.95rem", color: "#64748b" }}>/ {selected.flood_threshold_m3s}</span></div>
            <div className="kpi-sub">
              {isUngov ? "90% safety band hidden" : `90% range: ${selected.lo90}–${selected.hi90} m³/s`}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Early Warning Status</div>
            <div className="kpi-value" style={{ fontSize: "1.25rem" }}>
              <span className={`badge ${alertBadge}`} style={{ fontSize: "0.88rem", padding: "0.3rem 0.7rem" }}>
                {selected.alertLevel}
              </span>
            </div>
            <div className="kpi-sub">
              {isUngov ? "Uniform 0.95τ (poor rural unprotected)" : `Trigger: ${selected.trigger}τ (${selected.gauge_density})`}
            </div>
          </div>
        </div>
      </div>

      {/* Block 2: 4-Step Live Model & Drift Glass-Box + River Chart */}
      <div className="glassbox-grid">
        <div className={`glassbox-card ${selected.hot ? "hot" : ""}`}>
          <div className="gb-step">1. Live Data Input</div>
          <div className="gb-title">{selected.uc_id}</div>
          <div className="gb-rows">
            <div><span>Rain (Now / 5d)</span><strong>{selected.rainNow} / {selected.rain5d} mm</strong></div>
            <div><span>Firewall Bounds</span><strong style={{ color: isUngov ? "#b42318" : "#0b6b46" }}>{isUngov ? "OFF" : "Valid ✓"}</strong></div>
            <div><span>Zero PII</span><strong style={{ color: isUngov ? "#b42318" : "#0b6b46" }}>{isUngov ? "Unchecked" : "Enforced ✓"}</strong></div>
          </div>
          <div className="gb-foot mono">Dataset v1.0.0 · {DATASET_SHA}</div>
        </div>

        <div className={`glassbox-card ${livePsi.status === "DRIFT" || isUngov ? "hot" : ""}`}>
          <div className="gb-step">2. Live Drift (PSI)</div>
          <div className="gb-title" style={{ color: isUngov || livePsi.status === "DRIFT" ? "#b42318" : livePsi.status === "WATCH" ? "#b45309" : "#0b6b46" }}>
            {isUngov ? "Monitor OFF" : `PSI ${livePsi.psi}`}
          </div>
          {!isUngov && (
            <div className="hbar-track" style={{ height: "8px", marginBottom: "0.45rem" }}>
              <div
                className={livePsi.status === "DRIFT" ? "hbar-fill-red" : "hbar-fill-green"}
                style={{ width: `${Math.min(100, Math.max(4, (livePsi.psi / 0.4) * 100))}%` }}
              />
            </div>
          )}
          <div className="gb-rows">
            <div><span>Status</span><span className={`badge ${isUngov || livePsi.status === "DRIFT" ? "badge-red" : livePsi.status === "WATCH" ? "badge-amber" : "badge-green"}`}>{isUngov ? "Blind" : livePsi.status === "DRIFT" ? "RETRAIN" : livePsi.status}</span></div>
            <div><span>Retrain Limit</span><strong>0.20</strong></div>
          </div>
          <div className="gb-foot">Hot stations: {rows.filter((r) => r.hot).length} / 24</div>
        </div>

        <div className="glassbox-card">
          <div className="gb-step">3. Model Math</div>
          <div className="gb-title">Score {(selected.score * 100).toFixed(0)} / 100</div>
          <div className="gb-rows">
            <div><span>Hazard (40%)</span><strong>{(selected.hazard * 100).toFixed(0)}%</strong></div>
            <div><span>Exposure (25%)</span><strong>{(selected.exposure_index * 100).toFixed(0)}%</strong></div>
            <div><span>Vulnerability (35%)</span><strong>{(selected.vulnerability_index * 100).toFixed(0)}%</strong></div>
          </div>
          <div className="gb-foot mono">LSTM v1.0.0 · {LSTM_SHA}</div>
        </div>

        <div className="glassbox-card">
          <div className="gb-step">4. Action &amp; Traceback</div>
          <div className="gb-title" style={{ color: isUngov ? "#b42318" : "#0b6b46" }}>
            {(isUngov ? selected.basePacks : selected.fairPacks).toLocaleString()} kits
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "0.55rem" }}>
            {isUngov ? "City-biased baseline" : `Fair plan (vs ${selected.basePacks.toLocaleString()} biased)`} · {linkedLogs} logs
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", marginTop: "auto" }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onGoToRelief(selected.uc_id)}>
              Approve Relief &amp; Alert →
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onGoToTrace(selected.uc_id)}>
              Trace Data ↔ Logs →
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <HydrographChart
          data={hydroSeries}
          title={`${selected.uc_name} — 20-Day River Flow (${liveData.window.start_date} to ${liveData.window.end_date})`}
          hideUncertaintyBands={isUngov}
        />
      </div>

      {/* Block 3: Clean 24-Station Table */}
      <div className="card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
          <h3 style={{ margin: 0, fontSize: "1rem", color: "#0f293d" }}>All 24 Sindh Stations (Click Any Row)</h3>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <select
              className="role-select"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              aria-label="Filter by district"
            >
              <option value="ALL">All 6 Districts</option>
              {districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <button
              type="button"
              className={`filter-pill ${sortByDrift ? "active" : ""}`}
              onClick={() => setSortByDrift((v) => !v)}
            >
              {sortByDrift ? "✓ Highest Drift First" : "Sort by Highest Drift"}
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Station</th>
                <th>District</th>
                <th>5d Rain</th>
                <th>Peak Flow / Limit</th>
                <th>Alert</th>
                <th>Drift</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((r) => {
                const isSel = r.uc_id === selected.uc_id;
                return (
                  <tr
                    key={r.uc_id}
                    className={isSel ? "trace-row-selected" : r.hot ? "drift-row-hot" : undefined}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelectUc(r.uc_id)}
                  >
                    <td>
                      <strong>{r.uc_name}</strong>
                      <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{r.rural_urban} · Q{r.wealth_quintile} · {r.gauge_density}</div>
                    </td>
                    <td>{r.district}</td>
                    <td className="mono">{r.rain5d} mm</td>
                    <td className="mono">{r.peakQ} / {r.flood_threshold_m3s}</td>
                    <td>
                      <span className={`badge ${r.alertLevel === "EVACUATE" ? "badge-red" : r.alertLevel === "WATCH" ? "badge-amber" : "badge-green"}`}>
                        {r.alertLevel}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${r.hot ? "badge-red" : "badge-green"}`}>
                        {r.hot ? "Drift Driver" : "Normal"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
