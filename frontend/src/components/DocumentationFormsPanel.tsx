import React, { useMemo, useState } from "react";
import {
  datasetFormToMarkdown,
  DEFAULT_DATASET_GOVERNANCE_FORM,
  DEFAULT_MODEL_DOCUMENTATION_FORMS,
  downloadTextFile,
  modelFormToMarkdown,
  type DatasetGovernanceForm,
  type ModelDocumentationFormsBundle,
} from "../data/governanceData";

const DS_STORAGE_KEY = "nigehbaan_dataset_form_v1";
const MODEL_STORAGE_KEY = "nigehbaan_model_forms_v1";

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return structuredClone(fallback);
}

interface Props {
  initialFormType?: "dataset" | "model";
}

export const DocumentationFormsPanel: React.FC<Props> = ({ initialFormType = "dataset" }) => {
  const [formType, setFormType] = useState<"dataset" | "model">(initialFormType);
  const [modelKey, setModelKey] = useState<string>("lstm");
  const [audienceFilter, setAudienceFilter] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  const [editMode, setEditMode] = useState<boolean>(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);

  const [datasetForm, setDatasetForm] = useState<DatasetGovernanceForm>(() =>
    loadStored(DS_STORAGE_KEY, DEFAULT_DATASET_GOVERNANCE_FORM)
  );
  const [modelBundle, setModelBundle] = useState<ModelDocumentationFormsBundle>(() =>
    loadStored(MODEL_STORAGE_KEY, DEFAULT_MODEL_DOCUMENTATION_FORMS)
  );

  // New Change Log entry inputs
  const [newVer, setNewVer] = useState("1.2");
  const [newChange, setNewChange] = useState("");
  const [newApprovedBy, setNewApprovedBy] = useState("Khadeejah Ashraf");

  const activeModel =
    modelBundle.models.find((m) => m.model_key === modelKey) || modelBundle.models[0];

  const legend = formType === "dataset" ? datasetForm.audience_legend : modelBundle.audience_legend;
  const activeSections = formType === "dataset" ? datasetForm.sections : activeModel.sections;

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeSections
      .map((sec) => {
        const fields = sec.fields.filter((f) => {
          if (audienceFilter !== "ALL" && !f.audience[audienceFilter]) return false;
          if (!q) return true;
          return (
            f.label.toLowerCase().includes(q) ||
            f.description.toLowerCase().includes(q) ||
            f.value.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q)
          );
        });
        return { ...sec, fields };
      })
      .filter((sec) => sec.fields.length > 0);
  }, [activeSections, audienceFilter, search]);

  const totalFields = activeSections.reduce((acc, s) => acc + s.fields.length, 0);
  const visibleFields = filteredSections.reduce((acc, s) => acc + s.fields.length, 0);

  const persistDataset = (next: DatasetGovernanceForm) => {
    setDatasetForm(next);
    try {
      localStorage.setItem(DS_STORAGE_KEY, JSON.stringify(next));
      setSaveNote("Saved locally ✓");
      setTimeout(() => setSaveNote(null), 1600);
    } catch {
      // ignore storage errors
    }
  };

  const persistModels = (next: ModelDocumentationFormsBundle) => {
    setModelBundle(next);
    try {
      localStorage.setItem(MODEL_STORAGE_KEY, JSON.stringify(next));
      setSaveNote("Saved locally ✓");
      setTimeout(() => setSaveNote(null), 1600);
    } catch {
      // ignore storage errors
    }
  };

  const updateFieldValue = (sectionId: string, fieldId: string, value: string) => {
    if (formType === "dataset") {
      persistDataset({
        ...datasetForm,
        last_updated: new Date().toISOString().slice(0, 10),
        sections: datasetForm.sections.map((s) =>
          s.id !== sectionId
            ? s
            : { ...s, fields: s.fields.map((f) => (f.id === fieldId ? { ...f, value } : f)) }
        ),
      });
    } else {
      persistModels({
        ...modelBundle,
        last_updated: new Date().toISOString().slice(0, 10),
        models: modelBundle.models.map((m) =>
          m.model_key !== activeModel.model_key
            ? m
            : {
                ...m,
                sections: m.sections.map((s) =>
                  s.id !== sectionId
                    ? s
                    : { ...s, fields: s.fields.map((f) => (f.id === fieldId ? { ...f, value } : f)) }
                ),
              }
        ),
      });
    }
  };

  const toggleCheckboxOption = (sectionId: string, fieldId: string, optIdx: number) => {
    if (formType === "dataset") {
      persistDataset({
        ...datasetForm,
        sections: datasetForm.sections.map((s) =>
          s.id !== sectionId
            ? s
            : {
                ...s,
                fields: s.fields.map((f) =>
                  f.id !== fieldId || !f.checkbox_options
                    ? f
                    : {
                        ...f,
                        checkbox_options: f.checkbox_options.map((opt, idx) =>
                          idx === optIdx ? { ...opt, checked: !opt.checked } : opt
                        ),
                      }
                ),
              }
        ),
      });
    } else {
      persistModels({
        ...modelBundle,
        models: modelBundle.models.map((m) =>
          m.model_key !== activeModel.model_key
            ? m
            : {
                ...m,
                sections: m.sections.map((s) =>
                  s.id !== sectionId
                    ? s
                    : {
                        ...s,
                        fields: s.fields.map((f) =>
                          f.id !== fieldId || !f.checkbox_options
                            ? f
                            : {
                                ...f,
                                checkbox_options: f.checkbox_options.map((opt, idx) =>
                                  idx === optIdx ? { ...opt, checked: !opt.checked } : opt
                                ),
                              }
                        ),
                      }
                ),
              }
        ),
      });
    }
  };

  const handleAddChangeLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChange.trim()) return;
    persistDataset({
      ...datasetForm,
      form_version: newVer.trim() || datasetForm.form_version,
      last_updated: new Date().toISOString().slice(0, 10),
      change_log: [
        {
          version: newVer.trim() || "1.2",
          date: new Date().toISOString().slice(0, 10),
          change: newChange.trim(),
          approved_by: newApprovedBy.trim() || "Data Steward",
        },
        ...datasetForm.change_log,
      ],
    });
    setNewChange("");
  };

  const updateApproval = (idx: number, key: "name" | "signature" | "date", val: string) => {
    persistDataset({
      ...datasetForm,
      approvals: datasetForm.approvals.map((a, i) => (i === idx ? { ...a, [key]: val } : a)),
    });
  };

  const resetFormDefaults = () => {
    if (formType === "dataset") {
      try { localStorage.removeItem(DS_STORAGE_KEY); } catch { /* ignore */ }
      setDatasetForm(structuredClone(DEFAULT_DATASET_GOVERNANCE_FORM));
    } else {
      try { localStorage.removeItem(MODEL_STORAGE_KEY); } catch { /* ignore */ }
      setModelBundle(structuredClone(DEFAULT_MODEL_DOCUMENTATION_FORMS));
    }
    setSaveNote("Reset to verified defaults");
    setTimeout(() => setSaveNote(null), 1800);
  };

  const handleDownloadJson = () => {
    if (formType === "dataset") {
      downloadTextFile("nigehbaan_dataset_governance_form.json", JSON.stringify(datasetForm, null, 2), "application/json");
    } else {
      downloadTextFile(`nigehbaan_model_form_${activeModel.model_key}.json`, JSON.stringify({ ...modelBundle, active_model: activeModel }, null, 2), "application/json");
    }
  };

  const handleDownloadMd = () => {
    if (formType === "dataset") {
      downloadTextFile("nigehbaan_dataset_governance_form.md", datasetFormToMarkdown(datasetForm), "text/markdown");
    } else {
      downloadTextFile(`nigehbaan_model_form_${activeModel.model_key}.md`, modelFormToMarkdown(modelBundle, activeModel), "text/markdown");
    }
  };

  return (
    <>
      {/* Toolbar (hidden when printing) */}
      <div className="card no-print">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>Official EU GPAI &amp; AI 5010 Documentation Forms</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Both uploaded compliance templates are embedded interactively below — filter by disclosure audience, edit &amp; sign off, export Markdown/JSON, or print directly to PDF.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <button
              type="button"
              className={`btn btn-sm ${editMode ? "btn-primary" : ""}`}
              onClick={() => setEditMode((v) => !v)}
            >
              {editMode ? "✓ Editing ON (Auto-Saved)" : "✎ Edit Fields"}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleDownloadMd}>Download .md</button>
            <button type="button" className="btn btn-sm" onClick={handleDownloadJson}>Download .json</button>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            <button type="button" className="btn btn-sm" onClick={resetFormDefaults}>Reset</button>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginTop: "0.85rem", alignItems: "center", justifyContent: "space-between" }}>
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${formType === "dataset" ? "active" : ""}`}
              onClick={() => { setFormType("dataset"); setAudienceFilter("ALL"); }}
            >
              1. Dataset Governance Form (9 Sections · AI 5010)
            </button>
            <button
              type="button"
              className={`filter-pill ${formType === "model" ? "active" : ""}`}
              onClick={() => { setFormType("model"); setAudienceFilter("ALL"); }}
            >
              2. Model Documentation Form (8 Sections · EU Measure 1.1)
            </button>
          </div>

          {saveNote && <span className="badge badge-green">{saveNote}</span>}
        </div>

        {formType === "model" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginTop: "0.65rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#475569" }}>Select Model:</span>
            {modelBundle.models.map((m) => (
              <button
                key={m.model_key}
                type="button"
                className={`filter-pill ${modelKey === m.model_key ? "active" : ""}`}
                onClick={() => setModelKey(m.model_key)}
              >
                {m.model_title}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginTop: "0.75rem", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.77rem", fontWeight: 700, color: "#475569", marginRight: "0.2rem" }}>Audience Filter:</span>
            <button
              type="button"
              className={`filter-pill ${audienceFilter === "ALL" ? "active" : ""}`}
              onClick={() => setAudienceFilter("ALL")}
            >
              All ({totalFields})
            </button>
            {legend.map((item) => (
              <button
                key={item.key}
                type="button"
                title={item.full}
                className={`filter-pill ${audienceFilter === item.key ? "active" : ""}`}
                onClick={() => setAudienceFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            placeholder="Search sections, fields, values..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "0.42rem 0.7rem", border: "1px solid #cbd5e1", borderRadius: "8px", minWidth: "240px", fontSize: "0.82rem", fontFamily: "inherit" }}
          />
        </div>

        <div style={{ fontSize: "0.75rem", color: "#5a6c7d", marginTop: "0.5rem" }}>
          Showing <strong>{visibleFields}</strong> of <strong>{totalFields}</strong> documented fields ·{" "}
          {legend.map((l) => `${l.label} = ${l.full}`).join(" · ")}
        </div>
      </div>

      {/* Printable Official Form Container */}
      <div className="card doc-print-sheet">
        <div className="doc-cover-card">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <div>
              <span className="badge badge-blue">
                {formType === "dataset" ? datasetForm.form_id : modelBundle.form_id}
              </span>
              <h2 style={{ margin: "0.3rem 0 0.25rem", fontSize: "1.4rem", color: "#0f293d" }}>
                {formType === "dataset" ? datasetForm.title : `${modelBundle.title} — ${activeModel.model_title}`}
              </h2>
              <p style={{ margin: 0, fontSize: "0.83rem", color: "#475569" }}>
                {formType === "dataset" ? datasetForm.subtitle : modelBundle.subtitle}
              </p>
            </div>
            <div style={{ textAlign: "right", fontSize: "0.79rem", color: "#334155" }}>
              <div><strong>Last Updated:</strong> {formType === "dataset" ? datasetForm.last_updated : modelBundle.last_updated}</div>
              <div><strong>Version:</strong> {formType === "dataset" ? datasetForm.form_version : modelBundle.document_version}</div>
              {formType === "model" && <div style={{ marginTop: "0.2rem" }}><span className="badge badge-teal">{activeModel.badge}</span></div>}
            </div>
          </div>

          {formType === "dataset" && (
            <div className="doc-meta-grid">
              {Object.entries(datasetForm.cover_metadata).map(([k, v]) => (
                <div key={k} className="doc-meta-item">
                  <span>{k.replace(/_/g, " ")}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="doc-notice-box">
          {formType === "dataset" ? datasetForm.confidentiality_notice : modelBundle.confidentiality_notice}
        </div>

        {/* Section Jump Pills */}
        <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "1rem" }}>
          {filteredSections.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="filter-pill"
              style={{ textDecoration: "none" }}
            >
              {sec.number}. {sec.title}
            </a>
          ))}
        </div>

        {/* Sections */}
        {filteredSections.map((sec) => (
          <section key={sec.id} id={sec.id} style={{ marginBottom: "1.35rem" }}>
            <div className="doc-section-header">
              <span>{sec.number}. {sec.title}</span>
              <span style={{ fontSize: "0.73rem", fontWeight: 600, opacity: 0.9 }}>
                {legend.map((l) => l.label).join(" / ")}
              </span>
            </div>

            <div className="table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th style={{ width: "20%" }}>Field</th>
                    <th style={{ width: "23%" }}>Guidance</th>
                    <th style={{ width: "42%" }}>Documented Value</th>
                    {legend.map((l) => (
                      <th key={l.key} className="audience-cell" title={l.full} style={{ width: "5%" }}>
                        {l.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sec.fields.map((f) => (
                    <tr key={f.id}>
                      <td><strong>{f.label}</strong></td>
                      <td style={{ fontSize: "0.77rem", color: "#52677a" }}>{f.description}</td>
                      <td>
                        {f.checkbox_options && (
                          <div className="doc-checkbox-list">
                            {f.checkbox_options.map((opt, idx) => (
                              <label
                                key={opt.label}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.3rem",
                                  fontSize: "0.75rem",
                                  cursor: editMode ? "pointer" : "default",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={opt.checked}
                                  disabled={!editMode}
                                  onChange={() => toggleCheckboxOption(sec.id, f.id, idx)}
                                />
                                <span>{opt.label}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        {editMode ? (
                          <textarea
                            rows={3}
                            value={f.value}
                            onChange={(e) => updateFieldValue(sec.id, f.id, e.target.value)}
                            style={{ width: "100%", fontFamily: "inherit", fontSize: "0.8rem", padding: "0.4rem", borderRadius: "6px", border: "1px solid #94a3b8" }}
                          />
                        ) : (
                          <div style={{ fontSize: "0.81rem", color: "#1e293b", whiteSpace: "pre-wrap" }}>{f.value}</div>
                        )}
                      </td>
                      {legend.map((l) => (
                        <td key={l.key} className="audience-cell">
                          <span className={`audience-check ${f.audience[l.key] ? "checked" : ""}`}>
                            {f.audience[l.key] ? "☒" : "☐"}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        {/* Change Log & Approvals (Dataset Form) */}
        {formType === "dataset" && (
          <>
            <section style={{ marginTop: "1.4rem" }}>
              <div className="doc-section-header">
                <span>Change log (newest first)</span>
              </div>
              <div className="table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th style={{ width: "12%" }}>Version</th>
                      <th style={{ width: "16%" }}>Date</th>
                      <th style={{ width: "48%" }}>Change</th>
                      <th style={{ width: "24%" }}>Approved by</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasetForm.change_log.map((c, idx) => (
                      <tr key={`${c.version}-${idx}`}>
                        <td className="mono"><strong>{c.version}</strong></td>
                        <td className="mono">{c.date}</td>
                        <td>{c.change}</td>
                        <td>{c.approved_by}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {editMode && (
                <form className="no-print" onSubmit={handleAddChangeLog} style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.65rem" }}>
                  <input value={newVer} onChange={(e) => setNewVer(e.target.value)} placeholder="Version" style={{ width: "80px", padding: "0.4rem", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
                  <input value={newChange} onChange={(e) => setNewChange(e.target.value)} placeholder="Describe change..." style={{ flex: "1 1 260px", padding: "0.4rem", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
                  <input value={newApprovedBy} onChange={(e) => setNewApprovedBy(e.target.value)} placeholder="Approved by" style={{ width: "180px", padding: "0.4rem", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
                  <button type="submit" className="btn btn-sm btn-primary">+ Add Entry</button>
                </form>
              )}
            </section>

            <section style={{ marginTop: "1.4rem" }}>
              <div className="doc-section-header">
                <span>Approval and sign-off</span>
              </div>
              <div className="table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th style={{ width: "24%" }}>Role</th>
                      <th style={{ width: "28%" }}>Name</th>
                      <th style={{ width: "30%" }}>Signature</th>
                      <th style={{ width: "18%" }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasetForm.approvals.map((ap, idx) => (
                      <tr key={ap.role}>
                        <td><strong>{ap.role}</strong></td>
                        <td>
                          {editMode ? (
                            <input value={ap.name} onChange={(e) => updateApproval(idx, "name", e.target.value)} style={{ width: "100%", padding: "0.3rem", border: "1px solid #cbd5e1", borderRadius: "4px" }} />
                          ) : ap.name}
                        </td>
                        <td>
                          {editMode ? (
                            <input value={ap.signature} onChange={(e) => updateApproval(idx, "signature", e.target.value)} style={{ width: "100%", padding: "0.3rem", border: "1px solid #cbd5e1", borderRadius: "4px" }} />
                          ) : <em>{ap.signature}</em>}
                        </td>
                        <td className="mono">
                          {editMode ? (
                            <input value={ap.date} onChange={(e) => updateApproval(idx, "date", e.target.value)} style={{ width: "100%", padding: "0.3rem", border: "1px solid #cbd5e1", borderRadius: "4px" }} />
                          ) : ap.date}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
};
