import React, { useMemo, useState } from "react";
import { HydrographChart, type HydroPoint } from "./HydrographChart";
import type { LiveSindhData, LiveUcRow } from "../data/liveClient";

interface Props {
  liveData: LiveSindhData | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onJumpToSignOff: (ucId: string) => void;
}

type QuickFilter = "ALL" | "ALERTS" | "ACTIVE_FLOW" | "VULNERABLE";
type ChartMode = "RIVER" | "RAIN_SOIL";

const RainSoilChart: React.FC<{ data: readonly HydroPoint[]; title: string }> = ({ data, title }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) return null;

  const W = 680;
  const H = 245;
  const padL = 50;
  const padR = 46;
  const padT = 22;
  const padB = 34;

  const maxRain = Math.max(25, ...data.map((d) => d.precipitation_mm ?? 0));
  const colW = (W - padL - padR) / Math.max(1, data.length);
  const sx = (idx: number) => padL + idx * colW + colW / 2;
  const syRain = (mm: number) => H - padB - (mm / maxRain) * (H - padT - padB);
  const sySoil = (sm: number) => H - padB - Math.min(1, Math.max(0, sm)) * (H - padT - padB);

  const soilPath = data
    .map((d, i) => `${i === 0 ? "M" : "L"}${sx(i).toFixed(1)},${sySoil(d.soil_moisture ?? 0).toFixed(1)}`)
    .join(" ");

  const active = hoverIdx !== null ? data[hoverIdx] : null;
  const xStep = Math.max(1, Math.floor(data.length / 6));

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem" }}>
        <div style={{ fontWeight: 600, fontSize: "0.86rem", color: "#192129" }}>{title}</div>
        {active ? (
          <div className="mono" style={{ fontSize: "0.75rem", background: "#f9f8f5", border: "1px solid #d8d5cc", borderRadius: "3px", padding: "0.18rem 0.5rem", color: "#192129" }}>
            {active.date} · Rain {(active.precipitation_mm ?? 0).toFixed(1)} mm · Soil {Math.round((active.soil_moisture ?? 0) * 100)}%
          </div>
        ) : (
          <div style={{ fontSize: "0.74rem", color: "#525d68" }}>Hover chart for daily values</div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = H - padB - f * (H - padT - padB);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e7e5de" strokeDasharray="3,3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#1d4f91">
                {Math.round(maxRain * f)}mm
              </text>
              <text x={W - padR + 6} y={y + 4} textAnchor="start" fontSize="10" fill="#135e3d">
                {Math.round(f * 100)}%
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const mm = d.precipitation_mm ?? 0;
          const y = syRain(mm);
          const barH = Math.max(2, H - padB - y);
          const isHover = hoverIdx === idx;
          return (
            <g key={d.day_idx} onMouseEnter={() => setHoverIdx(idx)}>
              <rect
                x={sx(idx) - colW * 0.32}
                y={y}
                width={colW * 0.64}
                height={barH}
                rx={2}
                fill={isHover ? "#1d4f91" : "#6495c9"}
                fillOpacity={0.85}
              />
              <rect x={sx(idx) - colW / 2} y={padT} width={colW} height={H - padT - padB} fill="transparent" />
            </g>
          );
        })}

        <path d={soilPath} fill="none" stroke="#135e3d" strokeWidth="2.1" />

        {data
          .filter((_, idx) => idx % xStep === 0 || idx === data.length - 1)
          .map((d, idx, arr) => {
            const origIdx = data.indexOf(d);
            return (
              <text key={d.day_idx + "-" + idx + "-" + arr.length} x={sx(origIdx)} y={H - 10} textAnchor="middle" fontSize="10" fill="#525d68">
                {d.date.slice(5)}
              </text>
            );
          })}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.75rem", color: "#525d68", marginTop: "0.35rem" }}>
        <span><strong style={{ color: "#1d4f91" }}>■</strong> Daily Rainfall (mm)</span>
        <span><strong style={{ color: "#135e3d" }}>━━</strong> Soil Wetness (%)</span>
      </div>
    </div>
  );
};

export const LiveMonitorPanel: React.FC<Props> = ({
  liveData,
  loading,
  error,
  onRefresh,
  onJumpToSignOff,
}) => {
  const [selectedUcId, setSelectedUcId] = useState<string>("UC-SUK-02");
  const [search, setSearch] = useState<string>("");
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("ALL");
  const [chartMode, setChartMode] = useState<ChartMode>("RIVER");

  const filteredUcs = useMemo(() => {
    if (!liveData) return [];
    const q = search.trim().toLowerCase();
    return liveData.union_councils.filter((u: LiveUcRow) => {
      if (districtFilter !== "ALL" && u.district !== districtFilter) return false;
      if (quickFilter === "ALERTS" && u.alert_level === "LEVEL-1 NORMAL") return false;
      if (quickFilter === "ACTIVE_FLOW" && u.current_discharge_m3s <= 0 && u.forecast_peak_5d_m3s <= 0) return false;
      if (quickFilter === "VULNERABLE" && u.wealth_quintile > 2) return false;
      if (q && !u.uc_name.toLowerCase().includes(q) && !u.district.toLowerCase().includes(q) && !u.uc_id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [liveData, search, districtFilter, quickFilter]);

  const districtCards = useMemo(() => {
    if (!liveData) return [];
    const map = new Map<string, { district: string; ucs: LiveUcRow[] }>();
    for (const u of liveData.union_councils) {
      const entry = map.get(u.district) || { district: u.district, ucs: [] };
      entry.ucs.push(u);
      map.set(u.district, entry);
    }
    return Array.from(map.values()).map(({ district, ucs }) => {
      const maxFlow = Math.max(...ucs.map((u) => u.current_discharge_m3s));
      const maxRain = Math.max(...ucs.map((u) => u.rain_next_5d_mm));
      const alerts = ucs.filter((u) => u.alert_level !== "LEVEL-1 NORMAL").length;
      const topUc = [...ucs].sort((a, b) => b.current_discharge_m3s - a.current_discharge_m3s)[0];
      const tmaxVals = ucs.map((u) => u.temp_max_c).filter((v): v is number => v != null);
      const tminVals = ucs.map((u) => u.temp_min_c).filter((v): v is number => v != null);
      const windVals = ucs.map((u) => u.wind_max_kmh).filter((v): v is number => v != null);
      return {
        district,
        count: ucs.length,
        maxFlow,
        maxRain,
        alerts,
        topUcId: topUc.uc_id,
        condition: topUc.weather_condition || "Fair / Dry",
        tmax: tmaxVals.length ? Math.max(...tmaxVals) : null,
        tmin: tminVals.length ? Math.min(...tminVals) : null,
        wind: windVals.length ? Math.max(...windVals) : null,
      };
    });
  }, [liveData]);

  if (loading && !liveData) {
    return (
      <div className="card">
        <h2>Sindh Weather &amp; Flood Operations Desk</h2>
        <p className="card-subtitle">
          Loading live weather, temperature, and river discharge observations for 24 Sindh Union Councils...
        </p>
      </div>
    );
  }

  if (error && !liveData) {
    return (
      <div className="card">
        <h2>Live Station Feed Unavailable</h2>
        <p style={{ color: "#a61b1b", fontWeight: 600 }}>{error}</p>
        <button className="btn btn-primary" onClick={onRefresh}>
          Retry Connection
        </button>
      </div>
    );
  }

  if (!liveData) return null;

  const districts = districtCards.map((d) => d.district);
  const selectedUc =
    liveData.union_councils.find((u) => u.uc_id === selectedUcId) || liveData.union_councils[0];
  const hydroSeries = liveData.hydrographs[selectedUc.uc_id] || [];

  return (
    <>
      <div className="card" style={{ marginBottom: "1rem", padding: "0.95rem 1.15rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
          <div style={{ maxWidth: "820px" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", color: "#525d68", marginBottom: "0.2rem" }}>
              Synoptic Situation &amp; Provincial Warning Status · {liveData.window.current_date}
            </div>
            <div style={{ fontSize: "0.92rem", color: "#192129", fontWeight: 500 }}>
              {liveData.synoptic_bulletin ||
                "Live Sindh weather & river discharge outlook across 6 districts and 24 union councils."}
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <span className="badge badge-green">
              {liveData.via === "fastapi" ? "Backend Feed" : "Direct Station Feed"}
            </span>
            <button className="btn btn-sm" onClick={onRefresh} disabled={loading}>
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      <div className="summary-strip">
        <div className="summary-cell">
          <div className="kpi-label">Observation Window</div>
          <div className="kpi-value" style={{ fontSize: "1.22rem" }}>{liveData.window.current_date}</div>
          <div className="kpi-sub">
            {liveData.window.start_date} to {liveData.window.end_date}
          </div>
        </div>

        <div className="summary-cell">
          <div className="kpi-label">Active Advisories</div>
          <div className="kpi-value" style={{ fontSize: "1.22rem", color: liveData.summary.level3_count > 0 ? "#a61b1b" : "#135e3d" }}>
            {liveData.summary.level3_count} Evacuate · {liveData.summary.level2_count} Watch
          </div>
          <div className="kpi-sub">{liveData.summary.level1_count} of {liveData.summary.uc_count} areas normal</div>
        </div>

        <div className="summary-cell">
          <div className="kpi-label">Peak Indus Discharge (5d)</div>
          <div className="kpi-value" style={{ fontSize: "1.22rem" }}>
            {liveData.summary.max_discharge_m3s.toLocaleString()} <span style={{ fontSize: "0.82rem", fontWeight: 500 }}>m³/s</span>
          </div>
          <div className="kpi-sub">Copernicus GloFAS v4 mainstem</div>
        </div>

        <div className="summary-cell">
          <div className="kpi-label">5-Day Max Rainfall</div>
          <div className="kpi-value" style={{ fontSize: "1.22rem" }}>
            {liveData.summary.max_rain_5d_mm.toFixed(1)} <span style={{ fontSize: "0.82rem", fontWeight: 500 }}>mm</span>
          </div>
          <div className="kpi-sub">Updated {new Date(liveData.fetched_at_utc).toLocaleTimeString()} UTC</div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.45rem" }}>
        <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#525d68" }}>
          Sindh 6-District Weather &amp; River Outlook (Click a district to filter)
        </span>
        {districtFilter !== "ALL" && (
          <button type="button" className="btn btn-sm" onClick={() => setDistrictFilter("ALL")}>
            Show All Districts
          </button>
        )}
      </div>

      <div className="district-strip">
        {districtCards.map((dc) => {
          const isSelected = districtFilter === dc.district;
          return (
            <button
              key={dc.district}
              type="button"
              className={`district-tile ${isSelected ? "selected" : ""}`}
              onClick={() => {
                setDistrictFilter(isSelected ? "ALL" : dc.district);
                setSelectedUcId(dc.topUcId);
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                <strong style={{ color: "#192129", fontSize: "0.9rem" }}>{dc.district}</strong>
                <span className={`badge ${dc.alerts > 0 ? "badge-amber" : "badge-green"}`}>
                  {dc.alerts > 0 ? `${dc.alerts} Watch` : "Normal"}
                </span>
              </div>
              <div style={{ fontSize: "0.79rem", color: "#192129", marginBottom: "0.18rem" }}>
                {dc.condition}
                {dc.tmax != null && dc.tmin != null && (
                  <span className="mono" style={{ marginLeft: "0.35rem", color: "#525d68" }}>
                    {dc.tmax}° / {dc.tmin}°C
                  </span>
                )}
              </div>
              <div className="mono" style={{ fontSize: "0.72rem", color: "#525d68" }}>
                Flow {dc.maxFlow.toFixed(0)} m³/s · 5d Rain {dc.maxRain.toFixed(1)} mm
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid-main-side">
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
            <div>
              <h2 style={{ margin: 0 }}>{selectedUc.uc_name} ({selectedUc.district})</h2>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                14-day observed history + 5-day hydrological forecast
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
              <div className="filter-tabs">
                <button
                  type="button"
                  className={`filter-tab ${chartMode === "RIVER" ? "active" : ""}`}
                  onClick={() => setChartMode("RIVER")}
                >
                  River Flow
                </button>
                <button
                  type="button"
                  className={`filter-tab ${chartMode === "RAIN_SOIL" ? "active" : ""}`}
                  onClick={() => setChartMode("RAIN_SOIL")}
                >
                  Rain &amp; Soil
                </button>
              </div>
              <select
                className="search-input"
                style={{ minWidth: "210px" }}
                value={selectedUc.uc_id}
                onChange={(e) => setSelectedUcId(e.target.value)}
                aria-label="Select Union Council"
              >
                {liveData.union_councils.map((u) => (
                  <option key={u.uc_id} value={u.uc_id}>
                    {u.district} — {u.uc_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {chartMode === "RIVER" ? (
            <HydrographChart
              data={hydroSeries}
              title={`River Discharge (${liveData.window.start_date} to ${liveData.window.end_date})`}
            />
          ) : (
            <RainSoilChart
              data={hydroSeries}
              title={`Daily Rainfall & Soil Wetness (${liveData.window.start_date} to ${liveData.window.end_date})`}
            />
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <h2>Station Briefing</h2>
          <p className="card-subtitle">
            {selectedUc.uc_id} · {selectedUc.rural_urban} · {selectedUc.gauge_density}
          </p>

          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Weather Today</span>
            <strong>{selectedUc.weather_condition || "Fair / Dry"}</strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Temp (Max / Min)</span>
            <strong className="mono">
              {selectedUc.temp_max_c != null ? `${selectedUc.temp_max_c}°C / ${selectedUc.temp_min_c}°C` : "—"}
            </strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Max Wind</span>
            <strong className="mono">{selectedUc.wind_max_kmh != null ? `${selectedUc.wind_max_kmh} km/h` : "—"}</strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Current River Flow</span>
            <strong className="mono">{selectedUc.current_discharge_m3s.toFixed(1)} m³/s</strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Danger Threshold</span>
            <strong className="mono">{selectedUc.flood_threshold_m3s} m³/s</strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>5-Day Forecast Rain</span>
            <strong className="mono">{selectedUc.rain_next_5d_mm.toFixed(1)} mm</strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Soil Moisture</span>
            <strong className="mono">{Math.round(selectedUc.current_soil_moisture * 100)}%</strong>
          </div>
          <div className="station-kv">
            <span style={{ color: "#525d68" }}>Outreach Mode</span>
            <strong>{selectedUc.offline_cascade_required ? "SMS + LHW + Mosque" : "SMS / IVR"}</strong>
          </div>

          <div style={{ marginTop: "0.9rem" }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%" }}
              onClick={() => onJumpToSignOff(selectedUc.uc_id)}
            >
              Open Officer Sign-Off for {selectedUc.uc_id}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Sindh Union Council Weather &amp; Hydrological Ledger (24 Stations)</h2>
        <p className="card-subtitle">
          Select any row to inspect its 20-day chart above, or open Officer Sign-Off directly.
        </p>

        <div className="toolbar-row">
          <div className="filter-tabs">
            <button className={`filter-tab ${quickFilter === "ALL" ? "active" : ""}`} onClick={() => setQuickFilter("ALL")}>
              All ({liveData.union_councils.length})
            </button>
            <button className={`filter-tab ${quickFilter === "ACTIVE_FLOW" ? "active" : ""}`} onClick={() => setQuickFilter("ACTIVE_FLOW")}>
              Active River Flow
            </button>
            <button className={`filter-tab ${quickFilter === "ALERTS" ? "active" : ""}`} onClick={() => setQuickFilter("ALERTS")}>
              Watch &amp; Evacuate
            </button>
            <button className={`filter-tab ${quickFilter === "VULNERABLE" ? "active" : ""}`} onClick={() => setQuickFilter("VULNERABLE")}>
              Vulnerable (Q1–Q2)
            </button>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <select
              className="search-input"
              style={{ minWidth: "150px" }}
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              aria-label="Filter by District"
            >
              <option value="ALL">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input
              type="search"
              className="search-input"
              placeholder="Filter by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Union Council</th>
                <th>District</th>
                <th>Weather / Temp</th>
                <th>Rain (Today / 5d)</th>
                <th>River Flow</th>
                <th>Status</th>
                <th>Outreach</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUcs.map((u) => (
                <tr
                  key={u.uc_id}
                  onClick={() => setSelectedUcId(u.uc_id)}
                  style={{
                    cursor: "pointer",
                    background: u.uc_id === selectedUc.uc_id ? "#f3f8f5" : undefined,
                  }}
                >
                  <td>
                    <strong>{u.uc_name}</strong>
                    <div className="mono" style={{ fontSize: "0.72rem", color: "#525d68" }}>
                      {u.uc_id} · {u.rural_urban} · Q{u.wealth_quintile}
                    </div>
                  </td>
                  <td>{u.district}</td>
                  <td>
                    <div>{u.weather_condition || "Fair / Dry"}</div>
                    {u.temp_max_c != null && (
                      <div className="mono" style={{ fontSize: "0.72rem", color: "#525d68" }}>
                        {u.temp_max_c}° / {u.temp_min_c}°C
                      </div>
                    )}
                  </td>
                  <td className="mono">{u.current_rain_mm.toFixed(1)} / {u.rain_next_5d_mm.toFixed(1)} mm</td>
                  <td className="mono"><strong>{u.current_discharge_m3s.toFixed(1)}</strong> m³/s</td>
                  <td>
                    <span
                      className={`badge ${
                        u.alert_level === "LEVEL-3 EVACUATE"
                          ? "badge-red"
                          : u.alert_level === "LEVEL-2 WATCH"
                            ? "badge-amber"
                            : "badge-green"
                      }`}
                    >
                      {u.alert_level}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.76rem", color: "#525d68" }}>
                    {u.offline_cascade_required ? "SMS + LHW + Mosque" : "SMS / Voice"}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className="btn btn-sm" onClick={() => onJumpToSignOff(u.uc_id)}>
                      Sign Alert
                    </button>
                  </td>
                </tr>
              ))}
              {filteredUcs.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", color: "#525d68", padding: "1.25rem" }}>
                    No stations match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
