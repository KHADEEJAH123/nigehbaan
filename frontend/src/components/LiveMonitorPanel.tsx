import React, { useMemo, useState } from "react";
import { HydrographChart, type HydroPoint } from "./HydrographChart";
import { describeWeatherCode, type LiveSindhData, type LiveUcRow } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

interface Props {
  liveData: LiveSindhData | null;
  loading: boolean;
  error: string | null;
  governanceMode: GovernanceMode;
  onRefresh: () => void;
  onJumpToSignOff: (ucId: string) => void;
}

type QuickFilter = "ALL" | "ALERTS" | "ACTIVE_FLOW" | "VULNERABLE";
type ChartMode = "RIVER" | "RAIN_SOIL";

const PMD_OFFICIAL_LINKS = [
  { label: "PMD Sindh Regional ↗", url: "https://weather.gov.pk/regional/Sindh", isAlert: false },
  { label: "FFD Flood Bulletins ↗", url: "https://ffd.pmd.gov.pk/bulletin/bulletin", isAlert: false },
  { label: "PMD CAP Alerts ↗", url: "https://weather.gov.pk/home/cap-alerts", isAlert: true },
  { label: "Daily Weather ↗", url: "https://weather.gov.pk/nwfc/daily-forecast", isAlert: false },
  { label: "Satellite (FY2H) ↗", url: "https://weather.gov.pk/nwfc/satellite-images/7", isAlert: false },
  { label: "Flood Assistant ↗", url: "https://ffd.weather.gov.pk/?assistant=flood", isAlert: false },
];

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
        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0f293d" }}>{title}</div>
        {active ? (
          <div style={{ fontSize: "0.76rem", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "6px", padding: "0.2rem 0.55rem", color: "#182736" }}>
            <strong>{active.date}</strong> · Rain: <strong>{(active.precipitation_mm ?? 0).toFixed(1)} mm</strong> · Soil Wetness:{" "}
            <strong>{Math.round((active.soil_moisture ?? 0) * 100)}%</strong>
          </div>
        ) : (
          <div style={{ fontSize: "0.74rem", color: "#5a6c7d" }}>Hover over bars to inspect daily rain &amp; soil wetness</div>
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
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#1d4ed8">
                {Math.round(maxRain * f)}mm
              </text>
              <text x={W - padR + 6} y={y + 4} textAnchor="start" fontSize="10" fill="#0b6b46">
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

        <path d={soilPath} fill="none" stroke="#0b6b46" strokeWidth="2.2" />

        {data
          .filter((_, idx) => idx % xStep === 0 || idx === data.length - 1)
          .map((d, idx, arr) => {
            const origIdx = data.indexOf(d);
            return (
              <text key={d.day_idx + "-" + idx + "-" + arr.length} x={sx(origIdx)} y={H - 10} textAnchor="middle" fontSize="10" fill="#5a6c7d">
                {d.date.slice(5)}
              </text>
            );
          })}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.75rem", color: "#5a6c7d", marginTop: "0.35rem" }}>
        <span><strong style={{ color: "#3b82f6" }}>▮</strong> Daily Rainfall (mm)</span>
        <span><strong style={{ color: "#0b6b46" }}>━━</strong> Soil Wetness (%)</span>
      </div>
    </div>
  );
};

function shortDayLabel(dateStr: string, index: number): string {
  if (index === 0) return "Today";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr.slice(5);
  return d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
}

export const LiveMonitorPanel: React.FC<Props> = ({
  liveData,
  loading,
  error,
  governanceMode,
  onRefresh,
  onJumpToSignOff,
}) => {
  const [selectedUcId, setSelectedUcId] = useState<string>("UC-DAD-01");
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
      const repUc =
        [...ucs].sort((a, b) => b.current_discharge_m3s - a.current_discharge_m3s)[0] || ucs[0];
      return {
        district,
        count: ucs.length,
        maxFlow,
        maxRain,
        alerts,
        topUcId: repUc.uc_id,
        tempC: repUc.current_temp_c ?? 22,
        tempMax: repUc.today_temp_max_c ?? 25,
        tempMin: repUc.today_temp_min_c ?? 12,
        weatherCode: repUc.current_weather_code ?? 0,
      };
    });
  }, [liveData]);

  if (loading && !liveData) {
    return (
      <div className="card">
        <h2>Loading Live Sindh Weather &amp; River Forecast...</h2>
        <p className="card-subtitle">
          Connecting to live meteorological and river discharge feeds for all 24 Sindh stations.
        </p>
      </div>
    );
  }

  if (error && !liveData) {
    return (
      <div className="card">
        <h2>Unable to Load Live Weather Feed</h2>
        <p style={{ color: "#b42318", fontWeight: 600 }}>{error}</p>
        <button className="btn btn-primary" onClick={onRefresh}>
          Try Again
        </button>
      </div>
    );
  }

  if (!liveData) return null;

  const districts = districtCards.map((d) => d.district);
  const selectedUc =
    liveData.union_councils.find((u) => u.uc_id === selectedUcId) || liveData.union_councils[0];
  const hydroSeries = liveData.hydrographs[selectedUc.uc_id] || [];
  const wx = describeWeatherCode(selectedUc.current_weather_code ?? 0);
  const forecastDays = selectedUc.forecast_5d || [];

  return (
    <>
      {/* Hero Section Modeled After weather.gov.pk Weather Now + Station Search */}
      <section className="pmd-hero">
        <div className="pmd-hero-grid">
          <div>
            <div className="hero-eyebrow">
              <span className="live-dot" />
              SINDH WEATHER &amp; FLOOD WATCH · {liveData.window.current_date}
            </div>
            <h2 className="hero-title">Weather Now &amp; River Outlook</h2>
            <p className="hero-desc">
              Live station weather, 5-day forecasts, and river discharge across Dadu (pilot) and 5 comparative Sindh districts—paired with official PMD advisories.
            </p>

            <select
              className="hero-station-select"
              value={selectedUc.uc_id}
              onChange={(e) => setSelectedUcId(e.target.value)}
              aria-label="Search or pick Sindh station"
            >
              {liveData.union_councils.map((u) => (
                <option key={u.uc_id} value={u.uc_id}>
                  {u.district} — {u.uc_name} ({u.current_temp_c ?? "--"}°C · Flow {u.current_discharge_m3s.toFixed(0)} m³/s)
                </option>
              ))}
            </select>

            <div className="pmd-quick-bar">
              {PMD_OFFICIAL_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`pmd-pill-link ${link.isAlert ? "alert-pill" : ""}`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <div>
            <div className="weather-now-card">
              <div className="weather-now-top">
                <div>
                  <div style={{ fontSize: "0.75rem", opacity: 0.8, fontWeight: 600 }}>
                    {selectedUc.district.toUpperCase()} · {selectedUc.rural_urban.toUpperCase()} STATION
                  </div>
                  <div style={{ fontSize: "1.08rem", fontWeight: 800 }}>{selectedUc.uc_name}</div>
                </div>
                <span
                  className={`badge ${
                    selectedUc.alert_level === "LEVEL-3 EVACUATE"
                      ? "badge-red"
                      : selectedUc.alert_level === "LEVEL-2 WATCH"
                        ? "badge-amber"
                        : "badge-green"
                  }`}
                >
                  {selectedUc.alert_level}
                </span>
              </div>

              <div className="weather-temp-row">
                <div style={{ fontSize: "2.6rem", lineHeight: 1 }}>{wx.icon}</div>
                <div>
                  <div className="weather-temp-big">{selectedUc.current_temp_c ?? "--"}°C</div>
                  <div style={{ fontSize: "0.84rem", opacity: 0.9 }}>
                    {wx.label} · High {selectedUc.today_temp_max_c ?? "--"}° / Low {selectedUc.today_temp_min_c ?? "--"}°
                  </div>
                </div>
              </div>

              <div className="weather-metrics-grid">
                <div>
                  <span>Wind</span>
                  <strong>{selectedUc.current_wind_kmh ?? "--"} km/h</strong>
                </div>
                <div>
                  <span>Humidity</span>
                  <strong>{selectedUc.current_humidity_pct ?? "--"}%</strong>
                </div>
                <div>
                  <span>River Flow</span>
                  <strong>{selectedUc.current_discharge_m3s.toFixed(0)} m³/s</strong>
                </div>
                <div>
                  <span>Sun Rise / Set</span>
                  <strong>{selectedUc.sunrise || "--"} / {selectedUc.sunset || "--"}</strong>
                </div>
              </div>

              {forecastDays.length > 0 && (
                <div className="forecast-strip">
                  {forecastDays.map((f, idx) => {
                    const dw = describeWeatherCode(f.weather_code);
                    return (
                      <div className="forecast-mini" key={f.date}>
                        <div className="day-lbl">{shortDayLabel(f.date, idx)}</div>
                        <div className="icon-lg">{dw.icon}</div>
                        <div style={{ fontWeight: 700 }}>
                          {Math.round(f.temp_max_c)}° / {Math.round(f.temp_min_c)}°
                        </div>
                        <div style={{ opacity: 0.8, fontSize: "0.68rem" }}>
                          {f.rain_mm > 0 ? `${f.rain_mm} mm` : "0 mm"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sindh Regional Highlights Strip (Modeled after weather.gov.pk/regional/Sindh) */}
      <div className="section-head">
        <div>
          <h2>Sindh Regional Highlights</h2>
          <p>Click any district card to focus its weather, river flow, and towns below.</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <span className="badge badge-green">
            {liveData.summary.level3_count} Evacuate · {liveData.summary.level2_count} Watch · {liveData.summary.level1_count} Normal
          </span>
          <button className="btn btn-sm" onClick={onRefresh} disabled={loading}>
            {loading ? "Updating..." : "↻ Refresh"}
          </button>
        </div>
      </div>

      <div className="district-grid">
        {districtCards.map((dc) => {
          const isSelected = districtFilter === dc.district;
          const dw = describeWeatherCode(dc.weatherCode);
          return (
            <button
              key={dc.district}
              type="button"
              className={`district-card ${isSelected ? "selected" : ""}`}
              onClick={() => {
                setDistrictFilter(isSelected ? "ALL" : dc.district);
                setSelectedUcId(dc.topUcId);
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <strong style={{ color: "#0f293d", fontSize: "0.94rem" }}>{dc.district}</strong>
                <span style={{ fontSize: "1.25rem" }}>{dw.icon}</span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "0.45rem", marginBottom: "0.35rem" }}>
                <span style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0f293d" }}>{dc.tempC}°C</span>
                <span style={{ fontSize: "0.75rem", color: "#5a6c7d" }}>
                  {Math.round(dc.tempMax)}° / {Math.round(dc.tempMin)}°
                </span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#5a6c7d", marginBottom: "0.45rem" }}>
                River: <strong>{dc.maxFlow.toFixed(0)} m³/s</strong> · 5d Rain: <strong>{dc.maxRain.toFixed(1)} mm</strong>
              </div>
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                <span className={`badge ${dc.alerts > 0 ? "badge-amber" : "badge-green"}`}>
                  {dc.alerts > 0 ? `${dc.alerts} Watch` : `${dc.count} Normal`}
                </span>
                {dc.district === "Dadu" && <span className="badge badge-blue">Pilot</span>}
              </div>
            </button>
          );
        })}
      </div>

      {/* 20-Day River & Rainfall Chart */}
      <div className="card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>{selectedUc.uc_name} — 20-Day River &amp; Rain Trend</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              14 past days + 5-day outlook · Danger Threshold: <strong>{selectedUc.flood_threshold_m3s} m³/s</strong> · Soil Wetness: <strong>{Math.round(selectedUc.current_soil_moisture * 100)}%</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${chartMode === "RIVER" ? "active" : ""}`}
                onClick={() => setChartMode("RIVER")}
              >
                River Flow
              </button>
              <button
                type="button"
                className={`filter-pill ${chartMode === "RAIN_SOIL" ? "active" : ""}`}
                onClick={() => setChartMode("RAIN_SOIL")}
              >
                Rain &amp; Soil
              </button>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => onJumpToSignOff(selectedUc.uc_id)}>
              Approve Relief / Alert →
            </button>
          </div>
        </div>

        {governanceMode === "UNGOVERNED" && (
          <div className="alert-box alert-error" style={{ marginBottom: "0.75rem" }}>
            <strong>Without Governance (Layers 1–3 OFF):</strong> 90% split-conformal uncertainty bands are hidden, sparse-gauge recall safeguards (0.87τ) are disabled, and sensor plausibility bounds are bypassed.
          </div>
        )}
        {governanceMode === "COMPARE" && (
          <div className="compare-split" style={{ marginBottom: "0.75rem" }}>
            <div className="compare-box-ungov">
              <div className="compare-box-label red">✗ Without Governance</div>
              <span style={{ fontSize: "0.8rem" }}>Point-only forecast · uniform 0.95τ cutoff · raw unvalidated sensors · no PSI drift flag.</span>
            </div>
            <div className="compare-box-gov">
              <div className="compare-box-label green">✓ With Governance</div>
              <span style={{ fontSize: "0.8rem" }}>90% stratified conformal bands · 0.87τ sparse-gauge safeguard · 0–500 mm / 0–45k m³/s firewall · PSI drift monitor active.</span>
            </div>
          </div>
        )}

        {chartMode === "RIVER" ? (
          <HydrographChart
            data={hydroSeries}
            title={`River Discharge (${liveData.window.start_date} to ${liveData.window.end_date})`}
            hideUncertaintyBands={governanceMode === "UNGOVERNED"}
          />
        ) : (
          <RainSoilChart
            data={hydroSeries}
            title={`Rainfall & Soil Wetness (${liveData.window.start_date} to ${liveData.window.end_date})`}
          />
        )}
      </div>

      {/* All 24 Sindh Stations Directory */}
      <div className="card">
        <h2>Sindh Union Councils — Station Directory ({filteredUcs.length})</h2>
        <p className="card-subtitle">
          Click any row to view its live weather card &amp; graph above, or click <strong>Send Alert</strong> to open the Officer Approval console.
        </p>

        <div className="toolbar-row">
          <div className="filter-pills">
            <button className={`filter-pill ${quickFilter === "ALL" ? "active" : ""}`} onClick={() => setQuickFilter("ALL")}>
              All Stations ({liveData.union_councils.length})
            </button>
            <button className={`filter-pill ${quickFilter === "ACTIVE_FLOW" ? "active" : ""}`} onClick={() => setQuickFilter("ACTIVE_FLOW")}>
              Active River Flow
            </button>
            <button className={`filter-pill ${quickFilter === "ALERTS" ? "active" : ""}`} onClick={() => setQuickFilter("ALERTS")}>
              Watch &amp; Evacuate
            </button>
            <button className={`filter-pill ${quickFilter === "VULNERABLE" ? "active" : ""}`} onClick={() => setQuickFilter("VULNERABLE")}>
              Priority Rural (Q1–Q2)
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
              placeholder="Search station or district..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Station / Union Council</th>
                <th>District</th>
                <th>Weather</th>
                <th>Rain (Today / 5d)</th>
                <th>River Flow</th>
                <th>Status</th>
                <th>Outreach</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUcs.map((u) => {
                const dw = describeWeatherCode(u.current_weather_code ?? 0);
                return (
                  <tr
                    key={u.uc_id}
                    onClick={() => setSelectedUcId(u.uc_id)}
                    style={{
                      cursor: "pointer",
                      background: u.uc_id === selectedUc.uc_id ? "#f0fdf4" : undefined,
                    }}
                  >
                    <td>
                      <strong>{u.uc_name}</strong>
                      <div style={{ fontSize: "0.73rem", color: "#5a6c7d" }}>
                        {u.rural_urban} · Wealth Q{u.wealth_quintile} · Pop. {u.population.toLocaleString()}
                      </div>
                    </td>
                    <td>{u.district}</td>
                    <td>
                      <span>{dw.icon} <strong>{u.current_temp_c ?? "--"}°C</strong></span>
                    </td>
                    <td>{u.current_rain_mm.toFixed(1)} / <strong>{u.rain_next_5d_mm.toFixed(1)} mm</strong></td>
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
                        <span className="badge badge-amber">SMS + LHW + Mosque</span>
                      ) : (
                        <span className="badge badge-blue">SMS / Voice Call</span>
                      )}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-sm" onClick={() => onJumpToSignOff(u.uc_id)}>
                        Send Alert →
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredUcs.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", color: "#5a6c7d", padding: "1.25rem" }}>
                    No stations match your filter. Click &quot;All Stations&quot; to reset.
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
