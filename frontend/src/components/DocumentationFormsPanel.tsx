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
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    "ds-sec-1": true,
    "m-sec-1": true,
    "s-sec-1": true,
    "r-sec-1": true,
  });

  const [datasetForm, setDatasetForm] = useState<DatasetGovernanceForm>(() =>
    loadStored(DS_STORAGE_KEY, DEFAULT_DATASET_GOVERNANCE_FORM)
  );
  const [modelBundle, setModelBundle] = useState<ModelDocumentationFormsBundle>(() =>
    loadStored(MODEL_STORAGE_KEY, DEFAULT_MODEL_DOCUMENTATION_FORMS)
  );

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
  const allOpen = filteredSections.length > 0 && filteredSections.every((s) => Boolean(openSections[s.id]));

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllSectionsOpen = (val: boolean) => {
    const next: Record<string, boolean> = { ...openSections };
    activeSections.forEach((s) => {
      next[s.id] = val;
    });
    setOpenSections(next);
  };

  const persistDataset = (next: DatasetGovernanceForm) => {
    setDatasetForm(next);
    try {
      localStorage.setItem(DS_STORAGE_KEY, JSON.stringify(next));
      setSaveNote("Saved ✓");
      setTimeout(() => setSaveNote(null), 1500);
    } catch {
      // ignore storage errors
    }
  };

  const persistModels = (next: ModelDocumentationFormsBundle) => {
    setModelBundle(next);
    try {
      localStorage.setItem(MODEL_STORAGE_KEY, JSON.stringify(next));
      setSaveNote("Saved ✓");
      setTimeout(() => setSaveNote(null), 1500);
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
    setSaveNote("Reset");
    setTimeout(() => setSaveNote(null), 1500);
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
      <div className="card no-print">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${formType === "dataset" ? "active" : ""}`}
              onClick={() => { setFormType("dataset"); setAudienceFilter("ALL"); }}
            >
              Dataset Form (AI 5010 · 9 Sections)
            </button>
            <button
              type="button"
              className={`filter-pill ${formType === "model" ? "active" : ""}`}
              onClick={() => { setFormType("model"); setAudienceFilter("ALL"); }}
            >
              Model Form (EU Measure 1.1 · 8 Sections)
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            {saveNote && <span className="badge badge-green">{saveNote}</span>}
            <button type="button" className={`btn btn-sm ${editMode ? "btn-primary" : ""}`} onClick={() => setEditMode((v) => !v)}>
              {editMode ? "✓ Done Editing" : "✎ Edit"}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleDownloadMd}>.md</button>
            <button type="button" className="btn btn-sm" onClick={handleDownloadJson}>.json</button>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>Print / PDF</button>
            <button type="button" className="btn btn-sm" onClick={resetFormDefaults}>Reset</button>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginTop: "0.75rem", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
            {formType === "model" && (
              <select
                className="role-select"
                value={modelKey}
                onChange={(e) => setModelKey(e.target.value)}
                aria-label="Select model"
                style={{ marginRight: "0.4rem" }}
              >
                {modelBundle.models.map((m) => (
                  <option key={m.model_key} value={m.model_key}>{m.model_title}</option>
                ))}
              </select>
            )}
            <button type="button" className={`filter-pill ${audienceFilter === "ALL" ? "active" : ""}`} onClick={() => setAudienceFilter("ALL")}>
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

          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="search"
              placeholder="Search fields..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: "0.36rem 0.65rem", border: "1px solid #cbd5e1", borderRadius: "8px", width: "190px", fontSize: "0.81rem", fontFamily: "inherit" }}
            />
            <button type="button" className="btn btn-sm" onClick={() => setAllSectionsOpen(!allOpen)}>
              {allOpen ? "Collapse All" : "Expand All"}
            </button>
          </div>
        </div>
      </div>

      {/* Printable Form Container */}
      <div className="card doc-print-sheet">
        <div className="doc-cover-card">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#0f293d" }}>
                {formType === "dataset" ? datasetForm.title : `${modelBundle.title} — ${activeModel.model_title}`}
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem", color: "#475569" }}>
                {formType === "dataset"
                  ? "Khadeejah Ashraf (25K-7606) · AI 5010 · FAST-NUCES Karachi · Dr. Muhammad Farrukh Shahid"
                  : `${activeModel.badge} · EU GPAI Code of Practice Measure 1.1`}
              </p>
            </div>
            <div style={{ fontSize: "0.78rem", color: "#475569" }}>
              <strong>Showing:</strong> {visibleFields}/{totalFields} fields · <strong>Updated:</strong>{" "}
              {formType === "dataset" ? datasetForm.last_updated : modelBundle.last_updated}
            </div>
          </div>
        </div>

        <div className="doc-notice-box" style={{ fontSize: "0.75rem", padding: "0.45rem 0.75rem" }}>
          {formType === "dataset" ? datasetForm.confidentiality_notice : modelBundle.confidentiality_notice}
        </div>

        {/* Collapsible Section Accordions */}
        {filteredSections.map((sec) => {
          const isOpen = Boolean(search.trim()) || Boolean(openSections[sec.id]);
          return (
            <section key={sec.id} className={`doc-accordion ${isOpen ? "open" : ""}`}>
              <button
                type="button"
                className="doc-accordion-btn"
                onClick={() => toggleSection(sec.id)}
              >
                <span>
                  {sec.number}. {sec.title}{" "}
                  <span style={{ opacity: 0.72, fontWeight: 500, fontSize: "0.78rem" }}>
                    ({sec.fields.length} fields)
                  </span>
                </span>
                <span className="no-print" style={{ fontSize: "0.85rem" }}>{isOpen ? "▾" : "▸"}</span>
              </button>

              <div className={`doc-accordion-body ${isOpen ? "open" : ""}`}>
                <div className="table-wrap">
                  <table className="doc-table">
                    <thead>
                      <tr>
                        <th style={{ width: "28%" }}>Field</th>
                        <th style={{ width: "57%" }}>Documented Value</th>
                        <th style={{ width: "15%", textAlign: "center" }}>
                          {legend.map((l) => l.label).join(" / ")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.fields.map((f) => (
                        <tr key={f.id}>
                          <td>
                            <strong style={{ color: "#0f293d", fontSize: "0.82rem" }}>{f.label}</strong>
                            <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.12rem" }}>
                              {f.description}
                            </div>
                          </td>
                          <td>
                            {f.checkbox_options && (
                              <div className="doc-checkbox-list">
                                {f.checkbox_options.map((opt, idx) => (
                                  <label
                                    key={opt.label}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "0.28rem",
                                      fontSize: "0.74rem",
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
                                rows={2}
                                value={f.value}
                                onChange={(e) => updateFieldValue(sec.id, f.id, e.target.value)}
                                style={{ width: "100%", fontFamily: "inherit", fontSize: "0.8rem", padding: "0.35rem", borderRadius: "6px", border: "1px solid #94a3b8" }}
                              />
                            ) : (
                              <div style={{ fontSize: "0.8rem", color: "#1e293b" }}>{f.value}</div>
                            )}
                          </td>
                          <td className="audience-cell">
                            <div style={{ display: "flex", justifyContent: "center", gap: "0.45rem" }}>
                              {legend.map((l) => (
                                <span
                                  key={l.key}
                                  title={l.full}
                                  className={`audience-check ${f.audience[l.key] ? "checked" : ""}`}
                                >
                                  {f.audience[l.key] ? "☒" : "☐"}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          );
        })}

        {/* Change Log & Approvals (Dataset Form) */}
        {formType === "dataset" && (
          <div className="grid-2" style={{ marginTop: "1.1rem", marginBottom: 0 }}>
            <section>
              <div className="doc-section-header">Change Log</div>
              <div className="table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>Ver</th>
                      <th>Date</th>
                      <th>Summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasetForm.change_log.map((c, idx) => (
                      <tr key={`${c.version}-${idx}`}>
                        <td className="mono"><strong>{c.version}</strong></td>
                        <td className="mono" style={{ whiteSpace: "nowrap" }}>{c.date}</td>
                        <td style={{ fontSize: "0.78rem" }}>{c.change}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {editMode && (
                <form className="no-print" onSubmit={handleAddChangeLog} style={{ display: "flex", gap: "0.4rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                  <input value={newVer} onChange={(e) => setNewVer(e.target.value)} placeholder="Ver" style={{ width: "60px", padding: "0.3rem", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
                  <input value={newChange} onChange={(e) => setNewChange(e.target.value)} placeholder="Change note..." style={{ flex: 1, minWidth: "140px", padding: "0.3rem", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
                  <input value={newApprovedBy} onChange={(e) => setNewApprovedBy(e.target.value)} placeholder="Approved by" style={{ width: "120px", padding: "0.3rem", border: "1px solid #cbd5e1", borderRadius: "6px" }} />
                  <button type="submit" className="btn btn-sm btn-primary">+ Add</button>
                </form>
              )}
            </section>

            <section>
              <div className="doc-section-header">Approval &amp; Sign-Off</div>
              <div className="table-wrap">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Name</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasetForm.approvals.map((ap, idx) => (
                      <tr key={ap.role}>
                        <td style={{ fontSize: "0.79rem" }}><strong>{ap.role}</strong></td>
                        <td style={{ fontSize: "0.78rem" }}>
                          {editMode ? (
                            <input value={ap.name} onChange={(e) => updateApproval(idx, "name", e.target.value)} style={{ width: "100%", padding: "0.25rem", border: "1px solid #cbd5e1", borderRadius: "4px" }} />
                          ) : ap.name}
                        </td>
                        <td className="mono" style={{ fontSize: "0.76rem", whiteSpace: "nowrap" }}>
                          {editMode ? (
                            <input value={ap.date} onChange={(e) => updateApproval(idx, "date", e.target.value)} style={{ width: "90px", padding: "0.25rem", border: "1px solid #cbd5e1", borderRadius: "4px" }} />
                          ) : ap.date}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
};
