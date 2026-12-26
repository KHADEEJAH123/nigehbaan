import React, { useEffect, useMemo, useState } from "react";
import { Radio, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { downloadTextFile, type GovernanceMode } from "../data/governanceData";
import type { LiveSindhData } from "../data/liveClient";

interface Props {
  auditEntries: any[];
  liveData?: LiveSindhData | null;
  tamperSimulated: boolean;
  chainVerified: boolean;
  chainMessage: string;
  governanceMode: GovernanceMode;
  initialSearch?: string;
  backendConnected?: boolean;
  isLiveAudit?: boolean;
  onRefreshLogs?: () => void;
  onJumpToLiveModel?: (ucId: string) => void;
  redTeamResults: readonly any[];
  onSimulateTamper: () => void;
  onRestoreChain: () => void;
}

const DEFAULT_MANIFESTS = {
  dataset: {
    id: "nigehbaan-sindh-flood-benchmark-v1.0",
    version: "1.0.0",
    sha256: "77ad1cc3528467e1247e14cc0a813e020bcfb2ee978d1cc82f915e980195d0ab",
  },
  models: {
    lstm: { id: "nigehbaan-lstm-forecaster", version: "1.0.0", sha256: "9d6d848a9d6ed97c620ec19e844c4dca7796496f24895f42c4904831753a5e9d" },
    sar_unet: { id: "nigehbaan-sar-unet", version: "1.0.0", sha256: "3536e6a7ab3cb09f74613e87f9dda368f5f2ccb8f3b2f5c30b993080e99b98b8" },
    relief_lp: { id: "nigehbaan-fair-relief-lp", version: "1.0.0", sha256: "9a195f5e0807b73645cf9450463a0a1712c3a42036412eca3b3b63b7a0acce3b" },
  },
};

function formatPktTime(iso: string): string {
  try {
    const dt = new Date(iso);
    return dt.toLocaleTimeString("en-PK", {
      timeZone: "Asia/Karachi",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch {
    return String(iso || "").slice(11, 19);
  }
}

function summarizeEntry(entry: any): {
  label: string;
  badgeClass: string;
  summary: string;
  group: "APPROVALS" | "BLOCKED" | "MODEL" | "OTHER";
} {
  const p = entry.payload || {};
  switch (entry.event_type) {
    case "HITL_DECISION_SIGNED":
      return {
        label: "✓ Approved / Signed",
        badgeClass: "badge-green",
        summary: `${p.uc_id || ""} (${p.district || ""}) · ${Number(p.final_packs ?? 0).toLocaleString()} kits · "${String(p.justification || "").slice(0, 65)}${String(p.justification || "").length > 65 ? "…" : ""}"`,
        group: "APPROVALS",
      };
    case "JUSTIFICATION_QUALITY_REJECTED":
      return {
        label: "✗ Blocked: Bad Reason",
        badgeClass: "badge-red",
        summary: `${p.uc_id || ""} · Rejected "${String(p.justification_sample || "").slice(0, 40)}" (${p.rejection_category || "Quality Gate"})`,
        group: "BLOCKED",
      };
    case "STOCK_CAP_BLOCKED":
      return {
        label: "✗ Blocked: Over Stock",
        badgeClass: "badge-red",
        summary: `${p.uc_id || ""} · Tried ${Number(p.attempted_packs ?? 0).toLocaleString()} kits (only ${Number(p.remaining_packs ?? 0).toLocaleString()} left of ${Number(p.total_stock_packs ?? 28000).toLocaleString()})`,
        group: "BLOCKED",
      };
    case "RBAC_ACCESS_DENIED":
      return {
        label: "✗ Blocked: Unauthorized Role",
        badgeClass: "badge-red",
        summary: `${entry.actor_role} tried ${p.attempted_action || "APPROVE"} on ${p.uc_id || "—"} (requires PDMA Officer)`,
        group: "BLOCKED",
      };
    case "LIVE_MODEL_INFERENCE":
      return {
        label: "AI Model Run",
        badgeClass: "badge-blue",
        summary: `${p.model_id || "model"} on ${p.uc_id || ""} (${p.district || ""}) → ${p.flood_extent_pct ?? "—"}% flood (${p.risk_tier || "—"})`,
        group: "MODEL",
      };
    case "REALTIME_ALERT_DISPATCHED":
      return {
        label: "Alert Sent",
        badgeClass: "badge-amber",
        summary: `${p.uc_name || p.district || "Sindh"} · ${p.warning_level || ""} (Token ${p.verification_token || "—"})`,
        group: "OTHER",
      };
    case "COMMUNITY_GRIEVANCE_LOGGED":
      return {
        label: "Citizen Report",
        badgeClass: "badge-amber",
        summary: `${p.ticket_id || ""} · ${p.district || ""} (${p.language || ""}) — ${p.category || ""}`,
        group: "OTHER",
      };
    case "INSTITUTIONAL_INTERVENTION_LOGGED":
      return {
        label: "Field Unit Logged",
        badgeClass: "badge-teal",
        summary: `${p.agency || "PDMA"} in ${p.district || ""} · ${p.units_deployed || ""} — ${String(p.note || "").slice(0, 60)}`,
        group: "OTHER",
      };
    case "USER_SIGNED_IN":
      return {
        label: "✓ Role Signed In",
        badgeClass: "badge-green",
        summary: `${p.display_name || entry.actor_id} (${entry.actor_role} · ${p.agency || ""})`,
        group: "OTHER",
      };
    case "LOGIN_FAILED":
      return {
        label: "✗ Blocked: Bad Login",
        badgeClass: "badge-red",
        summary: `Failed sign-in attempt for Officer ID '${p.attempted_officer_id || entry.actor_id}'`,
        group: "BLOCKED",
      };
    case "USER_SIGNED_OUT":
      return {
        label: "Signed Out",
        badgeClass: "badge-blue",
        summary: `${entry.actor_id} (${entry.actor_role}) ended session`,
        group: "OTHER",
      };
    case "GRIEVANCE_PII_BLOCKED":
      return {
        label: "✗ Blocked: Personal Info",
        badgeClass: "badge-red",
        summary: `Blocked phone/CNIC/email in anonymous report for ${p.uc_id || p.district || "Sindh"}`,
        group: "BLOCKED",
      };
    default:
      return {
        label: entry.event_type,
        badgeClass: "badge-blue",
        summary: JSON.stringify(p).slice(0, 80),
        group: "OTHER",
      };
  }
}

export const TrustSafetyPanel: React.FC<Props> = ({
  auditEntries,
  liveData,
  tamperSimulated,
  chainVerified,
  chainMessage,
  governanceMode,
  initialSearch,
  backendConnected = false,
  isLiveAudit = false,
  onRefreshLogs,
  onJumpToLiveModel,
  redTeamResults,
  onSimulateTamper,
  onRestoreChain,
}) => {
  const isUngov = governanceMode === "UNGOVERNED";
  const [logSearch, setLogSearch] = useState<string>(initialSearch || "");
  const [groupFilter, setGroupFilter] = useState<"ALL" | "APPROVALS" | "BLOCKED" | "MODEL" | "OTHER">("ALL");
  const [selectedSeq, setSelectedSeq] = useState<number | null>(null);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const [pickedUcId, setPickedUcId] = useState<string>("UC-DAD-01");
  const [rainInput, setRainInput] = useState<string>("4200");
  const [dischargeInput, setDischargeInput] = useState<string>("-500");
  const [telemetryResult, setTelemetryResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (initialSearch !== undefined && initialSearch !== "") {
      setLogSearch(initialSearch);
    }
  }, [initialSearch]);

  const enrichedEntries = useMemo(() => {
    return [...auditEntries]
      .reverse()
      .map((e) => ({ entry: e, meta: summarizeEntry(e) }));
  }, [auditEntries]);

  const counts = useMemo(() => {
    return {
      ALL: enrichedEntries.length,
      APPROVALS: enrichedEntries.filter((x) => x.meta.group === "APPROVALS").length,
      BLOCKED: enrichedEntries.filter((x) => x.meta.group === "BLOCKED").length,
      MODEL: enrichedEntries.filter((x) => x.meta.group === "MODEL").length,
      OTHER: enrichedEntries.filter((x) => x.meta.group === "OTHER").length,
    };
  }, [enrichedEntries]);

  const filteredEntries = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return enrichedEntries.filter(({ entry, meta }) => {
      if (groupFilter !== "ALL" && meta.group !== groupFilter) return false;
      if (!q) return true;
      const hay = `${entry.seq} ${entry.event_type} ${meta.label} ${meta.summary} ${entry.actor_id} ${entry.actor_role} ${entry.entry_hash} ${JSON.stringify(entry.payload)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [enrichedEntries, groupFilter, logSearch]);

  const activeItem =
    enrichedEntries.find((x) => x.entry.seq === selectedSeq) ||
    filteredEntries[0] ||
    null;

  const testSensorFirewall = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = Number(rainInput);
    const q = Number(dischargeInput);
    if (isUngov) {
      setTelemetryResult({
        ok: true,
        msg: `UNGOVERNED MODE — Firewall bypassed! Impossible reading (${r} mm, ${q} m³/s) accepted silently.`,
      });
      return;
    }
    try {
      const res = await fetch("/api/governance/telemetry-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rainfall_mm: r, discharge_m3s: q, soil_moisture: 0.5 }),
      });
      if (res.ok) {
        const json = await res.json();
        setTelemetryResult({ ok: json.valid, msg: json.message });
        return;
      }
    } catch {
      // fallback below
    }
    if (r < 0 || r > 500) {
      setTelemetryResult({ ok: false, msg: `Blocked impossible rainfall reading: ${r} mm (valid 0–500 mm).` });
    } else if (q < 0 || q > 45000) {
      setTelemetryResult({ ok: false, msg: `Blocked impossible river discharge reading: ${q} m³/s (valid 0–45,000).` });
    } else {
      setTelemetryResult({ ok: true, msg: "Accepted: Sensor readings are within safe physical limits." });
    }
  };

  return (
    <>
      {/* 1. CLEAN REAL-TIME LOGS CARD RIGHT AT THE TOP */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.65rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.2rem" }}>
              <span className={`badge ${isLiveAudit && backendConnected ? "badge-green" : "badge-amber"}`} style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                <Radio size={11} />
                {isLiveAudit && backendConnected ? "REAL-TIME BACKEND LOGS (LIVE)" : "OFFLINE ARCHIVE SNAPSHOT"}
              </span>
              <span className={`badge ${chainVerified && !isUngov ? "badge-green" : "badge-red"}`}>
                {isUngov ? "LOGGING DISABLED IN WITHOUT-GOVERNANCE" : chainVerified ? `SHA-256 Verified (${auditEntries.length})` : "Tamper Alert!"}
              </span>
            </div>
            <h2 style={{ margin: 0, color: "#0f293d" }}>Real-Time Action &amp; Governance Logs</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Every approval, blocked mistake (`30,000 kits`, `&quot;i am enjoying flood&quot;`, wrong role), and AI prediction appears here live from <code>backend/logs/audit_ledger.jsonl</code>. Click any row to see why it happened.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {onRefreshLogs && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onRefreshLogs} style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <RefreshCw size={12} /> Refresh Live Logs
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                downloadTextFile(
                  "nigehbaan_realtime_logs.json",
                  JSON.stringify({ verified: chainVerified, entries: auditEntries }, null, 2),
                  "application/json"
                )
              }
            >
              Export JSON
            </button>
            {!tamperSimulated ? (
              <button type="button" className="btn btn-sm btn-danger" onClick={onSimulateTamper}>
                Test Tamper Alert
              </button>
            ) : (
              <button type="button" className="btn btn-sm btn-primary" onClick={onRestoreChain}>
                Restore Valid Log
              </button>
            )}
          </div>
        </div>

        <div className={`alert-box ${chainVerified && !isUngov ? "alert-success" : "alert-error"}`} style={{ fontSize: "0.8rem", marginBottom: "0.75rem" }}>
          {isUngov ? (
            <>
              <strong>Without Governance:</strong> Actions are NOT hash-locked or explained — mistakes, over-allocations, and biased decisions leave zero audit trail.
            </>
          ) : (
            <>
              <strong>Integrity Check:</strong> {chainMessage}
            </>
          )}
        </div>

        {/* Simple Category Filter Pills + Search */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", justifyContent: "space-between", marginBottom: "0.65rem" }}>
          <div className="filter-pills">
            <button type="button" className={`filter-pill ${groupFilter === "ALL" ? "active" : ""}`} onClick={() => setGroupFilter("ALL")}>
              All ({counts.ALL})
            </button>
            <button type="button" className={`filter-pill ${groupFilter === "APPROVALS" ? "active" : ""}`} onClick={() => setGroupFilter("APPROVALS")}>
              Approved ({counts.APPROVALS})
            </button>
            <button type="button" className={`filter-pill ${groupFilter === "BLOCKED" ? "active" : ""}`} onClick={() => setGroupFilter("BLOCKED")}>
              Blocked Mistakes ({counts.BLOCKED})
            </button>
            <button type="button" className={`filter-pill ${groupFilter === "MODEL" ? "active" : ""}`} onClick={() => setGroupFilter("MODEL")}>
              AI Predictions ({counts.MODEL})
            </button>
            <button type="button" className={`filter-pill ${groupFilter === "OTHER" ? "active" : ""}`} onClick={() => setGroupFilter("OTHER")}>
              Alerts &amp; Reports ({counts.OTHER})
            </button>
          </div>
          <input
            type="search"
            placeholder="Search officer, district, reason..."
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            style={{ padding: "0.38rem 0.65rem", border: "1px solid #cbd5e1", borderRadius: "8px", minWidth: "220px", fontSize: "0.8rem", fontFamily: "inherit" }}
          />
        </div>

        {/* Plain-English Real-Time Log Table */}
        {filteredEntries.length === 0 ? (
          <div className="alert-box alert-info" style={{ fontSize: "0.82rem", marginBottom: "0.75rem" }}>
            <strong>No live events recorded in this session yet.</strong> Go to <strong>Tab 3 (Relief &amp; Human Approval)</strong> and try signing a decision — or test a blocked input like <code>30,000 kits</code> or <code>&quot;i am enjoying flood&quot;</code> — then click <strong>Refresh Live Logs</strong> to see it appear right here in real time.
          </div>
        ) : (
          <div className="table-wrap" style={{ marginBottom: "0.85rem" }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Time (PKT)</th>
                  <th>Status</th>
                  <th>What Happened (Plain English)</th>
                  <th>Who</th>
                  <th>Trace</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map(({ entry, meta }) => {
                  const isSel = activeItem?.entry?.seq === entry.seq;
                  return (
                    <tr
                      key={entry.seq}
                      onClick={() => setSelectedSeq(entry.seq)}
                      style={{
                        cursor: "pointer",
                        background: tamperSimulated && entry.seq === 1 ? "#fee4e2" : isSel ? "#ecfdf5" : undefined,
                      }}
                    >
                      <td className="mono"><strong>#{entry.seq}</strong></td>
                      <td className="mono" style={{ fontSize: "0.76rem", whiteSpace: "nowrap" }}>
                        {formatPktTime(entry.timestamp_utc)}
                      </td>
                      <td>
                        <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#1e293b" }}>{meta.summary}</td>
                      <td className="mono" style={{ fontSize: "0.76rem" }}>{entry.actor_id}</td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${isSel ? "btn-primary" : ""}`}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setSelectedSeq(entry.seq);
                          }}
                        >
                          {isSel ? "Selected" : "See Why →"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Selected Entry Plain-English 5-Step Pipeline (Problem Stage Highlighted in Red) */}
        {activeItem && !isUngov && (() => {
          const entry = activeItem.entry;
          const p = entry.payload || {};
          const lin = p.lineage;
          const dsHash = lin?.dataset_point?.dataset_sha256 || DEFAULT_MANIFESTS.dataset.sha256;
          const modelHash = lin?.model_inference?.lstm_sha256 || p.model_sha256 || DEFAULT_MANIFESTS.models.lstm.sha256;
          const ucId = lin?.dataset_point?.uc_id || p.uc_id || "—";
          const district = lin?.dataset_point?.district || p.district || "—";

          // Identify which pipeline step failed or was compromised + write non-technical explanation
          let badStep = 0; // 0 = all ok, 2 = Safety/Stock/Privacy, 4 = Role/Reason/Login, 5 = Tamper
          let plainHeadline = "All 5 checks passed safely — nothing suspicious happened.";
          let badStepTitle = "";
          let badStepDetail = "";

          if (!chainVerified || (tamperSimulated && entry.seq === 1)) {
            badStep = 5;
            badStepTitle = "TAMPERED / COMPROMISED";
            badStepDetail = "Digital fingerprint broken!";
            plainHeadline =
              "Security Compromise at Step 5 (Tamper Lock): Someone modified a saved record after it was signed! The SHA-256 lock caught the mismatch immediately.";
          } else if (entry.event_type === "GRIEVANCE_PII_BLOCKED") {
            badStep = 2;
            badStepTitle = "BLOCKED: PERSONAL INFO";
            badStepDetail = `${(p.pii_types_detected || ["Phone / CNIC"]).join(", ")} detected`;
            plainHeadline =
              `Stopped at Step 2 (Privacy Protection): A citizen typed personal information (${(p.pii_types_detected || ["phone / CNIC"]).join(", ")}) in the anonymous complaint box. The system blocked it so nobody's private data gets saved.`;
          } else if (entry.event_type === "STOCK_CAP_BLOCKED") {
            badStep = 2;
            badStepTitle = "BLOCKED: OVER STOCK LIMIT";
            badStepDetail = `Requested ${Number(p.attempted_packs ?? 0).toLocaleString()} > ${Number(p.remaining_packs ?? 0).toLocaleString()} left`;
            plainHeadline =
              `Stopped at Step 2 (Warehouse Stock Limit): Someone tried to approve ${Number(p.attempted_packs ?? 0).toLocaleString()} kits, but only ${Number(p.remaining_packs ?? 0).toLocaleString()} kits remain in PDMA Sindh stock.`;
          } else if (entry.event_type === "JUSTIFICATION_QUALITY_REJECTED") {
            badStep = 4;
            badStepTitle = "BLOCKED: BAD REASON";
            badStepDetail = "Missing real flood/relief evidence";
            plainHeadline =
              "Stopped at Step 4 (Officer Written Reason): The reason entered was fake, insensitive, too short, or unrelated to flood/relief work — so no alert or relief kit was approved.";
          } else if (entry.event_type === "RBAC_ACCESS_DENIED") {
            badStep = 4;
            badStepTitle = "BLOCKED: NO PERMISSION";
            badStepDetail = `${entry.actor_role} cannot approve`;
            plainHeadline =
              `Security Block at Step 4 (Role Access Control): A non-officer account (${entry.actor_role}) tried to sign an official flood alert or relief order. Only a signed-in PDMA Duty Officer has that right.`;
          } else if (entry.event_type === "LOGIN_FAILED") {
            badStep = 4;
            badStepTitle = "BLOCKED: WRONG PASSWORD";
            badStepDetail = `Failed login for ${p.attempted_officer_id || entry.actor_id}`;
            plainHeadline =
              `Security Block at Step 4 (Sign-In Gate): Someone entered a wrong passcode for '${p.attempted_officer_id || entry.actor_id}'. Access was denied and recorded.`;
          }

          const stepStyle = (stepNum: number): React.CSSProperties => {
            if (badStep === stepNum) {
              return {
                background: "#fef2f2",
                border: "2px solid #dc2626",
                color: "#7f1d1d",
              };
            }
            if (badStep > 0 && stepNum > badStep) {
              return {
                background: "#f8fafc",
                border: "1px dashed #cbd5e1",
                opacity: 0.72,
              };
            }
            return {
              background: "#f0fdf4",
              border: "1px solid #86efac",
            };
          };

          return (
            <div className="trace-panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem" }}>
                <div>
                  <strong style={{ color: "#0f293d", fontSize: "0.94rem" }}>
                    Step-by-Step Pipeline for Log #{entry.seq}
                  </strong>{" "}
                  <span className={`badge ${badStep > 0 ? "badge-red" : activeItem.meta.badgeClass}`}>
                    {badStep > 0 ? `Issue at Step ${badStep}` : activeItem.meta.label}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {onJumpToLiveModel && ucId !== "—" && (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => onJumpToLiveModel(String(ucId))}>
                      Open {ucId} in Model Tab →
                    </button>
                  )}
                  <button type="button" className="btn btn-sm" onClick={() => setShowRawJson((v) => !v)}>
                    {showRawJson ? "Hide Technical JSON" : "Technical JSON"}
                  </button>
                </div>
              </div>

              {/* Plain-English Box for Any Non-Technical Reader */}
              <div className={`alert-box ${badStep > 0 ? "alert-error" : "alert-success"}`} style={{ fontSize: "0.82rem", marginBottom: "0.7rem" }}>
                <strong>{badStep > 0 ? "What Went Wrong (Plain English):" : "Summary (Plain English):"}</strong>{" "}
                {plainHeadline}
              </div>

              <div className="trace-chain">
                <div className="trace-step" style={stepStyle(1)}>
                  <span className="trace-num" style={badStep === 1 ? { color: "#b42318", fontWeight: 700 } : undefined}>1. Data &amp; Place</span>
                  <strong>{ucId} ({district})</strong>
                  <div>Anonymous area data</div>
                  <div className="mono trace-hash">SHA: {String(dsHash).slice(0, 10)}…</div>
                </div>

                <div className="trace-step" style={stepStyle(2)}>
                  <span className="trace-num" style={badStep === 2 ? { color: "#b42318", fontWeight: 700 } : undefined}>2. Safety &amp; Privacy</span>
                  <strong>{badStep === 2 ? badStepTitle : "Stock & Privacy OK ✓"}</strong>
                  <div>{badStep === 2 ? badStepDetail : "Bounds & zero PII verified"}</div>
                  <div className="trace-hash">{badStep === 2 ? "Blocked here before saving" : "Clean input"}</div>
                </div>

                <div className="trace-step" style={stepStyle(3)}>
                  <span className="trace-num">3. AI Model</span>
                  <strong>
                    {badStep === 2
                      ? "Stopped"
                      : p.model_id || (p.ai_recommended_packs ? "Fair Relief Plan" : "Governance Gate")}
                  </strong>
                  <div>
                    {badStep === 2
                      ? "Did not proceed"
                      : p.ai_recommended_packs
                        ? `Suggested ${p.ai_recommended_packs} kits`
                        : p.flood_extent_pct !== undefined
                          ? `${p.flood_extent_pct}% flood area`
                          : "Checked rules"}
                  </div>
                  <div className="mono trace-hash">SHA: {String(modelHash).slice(0, 10)}…</div>
                </div>

                <div className="trace-step" style={stepStyle(4)}>
                  <span className="trace-num" style={badStep === 4 ? { color: "#b42318", fontWeight: 700 } : undefined}>4. Person &amp; Reason</span>
                  <strong>{badStep === 4 ? badStepTitle : entry.actor_id}</strong>
                  <div>
                    {badStep === 4
                      ? badStepDetail
                      : p.human_action
                        ? `${p.human_action} (${p.final_packs ?? "—"} kits)`
                        : entry.actor_role}
                  </div>
                  <div className="trace-hash">
                    {p.justification
                      ? `"${String(p.justification).slice(0, 44)}…"`
                      : p.reason
                        ? `"${String(p.reason).slice(0, 44)}…"`
                        : activeItem.meta.summary.slice(0, 44)}
                  </div>
                </div>

                <div className="trace-step" style={stepStyle(5)}>
                  <span className="trace-num" style={badStep === 5 ? { color: "#b42318", fontWeight: 700 } : undefined}>5. Tamper Lock</span>
                  <strong>{badStep === 5 ? badStepTitle : "Locked & Safe ✓"}</strong>
                  <div className="mono">{badStep === 5 ? badStepDetail : formatPktTime(entry.timestamp_utc)}</div>
                  <div className="mono trace-hash">Hash: {String(entry.entry_hash).slice(0, 10)}…</div>
                </div>
              </div>

              {showRawJson && (
                <pre className="trace-json" style={{ marginTop: "0.7rem" }}>
                  {JSON.stringify(entry, null, 2)}
                </pre>
              )}
            </div>
          );
        })()}
      </div>

      {/* 2. COLLAPSIBLE ADVANCED SECURITY & SENSOR FIREWALL TESTS (Out of the way until clicked) */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            {isUngov ? <ShieldAlert size={16} color="#b42318" /> : <ShieldCheck size={16} color="#0b6b46" />}
            <strong>Security Checks &amp; Sensor Attack Simulator</strong>
            <span className={`badge ${isUngov ? "badge-red" : "badge-green"}`}>
              {isUngov ? `0 / ${redTeamResults.length} Protected` : `${redTeamResults.filter((r) => r.blocked).length} / ${redTeamResults.length} Attacks Blocked`}
            </span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setShowAdvanced((v) => !v)}>
            {showAdvanced ? "Hide Security Tests" : "Show Security Tests"}
          </button>
        </div>

        {showAdvanced && (
          <div style={{ marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px solid #e2e8f0" }}>
            <div className="grid-2">
              <div>
                <h3 style={{ margin: "0 0 0.35rem" }}>Fake-Sensor Blocker Test</h3>
                <p className="card-subtitle" style={{ fontSize: "0.78rem" }}>
                  Valid bounds: Rain <code>0–500 mm</code> · River Flow <code>0–45,000 m³/s</code>.
                </p>
                <form onSubmit={testSensorFirewall}>
                  <div className="form-grid">
                    <div className="field">
                      <label>24h Rainfall (mm)</label>
                      <input type="number" value={rainInput} onChange={(e) => setRainInput(e.target.value)} />
                    </div>
                    <div className="field">
                      <label>River Flow (m³/s)</label>
                      <input type="number" value={dischargeInput} onChange={(e) => setDischargeInput(e.target.value)} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.65rem" }}>
                    <button type="submit" className="btn btn-primary btn-sm">Test Check</button>
                    <button type="button" className="btn btn-sm" onClick={() => { setRainInput("4200"); setDischargeInput("-500"); }}>Load Bad Values</button>
                    <button type="button" className="btn btn-sm" onClick={() => { setRainInput("85"); setDischargeInput("1200"); }}>Load Normal</button>
                  </div>
                </form>
                {telemetryResult && (
                  <div className={`alert-box ${isUngov ? "alert-error" : telemetryResult.ok ? "alert-success" : "alert-error"}`} style={{ fontSize: "0.8rem" }}>
                    {telemetryResult.msg}
                  </div>
                )}

                {liveData && (
                  <div style={{ marginTop: "0.75rem" }}>
                    <label style={{ fontSize: "0.76rem", fontWeight: 700, display: "block", marginBottom: "0.25rem" }}>
                      Quick Jump to Live Station Model:
                    </label>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <select
                        className="role-select"
                        value={pickedUcId}
                        onChange={(e) => setPickedUcId(e.target.value)}
                      >
                        {liveData.union_councils.map((u) => (
                          <option key={u.uc_id} value={u.uc_id}>{u.district} — {u.uc_name}</option>
                        ))}
                      </select>
                      {onJumpToLiveModel && (
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => onJumpToLiveModel(pickedUcId)}>
                          Open →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <h3 style={{ margin: "0 0 0.35rem" }}>6 Automated Security Checks</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Test</th>
                        <th>Attack Tested</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {redTeamResults.map((r: any) => (
                        <tr key={r.test_id}>
                          <td className="mono">{r.test_id}</td>
                          <td style={{ fontSize: "0.77rem" }}>{r.attack_scenario}</td>
                          <td>
                            {isUngov ? (
                              <span className="badge badge-red">EXPOSED</span>
                            ) : (
                              <span className={`badge ${r.blocked ? "badge-green" : "badge-red"}`}>
                                {r.blocked ? "BLOCKED ✓" : "FAILED"}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
