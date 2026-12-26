import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Database, Layers, ShieldCheck, Users, Waves } from "lucide-react";
import { SindhGeospatialMap } from "./SindhGeospatialMap";
import type { LiveSindhData } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

export type PageId =
  | "overview"
  | "governance"
  | "detection"
  | "models"
  | "relief"
  | "datasets"
  | "monitoring"
  | "audit"
  | "institutional";

interface Props {
  snapshot: any;
  liveData: LiveSindhData | null;
  governanceMode: GovernanceMode;
  selectedDistrict: string;
  onSelectDistrict: (d: string) => void;
  onSelectUc: (ucId: string) => void;
  onNavigate: (page: PageId) => void;
}

export const ExecutiveOverviewPage: React.FC<Props> = ({
  snapshot,
  liveData,
  governanceMode,
  selectedDistrict,
  onSelectDistrict,
  onSelectUc,
  onNavigate,
}) => {
  const [layerMode, setLayerMode] = useState<"risk" | "inundation" | "vulnerability">("risk");
  const isUngov = governanceMode === "UNGOVERNED";
  const sd = snapshot.sindh_districts;
  const districts: any[] = sd?.districts || [];
  const mc = snapshot.model_comparison;
  const bestModel = mc?.models?.find((m: any) => m.model_id === mc.best_model_id);
  const dsReg = snapshot.dataset_registry;

  const stats = useMemo(() => {
    const crit = districts.filter((d) => d.risk_category === "Critical Risk").length;
    const high = districts.filter((d) => d.risk_category === "High Risk").length;
    const affected = districts.reduce((s, d) => s + (d.estimated_affected_current || 0), 0);
    const avgInund = districts.length
      ? districts.reduce((s, d) => s + (d.inundation_pct || 0), 0) / districts.length
      : 0;
    return { crit, high, affected, avgInund };
  }, [districts]);

  const activeAlerts = liveData?.summary?.level3_count
    ? liveData.summary.level3_count + liveData.summary.level2_count
    : stats.crit + stats.high;

  const chosen = districts.find((d) => d.name.toLowerCase() === selectedDistrict.toLowerCase()) || districts.find((d) => d.name === "Dadu") || districts[0];

  const reliefOpt = snapshot.replay_2022?.relief_optimization;
  const q12Share = isUngov
    ? reliefOpt?.unconstrained_baseline?.q1_q2_budget_share
    : reliefOpt?.fairness_constrained?.q1_q2_budget_share;

  return (
    <>
      {/* Hero Situation Banner */}
      <div className="card" style={{ borderLeft: `5px solid ${isUngov ? "#b42318" : "#0b6b46"}`, marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
              <span className={`badge ${isUngov ? "badge-red" : "badge-green"}`}>
                {isUngov ? "PIPELINE B: WITHOUT GOVERNANCE" : governanceMode === "GOVERNED" ? "PIPELINE A: WITH GOVERNANCE" : "DUAL PIPELINE COMPARE MODE"}
              </span>
              <span className="badge badge-blue">NDMA &amp; PDMA Sindh Integration</span>
              <span className="badge badge-teal">
                {liveData ? `Live Open-Meteo · ${liveData.window.current_date}` : "Historical Benchmark · 2022/2025"}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: "1.3rem", color: "#0f293d" }}>
              Sindh Flood Early Warning &amp; Equitable Relief Command Overview
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              End-to-end governed disaster intelligence across all <strong>30 Sindh districts</strong> &amp; <strong>24 pilot union councils</strong> — pairing real 3-model AI flood detection, fairness-constrained relief optimization, and immutable SHA-256 traceability.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("models")}>
              Launch Live AI Model Demo →
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("governance")}>
              Compare Pipelines
            </button>
          </div>
        </div>
      </div>

      {/* 8 Executive KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label"><Layers size={13} /> Districts Monitored</div>
          <div className="kpi-value">{districts.length}</div>
          <div className="kpi-sub">24/30 declared calamity-hit (2022)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><AlertTriangle size={13} /> Critical / High Risk</div>
          <div className="kpi-value" style={{ color: "#b42318" }}>{stats.crit} <span style={{ fontSize: "0.95rem", color: "#64748b" }}>/ {stats.high} High</span></div>
          <div className="kpi-sub">2022 peak replay baseline</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><Users size={13} /> Est. Affected Pop.</div>
          <div className="kpi-value">{(stats.affected / 1e6).toFixed(2)}M</div>
          <div className="kpi-sub">PBS 2023 Sindh total: 55.69M</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><Waves size={13} /> Avg. Inundation</div>
          <div className="kpi-value">{stats.avgInund.toFixed(1)}%</div>
          <div className="kpi-sub">Mean district flooded share (2022)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><AlertTriangle size={13} /> Active Alerts</div>
          <div className="kpi-value" style={{ color: "#b45309" }}>{activeAlerts}</div>
          <div className="kpi-sub">{liveData ? "Live Watch/Evac UCs" : "Critical + High districts"}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><ShieldCheck size={13} /> Q1–Q2 Aid Equity</div>
          <div className="kpi-value" style={{ color: isUngov ? "#b42318" : "#0b6b46" }}>
            {q12Share ? `${(q12Share * 100).toFixed(1)}%` : "—"}
          </div>
          <div className="kpi-sub">{isUngov ? "City-biased baseline" : "Fair LP target ≥50–52%"}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><CheckCircle2 size={13} /> Best AI Model</div>
          <div className="kpi-value" style={{ fontSize: "1.05rem" }}>
            {bestModel ? bestModel.name.split(" ").slice(0, 2).join(" ") : "—"}
          </div>
          <div className="kpi-sub">
            {bestModel ? `IoU ${(bestModel.metrics.iou * 100).toFixed(1)}% · F1 ${(bestModel.metrics.f1_score * 100).toFixed(1)}%` : "Evaluating"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><Database size={13} /> Dataset Registry</div>
          <div className="kpi-value">{dsReg?.total_datasets || 9} Sources</div>
          <div className="kpi-sub">{isUngov ? "Provenance OFF" : "SHA-256 lineage tracked"}</div>
        </div>
      </div>

      {/* Interactive Map + Selected District Quick Card */}
      <div className="grid-2" style={{ gridTemplateColumns: "2fr 1fr", alignItems: "start" }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.7rem" }}>
            <div>
              <h3 style={{ margin: 0, color: "#0f293d" }}>Interactive Sindh Flood Risk Map (30 Districts)</h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>Click any district polygon or pilot union council marker to inspect risk &amp; relief indicators.</p>
            </div>
            <div className="filter-pills">
              <button type="button" className={`filter-pill ${layerMode === "risk" ? "active" : ""}`} onClick={() => setLayerMode("risk")}>Risk Tiers</button>
              <button type="button" className={`filter-pill ${layerMode === "inundation" ? "active" : ""}`} onClick={() => setLayerMode("inundation")}>Inundation %</button>
              <button type="button" className={`filter-pill ${layerMode === "vulnerability" ? "active" : ""}`} onClick={() => setLayerMode("vulnerability")}>Vulnerability</button>
            </div>
          </div>
          {sd?.geojson && (
            <SindhGeospatialMap
              geojson={sd.geojson}
              hydrology={sd.hydrology}
              pilotUcs={liveData?.union_councils || snapshot.replay_2022.relief_optimization.allocations.map((a: any) => ({
                uc_id: a.uc_id,
                uc_name: a.uc_name,
                district: a.district,
                lat: 26.7,
                lon: 67.8,
              }))}
              layerMode={layerMode}
              selectedDistrict={chosen?.name || ""}
              height={430}
              onSelectDistrict={onSelectDistrict}
              onSelectUc={(ucId) => {
                onSelectUc(ucId);
              }}
            />
          )}
        </div>

        <div className="card">
          <h3 style={{ margin: "0 0 0.2rem", color: "#0f293d" }}>Selected District</h3>
          {chosen && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", marginBottom: "0.7rem" }}>
                <div>
                  <strong style={{ fontSize: "1.15rem" }}>{chosen.name}</strong>
                  <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{chosen.division} Division · {chosen.district_id}</div>
                </div>
                <span className={`badge ${chosen.risk_category === "Critical Risk" ? "badge-red" : chosen.risk_category === "High Risk" ? "badge-amber" : chosen.risk_category === "Moderate Risk" ? "badge-blue" : "badge-green"}`}>
                  {chosen.risk_category}
                </span>
              </div>

              <div className="gb-rows" style={{ fontSize: "0.82rem", marginBottom: "0.9rem" }}>
                <div><span>Population (PBS 2023)</span><strong>{chosen.population_2023.toLocaleString()}</strong></div>
                <div><span>2022 Calamity-Hit</span><strong style={{ color: chosen.calamity_hit_2022 ? "#b42318" : "#0b6b46" }}>{chosen.calamity_hit_2022 ? "Yes (Official)" : "No"}</strong></div>
                <div><span>Est. Affected (2022)</span><strong>{chosen.estimated_affected_current.toLocaleString()}</strong></div>
                <div><span>Inundated Area Share</span><strong>{chosen.inundation_pct}%</strong></div>
                <div><span>Poverty Vulnerability</span><strong>{(chosen.poverty_vulnerability_index * 100).toFixed(0)}%</strong></div>
                <div><span>Road Accessibility</span><strong>{(chosen.road_accessibility_index * 100).toFixed(0)}%</strong></div>
                <div><span>Avg Health Facility Dist.</span><strong>{chosen.health_facility_km} km</strong></div>
                <div><span>Rural Share</span><strong>{(chosen.rural_share * 100).toFixed(0)}%</strong></div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("detection")}>
                  Inspect Flood Detection Layer →
                </button>
                <button type="button" className="btn btn-sm" onClick={() => onNavigate("relief")}>
                  Open Equitable Relief Ranking →
                </button>
                <button type="button" className="btn btn-sm" onClick={() => onNavigate("institutional")}>
                  View NDMA / PDMA Status →
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 9-Acceptance-Demo Quick Launch */}
      <div className="card">
        <h3 style={{ margin: "0 0 0.65rem", color: "#0f293d" }}>Guided System Demonstrations</h3>
        <div className="demo-grid">
          <button type="button" className="demo-tile" onClick={() => onNavigate("detection")}>
            <strong>1. Flood Detection &amp; Map</strong>
            <span>Observed SAR vs Predicted Risk vs 5-Day Forecast</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("models")}>
            <strong>2. 3-Model Comparison &amp; Live Demo</strong>
            <span>U-Net CNN vs XGBoost vs Random Forest + 9-stage live run</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("governance")}>
            <strong>3. Governance A/B Pipeline</strong>
            <span>With vs Without Governance side-by-side metrics</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("monitoring")}>
            <strong>4. Drift &amp; Missed-Detection Lab</strong>
            <span>PSI + KS drift events &amp; FN pixel forensic inspection</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("relief")}>
            <strong>5. Equitable Relief Engine</strong>
            <span>6-criteria weights, fairness audit &amp; HITL approval</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("audit")}>
            <strong>6. End-to-End Traceability</strong>
            <span>Trace any prediction back to model &amp; dataset SHA-256</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("datasets")}>
            <strong>7. 18-Field Dataset Catalog</strong>
            <span>Authentic sources, lineage DAG &amp; AI 5010 form</span>
          </button>
          <button type="button" className="demo-tile" onClick={() => onNavigate("institutional")}>
            <strong>8. NDMA &amp; PDMA Integration</strong>
            <span>National NEOC, provincial PEOC &amp; intervention logs</span>
          </button>
        </div>
      </div>
    </>
  );
};
