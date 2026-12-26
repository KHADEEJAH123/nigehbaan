import React, { useState } from "react";
import { Building2, CheckCircle2, ShieldAlert, Truck } from "lucide-react";

interface Props {
  snapshot: any;
  apiBase: string;
  activeRole: string;
  onInterventionLogged: () => void;
}

export const NdmaPdmaPage: React.FC<Props> = ({ snapshot, apiBase, activeRole, onInterventionLogged }) => {
  const inst = snapshot.institutional_overview;
  const [view, setView] = useState<"pdma" | "ndma">("pdma");
  const [interventions, setInterventions] = useState<any[]>(inst?.pdma_sindh?.interventions || []);

  const [agency, setAgency] = useState("DDMA Dadu / PDMA Sindh");
  const [district, setDistrict] = useState("Dadu");
  const [actionType, setActionType] = useState("BOAT_AND_RATION_PREPOSITIONING");
  const [units, setUnits] = useState("6 rescue boats, 1,200 ration kits");
  const [note, setNote] = useState("");
  const [officerId, setOfficerId] = useState("PDMA-SINDH-DO-04");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const canLog = ["NDMA_ADMINISTRATOR", "PDMA_DUTY_OFFICER", "DDMA_OFFICER"].includes(activeRole);

  const submitIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!canLog) {
      setMsg({ ok: false, text: `Role '${activeRole}' is read-only. Switch to NDMA Admin, PDMA Officer, or DDMA Officer to log field interventions.` });
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/institutional/interventions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agency,
          district,
          action_type: actionType,
          units_deployed: units,
          note,
          officer_id: officerId,
          officer_role: activeRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: json.detail || "Could not log intervention." });
        return;
      }
      setInterventions((prev) => [json.intervention, ...prev]);
      setNote("");
      setMsg({ ok: true, text: `Intervention ${json.intervention.intervention_id} logged & SHA-256 audited (#${json.intervention.audit_seq}).` });
      onInterventionLogged();
    } catch {
      const localRec = {
        intervention_id: `INT-LOCAL-${interventions.length + 1}`,
        agency,
        district,
        action_type: actionType,
        units_deployed: units,
        status: "LOGGED_LOCAL",
        logged_by: officerId,
        timestamp_utc: new Date().toISOString(),
        note,
      };
      setInterventions((prev) => [localRec, ...prev]);
      setNote("");
      setMsg({ ok: true, text: `Logged locally (${localRec.intervention_id}); start backend on port 8000 for persistent SHA-256 ledger sync.` });
    }
  };

  if (!inst) return null;
  const ndma = inst.ndma_national;
  const pdma = inst.pdma_sindh;

  return (
    <>
      {/* Transparent Mock Connector Disclaimer */}
      <div className="alert-box alert-warning" style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
        <div>
          <strong>Institutional Connector Notice ({inst.connector_disclaimer.mode}):</strong>{" "}
          {inst.connector_disclaimer.message}
        </div>
      </div>

      {/* Header Toggle: PDMA Sindh vs NDMA National */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0, color: "#0f293d" }}>NDMA &amp; PDMA Sindh Disaster Governance Integration</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Structured around Pakistan&apos;s <strong>National Disaster Management Act, 2010</strong> (National NDMA → Provincial PDMA Sindh → 30 District DDMAs).
            </p>
          </div>
          <div className="filter-pills">
            <button type="button" className={`filter-pill ${view === "pdma" ? "active" : ""}`} onClick={() => setView("pdma")}>
              <Building2 size={13} /> PDMA Sindh (PEOC)
            </button>
            <button type="button" className={`filter-pill ${view === "ndma" ? "active" : ""}`} onClick={() => setView("ndma")}>
              <Truck size={13} /> NDMA National (NEOC)
            </button>
          </div>
        </div>
      </div>

      {/* 3-Tier Mandate Cards */}
      <div className="grid-3" style={{ marginBottom: "1rem" }}>
        {inst.governance_hierarchy.map((tier: any) => (
          <div className="card" key={tier.tier} style={{ padding: "0.9rem 1rem" }}>
            <span className="badge badge-blue" style={{ marginBottom: "0.35rem" }}>{tier.tier} Tier</span>
            <h4 style={{ margin: "0.15rem 0", color: "#0f293d", fontSize: "0.92rem" }}>{tier.body}</h4>
            <div style={{ fontSize: "0.73rem", color: "#0b6b46", fontWeight: 600, marginBottom: "0.25rem" }}>{tier.chair}</div>
            <p style={{ margin: 0, fontSize: "0.76rem", color: "#475569" }}>{tier.mandate}</p>
          </div>
        ))}
      </div>

      {view === "ndma" ? (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">National Emergency Tier</div>
              <div className="kpi-value" style={{ fontSize: "1rem", color: "#b42318" }}>{ndma.emergency_tier}</div>
              <div className="kpi-sub">NEOC Sindh Coordination</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Calamity-Hit (2022)</div>
              <div className="kpi-value">{ndma.sindh_calamity_hit_2022}</div>
              <div className="kpi-sub">Official PDMA/NDMA count</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Sindh Population (2023)</div>
              <div className="kpi-value">{(ndma.sindh_population_2023 / 1e6).toFixed(2)}M</div>
              <div className="kpi-sub">PBS 7th Census aggregate</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Est. Affected Residents</div>
              <div className="kpi-value" style={{ color: "#b45309" }}>{(ndma.estimated_affected / 1e6).toFixed(2)}M</div>
              <div className="kpi-sub">2022 replay total</div>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <h3 style={{ margin: "0 0 0.6rem", color: "#0f293d" }}>Federal Reserve Inventory vs Sindh Request</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Relief Item</th>
                      <th>Available Reserve</th>
                      <th>Sindh Requested</th>
                      <th>Coverage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ndma.federal_reserve_inventory.map((it: any) => {
                      const pct = Math.min(100, Math.round((it.available / Math.max(1, it.requested_sindh)) * 100));
                      return (
                        <tr key={it.item}>
                          <td><strong>{it.item}</strong></td>
                          <td className="mono">{it.available.toLocaleString()} {it.unit}</td>
                          <td className="mono">{it.requested_sindh.toLocaleString()} {it.unit}</td>
                          <td><span className={`badge ${pct >= 100 ? "badge-green" : "badge-amber"}`}>{pct}%</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 0.6rem", color: "#0f293d" }}>High-Priority National Alerts (Top 10 Districts)</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>District</th>
                      <th>Risk</th>
                      <th>Est. Affected</th>
                      <th>Escalation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ndma.high_priority_alerts.map((a: any) => (
                      <tr key={a.district}>
                        <td><strong>{a.district}</strong></td>
                        <td><span className={`badge ${a.risk_category === "Critical Risk" ? "badge-red" : "badge-amber"}`}>{a.risk_category}</span></td>
                        <td className="mono">{a.affected_est.toLocaleString()}</td>
                        <td style={{ fontSize: "0.74rem" }}>{a.escalation_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Critical Risk Districts</div>
              <div className="kpi-value" style={{ color: "#b42318" }}>{pdma.risk_counts.critical}</div>
              <div className="kpi-sub">Immediate evacuation posture</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">High Risk Districts</div>
              <div className="kpi-value" style={{ color: "#d97706" }}>{pdma.risk_counts.high}</div>
              <div className="kpi-sub">Pre-position boats &amp; kits</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Moderate / Low</div>
              <div className="kpi-value">{pdma.risk_counts.moderate} / {pdma.risk_counts.low}</div>
              <div className="kpi-sub">Routine PEOC watch</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Field Interventions</div>
              <div className="kpi-value" style={{ color: "#0b6b46" }}>{interventions.length}</div>
              <div className="kpi-sub">Audited district actions</div>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <h3 style={{ margin: "0 0 0.45rem", color: "#0f293d" }}>Sindh Barrage Advisories (Mock Connector)</h3>
              <div className="table-wrap" style={{ marginBottom: "0.9rem" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Barrage</th>
                      <th>Flow (Cusecs)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pdma.barrage_advisories.map((b: any) => (
                      <tr key={b.barrage}>
                        <td><strong>{b.barrage}</strong><div style={{ fontSize: "0.7rem", color: "#64748b" }}>{b.location}</div></td>
                        <td className="mono">{b.inflow_cusecs_mock.toLocaleString()}</td>
                        <td><span className="badge badge-amber">{b.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h3 style={{ margin: "0 0 0.45rem", color: "#0f293d" }}>Log District Field Intervention</h3>
              {msg && <div className={`alert-box ${msg.ok ? "alert-success" : "alert-error"}`}>{msg.text}</div>}
              <form onSubmit={submitIntervention}>
                <div className="form-grid">
                  <div className="field">
                    <label>Agency</label>
                    <input value={agency} onChange={(e) => setAgency(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>District</label>
                    <input value={district} onChange={(e) => setDistrict(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Action Type</label>
                    <select value={actionType} onChange={(e) => setActionType(e.target.value)}>
                      <option value="BOAT_AND_RATION_PREPOSITIONING">Boat &amp; Ration Pre-positioning</option>
                      <option value="DEWATERING_PUMP_DEPLOYMENT">Dewatering Pump Deployment</option>
                      <option value="MEDICAL_CAMP_SETUP">Medical Camp Setup</option>
                      <option value="LHW_AND_MOSQUE_ALERT_CASCADE">LHW &amp; Mosque Alert Cascade</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Officer ID ({activeRole})</label>
                    <input value={officerId} onChange={(e) => setOfficerId(e.target.value)} />
                  </div>
                </div>
                <div className="field" style={{ marginBottom: "0.55rem" }}>
                  <label>Units Deployed</label>
                  <input value={units} onChange={(e) => setUnits(e.target.value)} />
                </div>
                <div className="field" style={{ marginBottom: "0.65rem" }}>
                  <label>Field Note</label>
                  <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe dispatch verification, road access, or relief camp status..." style={{ width: "100%", padding: "0.45rem", borderRadius: "8px", border: "1px solid #cbd5e1", fontFamily: "inherit" }} />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <CheckCircle2 size={13} /> Record Audited Intervention
                </button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 0.55rem", color: "#0f293d" }}>Recent Interventions &amp; 30-District Readiness</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.9rem" }}>
                {interventions.slice(0, 5).map((iv: any) => (
                  <div key={iv.intervention_id} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.55rem 0.7rem", fontSize: "0.77rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong><span className="mono">{iv.intervention_id}</span> · {iv.district} ({iv.agency})</strong>
                      <span className="badge badge-green">{iv.status}</span>
                    </div>
                    <div style={{ color: "#334155", marginTop: "0.15rem" }}>{iv.units_deployed}</div>
                    <div style={{ color: "#64748b", marginTop: "0.1rem" }}>{iv.note}</div>
                  </div>
                ))}
              </div>

              <div className="table-wrap" style={{ maxHeight: "260px", overflowY: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>District</th>
                      <th>Risk</th>
                      <th>Inund.</th>
                      <th>Packs Needed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pdma.district_readiness.slice(0, 15).map((d: any) => (
                      <tr key={d.district_id}>
                        <td><strong>{d.name}</strong></td>
                        <td><span className={`badge ${d.risk_category === "Critical Risk" ? "badge-red" : d.risk_category === "High Risk" ? "badge-amber" : "badge-blue"}`}>{d.risk_category.replace(" Risk", "")}</span></td>
                        <td className="mono">{d.inundation_pct}%</td>
                        <td className="mono">{d.relief_packs_needed.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Connector Interface Spec */}
      <div className="card">
        <h3 style={{ margin: "0 0 0.5rem", color: "#0f293d" }}>Authorized Integration Connector Interfaces (API Contract)</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Endpoint Contract</th>
                <th>Purpose</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {inst.connector_disclaimer.connector_interfaces.map((ci: any) => (
                <tr key={ci.endpoint}>
                  <td className="mono" style={{ fontSize: "0.78rem" }}>{ci.endpoint}</td>
                  <td>{ci.purpose}</td>
                  <td><span className={`badge ${ci.status === "LOCAL_AUDITED_MVP" ? "badge-green" : "badge-amber"}`}>{ci.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
