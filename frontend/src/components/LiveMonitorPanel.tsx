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
  const H = 250;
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
        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0e2a3b" }}>{title}</div>
        {active ? (
          <div style={{ fontSize: "0.76rem", background: "#eff8ff", border: "1px solid #bfdbfe", borderRadius: "6px", padding: "0.2rem 0.55rem", color: "#102a43" }}>
            <strong>{active.date}</strong> · Rain: <strong>{(active.precipitation_mm ?? 0).toFixed(1)} mm</strong> · Soil Wetness:{" "}
            <strong>{Math.round((active.soil_moisture ?? 0) * 100)}%</strong>
          </div>
        ) : (
          <div style={{ fontSize: "0.74rem", color: "#52677a" }}>Hover over bars to inspect daily rain &amp; soil wetness</div>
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
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#175cd3">
                {Math.round(maxRain * f)}mm
              </text>
              <text x={W - padR + 6} y={y + 4} textAnchor="start" fontSize="10" fill="#146c43">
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
                rx={3}
                fill={isHover ? "#1d4ed8" : "#60a5fa"}
                fillOpacity={0.85}
              />
              <rect x={sx(idx) - colW / 2} y={padT} width={colW} height={H - padT - padB} fill="transparent" />
            </g>
          );
        })}

        <path d={soilPath} fill="none" stroke="#146c43" strokeWidth="2.2" />

        {data
          .filter((_, idx) => idx % xStep === 0 || idx === data.length - 1)
          .map((d, idx, arr) => {
            const origIdx = data.indexOf(d);
            return (
              <text key={d.day_idx + "-" + idx + "-" + arr.length} x={sx(origIdx)} y={H - 10} textAnchor="middle" fontSize="10" fill="#52677a">
                {d.date.slice(5)}
              </text>
            );
          })}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.75rem", color: "#52677a", marginTop: "0.35rem" }}>
        <span><strong style={{ color: "#3b82f6" }}>▮</strong> Daily Rainfall (mm)</span>
        <span><strong style={{ color: "#146c43" }}>━━</strong> Soil Wetness (%)</span>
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
      return { district, count: ucs.length, maxFlow, maxRain, alerts, topUcId: topUc.uc_id };
    });
  }, [liveData]);

  if (loading && !liveData) {
    return (
      <div className="card">
        <h2>Loading Live Sindh Weather &amp; River Data...</h2>
        <p className="card-subtitle">
          Fetching today&apos;s real rain, soil wetness, and river discharge for all 24 Sindh towns from Open-Meteo &amp; GloFAS.
        </p>
      </div>
    );
  }

  if (error && !liveData) {
    return (
      <div className="card">
        <h2>Live Telemetry Connection Issue</h2>
        <p style={{ color: "#b42318", fontWeight: 600 }}>{error}</p>
        <button className="btn btn-primary" onClick={onRefresh}>
          Retry Live Connection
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
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0, display: "flex", alignItems: "center" }}>
              <span className="live-dot" />
              Live Sindh Flood &amp; Rain Monitor
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 0, marginTop: "0.25rem" }}>
              Live data for <strong>{liveData.window.current_date}</strong> (14 past days + 5-day forecast) ·{" "}
              <span className="badge badge-green">
                {liveData.via === "fastapi" ? "Live Backend Feed" : "Live Direct Open-Meteo"}
              </span>
            </p>
          </div>
          <button className="btn btn-primary" onClick={onRefresh} disabled={loading}>
            {loading ? "Updating..." : "↻ Refresh Live Data"}
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Live Date</div>
          <div className="kpi-value" style={{ fontSize: "1.3rem" }}>{liveData.window.current_date}</div>
          <div className="kpi-sub">Updated {new Date(liveData.fetched_at_utc).toLocaleTimeString()} UTC</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Warnings</div>
          <div className="kpi-value" style={{ color: liveData.summary.level3_count > 0 ? "#b42318" : "#146c43" }}>
            {liveData.summary.level3_count} Urgent · {liveData.summary.level2_count} Watch
          </div>
          <div className="kpi-sub">{liveData.summary.level1_count} of {liveData.summary.uc_count} areas normal</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Highest River Flow (5-Day)</div>
          <div className="kpi-value">
            {liveData.summary.max_discharge_m3s.toLocaleString()} <span style={{ fontSize: "0.85rem" }}>m³/s</span>
          </div>
          <div className="kpi-sub">Indus mainstem channels</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Max 5-Day Rain Forecast</div>
          <div className="kpi-value">
            {liveData.summary.max_rain_5d_mm.toFixed(1)} <span style={{ fontSize: "0.85rem" }}>mm</span>
          </div>
          <div className="kpi-sub">Across 6 Sindh districts</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: "0.7rem", marginBottom: "1.1rem" }}>
        {districtCards.map((dc) => {
          const isSelected = districtFilter === dc.district;
          return (
            <button
              key={dc.district}
              type="button"
              onClick={() => {
                setDistrictFilter(isSelected ? "ALL" : dc.district);
                setSelectedUcId(dc.topUcId);
              }}
              style={{
                textAlign: "left",
                background: isSelected ? "#eff8ff" : "#fff",
                border: isSelected ? "2px solid #175cd3" : "1px solid #d9e2ec",
                borderRadius: "10px",
                padding: "0.75rem 0.9rem",
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                <strong style={{ color: "#0e2a3b", fontSize: "0.88rem" }}>{dc.district}</strong>
                {dc.district === "Dadu" && <span className="badge badge-blue">Pilot</span>}
              </div>
              <div style={{ fontSize: "0.77rem", color: "#52677a" }}>
                Flow: <strong>{dc.maxFlow.toFixed(0)} m³/s</strong> · 5d Rain: <strong>{dc.maxRain.toFixed(1)} mm</strong>
              </div>
              <div style={{ marginTop: "0.3rem" }}>
                <span className={`badge ${dc.alerts > 0 ? "badge-amber" : "badge-green"}`}>
                  {dc.alerts > 0 ? `${dc.alerts} Watch/Alert` : `${dc.count} Areas Normal`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>{selectedUc.uc_name} ({selectedUc.district})</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              River Flow Now: <strong>{selectedUc.current_discharge_m3s.toFixed(1)} m³/s</strong> (Danger: {selectedUc.flood_threshold_m3s} m³/s) ·
              Today Rain: <strong>{selectedUc.current_rain_mm.toFixed(1)} mm</strong> · Soil Wetness: <strong>{Math.round(selectedUc.current_soil_moisture * 100)}%</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${chartMode === "RIVER" ? "active" : ""}`}
                onClick={() => setChartMode("RIVER")}
              >
                River Flow Chart
              </button>
              <button
                type="button"
                className={`filter-pill ${chartMode === "RAIN_SOIL" ? "active" : ""}`}
                onClick={() => setChartMode("RAIN_SOIL")}
              >
                Rain &amp; Soil Chart
              </button>
            </div>
            <select
              className="pill-select"
              style={{ background: "#f8fafc", color: "#102a43", borderColor: "#cbd5e1" }}
              value={selectedUc.uc_id}
              onChange={(e) => setSelectedUcId(e.target.value)}
              aria-label="Select Union Council for Live Graph"
            >
              {liveData.union_councils.map((u) => (
                <option key={u.uc_id} value={u.uc_id}>
                  {u.district} — {u.uc_name} ({u.current_discharge_m3s.toFixed(0)} m³/s)
                </option>
              ))}
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => onJumpToSignOff(selectedUc.uc_id)}>
              Send Alert / Relief →
            </button>
          </div>
        </div>

        {chartMode === "RIVER" ? (
          <HydrographChart
            data={hydroSeries}
            title={`20-Day Live River Flow (${liveData.window.start_date} to ${liveData.window.end_date})`}
          />
        ) : (
          <RainSoilChart
            data={hydroSeries}
            title={`20-Day Live Rainfall & Soil Wetness (${liveData.window.start_date} to ${liveData.window.end_date})`}
          />
        )}
      </div>

      <div className="card">
        <h2>All 24 Sindh Towns &amp; Union Councils — Live Table</h2>
        <p className="card-subtitle">
          Click any row to inspect its live graph above, or click <strong>Send Alert / Relief</strong> to approve emergency aid for that town.
        </p>

        <div className="toolbar-row">
          <div className="filter-pills">
            <button className={`filter-pill ${quickFilter === "ALL" ? "active" : ""}`} onClick={() => setQuickFilter("ALL")}>
              All Areas ({liveData.union_councils.length})
            </button>
            <button className={`filter-pill ${quickFilter === "ACTIVE_FLOW" ? "active" : ""}`} onClick={() => setQuickFilter("ACTIVE_FLOW")}>
              Active River Flow
            </button>
            <button className={`filter-pill ${quickFilter === "ALERTS" ? "active" : ""}`} onClick={() => setQuickFilter("ALERTS")}>
              Watch &amp; Evacuate Only
            </button>
            <button className={`filter-pill ${quickFilter === "VULNERABLE" ? "active" : ""}`} onClick={() => setQuickFilter("VULNERABLE")}>
              Poorest Rural (Q1–Q2)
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
              placeholder="Search town or district..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Area / Town</th>
                <th>District</th>
                <th>Rain Today / 5d</th>
                <th>Soil Wetness</th>
                <th>River Flow Now</th>
                <th>Status</th>
                <th>Outreach Channel</th>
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
                    background: u.uc_id === selectedUc.uc_id ? "#eff8ff" : undefined,
                  }}
                >
                  <td>
                    <strong>{u.uc_name}</strong>
                    <div style={{ fontSize: "0.73rem", color: "#52677a" }}>
                      {u.rural_urban} · Wealth Q{u.wealth_quintile} · Pop. {u.population.toLocaleString()}
                    </div>
                  </td>
                  <td>{u.district}</td>
                  <td>{u.current_rain_mm.toFixed(1)} / <strong>{u.rain_next_5d_mm.toFixed(1)} mm</strong></td>
                  <td>{(u.current_soil_moisture * 100).toFixed(0)}%</td>
                  <td><strong>{u.current_discharge_m3s.toFixed(1)}</strong> m³/s</td>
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
                  <td>
                    {u.offline_cascade_required ? (
                      <span className="badge badge-amber">SMS + Lady Health Worker + Mosque</span>
                    ) : (
                      <span className="badge badge-blue">SMS / Voice Call</span>
                    )}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className="btn btn-sm" onClick={() => onJumpToSignOff(u.uc_id)}>
                      Send Alert / Relief →
                    </button>
                  </td>
                </tr>
              ))}
              {filteredUcs.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", color: "#52677a", padding: "1.25rem" }}>
                    No towns match your filter. Click &quot;All Areas&quot; to reset.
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
