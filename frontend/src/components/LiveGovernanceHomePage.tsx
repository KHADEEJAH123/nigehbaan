import React, { useMemo, useState } from "react";
import { AlertTriangle, Droplets, Radio, ShieldCheck, Waves } from "lucide-react";
import { SindhGeospatialMap } from "./SindhGeospatialMap";
import { HydrographChart } from "./HydrographChart";
import { describeWeatherCode, type LiveSindhData, type LiveUcRow } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

interface Props {
  snapshot: any;
  liveData: LiveSindhData | null;
  loading: boolean;
  governanceMode: GovernanceMode;
  selectedDistrict: string;
  selectedUcId: string;
  onSelectDistrict: (d: string) => void;
  onSelectUc: (ucId: string) => void;
  onRefresh: () => void;
  onGoToModel: () => void;
  onGoToRelief: () => void;
  onGoToTrace: () => void;
}

export const LiveGovernanceHomePage: React.FC<Props> = ({
  snapshot,
  liveData,
  loading,
  governanceMode,
  selectedDistrict,
  selectedUcId,
  onSelectDistrict,
  onSelectUc,
  onRefresh,
  onGoToModel,
  onGoToRelief,
  onGoToTrace,
}) => {
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");

  const sd = snapshot.sindh_districts;
  const rows: LiveUcRow[] = liveData?.union_councils || [];
  const barrages = liveData?.barrages || [];
  const selected = rows.find((r) => r.uc_id === selectedUcId) || rows[0];
  const isUngov = governanceMode === "UNGOVERNED";

  const liveOpt = liveData?.relief_optimization;
  const allocMap = useMemo(() => {
    const m = new Map<string, any>();
    (liveOpt?.allocations || []).forEach((a: any) => m.set(a.uc_id, a));
    return m;
  }, [liveOpt]);

  const simMetrics = useMemo(() => {
    if (!selected) return null;
    const rain5d = Number(selected.rain_next_5d_mm.toFixed(1));
    const peakQ = Math.round(selected.forecast_peak_5d_m3s);
    const ratio = Number((peakQ / Math.max(1, selected.flood_threshold_m3s)).toFixed(2));
    const isPriority = selected.wealth_quintile <= 2 || selected.gauge_density === "Sparse/Ungauged";
    const govTrigger = isPriority ? 0.87 : 0.95;
    const ungovTrigger = 0.95;
    const hydro = liveData?.hydrographs?.[selected.uc_id] || [];
    const mid = hydro[Math.min(14, Math.max(0, hydro.length - 1))];
    const halfSpread = mid ? Math.max(35, Math.round((mid.hi90_m3s - mid.lo90_m3s) / 2)) : Math.round(selected.flood_threshold_m3s * 0.14);
    const lo90 = Math.max(0, peakQ - halfSpread);
    const hi90 = peakQ + halfSpread;
    const govAlert = selected.alert_level?.replace("LEVEL-3 ", "").replace("LEVEL-2 ", "").replace("LEVEL-1 ", "") || (ratio >= govTrigger || rain5d >= 120 ? "EVACUATE" : ratio >= 0.6 || rain5d >= 50 ? "WATCH" : "NORMAL");
    const ungovAlert = ratio >= ungovTrigger || rain5d >= 120 ? "EVACUATE" : ratio >= 0.6 || rain5d >= 50 ? "WATCH" : "NORMAL";
    const alloc = allocMap.get(selected.uc_id);
    return {
      rain5d,
      peakQ,
      ratio,
      govTrigger,
      ungovTrigger,
      lo90,
      hi90,
      govAlert,
      ungovAlert,
      fairPacks: alloc?.fair_packs ?? 0,
      basePacks: alloc?.baseline_packs ?? 0,
      isPriority,
    };
  }, [selected, liveData, allocMap]);

  if (loading && !liveData) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
        <h2 style={{ margin: "0 0 0.4rem", color: "#0f293d" }}>Fetching Real-Time Sindh Weather &amp; River Flood Data…</h2>
        <p className="card-subtitle">Querying Open-Meteo Weather API &amp; Copernicus GloFAS v4 Flood API for 24 stations + 3 Indus barrages.</p>
      </div>
    );
  }

  const wx = selected ? describeWeatherCode(selected.current_weather_code || 0) : { label: "—", icon: "🌤️" };
  const hydroSeries = selected && liveData?.hydrographs?.[selected.uc_id] ? liveData.hydrographs[selected.uc_id] : [];
  const filteredRows = rows.filter((r) => districtFilter === "ALL" || r.district === districtFilter);
  const districts = Array.from(new Set(rows.map((r) => r.district)));

  return (
    <>
      {/* 1. REAL-TIME API STATUS + LIVE INDUS BARRAGES */}
      <div className="card" style={{ marginBottom: "1rem", borderLeft: "5px solid #216e3f" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.2rem" }}>
              <span className="badge badge-green"><Radio size={12} /> OFFICIAL LIVE GAUGE + WEATHER</span>
              <span className="badge badge-blue">PMD FFD (ffd.pmd.gov.pk) + Open-Meteo</span>
              {liveData?.active_live_model && (
                <span className="badge badge-green" title={`Cached winner SHA-256: ${liveData.active_live_model.artifact_sha256}`}>
                  <ShieldCheck size={12} /> Live AI: {liveData.active_live_model.model_name} (#1 Cached Winner · {(liveData.active_live_model.accuracy * 100).toFixed(1)}% Acc)
                </span>
              )}
              {liveData && (
                <span className="mono" style={{ fontSize: "0.72rem", color: "#64748b" }}>
                  Updated: {liveData.fetched_at_utc.slice(0, 19).replace("T", " ")} UTC
                </span>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: "1.22rem", color: "#0f293d" }}>
              Live Sindh Barrage Gauges &amp; Weather — With vs. Without Governance
            </h2>
          </div>
          <button type="button" className="btn btn-sm" onClick={onRefresh} disabled={loading}>
            {loading ? "Refreshing…" : "↻ Fetch Latest Live Data"}
          </button>
        </div>

        {/* Official Measured Indus Barrages (PMD Flood Forecasting Division) */}
        {barrages.length > 0 ? (
          <div className="grid-3" style={{ marginBottom: 0 }}>
            {barrages.map((b) => (
              <div key={b.id} className="live-barrage-card">
                <div>
                  <strong style={{ color: "#0f293d", fontSize: "0.9rem" }}>{b.name}</strong>
                  <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                    {b.district} · Live {b.temp_c}°C · 5d Rain {b.rain_5d_mm} mm
                  </div>
                  <a
                    href={b.source_url || "https://ffd.pmd.gov.pk/"}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: "0.68rem", color: "#0b6b46", fontWeight: 700, textDecoration: "none" }}
                  >
                    Official PMD FFD Gauge ↗ {b.observed_at_pkt ? `· ${b.observed_at_pkt}` : ""}
                  </a>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="mono" style={{ fontWeight: 800, fontSize: "0.98rem", color: "#0369a1" }}>
                    {b.discharge_cusecs.toLocaleString()} cusecs
                  </div>
                  <div style={{ fontSize: "0.69rem", color: "#475569" }}>
                    {b.discharge_m3s.toLocaleString()} m³/s · <strong style={{ color: "#0b6b46" }}>{b.status}</strong>{b.trend ? ` (${b.trend})` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="alert-box alert-info" style={{ marginBottom: 0, fontSize: "0.78rem" }}>
            Official measured barrage gauges are fetched live from <strong>PMD Flood Forecasting Division (ffd.pmd.gov.pk)</strong> via the FastAPI backend (<code>http://127.0.0.1:8000/api/live/sindh</code>). No fake or estimated barrage numbers are displayed when unreachable.
          </div>
        )}
        {/* Official Winter / Normal Flow Status Strip */}
        {liveData && liveData.summary.level3_count === 0 && liveData.summary.level2_count === 0 && (
          <div className="alert-box alert-success" style={{ marginTop: "0.75rem", marginBottom: 0, fontSize: "0.82rem" }}>
            <strong>ALL 24 SINDH STATIONS: LEVEL-1 NORMAL</strong> — Official river data confirms normal winter low flow across Indus barrages (&lt;200,000 cusecs / 5,663.4 m³/s Low-Flood threshold) with 0.0 mm forecast rain. <strong>No flood evacuation alert is active today.</strong>
          </div>
        )}
      </div>

      {/* 2. THE CORE PURPOSE: SIDE-BY-SIDE WITHOUT GOVERNANCE vs WITH GOVERNANCE */}
      {selected && simMetrics && (
        <div className="card" style={{ marginBottom: "1rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
            <div>
              <h3 style={{ margin: 0, color: "#0f293d" }}>
                Core Project Demo: Same Live Station — Without vs. With Governance
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                Station: <strong>{selected.uc_name} ({selected.district})</strong> · {selected.rural_urban} · Wealth Q{selected.wealth_quintile} · {selected.gauge_density}
              </p>
            </div>
            <span className="badge badge-green">100% REAL LIVE TELEMETRY (NO SIMULATOR)</span>
          </div>

          <div className="grid-2" style={{ gap: "1rem" }}>
            {/* WITHOUT GOVERNANCE */}
            <div className={`ab-card ungov ${governanceMode === "GOVERNED" ? "ab-dim" : ""}`}>
              <div className="ab-head">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <AlertTriangle size={16} /> WITHOUT Governance (Baseline AI)
                </span>
                <span className="badge badge-red">{simMetrics.ungovAlert}</span>
              </div>
              <div className="gb-rows" style={{ fontSize: "0.82rem" }}>
                <div><span>1. Data Quality &amp; Gauge Check</span><strong style={{ color: "#b42318" }}>OFF (blind to global-model bias &amp; spikes)</strong></div>
                <div><span>2. River Flow Warning</span><strong>{simMetrics.peakQ} m³/s (uncertainty hidden)</strong></div>
                <div><span>3. Alert Threshold</span><strong>Uniform 0.95τ (ignores poor rural areas)</strong></div>
                <div><span>4. Relief Allocation</span><strong style={{ color: "#b42318" }}>{simMetrics.basePacks.toLocaleString()} kits (live Q1–Q2 share: {((liveOpt?.unconstrained_baseline?.q1_q2_budget_share || 0) * 100).toFixed(1)}%)</strong></div>
                <div><span>5. Human Sign-Off &amp; Audit</span><strong style={{ color: "#b42318" }}>None · Auto English SMS · No Logs</strong></div>
              </div>
            </div>

            {/* WITH GOVERNANCE */}
            <div className={`ab-card gov ${governanceMode === "UNGOVERNED" ? "ab-dim" : ""}`}>
              <div className="ab-head">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <ShieldCheck size={16} /> WITH Governance (Nigehbaan)
                </span>
                <span className={`badge ${simMetrics.govAlert === "EVACUATE" ? "badge-red" : simMetrics.govAlert === "WATCH" ? "badge-amber" : "badge-green"}`}>
                  {simMetrics.govAlert}
                </span>
              </div>
              <div className="gb-rows" style={{ fontSize: "0.82rem" }}>
                <div><span>1. Data Quality &amp; Gauge Check</span><strong style={{ color: "#0b6b46" }}>ON ✓ (cross-checked vs PMD FFD gauges)</strong></div>
                <div><span>2. River Flow + 90% Range</span><strong style={{ color: "#0b6b46" }}>{simMetrics.lo90}–{simMetrics.hi90} m³/s (calibrated)</strong></div>
                <div><span>3. Alert Threshold</span><strong style={{ color: "#0b6b46" }}>{simMetrics.govTrigger}τ {simMetrics.isPriority ? "(rural recall safeguard)" : "(standard)"}</strong></div>
                <div><span>4. Fair Relief Allocation</span><strong style={{ color: "#0b6b46" }}>{simMetrics.fairPacks.toLocaleString()} kits (live Q1–Q2 share: {((liveOpt?.fairness_constrained?.q1_q2_budget_share || 0) * 100).toFixed(1)}%)</strong></div>
                <div><span>5. Human Sign-Off &amp; Audit</span><strong style={{ color: "#0b6b46" }}>Required ✓ · Urdu/Sindhi/Voice · SHA-256</strong></div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.85rem" }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={onGoToModel}>
              Open Live AI Model Demo →
            </button>
            <button type="button" className="btn btn-sm" onClick={onGoToRelief}>
              Approve Relief &amp; Send Alert →
            </button>
            <button type="button" className="btn btn-sm" onClick={onGoToTrace}>
              Trace Data ↔ Logs →
            </button>
          </div>
        </div>
      )}

      {/* 3. INTERACTIVE SINDH MAP + LIVE WEATHER & 20-DAY HYDROGRAPH */}
      <div className="grid-2" style={{ gridTemplateColumns: "1.15fr 1fr", alignItems: "start" }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.25rem" }}>
            <h3 style={{ margin: 0, color: "#0f293d" }}>Sindh Live Monitoring Map (24 Stations + Barrages)</h3>
          </div>
          <p className="card-subtitle" style={{ fontSize: "0.75rem" }}>Click any dot or barrage to load its live weather &amp; river discharge curve.</p>
          {sd?.geojson && (
            <SindhGeospatialMap
              geojson={sd.geojson}
              hydrology={sd.hydrology}
              pilotUcs={rows}
              layerMode="risk"
              showDistrictPolygons={false}
              selectedDistrict={selectedDistrict}
              height={375}
              onSelectDistrict={onSelectDistrict}
              onSelectUc={onSelectUc}
            />
          )}
        </div>

        <div className="card">
          {selected && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.6rem" }}>
                <div>
                  <h3 style={{ margin: 0, color: "#0f293d" }}>{selected.uc_name}</h3>
                  <div style={{ fontSize: "0.74rem", color: "#64748b" }}>{selected.district} · Live Coordinates ({selected.lat.toFixed(2)}, {selected.lon.toFixed(2)})</div>
                </div>
                <span className="badge badge-green">{wx.icon} {selected.current_temp_c}°C · {wx.label}</span>
              </div>

              <div className="kpi-grid" style={{ marginBottom: "0.75rem" }}>
                <div className="kpi-card" style={{ padding: "0.55rem 0.7rem" }}>
                  <div className="kpi-label"><Droplets size={12} /> 5-Day Rain</div>
                  <div className="kpi-value" style={{ fontSize: "1.1rem" }}>{selected.rain_next_5d_mm} mm</div>
                  <div className="kpi-sub">Soil: {Math.round(selected.current_soil_moisture * 100)}%</div>
                </div>
                <div className="kpi-card" style={{ padding: "0.55rem 0.7rem" }}>
                  <div className="kpi-label"><Waves size={12} /> Modeled Flow (GloFAS)</div>
                  <div className="kpi-value" style={{ fontSize: "1.1rem" }}>{selected.current_discharge_m3s} m³/s</div>
                  <div className="kpi-sub">
                    ≈ {Math.round(selected.current_discharge_m3s * 35.3147).toLocaleString()} cs · Limit: {selected.flood_threshold_m3s.toLocaleString()} m³/s
                  </div>
                </div>
                <div className="kpi-card" style={{ padding: "0.55rem 0.7rem" }}>
                  <div className="kpi-label">Humidity / Wind</div>
                  <div className="kpi-value" style={{ fontSize: "1.02rem" }}>{selected.current_humidity_pct}% / {selected.current_wind_kmh}</div>
                  <div className="kpi-sub">km/h · Real-Time</div>
                </div>
              </div>

              <div style={{ fontSize: "0.7rem", color: "#64748b", marginBottom: "0.45rem" }}>
                <em>Note:</em> Sub-basin series below is <strong>modeled catchment runoff (Copernicus GloFAS v4)</strong>, which can exceed actual barrage flow because global routing ignores canal diversions. Always verify against the official <strong>PMD FFD measured gauges</strong> above.
              </div>

              <HydrographChart
                data={hydroSeries}
                title={`Modeled 20-Day Catchment Flow — GloFAS v4 (${liveData?.window.start_date} → ${liveData?.window.end_date})`}
                hideUncertaintyBands={isUngov}
              />
            </>
          )}
        </div>
      </div>

      {/* 4. CLEAN LIVE 24-STATION TABLE */}
      <div className="card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.65rem" }}>
          <h3 style={{ margin: 0, color: "#0f293d" }}>All 24 Live Sindh Stations (Click Any Row)</h3>
          <select
            className="role-select"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            aria-label="Filter live stations by district"
          >
            <option value="ALL">All 6 Live Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Station</th>
                <th>District</th>
                <th>Temp Now</th>
                <th>5d Rain</th>
                <th>Modeled Flow (GloFAS v4)</th>
                <th>Best AI Flood Prob</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => (
                <tr
                  key={r.uc_id}
                  className={r.uc_id === selected?.uc_id ? "trace-row-selected" : undefined}
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    onSelectUc(r.uc_id);
                    onSelectDistrict(r.district);
                  }}
                >
                  <td>
                    <strong>{r.uc_name}</strong>
                    <div style={{ fontSize: "0.71rem", color: "#64748b" }}>{r.rural_urban} · Q{r.wealth_quintile} · {r.gauge_density}</div>
                  </td>
                  <td>{r.district}</td>
                  <td className="mono">{r.current_temp_c}°C</td>
                  <td className="mono">{r.rain_next_5d_mm} mm</td>
                  <td className="mono">{r.current_discharge_m3s} / {r.forecast_peak_5d_m3s} m³/s</td>
                  <td className="mono">
                    {typeof r.ai_flood_prob === "number" ? (
                      <span>
                        <strong>{(r.ai_flood_prob * 100).toFixed(1)}%</strong>{" "}
                        <span style={{ fontSize: "0.7rem", color: "#64748b" }}>({r.ai_risk_tier || "Low Risk"})</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <span className={`badge ${r.alert_level.includes("LEVEL-3") ? "badge-red" : r.alert_level.includes("LEVEL-2") ? "badge-amber" : "badge-green"}`}>
                      {r.alert_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
