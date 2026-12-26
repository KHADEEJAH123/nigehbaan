import React, { useMemo, useState } from "react";
import { SindhGeospatialMap } from "./SindhGeospatialMap";
import { SarGridCanvas } from "./SarGridCanvas";
import { HydrographChart } from "./HydrographChart";
import type { LiveSindhData } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

interface Props {
  snapshot: any;
  liveData: LiveSindhData | null;
  governanceMode: GovernanceMode;
  selectedDistrict: string;
  selectedUcId: string;
  onSelectDistrict: (d: string) => void;
  onSelectUc: (ucId: string) => void;
  onJumpToLiveDemo: (ucId: string) => void;
}

export const FloodDetectionPage: React.FC<Props> = ({
  snapshot,
  liveData,
  governanceMode,
  selectedDistrict,
  selectedUcId,
  onSelectDistrict,
  onSelectUc,
  onJumpToLiveDemo,
}) => {
  const isUngov = governanceMode === "UNGOVERNED";
  const [seasonFilter, setSeasonFilter] = useState<"LIVE" | "2022" | "2025">("LIVE");
  const [riskFilter, setRiskFilter] = useState<string>("ALL");
  const [modelFilter, setModelFilter] = useState<string>(snapshot.model_comparison?.best_model_id || "ALL");
  const [minConf, setMinConf] = useState<number>(0.5);
  const [dataSourceFilter, setDataSourceFilter] = useState<string>("ALL");
  const [viewType, setViewType] = useState<"OBSERVED_SAR" | "PREDICTED_RISK" | "FORECAST_5D">("OBSERVED_SAR");

  const sd = snapshot.sindh_districts;
  const preview = snapshot.model_comparison?.sample_sar_preview;
  const ucs: any[] = useMemo(() => {
    if (liveData?.union_councils) return liveData.union_councils;
    return snapshot.replay_2022?.relief_optimization?.allocations || [];
  }, [liveData, snapshot]);

  const filteredUcs = useMemo(() => {
    return ucs.filter((u) => {
      if (selectedDistrict && selectedDistrict !== "ALL" && u.district !== selectedDistrict) return false;
      const lvl = String(u.alert_level || "LEVEL-2 WATCH");
      if (riskFilter === "HIGH" && !lvl.includes("LEVEL-3") && !lvl.includes("LEVEL-2")) return false;
      if (riskFilter === "CRITICAL" && !lvl.includes("LEVEL-3")) return false;
      if (dataSourceFilter === "LIVE" && !liveData) return false;
      return true;
    });
  }, [ucs, selectedDistrict, riskFilter, dataSourceFilter, liveData]);

  const activeUc = ucs.find((u) => u.uc_id === selectedUcId) || ucs[0];
  const hydroSeries =
    seasonFilter === "LIVE" && liveData?.hydrographs?.[activeUc?.uc_id]
      ? liveData.hydrographs[activeUc.uc_id]
      : seasonFilter === "2025"
        ? snapshot.replay_2025?.dadu_johi_hydrograph || []
        : snapshot.replay_2022?.dadu_johi_hydrograph || [];

  const filteredDistrictGeo = useMemo(() => {
    const feats = (sd?.geojson?.features || []).filter((f: any) => {
      if (riskFilter === "CRITICAL") return f.properties.risk_category === "Critical Risk";
      if (riskFilter === "HIGH") return ["Critical Risk", "High Risk"].includes(f.properties.risk_category);
      return true;
    });
    return { type: "FeatureCollection" as const, features: feats };
  }, [sd, riskFilter]);

  return (
    <>
      {/* Explicit Operational Mode Distinction Banner */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0, color: "#0f293d" }}>Flood Early Warning &amp; Satellite Detection</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Strictly separates <strong>Observed Inundation (SAR)</strong>, <strong>Predicted Flood Risk</strong>, and <strong>Forecasted River Conditions (1–5 Day Lead)</strong> so historical observations are never misrepresented as future predictions.
            </p>
          </div>
          <div className="filter-pills">
            <button type="button" className={`filter-pill ${viewType === "OBSERVED_SAR" ? "active" : ""}`} onClick={() => setViewType("OBSERVED_SAR")}>
              Observed Inundation (SAR)
            </button>
            <button type="button" className={`filter-pill ${viewType === "PREDICTED_RISK" ? "active" : ""}`} onClick={() => setViewType("PREDICTED_RISK")}>
              Predicted Flood Risk
            </button>
            <button type="button" className={`filter-pill ${viewType === "FORECAST_5D" ? "active" : ""}`} onClick={() => setViewType("FORECAST_5D")}>
              1–5d Forecasted Discharge
            </button>
          </div>
        </div>

        {/* Full Filter Bar */}
        <div className="filter-grid">
          <div className="field">
            <label>Date / Season</label>
            <select value={seasonFilter} onChange={(e) => setSeasonFilter(e.target.value as any)}>
              <option value="LIVE">Live Rolling ({liveData?.window.current_date || "Syncing"})</option>
              <option value="2022">Historical Replay: 2022 Mega-Flood</option>
              <option value="2025">Historical Replay: 2025 Monsoon</option>
            </select>
          </div>
          <div className="field">
            <label>District</label>
            <select value={selectedDistrict || "ALL"} onChange={(e) => onSelectDistrict(e.target.value === "ALL" ? "" : e.target.value)}>
              <option value="ALL">All 30 Sindh Districts</option>
              {(sd?.districts || []).map((d: any) => (
                <option key={d.district_id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Risk / Severity</label>
            <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
              <option value="ALL">All Risk Levels</option>
              <option value="CRITICAL">Critical Risk Only</option>
              <option value="HIGH">High + Critical Risk</option>
            </select>
          </div>
          <div className="field">
            <label>Detection Model</label>
            <select value={modelFilter} onChange={(e) => setModelFilter(e.target.value)}>
              <option value="ALL">All 3 Models</option>
              {(snapshot.model_comparison?.models || []).map((m: any) => (
                <option key={m.model_id} value={m.model_id}>
                  {m.name}{m.model_id === snapshot.model_comparison.best_model_id ? " (Best)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Min Confidence ({Math.round(minConf * 100)}%)</label>
            <input type="range" min={0.4} max={0.95} step={0.05} value={minConf} onChange={(e) => setMinConf(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Data Source</label>
            <select value={dataSourceFilter} onChange={(e) => setDataSourceFilter(e.target.value)}>
              <option value="ALL">All Sources (SAR + API + Cal.)</option>
              <option value="LIVE">Live Open-Meteo / GloFAS v4</option>
              <option value="SAR">Sentinel-1 SAR Benchmark</option>
            </select>
          </div>
        </div>
      </div>

      {/* Map + View Panel */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.55rem" }}>
            <h3 style={{ margin: 0, color: "#0f293d" }}>Sindh Geospatial Detection Layer</h3>
            <span className="badge badge-blue">
              {viewType === "OBSERVED_SAR" ? "Observed SAR" : viewType === "PREDICTED_RISK" ? "Predicted Risk" : "Forecast"}
            </span>
          </div>
          <SindhGeospatialMap
            geojson={filteredDistrictGeo}
            hydrology={sd?.hydrology}
            pilotUcs={ucs}
            layerMode={viewType === "OBSERVED_SAR" ? "inundation" : viewType === "PREDICTED_RISK" ? "risk" : "vulnerability"}
            selectedDistrict={selectedDistrict}
            height={380}
            onSelectDistrict={(d) => onSelectDistrict(d)}
            onSelectUc={(id) => onSelectUc(id)}
          />
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.65rem" }}>
            <div>
              <h3 style={{ margin: 0, color: "#0f293d" }}>
                {viewType === "OBSERVED_SAR"
                  ? `Sentinel-1 SAR Scene: ${preview?.uc_name || "Johi, Dadu"} (${preview?.season || 2022})`
                  : viewType === "FORECAST_5D"
                    ? `1–5 Day Hydrological Forecast (${activeUc?.uc_name || "Dadu Pilot"})`
                    : `Flood Probability & Risk Mask (${preview?.uc_name || "Johi, Dadu"})`}
              </h3>
              <span className="badge badge-amber" style={{ marginTop: "0.25rem" }}>
                {seasonFilter === "LIVE" && viewType === "FORECAST_5D"
                  ? "LIVE FORECAST — Open-Meteo + GloFAS v4"
                  : "HISTORICAL BENCHMARK — Calibrated Sen1Floods11 SAR Physics"}
              </span>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onJumpToLiveDemo(activeUc?.uc_id || "UC-DAD-01")}>
              Run Live Model →
            </button>
          </div>

          {viewType !== "FORECAST_5D" && preview ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.85rem", justifyItems: "center", paddingTop: "0.4rem" }}>
              <SarGridCanvas grid={preview.vv_grid} mode="sar_db" title="Input VV Backscatter (dB)" size={160} />
              <SarGridCanvas grid={preview.prob_grid} mode="probability" title="Flood Probability Map" size={160} />
              <SarGridCanvas grid={preview.predicted_mask} mode="mask" title="Predicted Flood Mask" size={160} />
              <SarGridCanvas grid={preview.ground_truth_mask} mode="mask" title="UNOSAT-Aligned Ground Truth" size={160} />
            </div>
          ) : (
            <HydrographChart
              data={hydroSeries}
              title={`River Discharge Forecast & Threshold (${seasonFilter})`}
              hideUncertaintyBands={isUngov}
            />
          )}
        </div>
      </div>

      {/* Detection History Table */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
          <h3 style={{ margin: 0, color: "#0f293d" }}>Union-Council Flood Detection History ({filteredUcs.length} stations)</h3>
          <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
            Thresholds: Normal &lt;60% | Watch ≥60% | Evacuate ≥{isUngov ? "95%" : "87% (Q1–Q2/Sparse) / 95%"}
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Union Council</th>
                <th>District</th>
                <th>Data Source</th>
                <th>Model / Version</th>
                <th>Risk Tier</th>
                <th>5d Rain / Flow</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUcs.slice(0, 16).map((u: any) => {
                const lvl = u.alert_level || "LEVEL-2 WATCH";
                const tier = lvl.includes("LEVEL-3") ? "Critical Risk" : lvl.includes("LEVEL-2") ? "High Risk" : "Low Risk";
                return (
                  <tr key={u.uc_id} className={u.uc_id === selectedUcId ? "trace-row-selected" : undefined}>
                    <td>
                      <strong>{u.uc_name}</strong>
                      <div className="mono" style={{ fontSize: "0.72rem", color: "#64748b" }}>
                        {u.uc_id} · {u.rural_urban || "Rural"} · Q{u.wealth_quintile}
                      </div>
                    </td>
                    <td>{u.district}</td>
                    <td>
                      <span className={`badge ${liveData ? "badge-green" : "badge-amber"}`}>
                        {liveData ? "Live API" : "Hist. Replay"}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: "0.76rem" }}>
                      {(modelFilter === "ALL" ? snapshot.model_comparison?.best_model_id : modelFilter)}@1.0.0
                    </td>
                    <td>
                      <span className={`badge ${tier === "Critical Risk" ? "badge-red" : tier === "High Risk" ? "badge-amber" : "badge-green"}`}>
                        {tier}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: "0.78rem" }}>
                      {u.rain_next_5d_mm !== undefined ? `${u.rain_next_5d_mm} mm` : `${u.sar_inundation_pct || 0}%`} / {u.forecast_peak_5d_m3s !== undefined ? `${Math.round(u.forecast_peak_5d_m3s)} m³/s` : `${u.estimated_affected_pop?.toLocaleString() || "—"}`}
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => onJumpToLiveDemo(u.uc_id)}>
                        Run Live →
                      </button>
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
