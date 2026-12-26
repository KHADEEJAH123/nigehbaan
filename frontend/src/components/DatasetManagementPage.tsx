import React, { useState } from "react";
import { ArrowRight, Database, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import { DocumentationFormsPanel } from "./DocumentationFormsPanel";

interface Props {
  snapshot: any;
}

const STATUS_BADGE: Record<string, { cls: string; label: string }> = {
  LIVE_PUBLIC_API: { cls: "badge-green", label: "Live Public API" },
  AUTHENTIC_PUBLIC_STATISTICS: { cls: "badge-teal", label: "Authentic Public Stats" },
  CALIBRATED_HISTORICAL_BENCHMARK: { cls: "badge-blue", label: "Calibrated Benchmark" },
  REFERENCE_AND_ACQUISITION_WORKFLOW: { cls: "badge-amber", label: "Workflow Documented" },
  ACQUISITION_WORKFLOW_DOCUMENTED: { cls: "badge-amber", label: "Workflow Documented" },
  UNAVAILABLE_RESTRICTED_DOCUMENTED: { cls: "badge-red", label: "Restricted / No Public API" },
};

export const DatasetManagementPage: React.FC<Props> = ({ snapshot }) => {
  const reg = snapshot.dataset_registry;
  const datasets: any[] = reg?.datasets || [];
  const [selectedId, setSelectedId] = useState<string>(datasets[0]?.dataset_id || "DS-01");
  const [subTab, setSubTab] = useState<"catalog" | "lineage" | "form">("catalog");

  const selected = datasets.find((d) => d.dataset_id === selectedId) || datasets[0];

  return (
    <>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0, color: "#0f293d" }}>Dataset Management &amp; Provenance Registry</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              18-field immutable catalog covering authentic satellite, meteorological, hydrological, socioeconomic, and historical flood datasets — transparently distinguishing live APIs from calibrated benchmarks and unavailable feeds.
            </p>
          </div>
          <div className="filter-pills">
            <button type="button" className={`filter-pill ${subTab === "catalog" ? "active" : ""}`} onClick={() => setSubTab("catalog")}>
              <Database size={13} /> 18-Field Catalog ({datasets.length})
            </button>
            <button type="button" className={`filter-pill ${subTab === "lineage" ? "active" : ""}`} onClick={() => setSubTab("lineage")}>
              <ShieldCheck size={13} /> Data Lineage DAG
            </button>
            <button type="button" className={`filter-pill ${subTab === "form" ? "active" : ""}`} onClick={() => setSubTab("form")}>
              <FileText size={13} /> Dataset Form (AI 5010)
            </button>
          </div>
        </div>
      </div>

      {subTab === "catalog" && (
        <div className="grid-2" style={{ gridTemplateColumns: "1.2fr 1fr", alignItems: "start" }}>
          <div className="card">
            <h3 style={{ margin: "0 0 0.6rem", color: "#0f293d" }}>Registered Datasets (Click to Inspect All 18 Fields)</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Dataset &amp; Provider</th>
                    <th>Version</th>
                    <th>Integration Status</th>
                    <th>Checksum</th>
                  </tr>
                </thead>
                <tbody>
                  {datasets.map((d) => {
                    const badge = STATUS_BADGE[d.integration_status] || { cls: "badge-blue", label: d.integration_status };
                    return (
                      <tr
                        key={d.dataset_id}
                        className={d.dataset_id === selectedId ? "trace-row-selected" : undefined}
                        style={{ cursor: "pointer" }}
                        onClick={() => setSelectedId(d.dataset_id)}
                      >
                        <td className="mono"><strong>{d.dataset_id}</strong></td>
                        <td>
                          <strong>{d.name}</strong>
                          <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{d.provider}</div>
                        </td>
                        <td className="mono" style={{ fontSize: "0.74rem" }}>{d.version}</td>
                        <td><span className={`badge ${badge.cls}`}>{badge.label}</span></td>
                        <td className="mono" style={{ fontSize: "0.72rem" }}>{String(d.sha256_checksum).slice(0, 10)}…</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selected && (
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.6rem" }}>
                <div>
                  <span className="badge badge-blue mono">{selected.dataset_id}</span>{" "}
                  <span className={`badge ${(STATUS_BADGE[selected.integration_status] || { cls: "badge-blue" }).cls}`}>
                    {(STATUS_BADGE[selected.integration_status] || { label: selected.integration_status }).label}
                  </span>
                  <h3 style={{ margin: "0.35rem 0 0", color: "#0f293d", fontSize: "1rem" }}>{selected.name}</h3>
                </div>
                <a href={selected.download_url} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                  Source <ExternalLink size={11} />
                </a>
              </div>

              <div className="alert-box alert-info" style={{ fontSize: "0.76rem", marginBottom: "0.7rem" }}>
                {selected.integration_note}
              </div>

              <div className="gb-rows" style={{ fontSize: "0.78rem" }}>
                <div><span>Original Source</span><strong>{selected.original_source}</strong></div>
                <div><span>Provider</span><strong>{selected.provider}</strong></div>
                <div><span>Acquisition Date</span><strong>{selected.acquisition_date}</strong></div>
                <div><span>Publication Date</span><strong>{selected.publication_date}</strong></div>
                <div><span>Spatial Coverage</span><strong>{selected.spatial_coverage}</strong></div>
                <div><span>Temporal Coverage</span><strong>{selected.temporal_coverage}</strong></div>
                <div><span>Resolution</span><strong>{selected.resolution}</strong></div>
                <div><span>CRS</span><strong className="mono">{selected.crs}</strong></div>
                <div><span>Data Format</span><strong>{selected.data_format}</strong></div>
                <div><span>Version</span><strong className="mono">{selected.version}</strong></div>
                <div><span>Missing Values</span><strong>{selected.missing_value_stats?.missing_pct}% ({selected.missing_value_stats?.notes})</strong></div>
                <div><span>Licensing</span><strong>{selected.licensing}</strong></div>
                <div><span>SHA-256 Checksum</span><strong className="mono" style={{ fontSize: "0.68rem" }}>{String(selected.sha256_checksum).slice(0, 24)}…</strong></div>
                <div><span>Associated Models</span><strong className="mono" style={{ fontSize: "0.7rem" }}>{selected.associated_model_versions?.length ? selected.associated_model_versions.join(", ") : "None (reference/restricted)"}</strong></div>
              </div>

              <div style={{ marginTop: "0.7rem", fontSize: "0.76rem" }}>
                <strong>Preprocessing History:</strong>
                <ul style={{ margin: "0.25rem 0 0.5rem 1.1rem", padding: 0 }}>
                  {selected.preprocessing_history.map((s: string) => <li key={s}>{s}</li>)}
                </ul>
                <strong>Quality Checks:</strong>
                <ul style={{ margin: "0.25rem 0 0 1.1rem", padding: 0 }}>
                  {selected.quality_checks.map((q: string) => <li key={q}>{q}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "lineage" && (
        <div className="card">
          <h3 style={{ margin: "0 0 0.25rem", color: "#0f293d" }}>End-to-End Dataset-to-Prediction Lineage Graph</h3>
          <p className="card-subtitle">Every model output links deterministically back through these 6 audited stages.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.7rem", marginTop: "0.8rem" }}>
            {(reg?.lineage_dag || []).map((node: any, idx: number) => (
              <div key={node.id} style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "10px", padding: "0.75rem", position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                  <span className="badge badge-blue mono">Stage {node.stage}</span>
                  {idx < (reg.lineage_dag.length - 1) && <ArrowRight size={14} color="#64748b" />}
                </div>
                <strong style={{ fontSize: "0.86rem", color: "#0f293d", display: "block", marginBottom: "0.35rem" }}>{node.label}</strong>
                <ul style={{ margin: 0, paddingLeft: "1rem", fontSize: "0.73rem", color: "#475569" }}>
                  {node.items.map((item: string) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "form" && <DocumentationFormsPanel key="ds-tab" initialFormType="dataset" />}
    </>
  );
};
