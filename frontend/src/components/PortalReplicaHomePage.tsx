import React, { useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CloudRain,
  ExternalLink,
  Landmark,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SindhGeospatialMap } from "./SindhGeospatialMap";
import type { LiveSindhData } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

type PortalTier = "pdma" | "ndma" | "ddma";

interface Props {
  snapshot: any;
  liveData: LiveSindhData | null;
  governanceMode: GovernanceMode;
  activeRole: string;
  apiBase: string;
  selectedDistrict: string;
  onSelectDistrict: (d: string) => void;
  onSelectUc: (ucId: string) => void;
  onGoToModelDemo: () => void;
  onGoToRelief: () => void;
  onGoToTrace: () => void;
  onInterventionLogged: () => void;
}

export const PortalReplicaHomePage: React.FC<Props> = ({
  snapshot,
  liveData,
  governanceMode,
  activeRole,
  apiBase,
  selectedDistrict,
  onSelectDistrict,
  onSelectUc,
  onGoToModelDemo,
  onGoToRelief,
  onGoToTrace,
  onInterventionLogged,
}) => {
  const [tier, setTier] = useState<PortalTier>("pdma");
  const [mapLayer, setMapLayer] = useState<"risk" | "inundation" | "vulnerability">("risk");

  const inst = snapshot.institutional_overview;
  const sd = snapshot.sindh_districts;
  const districts: any[] = sd?.districts || [];
  const chosenDist =
    districts.find((d) => d.name.toLowerCase() === (selectedDistrict || "Dadu").toLowerCase()) ||
    districts[0];

  const isUngov = governanceMode === "UNGOVERNED";
  const showGov = governanceMode !== "UNGOVERNED";
  const ndma = inst?.ndma_national;
  const pdma = inst?.pdma_sindh;
  const ddma = inst?.ddma_statutory;

  // DDMA intervention form state
  const [interventions, setInterventions] = useState<any[]>(pdma?.interventions || []);
  const [actionType, setActionType] = useState("BOAT_AND_RATION_PREPOSITIONING");
  const [units, setUnits] = useState("6 rescue boats, 1,200 ration packs");
  const [note, setNote] = useState("");
  const [officerId, setOfficerId] = useState("DDMA-SINDH-01");
  const [logMsg, setLogMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const canLog = ["NDMA_ADMINISTRATOR", "PDMA_DUTY_OFFICER", "DDMA_OFFICER"].includes(activeRole);

  const handleLogIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogMsg(null);
    if (!canLog) {
      setLogMsg({
        ok: false,
        text: `Role '${activeRole}' is read-only. Switch Role (top-right) to PDMA Officer, NDMA Admin, or DDMA Officer.`,
      });
      return;
    }
    if (isUngov) {
      setLogMsg({
        ok: false,
        text: "Without Governance mode: intervention logging & SHA-256 audit chain are disabled.",
      });
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/institutional/interventions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agency: `DDMA ${chosenDist.name} / PDMA Sindh`,
          district: chosenDist.name,
          action_type: actionType,
          units_deployed: units,
          note: note.trim(),
          officer_id: officerId,
          officer_role: activeRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLogMsg({ ok: false, text: json.detail || "Could not save intervention." });
        return;
      }
      setInterventions((prev) => [json.intervention, ...prev]);
      setNote("");
      setLogMsg({
        ok: true,
        text: `Saved ${json.intervention.intervention_id} to SHA-256 audit ledger (#${json.intervention.audit_seq}).`,
      });
      onInterventionLogged();
    } catch {
      const localRec = {
        intervention_id: `INT-LOCAL-${interventions.length + 1}`,
        agency: `DDMA ${chosenDist.name}`,
        district: chosenDist.name,
        action_type: actionType,
        units_deployed: units,
        status: "LOGGED_LOCAL",
        logged_by: officerId,
        note: note.trim(),
      };
      setInterventions((prev) => [localRec, ...prev]);
      setNote("");
      setLogMsg({ ok: true, text: `Saved locally (${localRec.intervention_id}). Start backend on :8000 to persist.` });
    }
  };

  return (
    <>
      {/* Clean 3-Tier Official Portal Switcher + Governance Layer Status */}
      <div className="card portal-tier-bar">
        <div className="portal-tier-pills" role="tablist" aria-label="Disaster management tier">
          <button
            type="button"
            className={`portal-tier-btn ${tier === "pdma" ? "active" : ""}`}
            onClick={() => setTier("pdma")}
          >
            <Building2 size={15} /> PDMA Sindh (PEOC)
          </button>
          <button
            type="button"
            className={`portal-tier-btn ${tier === "ndma" ? "active" : ""}`}
            onClick={() => setTier("ndma")}
          >
            <Landmark size={15} /> NDMA Federal (NEOC)
          </button>
          <button
            type="button"
            className={`portal-tier-btn ${tier === "ddma" ? "active" : ""}`}
            onClick={() => setTier("ddma")}
          >
            <Users size={15} /> DDMA District (DEOC)
          </button>
        </div>

        <div className={`gov-layer-strip ${isUngov ? "off" : "on"}`}>
          {isUngov ? (
            <>
              <AlertTriangle size={14} />
              <span><strong>Plain Replica (Without Governance):</strong> Static bulletins · No 90% uncertainty · No officer lock · No SHA-256 audit</span>
            </>
          ) : (
            <>
              <ShieldCheck size={14} />
              <span><strong>Nigehbaan Governance Layer ON:</strong> Firewall · 90% Bands · Fair Relief LP · Officer Sign-Off · SHA-256 Trace</span>
            </>
          )}
        </div>
      </div>

      {/* ================== TIER 1: PDMA SINDH (REPLICA OF pdma.gos.pk) ================== */}
      {tier === "pdma" && pdma && (
        <>
          {/* 3-Column PDMA Forest-Green Highlight Cards */}
          <div className="grid-3">
            {(pdma.highlight_cards || []).map((c: any) => (
              <div key={c.title} className="pdma-highlight-card">
                <div className="pdma-hl-tag">{c.tag}</div>
                <h3>{c.title}</h3>
                <p>{c.summary}</p>
                {showGov ? (
                  <span className="pdma-gov-chip">✓ {c.governed_badge}</span>
                ) : (
                  <span className="pdma-ungov-chip">✗ Static PDF only — no AI governance</span>
                )}
              </div>
            ))}
          </div>

          {/* Core 2-Column Workspace: Map + Stacked Green Advisories */}
          <div className="grid-2" style={{ gridTemplateColumns: "1.35fr 1fr", alignItems: "start" }}>
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
                <div>
                  <h3 style={{ margin: 0, color: "#0f293d" }}>Sindh Flood Activity Map (30 Districts)</h3>
                  <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Selected: <strong>{chosenDist?.name}</strong> ({chosenDist?.risk_category}) — click any district or pilot UC
                  </div>
                </div>
                <div className="filter-pills">
                  <button type="button" className={`filter-pill ${mapLayer === "risk" ? "active" : ""}`} onClick={() => setMapLayer("risk")}>Risk</button>
                  <button type="button" className={`filter-pill ${mapLayer === "inundation" ? "active" : ""}`} onClick={() => setMapLayer("inundation")}>Inundation</button>
                  <button type="button" className={`filter-pill ${mapLayer === "vulnerability" ? "active" : ""}`} onClick={() => setMapLayer("vulnerability")}>Vulnerability</button>
                </div>
              </div>

              <SindhGeospatialMap
                geojson={sd.geojson}
                hydrology={sd.hydrology}
                pilotUcs={liveData?.union_councils || []}
                layerMode={mapLayer}
                selectedDistrict={chosenDist?.name || ""}
                height={360}
                onSelectDistrict={onSelectDistrict}
                onSelectUc={onSelectUc}
              />

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={onGoToModelDemo}>
                  Run Live AI Model →
                </button>
                <button type="button" className="btn btn-sm" onClick={onGoToRelief}>
                  Equitable Relief &amp; Approval →
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setTier("ddma")}>
                  Open DDMA {chosenDist?.name} →
                </button>
              </div>
            </div>

            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                <h3 style={{ margin: 0, color: "#0f293d" }}>Alerts &amp; Advisories</h3>
                <a href="https://pdma.gos.pk/" target="_blank" rel="noreferrer" className="advisory-source-link">
                  pdma.gos.pk <ExternalLink size={11} />
                </a>
              </div>

              <div className="pdma-advisory-stack">
                {(pdma.advisories_feed || []).map((adv: any) => (
                  <div key={adv.id} className="pdma-advisory-row">
                    <div className="pdma-adv-top">
                      <strong>{adv.title}</strong>
                      <span className="pdma-adv-date">{adv.date}</span>
                    </div>
                    {isUngov ? (
                      <div className="pdma-adv-sub ungov">{adv.baseline_text}</div>
                    ) : (
                      <div className="pdma-adv-sub gov">
                        {governanceMode === "COMPARE" && (
                          <div style={{ opacity: 0.85, fontSize: "0.7rem", marginBottom: "0.18rem" }}>
                            Baseline: {adv.baseline_text}
                          </div>
                        )}
                        <strong>+ Governance Layer:</strong> {adv.governed_meta}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Compact Hazards in Sindh Strip */}
              <div style={{ marginTop: "0.85rem", paddingTop: "0.7rem", borderTop: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.73rem", fontWeight: 700, color: "#475569", marginBottom: "0.35rem" }}>
                  HAZARDS MONITORED IN SINDH
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {(pdma.sindh_hazards || []).map((h: string) => (
                    <span key={h} className="badge badge-green">
                      <CloudRain size={11} /> {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Compact Barrage Advisories (Mock Connector) */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem" }}>
              <h3 style={{ margin: 0, color: "#0f293d", fontSize: "0.96rem" }}>Indus Barrage Status (Mock Connector — No Official WAPDA API)</h3>
              <button type="button" className="btn btn-sm" onClick={onGoToTrace}>Inspect Traceability →</button>
            </div>
            <div className="grid-3" style={{ marginBottom: 0 }}>
              {(pdma.barrage_advisories || []).map((b: any) => (
                <div key={b.barrage} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0.65rem 0.85rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ color: "#0f293d", fontSize: "0.88rem" }}>{b.barrage}</strong>
                    <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{b.location}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="mono" style={{ fontWeight: 700, fontSize: "0.85rem" }}>{b.inflow_cusecs_mock.toLocaleString()} cs</div>
                    <span className="badge badge-amber" style={{ fontSize: "0.66rem" }}>{b.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ================== TIER 2: NDMA FEDERAL (REPLICA OF ndma.gov.pk) ================== */}
      {tier === "ndma" && ndma && (
        <>
          {/* Authentic NDMA 12-Month Seasonal Hazard Calendar Strip */}
          <div className="card" style={{ padding: "0.85rem 1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem" }}>
              <div>
                <h3 style={{ margin: 0, color: "#0f293d", fontSize: "0.98rem" }}>NDMA Seasonal Hazard Calendar &amp; DEW Bulletins</h3>
                <div style={{ fontSize: "0.74rem", color: "#64748b" }}>
                  Replicates the top Winter/Summer hazard calendar &amp; DEW-1..DEW-4 badges from{" "}
                  <a href="https://www.ndma.gov.pk/" target="_blank" rel="noreferrer" style={{ color: "#1d4ed8" }}>ndma.gov.pk ↗</a>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.4rem", fontSize: "0.72rem" }}>
                <span className="badge badge-blue">Winter Hazards (Oct–Mar)</span>
                <span className="badge badge-amber">Summer Hazards (Apr–Sep)</span>
              </div>
            </div>
            <div className="hazard-cal-grid">
              {(ndma.seasonal_hazard_calendar || []).map((m: any) => (
                <div key={m.month} className={`hazard-cal-cell ${m.season_type === "Summer" ? "summer" : "winter"}`}>
                  <div className="hc-month">{m.month}</div>
                  <div className="hc-name">{m.hazards}</div>
                  {m.dew_badge && <span className="hc-dew">{m.dew_badge}</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Emergency Tier</div>
              <div className="kpi-value" style={{ fontSize: "1rem", color: "#b42318" }}>{ndma.emergency_tier}</div>
              <div className="kpi-sub">NEOC Sindh Coordination</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Sindh Calamity-Hit (2022)</div>
              <div className="kpi-value">{ndma.sindh_calamity_hit_2022}</div>
              <div className="kpi-sub">Official NDMA/PDMA count</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Sindh Population (2023)</div>
              <div className="kpi-value">{(ndma.sindh_population_2023 / 1e6).toFixed(2)}M</div>
              <div className="kpi-sub">PBS 7th Census aggregate</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">NDMA Helplines</div>
              <div className="kpi-value" style={{ fontSize: "0.95rem" }}>{ndma.helplines?.uan}</div>
              <div className="kpi-sub">WhatsApp: {ndma.helplines?.whatsapp}</div>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <h3 style={{ margin: "0 0 0.55rem", color: "#0f293d" }}>DEW Bulletins: Plain Replica vs Governance Layer</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>DEW</th>
                      <th>Bulletin</th>
                      {governanceMode !== "GOVERNED" && <th style={{ color: "#b42318" }}>Without Gov</th>}
                      {showGov && <th style={{ color: "#0b6b46" }}>With Nigehbaan Gov</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(ndma.dew_bulletins || []).map((b: any) => (
                      <tr key={b.id}>
                        <td className="mono"><strong>{b.id}</strong></td>
                        <td><strong>{b.title}</strong></td>
                        {governanceMode !== "GOVERNED" && <td style={{ fontSize: "0.75rem", color: "#b42318" }}>{b.baseline_format}</td>}
                        {showGov && <td style={{ fontSize: "0.75rem", color: "#0b6b46" }}>{b.governed_overlay}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 0.55rem", color: "#0f293d" }}>Federal Reserve Stockpile vs Sindh Request</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Available</th>
                      <th>Requested</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(ndma.federal_reserve_inventory || []).map((it: any) => {
                      const pct = Math.min(100, Math.round((it.available / Math.max(1, it.requested_sindh)) * 100));
                      return (
                        <tr key={it.item}>
                          <td><strong>{it.item}</strong></td>
                          <td className="mono">{it.available.toLocaleString()}</td>
                          <td className="mono">{it.requested_sindh.toLocaleString()}</td>
                          <td><span className={`badge ${pct >= 100 ? "badge-green" : "badge-amber"}`}>{pct}%</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================== TIER 3: DDMA DISTRICT (UPGRADE OF pdma.gos.pk/ddma/) ================== */}
      {tier === "ddma" && ddma && (
        <>
          <div className="card" style={{ borderLeft: "5px solid #216e3f" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
              <div style={{ flex: "1 1 360px" }}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.25rem" }}>
                  <span className="badge badge-green">NDMA Act, 2010</span>
                  <a href={ddma.source_url} target="_blank" rel="noreferrer" className="advisory-source-link">
                    pdma.gos.pk/ddma/ <ExternalLink size={11} />
                  </a>
                </div>
                <h3 style={{ margin: "0 0 0.25rem", color: "#0f293d" }}>
                  DDMA {chosenDist?.name} — District Emergency Operations Centre (DEOC)
                </h3>
                <p className="card-subtitle" style={{ marginBottom: 0 }}>{ddma.gap_addressed}</p>
              </div>
              <select
                className="role-select"
                value={chosenDist?.name || "Dadu"}
                onChange={(e) => onSelectDistrict(e.target.value)}
                aria-label="Select Sindh district DDMA"
              >
                {districts.map((d) => (
                  <option key={d.district_id} value={d.name}>
                    DDMA {d.name} ({d.risk_category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <h3 style={{ margin: "0 0 0.5rem", color: "#0f293d" }}>
                Statutory DDMA Composition (NDMA Act 2010)
              </h3>
              <p className="card-subtitle" style={{ fontSize: "0.75rem" }}>
                Replaces the static PNG committee table on <code>pdma.gos.pk/ddma/</code> with clear AI governance accountability seats.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Representative</th>
                      <th>Role</th>
                      {showGov && <th>AI Governance Accountability</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(ddma.statutory_composition || []).map((row: any) => (
                      <tr key={row.seat}>
                        <td><strong>{row.seat}</strong></td>
                        <td><span className="badge badge-blue">{row.role}</span></td>
                        {showGov && <td style={{ fontSize: "0.74rem", color: "#334155" }}>{row.governance_function}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 0.5rem", color: "#0f293d" }}>Log District Field Intervention</h3>
              {logMsg && (
                <div className={`alert-box ${logMsg.ok ? "alert-success" : "alert-error"}`}>{logMsg.text}</div>
              )}
              <form onSubmit={handleLogIntervention} style={{ marginBottom: "0.9rem" }}>
                <div className="form-grid">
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
                <div className="field" style={{ marginBottom: "0.5rem" }}>
                  <label>Units Deployed</label>
                  <input value={units} onChange={(e) => setUnits(e.target.value)} />
                </div>
                <div className="field" style={{ marginBottom: "0.6rem" }}>
                  <label>Field Verification Note</label>
                  <textarea
                    rows={2}
                    placeholder={`Record field verification or relief camp action in ${chosenDist?.name}...`}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    style={{ width: "100%", padding: "0.45rem", borderRadius: "8px", border: "1px solid #cbd5e1", fontFamily: "inherit" }}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <CheckCircle2 size={13} /> Save Audited Intervention
                </button>
              </form>

              <h4 style={{ margin: "0.3rem 0 0.45rem", fontSize: "0.84rem", color: "#0f293d" }}>Recent Interventions</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                {interventions.slice(0, 4).map((iv: any) => (
                  <div key={iv.intervention_id} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.5rem 0.65rem", fontSize: "0.75rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong><span className="mono">{iv.intervention_id}</span> · {iv.district}</strong>
                      <span className="badge badge-green">{iv.status}</span>
                    </div>
                    <div style={{ color: "#334155" }}>{iv.units_deployed}</div>
                    <div style={{ color: "#64748b" }}>{iv.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Honest Academic Prototype Disclaimer */}
      <div className="alert-box alert-warning" style={{ fontSize: "0.78rem", marginTop: "0.2rem" }}>
        <strong>Research Prototype Notice:</strong> Nigehbaan replicates the public structure of{" "}
        <a href="https://www.ndma.gov.pk/" target="_blank" rel="noreferrer">ndma.gov.pk</a>,{" "}
        <a href="https://pdma.gos.pk/" target="_blank" rel="noreferrer">pdma.gos.pk</a>, and{" "}
        <a href="https://pdma.gos.pk/ddma/" target="_blank" rel="noreferrer">pdma.gos.pk/ddma/</a>{" "}
        to demonstrate an enforceable AI Governance Layer. No official live government API connection is claimed; official public warnings remain solely with PMD, NDMA &amp; PDMA Sindh (24/7 Helpline: <strong>1736</strong>).
      </div>
    </>
  );
};
