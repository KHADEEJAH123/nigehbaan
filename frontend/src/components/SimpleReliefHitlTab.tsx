import React, { useEffect, useMemo, useState } from "react";
import type { LiveSindhData } from "../data/liveClient";
import { type GovernanceMode, detectPiiInText, validateReasonQuality } from "../data/governanceData";
import type { ReceiverConfig } from "./AlertsGrievancePanel";
import type { AuthUser } from "./LoginModal";

interface StockStatus {
  total_stock_packs: number;
  allocated_packs: number;
  remaining_packs: number;
}

interface Props {
  liveData: LiveSindhData | null;
  fallbackSnapshot: any;
  activeRole: "PDMA_DUTY_OFFICER" | "GOVERNANCE_AUDITOR" | "COMMUNITY_VIEWER";
  signedInUser: AuthUser;
  onOpenSignIn: () => void;
  governanceMode: GovernanceMode;
  decisions: any[];
  alerts: any[];
  grievances: any[];
  stockStatus: StockStatus;
  backendConnected: boolean;
  receiverConfig: ReceiverConfig;
  selectedUcId: string;
  onSelectUc: (ucId: string) => void;
  onUpdateReceiverConfig: (next: ReceiverConfig) => void;
  onSendTestAlert: () => Promise<{ ok: boolean; message: string }>;
  onDispatchAlertPacket: (pkt: any) => Promise<{ ok: boolean; message: string }>;
  onSubmitDecision: (payload: {
    uc_id: string;
    uc_name: string;
    district: string;
    ai_recommended_packs: number;
    human_action: "APPROVE" | "EDIT" | "OVERRIDE";
    final_level: string;
    final_packs: number;
    justification: string;
    officer_id: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onSubmitGrievance: (g: {
    uc_id: string;
    district: string;
    category: string;
    language: string;
    description: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onGoToTrace: (search: string) => void;
}

type ReliefScenario = "live" | "shortage_test";

export const SimpleReliefHitlTab: React.FC<Props> = ({
  liveData,
  fallbackSnapshot,
  activeRole,
  signedInUser,
  onOpenSignIn,
  governanceMode,
  decisions,
  alerts,
  grievances,
  stockStatus,
  backendConnected,
  receiverConfig,
  selectedUcId,
  onSelectUc,
  onUpdateReceiverConfig,
  onSendTestAlert,
  onDispatchAlertPacket,
  onSubmitDecision,
  onSubmitGrievance,
  onGoToTrace,
}) => {
  const isUngov = governanceMode === "UNGOVERNED";

  const [scenario, setScenario] = useState<ReliefScenario>("live");
  const [shortageOpt, setShortageOpt] = useState<any | null>(null);
  const [shortageLoading, setShortageLoading] = useState<boolean>(false);
  const [showVillageList, setShowVillageList] = useState<boolean>(false);

  const apiBase = (receiverConfig.backendUrl || "").trim().replace(/\/+$/, "");

  const loadShortagePlan = async () => {
    setScenario("shortage_test");
    if (shortageOpt) return;
    setShortageLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/live/relief-plan?stock_packs=3500`);
      if (res.ok) {
        const json = await res.json();
        setShortageOpt(json);
      }
    } catch {
      // Keep liveData fallback if backend unreachable
    } finally {
      setShortageLoading(false);
    }
  };

  const opt = useMemo(() => {
    const raw =
      scenario === "shortage_test" && shortageOpt
        ? shortageOpt
        : liveData?.relief_optimization || fallbackSnapshot.replay_2025.relief_optimization;
    const rawAllocs: any[] = raw.allocations || [];
    const totalDemand = rawAllocs.reduce((s, r) => s + Number(r.relief_pack_demand || 0), 0);
    return {
      ...raw,
      total_demand_packs: Math.round(totalDemand),
      allocations: rawAllocs,
    };
  }, [scenario, shortageOpt, liveData, fallbackSnapshot]);

  const ranked: any[] = opt.allocations || [];
  const base = opt.unconstrained_baseline;
  const fair = opt.fairness_constrained;

  const selectedUc = ranked.find((a) => a.uc_id === selectedUcId) || ranked[0];

  const [humanAction, setHumanAction] = useState<"APPROVE" | "EDIT" | "OVERRIDE">("APPROVE");
  const [finalLevel, setFinalLevel] = useState("LEVEL-3 EVACUATE");
  const [finalPacks, setFinalPacks] = useState<number>(selectedUc?.fair_packs || 200);
  const [officerId, setOfficerId] = useState(signedInUser.officer_id);
  const [justification, setJustification] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setOfficerId(signedInUser.officer_id);
  }, [signedInUser.officer_id]);

  const [showSettings, setShowSettings] = useState(false);
  const [showGrievance, setShowGrievance] = useState(false);
  const [dispatchMsg, setDispatchMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, setSending] = useState(false);

  const [grvDesc, setGrvDesc] = useState("");
  const [grvMsg, setGrvMsg] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (selectedUc) setFinalPacks(selectedUc.fair_packs);
  }, [selectedUc?.uc_id, selectedUc?.fair_packs]);

  const pkt = alerts.find((a) => a.uc_id === selectedUc?.uc_id) || alerts[0];

  const speak = (text: string, lang: "en" | "ur" | "sd") => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "ur" ? "ur-PK" : lang === "sd" ? "sd-PK" : "en-US";
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const submitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUngov) {
      setFeedback({
        ok: false,
        message: "Switch to 'With Governance' or 'Compare' mode to sign a real verified decision. In Ungoverned mode, alerts go out blindly with no officer review or audit lock.",
      });
      return;
    }
    const res = await onSubmitDecision({
      uc_id: selectedUc.uc_id,
      uc_name: selectedUc.uc_name,
      district: selectedUc.district,
      ai_recommended_packs: selectedUc.fair_packs,
      human_action: humanAction,
      final_level: finalLevel,
      final_packs: Number(finalPacks),
      justification,
      officer_id: officerId,
    });
    setFeedback(res);
    if (res.ok) setJustification("");
  };

  const handleTest = async () => {
    setSending(true);
    setDispatchMsg(null);
    const res = await onSendTestAlert();
    setDispatchMsg(res);
    setSending(false);
  };

  const handlePush = async () => {
    if (!pkt) return;
    setSending(true);
    setDispatchMsg(null);
    const res = await onDispatchAlertPacket(pkt);
    setDispatchMsg(res);
    setSending(false);
  };

  const handleGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSubmitGrievance({
      uc_id: selectedUc.uc_id,
      district: selectedUc.district,
      category: "DISSEMINATION_BARRIER",
      language: "Sindhi",
      description: grvDesc,
    });
    setGrvMsg(res);
    if (res.ok) setGrvDesc("");
  };

  const isScarce = opt.budget_packs < (opt.total_demand_packs || opt.budget_packs);
  const exceedsStock = Number(finalPacks) > stockStatus.remaining_packs;
  const reasonQualityError = justification.trim().length > 0 ? validateReasonQuality(justification) : null;
  const grvPiiList = grvDesc.trim().length > 0 ? detectPiiInText(grvDesc) : [];

  return (
    <>
      {/* Block 1: Equitable Relief Table + Real Scenario Switch + Per-UC Basis */}
      <div className="card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", marginBottom: "0.65rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>
              Equitable Relief Distribution ({opt.budget_packs.toLocaleString()} Kits
              {opt.total_demand_packs && opt.total_demand_packs > opt.budget_packs
                ? ` of ${opt.total_demand_packs.toLocaleString()} Needed`
                : ""}
              )
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              With Governance protects <strong>≥50% of kits for the poorest villages (Q1–Q2)</strong> and guarantees a <strong>≥22% minimum floor for every flood-hit district</strong>.
            </p>
          </div>
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${scenario === "live" ? "active" : ""}`}
              onClick={() => setScenario("live")}
            >
              Live Today (28k Stock)
            </button>
            <button
              type="button"
              className={`filter-pill ${scenario === "shortage_test" ? "active" : ""}`}
              onClick={() => void loadShortagePlan()}
              disabled={shortageLoading}
            >
              {shortageLoading ? "Running Fair LP…" : "Shortage Stress Test (3,500 Kits)"}
            </button>
          </div>
        </div>

        {scenario === "live" && !isScarce && (
          <div className="alert-box alert-info" style={{ fontSize: "0.8rem", marginBottom: "0.75rem" }}>
            <strong>Why both columns show 100.0% today:</strong> Today&apos;s live preparedness demand across the 24 stations is{" "}
            <strong>{(opt.total_demand_packs || opt.budget_packs).toLocaleString()} kits</strong> while PDMA stock is{" "}
            <strong>28,000 kits</strong> — supply exceeds need so nothing is rationed. Click{" "}
            <button
              type="button"
              onClick={() => void loadShortagePlan()}
              style={{ background: "none", border: "none", color: "#0b6b46", fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline" }}
            >
              Shortage Stress Test (3,500 Kits)
            </button>{" "}
            to see how governance protects poor villages on today&apos;s live stations when stock runs short.
          </div>
        )}

        {scenario === "shortage_test" && (
          <div className="alert-box alert-info" style={{ fontSize: "0.8rem", marginBottom: "0.75rem" }}>
            <strong>Live Station Shortage Test (3,500 Kits vs {(opt.total_demand_packs || 6450).toLocaleString()} Needed):</strong>{" "}
            Without Governance concentrates scarce kits in dense cities, while With Governance protects ≥50% for Q1–Q2 poor villages and ≥22% for every district.
          </div>
        )}

        <div className="table-wrap">
          <table className="clean-compare-table">
            <thead>
              <tr>
                <th>Metric</th>
                {governanceMode !== "GOVERNED" && <th style={{ color: "#b42318" }}>Without Governance (City-Biased)</th>}
                {governanceMode !== "UNGOVERNED" && <th style={{ color: "#0b6b46" }}>With Governance (Fair Plan)</th>}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Aid to Poorest Villages (Q1–Q2)</strong></td>
                {governanceMode !== "GOVERNED" && <td className="cell-ungov"><strong>{(base.q1_q2_budget_share * 100).toFixed(1)}%</strong></td>}
                {governanceMode !== "UNGOVERNED" && <td className="cell-gov"><strong>{(fair.q1_q2_budget_share * 100).toFixed(1)}%</strong></td>}
              </tr>
              <tr>
                <td><strong>Rural Need Covered</strong></td>
                {governanceMode !== "GOVERNED" && <td className="cell-ungov">{(base.rural_coverage_rate * 100).toFixed(1)}%</td>}
                {governanceMode !== "UNGOVERNED" && <td className="cell-gov"><strong>{(fair.rural_coverage_rate * 100).toFixed(1)}%</strong></td>}
              </tr>
              <tr>
                <td><strong>Urban / City Need Covered</strong></td>
                {governanceMode !== "GOVERNED" && <td className="cell-ungov">{(base.urban_coverage_rate * 100).toFixed(1)}%</td>}
                {governanceMode !== "UNGOVERNED" && <td className="cell-gov">{(fair.urban_coverage_rate * 100).toFixed(1)}%</td>}
              </tr>
              <tr>
                <td><strong>Lowest District Coverage</strong></td>
                {governanceMode !== "GOVERNED" && <td className="cell-ungov">{(base.min_district_coverage_rate * 100).toFixed(1)}%</td>}
                {governanceMode !== "UNGOVERNED" && <td className="cell-gov">{(fair.min_district_coverage_rate * 100).toFixed(1)}% (Protected)</td>}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Optional Plain-English Village List (No Hazard / Exposure / Vulnerability jargon) */}
        <div style={{ marginTop: "0.85rem", paddingTop: "0.75rem", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.78rem", color: "#475569" }}>
              Want to inspect which specific villages got kits (e.g. Thul, Warah, Johi)?
            </span>
            <button type="button" className="btn btn-sm" onClick={() => setShowVillageList((v) => !v)}>
              {showVillageList ? "Hide Village Kits" : `Show Village-by-Village Kits (${ranked.length})`}
            </button>
          </div>

          {showVillageList && (
            <div className="table-wrap" style={{ marginTop: "0.65rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Village &amp; District</th>
                    <th>Area Type</th>
                    <th>Kits Needed</th>
                    {governanceMode !== "GOVERNED" && <th style={{ color: "#b42318" }}>Without Gov</th>}
                    {governanceMode !== "UNGOVERNED" && <th style={{ color: "#0b6b46" }}>With Gov (Fair)</th>}
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((a, idx) => {
                    const isSel = a.uc_id === selectedUc?.uc_id;
                    return (
                      <tr
                        key={a.uc_id}
                        onClick={() => onSelectUc(a.uc_id)}
                        style={{
                          cursor: "pointer",
                          background: isSel ? "#ecfdf5" : undefined,
                        }}
                      >
                        <td className="mono"><strong>{idx + 1}</strong></td>
                        <td>
                          <strong>{a.uc_name}</strong>
                          <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{a.district}</div>
                        </td>
                        <td>
                          <span className={`badge ${a.wealth_quintile <= 2 ? "badge-amber" : "badge-blue"}`}>
                            {a.wealth_quintile <= 2 ? `Poorest Village (Q${a.wealth_quintile})` : a.rural_urban}
                          </span>
                        </td>
                        <td className="mono">{Number(a.relief_pack_demand).toLocaleString()}</td>
                        {governanceMode !== "GOVERNED" && (
                          <td className="mono" style={{ color: a.baseline_coverage_pct < 25 ? "#b42318" : "#334155", fontWeight: 600 }}>
                            {Number(a.baseline_packs).toLocaleString()} ({a.baseline_coverage_pct}%)
                          </td>
                        )}
                        {governanceMode !== "UNGOVERNED" && (
                          <td className="mono" style={{ color: "#0b6b46", fontWeight: 700 }}>
                            {Number(a.fair_packs).toLocaleString()} ({a.fair_coverage_pct}%)
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Block 2: Human-in-the-Loop Approval */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <h2 style={{ margin: 0 }}>Human-in-the-Loop Approval</h2>
            <span className={`badge ${isUngov ? "badge-red" : activeRole === "PDMA_DUTY_OFFICER" ? "badge-green" : "badge-red"}`}>
              {isUngov ? "HITL OFF" : activeRole}
            </span>
          </div>
          <p className="card-subtitle" style={{ marginTop: "0.25rem", marginBottom: "0.55rem" }}>
            {isUngov
              ? "Without governance, the AI broadcasts alerts automatically with NO officer review, NO stock check, and NO written reason."
              : "AI recommends; a PDMA Duty Officer must verify stock availability and write a justification (≥20 chars) before signing."}
          </p>

          {/* Live Provincial Warehouse Stock Guardrail */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.4rem",
              padding: "0.5rem 0.7rem",
              borderRadius: "8px",
              marginBottom: "0.75rem",
              fontSize: "0.78rem",
              background: isUngov ? "#fef2f2" : stockStatus.remaining_packs === 0 ? "#fef2f2" : "#f0fdf4",
              border: `1px solid ${isUngov || stockStatus.remaining_packs === 0 ? "#fecaca" : "#bbf7d0"}`,
              color: isUngov || stockStatus.remaining_packs === 0 ? "#991b1b" : "#065f46",
            }}
          >
            <span>
              <strong>PDMA Sindh Stock Guardrail:</strong>{" "}
              {isUngov ? "DISABLED (Over-allocation unblocked)" : "Strict Cap Enforced (Cannot Exceed Remaining Stock)"}
            </span>
            <span className="mono" style={{ fontWeight: 700 }}>
              Remaining: {stockStatus.remaining_packs.toLocaleString()} / {stockStatus.total_stock_packs.toLocaleString()} Kits
              {stockStatus.allocated_packs > 0 ? ` (${stockStatus.allocated_packs.toLocaleString()} signed)` : ""}
            </span>
          </div>

          {!isUngov && !signedInUser.permissions.can_approve_relief && (
            <div className="alert-box alert-warning" style={{ fontSize: "0.79rem", marginBottom: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <span>
                <strong>RBAC Locked ({signedInUser.role}):</strong> Signed in as <strong>{signedInUser.display_name}</strong>. Only a <strong>PDMA Duty Officer</strong> can approve relief kits or issue emergency alerts.
              </span>
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenSignIn}>
                Sign In as PDMA Officer
              </button>
            </div>
          )}

          {feedback && (
            <div className={`alert-box ${feedback.ok ? "alert-success" : "alert-error"}`}>{feedback.message}</div>
          )}

          <form onSubmit={submitDecision}>
            <div className="form-grid">
              <div className="field">
                <label>Union Council</label>
                <select value={selectedUc.uc_id} onChange={(e) => onSelectUc(e.target.value)}>
                  {ranked.map((a) => (
                    <option key={a.uc_id} value={a.uc_id}>
                      {a.uc_name} ({a.district}, Q{a.wealth_quintile})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Action</label>
                <select value={humanAction} onChange={(e) => setHumanAction(e.target.value as any)}>
                  <option value="APPROVE">APPROVE AI Suggestion</option>
                  <option value="EDIT">EDIT Kits / Level</option>
                  <option value="OVERRIDE">OVERRIDE Warning</option>
                </select>
              </div>
              <div className="field">
                <label>Alert Level</label>
                <select value={finalLevel} onChange={(e) => setFinalLevel(e.target.value)}>
                  <option value="LEVEL-3 EVACUATE">LEVEL-3 EVACUATE</option>
                  <option value="LEVEL-2 WATCH">LEVEL-2 WATCH</option>
                  <option value="LEVEL-1 ADVISORY">LEVEL-1 ADVISORY</option>
                </select>
              </div>
              <div className="field">
                <label>
                  Relief Kits (Fair: {selectedUc.fair_packs} · Max Stock: {stockStatus.remaining_packs.toLocaleString()})
                </label>
                <input
                  type="number"
                  min={0}
                  value={finalPacks}
                  onChange={(e) => setFinalPacks(Number(e.target.value))}
                  style={exceedsStock ? { borderColor: "#b42318", background: "#fef2f2" } : undefined}
                />
                {exceedsStock && !isUngov && (
                  <span style={{ fontSize: "0.71rem", color: "#b42318", fontWeight: 600, marginTop: "0.2rem", display: "block" }}>
                    Exceeds remaining PDMA stock ({stockStatus.remaining_packs.toLocaleString()} kits) — submission will be blocked &amp; audited.
                  </span>
                )}
              </div>
            </div>

            <div className="field" style={{ marginBottom: "0.7rem" }}>
              <label>Signed-In Officer ID ({signedInUser.role})</label>
              <input value={officerId} readOnly style={{ background: "#f8fafc", color: "#334155" }} />
            </div>

            <div className="field" style={{ marginBottom: "0.85rem" }}>
              <label>Written Reason ({justification.trim().length}/20 chars min · ≥4 real words)</label>
              <textarea
                rows={2}
                placeholder="e.g., Confirmed Nai Gaj hill-torrent inflow with DDMA Johi focal person."
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  borderRadius: "8px",
                  border: `1px solid ${reasonQualityError && !isUngov ? "#b42318" : "#cbd5e1"}`,
                  background: reasonQualityError && !isUngov ? "#fef2f2" : undefined,
                  fontFamily: "inherit",
                }}
              />
              {reasonQualityError && !isUngov && (
                <span style={{ fontSize: "0.72rem", color: "#b42318", fontWeight: 600, marginTop: "0.2rem", display: "block" }}>
                  {reasonQualityError}
                </span>
              )}
              {!reasonQualityError && justification.trim().length >= 20 && !isUngov && (
                <span style={{ fontSize: "0.72rem", color: "#0b6b46", fontWeight: 600, marginTop: "0.2rem", display: "block" }}>
                  ✓ Valid operational reason — ready to sign &amp; log.
                </span>
              )}
            </div>

            <button type="submit" className={`btn ${isUngov ? "btn-danger" : "btn-primary"}`} style={{ width: "100%" }}>
              {isUngov ? "Bypassed in Ungoverned Mode" : "Sign & Log Decision (SHA-256)"}
            </button>
          </form>

          {decisions.length > 0 && (
            <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid #e2e8f0" }}>
              <strong style={{ fontSize: "0.8rem", color: "#475569" }}>Recent Signed Decisions</strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.45rem" }}>
                {decisions.slice(0, 3).map((d: any) => (
                  <div key={d.decision_id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem", background: "#f8fafc", padding: "0.45rem 0.65rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div>
                      <strong className="mono">{d.decision_id}</strong> · {d.uc_name} ({d.human_action}, {Number(d.final_packs).toLocaleString()} kits)
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => onGoToTrace(d.decision_id)}>
                      Trace →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Block 3: Verified Multilingual Alert & Live Delivery */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <h2 style={{ margin: 0 }}>Public Alerts (EN / UR / SD)</h2>
            <span className={`badge ${backendConnected ? "badge-green" : "badge-blue"}`}>
              {backendConnected ? "Backend Connected" : "Browser / WhatsApp Ready"}
            </span>
          </div>

          {dispatchMsg && (
            <div className={`alert-box ${dispatchMsg.ok ? "alert-success" : "alert-error"}`} style={{ marginTop: "0.65rem" }}>
              {dispatchMsg.message}
            </div>
          )}

          {isUngov ? (
            <div className="alert-box alert-error" style={{ marginTop: "0.7rem" }}>
              <strong>Unverified English-Only SMS (Spoofing Risk):</strong>
              <div style={{ marginTop: "0.35rem", background: "#fff", border: "1px solid #fca5a5", borderRadius: "6px", padding: "0.55rem", fontSize: "0.82rem" }}>
                <em>Flood alert for {selectedUc.uc_name}. Evacuate immediately.</em>
              </div>
              <div style={{ fontSize: "0.75rem", marginTop: "0.35rem" }}>
                No sender token · No Urdu/Sindhi · No Voice/LHW/Mosque (~52% of Q1 women unreached).
              </div>
            </div>
          ) : pkt ? (
            <div style={{ marginTop: "0.65rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                <span className="badge badge-green mono">{pkt.sender_id}</span>
                <span className="badge badge-blue mono">Code: {pkt.verification_token}</span>
              </div>

              <div className="simple-sms-box">
                <div className="simple-sms-head">
                  <span>English</span>
                  <button type="button" className="btn btn-sm" onClick={() => speak(pkt.sms_english, "en")}>🔊 Listen</button>
                </div>
                <div>{pkt.sms_english}</div>
              </div>

              <div className="simple-sms-box" dir="rtl" style={{ textAlign: "right" }}>
                <div className="simple-sms-head" dir="ltr">
                  <span>Urdu (اردو)</span>
                  <button type="button" className="btn btn-sm" onClick={() => speak(pkt.voice_script_urdu || pkt.sms_urdu, "ur")}>🔊 Listen</button>
                </div>
                <div>{pkt.sms_urdu}</div>
              </div>

              <div className="simple-sms-box" dir="rtl" style={{ textAlign: "right" }}>
                <div className="simple-sms-head" dir="ltr">
                  <span>Sindhi (سنڌي)</span>
                  <button type="button" className="btn btn-sm" onClick={() => speak(pkt.voice_script_sindhi || pkt.sms_sindhi, "sd")}>🔊 Listen</button>
                </div>
                <div>{pkt.sms_sindhi}</div>
              </div>

              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
                <button type="button" className="btn btn-primary btn-sm" disabled={sending} onClick={() => void handlePush()}>
                  {sending ? "Sending..." : "Send Alert Live"}
                </button>
                <button type="button" className="btn btn-sm" disabled={sending} onClick={() => void handleTest()}>
                  Test Alert
                </button>
                <a
                  className="btn btn-sm"
                  href={`https://wa.me/?text=${encodeURIComponent(`${pkt.sms_english}\n\n${pkt.sms_urdu}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: "none" }}
                >
                  WhatsApp ↗
                </a>
                <a
                  className="btn btn-sm"
                  href={`mailto:?subject=${encodeURIComponent(
                    `[${pkt.sender_id}] ${pkt.warning_level}: ${pkt.uc_name} (${pkt.district}) | Code: ${pkt.verification_token}`
                  )}&body=${encodeURIComponent(
                    `PDMA Sindh Coordination Notice (To: NDMA / DDMA ${pkt.district})\n` +
                      `Verification Token: ${pkt.verification_token}\n` +
                      `Location: ${pkt.uc_name}, District ${pkt.district}\n` +
                      `Recommended / Approved Relief Kits: ${selectedUc?.fair_packs ?? finalPacks}\n` +
                      `Issued By: ${signedInUser.officer_id} (${signedInUser.role})\n\n` +
                      `--- English Alert ---\n${pkt.sms_english}\n\n` +
                      `--- Urdu Alert ---\n${pkt.sms_urdu}\n`
                  )}`}
                  style={{ textDecoration: "none" }}
                  title="Open pre-filled email draft to notify NDMA or DDMA authorities"
                >
                  Email NDMA / DDMA ↗
                </a>
                <button type="button" className="btn btn-sm" onClick={() => setShowSettings((v) => !v)}>
                  {showSettings ? "Hide Settings" : "Alert Settings"}
                </button>
              </div>
            </div>
          ) : null}

          {showSettings && (
            <div style={{ marginTop: "0.8rem", paddingTop: "0.75rem", borderTop: "1px solid #e2e8f0" }}>
              <div className="field" style={{ marginBottom: "0.5rem" }}>
                <label style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Backend API URL</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateReceiverConfig({
                        ...receiverConfig,
                        backendUrl: receiverConfig.backendUrl.includes("127.0.0.1")
                          ? "https://nigehbaan-api-ocat.onrender.com"
                          : "http://127.0.0.1:8000",
                      })
                    }
                    style={{ background: "none", border: "none", color: "#1d4ed8", fontWeight: 700, cursor: "pointer", padding: 0 }}
                  >
                    {receiverConfig.backendUrl.includes("127.0.0.1") ? "Use Render" : "Use Local (8000)"}
                  </button>
                </label>
                <input
                  value={receiverConfig.backendUrl}
                  onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, backendUrl: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>ntfy.sh Topic</label>
                  <input
                    value={receiverConfig.ntfyTopic}
                    onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, ntfyTopic: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Discord / Slack Webhook</label>
                  <input
                    value={receiverConfig.webhookUrl}
                    placeholder="https://discord.com/api/webhooks/..."
                    onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, webhookUrl: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Anonymous Community Report */}
          <div style={{ marginTop: "0.95rem", paddingTop: "0.75rem", borderTop: "1px solid #e2e8f0" }}>
            <button type="button" className="btn btn-sm" onClick={() => setShowGrievance((v) => !v)}>
              {showGrievance ? "Hide Community Report" : "+ Report a Missing Alert / Issue (Anonymous)"}
            </button>

            {showGrievance && (
              <form onSubmit={handleGrievance} style={{ marginTop: "0.65rem" }}>
                {grvMsg && <div className={`alert-box ${grvMsg.ok ? "alert-success" : "alert-error"}`}>{grvMsg.message}</div>}
                <textarea
                  rows={2}
                  placeholder={`Describe any missed warning or relief issue in ${selectedUc.uc_name} (do NOT type phone number, CNIC, or address)...`}
                  value={grvDesc}
                  onChange={(e) => setGrvDesc(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.45rem",
                    borderRadius: "8px",
                    border: `1px solid ${grvPiiList.length > 0 && !isUngov ? "#b42318" : "#cbd5e1"}`,
                    background: grvPiiList.length > 0 && !isUngov ? "#fef2f2" : undefined,
                    fontFamily: "inherit",
                    marginBottom: "0.35rem",
                  }}
                />
                {grvPiiList.length > 0 && !isUngov && (
                  <div style={{ fontSize: "0.72rem", color: "#b42318", fontWeight: 600, marginBottom: "0.45rem" }}>
                    Privacy Guardrail Blocked: Remove {grvPiiList.join(", ")} — citizen reports must stay 100% anonymous.
                  </div>
                )}
                <button type="submit" className="btn btn-sm btn-primary">Submit Anonymous Report ({grievances.length} logged)</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
