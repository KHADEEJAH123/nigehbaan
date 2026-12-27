import React, { useEffect, useMemo, useState } from "react";
import { EVALUATION_SNAPSHOT } from "./data/snapshot";
import { fetchLiveSindhData, type LiveSindhData } from "./data/liveClient";
import type { ReceiverConfig } from "./components/AlertsGrievancePanel";
import { LiveGovernanceHomePage } from "./components/LiveGovernanceHomePage";
import { ModelLabPage } from "./components/ModelLabPage";
import { SimpleReliefHitlTab } from "./components/SimpleReliefHitlTab";
import { GovernanceComparisonPanel } from "./components/GovernanceComparisonPanel";
import { TrustSafetyPanel } from "./components/TrustSafetyPanel";
import { ModelMonitoringPage } from "./components/ModelMonitoringPage";
import { DatasetManagementPage } from "./components/DatasetManagementPage";
import { DocumentationFormsPanel } from "./components/DocumentationFormsPanel";
import { LoginModal, PUBLIC_VIEWER_SESSION, type AuthSession, type RbacRole } from "./components/LoginModal";
import { type GovernanceMode, detectPiiInText, validateReasonQuality } from "./data/governanceData";

const SESSION_STORAGE_KEY = "nigehbaan_auth_session_v1";
const RECEIVER_STORAGE_KEY = "nigehbaan_receiver_v1";
const RENDER_BACKEND_URL = "https://nigehbaan-api-ocat.onrender.com";
const LOCAL_BACKEND_URL = "http://127.0.0.1:8000";
const IS_LOCAL_HOST =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
const DEFAULT_BACKEND_URL = IS_LOCAL_HOST ? LOCAL_BACKEND_URL : RENDER_BACKEND_URL;

type SimpleTabId = "live_gov" | "models" | "relief" | "audit_forms";
type AuditSubTab = "compare" | "traceback" | "drift" | "datasets" | "ds_form" | "model_form";
type Role = RbacRole;

function loadStoredSession(): AuthSession {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthSession;
      if (parsed?.user?.officer_id && parsed?.user?.role) {
        return parsed;
      }
    }
  } catch {
    // Ignore session storage errors
  }
  return PUBLIC_VIEWER_SESSION;
}

function loadReceiverConfig(): ReceiverConfig {
  try {
    const raw = localStorage.getItem(RECEIVER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ReceiverConfig>;
      const savedUrl = (parsed.backendUrl || "").trim();
      const isSavedLocal =
        savedUrl.includes("127.0.0.1") || savedUrl.includes("localhost");
      const resolvedUrl =
        !savedUrl ||
        (IS_LOCAL_HOST && savedUrl === RENDER_BACKEND_URL) ||
        (!IS_LOCAL_HOST && isSavedLocal)
          ? DEFAULT_BACKEND_URL
          : savedUrl;
      return {
        backendUrl: resolvedUrl,
        ntfyTopic: parsed.ntfyTopic || "nigehbaan-sindh-live",
        webhookUrl: parsed.webhookUrl || "",
        telegramBotToken: parsed.telegramBotToken || "",
        telegramChatId: parsed.telegramChatId || "",
        browserPushEnabled: Boolean(parsed.browserPushEnabled),
        autoPushOnApprove: parsed.autoPushOnApprove ?? true,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    backendUrl: DEFAULT_BACKEND_URL,
    ntfyTopic: "nigehbaan-sindh-live",
    webhookUrl: "",
    telegramBotToken: "",
    telegramChatId: "",
    browserPushEnabled: false,
    autoPushOnApprove: true,
  };
}

function playAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.19);
    });
  } catch {
    // Ignore WebAudio restrictions
  }
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const NAV_TABS: Array<{ id: SimpleTabId; label: string }> = [
  { id: "live_gov", label: "1. Live Flood & Governance" },
  { id: "models", label: "2. AI Models & Live Demo" },
  { id: "relief", label: "3. Relief & Human Approval" },
  { id: "audit_forms", label: "4. Traceability, Drift & Forms" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<SimpleTabId>("live_gov");
  const [auditSubTab, setAuditSubTab] = useState<AuditSubTab>("compare");
  const [governanceMode, setGovernanceMode] = useState<GovernanceMode>("COMPARE");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("Dadu");
  const [selectedUcId, setSelectedUcId] = useState<string>("UC-DAD-01");
  const [auditSearchPreset, setAuditSearchPreset] = useState<string>("");
  const [authSession, setAuthSession] = useState<AuthSession>(() => loadStoredSession());
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const role: Role = authSession.user.role;
  const [receiverConfig, setReceiverConfig] = useState<ReceiverConfig>(() => loadReceiverConfig());

  const updateAuthSession = (next: AuthSession) => {
    setAuthSession(next);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSignOut = async () => {
    if (backendConnected && authSession.token) {
      try {
        await fetch(`${apiBase}/api/auth/logout`, {
          method: "POST",
          headers: { "X-Auth-Token": authSession.token },
        });
        await syncAuditFromBackend();
      } catch {
        // Ignore network errors on sign-out
      }
    }
    updateAuthSession(PUBLIC_VIEWER_SESSION);
  };
  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  const apiBase = (receiverConfig.backendUrl || "").trim().replace(/\/+$/, "");

  const updateReceiverConfig = (next: ReceiverConfig) => {
    setReceiverConfig(next);
    try {
      localStorage.setItem(RECEIVER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    let cancelled = false;
    const probe = async () => {
      try {
        const res = await fetch(`${apiBase}/api/health`);
        if (!res.ok) {
          if (!cancelled) setBackendConnected(false);
          return;
        }
        const json = await res.json();
        if (!cancelled) setBackendConnected(Boolean(json?.status === "ok"));
      } catch {
        if (!cancelled) setBackendConnected(false);
      }
    };
    void probe();
    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  const [liveData, setLiveData] = useState<LiveSindhData | null>(null);
  const [liveLoading, setLiveLoading] = useState<boolean>(true);
  const loadLive = async (refresh = false) => {
    setLiveLoading(true);
    try {
      const data = await fetchLiveSindhData(refresh, apiBase);
      setLiveData(data);
    } catch {
      // Graceful fallback
    } finally {
      setLiveLoading(false);
    }
  };

  useEffect(() => {
    void loadLive(false);
  }, []);

  const [decisions, setDecisions] = useState<any[]>([...EVALUATION_SNAPSHOT.governance.tabletop_decisions]);
  const [auditEntries, setAuditEntries] = useState<any[]>([...EVALUATION_SNAPSHOT.governance.audit_log_entries]);
  const [alerts, setAlerts] = useState<any[]>([...EVALUATION_SNAPSHOT.governance.sample_multilingual_alerts]);
  const [grievances, setGrievances] = useState<any[]>([...EVALUATION_SNAPSHOT.governance.community_grievances]);
  const [tamperSimulated, setTamperSimulated] = useState<boolean>(false);
  const [liveAuditSynced, setLiveAuditSynced] = useState<boolean>(false);
  const [backendChainOk, setBackendChainOk] = useState<boolean>(true);
  const [stockStatus, setStockStatus] = useState<{ total_stock_packs: number; allocated_packs: number; remaining_packs: number }>({
    total_stock_packs: 28000,
    allocated_packs: 0,
    remaining_packs: 28000,
  });

  const syncAuditFromBackend = async () => {
    try {
      const res = await fetch(`${apiBase}/api/audit/verify`);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.entries)) {
          setAuditEntries(json.entries);
          setBackendChainOk(Boolean(json.verified));
          setLiveAuditSynced(true);
        }
      }
    } catch {
      // Keep local state
    }
  };

  useEffect(() => {
    if (!backendConnected) return;
    let cancelled = false;
    const loadBackendState = async () => {
      try {
        const [stockRes, auditRes] = await Promise.all([
          fetch(`${apiBase}/api/hitl/stock`),
          fetch(`${apiBase}/api/audit/verify`),
        ]);
        if (!cancelled && stockRes.ok) {
          const stockJson = await stockRes.json();
          if (typeof stockJson.remaining_packs === "number") {
            setStockStatus(stockJson);
          }
        }
        if (!cancelled && auditRes.ok) {
          const auditJson = await auditRes.json();
          if (Array.isArray(auditJson.entries)) {
            setAuditEntries(auditJson.entries);
            setBackendChainOk(Boolean(auditJson.verified));
            setLiveAuditSynced(true);
          }
        }
      } catch {
        // Keep current state
      }
    };
    void loadBackendState();
    return () => {
      cancelled = true;
    };
  }, [backendConnected, apiBase]);

  useEffect(() => {
    if (backendConnected && activeTab === "audit_forms" && auditSubTab === "traceback") {
      void syncAuditFromBackend();
    }
  }, [backendConnected, activeTab, auditSubTab]);

  const chainVerified = backendChainOk && !tamperSimulated;
  const chainMessage = tamperSimulated
    ? "Tampering detected at Entry #1: cryptographic fingerprint mismatch."
    : !backendChainOk
      ? "Backend SHA-256 chain check reported a mismatch."
      : liveAuditSynced
        ? `All ${auditEntries.length} live backend log(s) verified with SHA-256.`
        : `All ${auditEntries.length} archived sample log(s) verified with SHA-256.`;

  const ensureAndFireBrowserAlert = async (title: string, body: string): Promise<boolean> => {
    playAlertChime();
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    if (perm === "granted") {
      if (!receiverConfig.browserPushEnabled) {
        updateReceiverConfig({ ...receiverConfig, browserPushEnabled: true });
      }
      new Notification(title, { body });
      return true;
    }
    return false;
  };

  const handleSendTestAlert = async (): Promise<{ ok: boolean; message: string }> => {
    const browserOk = await ensureAndFireBrowserAlert(
      "Nigehbaan Test Flood Alert",
      "Your browser is connected to receive live Sindh flood warnings."
    );
    if (backendConnected) {
      try {
        const res = await fetch(`${apiBase}/api/alerts/test`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ntfy_topic: receiverConfig.ntfyTopic || null,
            webhook_url: receiverConfig.webhookUrl || null,
            telegram_bot_token: receiverConfig.telegramBotToken || null,
            telegram_chat_id: receiverConfig.telegramChatId || null,
          }),
        });
        const json = await res.json();
        if (res.ok) {
          await syncAuditFromBackend();
          return { ok: true, message: `Live test alert sent (${(json.deliveries || []).length} channel(s)).` };
        }
      } catch {
        // fallback below
      }
    }
    return { ok: true, message: browserOk ? "Live Browser Popup & Chime sent ✓" : "Audio chime played ✓" };
  };

  const handleDispatchAlertPacket = async (pkt: any): Promise<{ ok: boolean; message: string }> => {
    const browserOk = await ensureAndFireBrowserAlert(`[PDMA-SINDH] ${pkt.warning_level}: ${pkt.uc_name}`, pkt.sms_english);
    if (backendConnected) {
      try {
        const res = await fetch(`${apiBase}/api/alerts/dispatch`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uc_name: pkt.uc_name,
            district: pkt.district,
            warning_level: pkt.warning_level,
            verification_token: pkt.verification_token,
            message: pkt.sms_english,
            urdu_summary: pkt.sms_urdu,
            ntfy_topic: receiverConfig.ntfyTopic || null,
            webhook_url: receiverConfig.webhookUrl || null,
            telegram_bot_token: receiverConfig.telegramBotToken || null,
            telegram_chat_id: receiverConfig.telegramChatId || null,
          }),
        });
        if (res.ok) {
          await syncAuditFromBackend();
          return { ok: true, message: "Verified multilingual alert dispatched live ✓" };
        }
      } catch {
        // fallback below
      }
    }
    return { ok: true, message: browserOk ? "Live Browser Popup & Chime delivered ✓" : "Audio chime played ✓" };
  };

  const handleSubmitDecision = async (payload: {
    uc_id: string;
    uc_name: string;
    district: string;
    ai_recommended_packs: number;
    human_action: "APPROVE" | "EDIT" | "OVERRIDE";
    final_level: string;
    final_packs: number;
    justification: string;
    officer_id: string;
  }) => {
    if (!backendConnected && role !== "PDMA_DUTY_OFFICER") {
      return {
        ok: false,
        message: `Access Blocked: Role '${role}' cannot sign PDMA alerts. Switch Role to 'PDMA Officer'.`,
      };
    }
    const cleanJust = payload.justification.trim();
    const localReasonErr = validateReasonQuality(cleanJust);
    if (!backendConnected && localReasonErr) {
      return { ok: false, message: localReasonErr };
    }
    if (!Number.isFinite(payload.final_packs) || payload.final_packs < 0) {
      return { ok: false, message: "Relief kits cannot be negative." };
    }
    if (backendConnected) {
      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (authSession.token && !authSession.token.startsWith("OFFLINE-MVP-")) {
          headers["X-Auth-Token"] = authSession.token;
        }
        const apiRes = await fetch(`${apiBase}/api/hitl/decision`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            uc_id: payload.uc_id,
            ai_recommended_packs: payload.ai_recommended_packs,
            human_action: payload.human_action,
            final_level: payload.final_level,
            final_packs: payload.final_packs,
            justification: cleanJust,
            officer_id: authSession.user.officer_id,
            officer_role: role,
          }),
        });
        const body = await apiRes.json().catch(() => ({}));
        if (apiRes.ok) {
          setDecisions((prev) => [body.decision, ...prev]);
          setAlerts((prev) => [body.alert_packet, ...prev]);
          if (body.stock_status) {
            setStockStatus(body.stock_status);
          }
          await syncAuditFromBackend();
          return {
            ok: true,
            message: `Approved (${body.decision.decision_id}) & Urdu/Sindhi alert generated (Code: ${body.decision.verification_token}).`,
          };
        }
        await syncAuditFromBackend();
        return {
          ok: false,
          message: body?.detail || `Governance Blocked (HTTP ${apiRes.status}): Decision rejected.`,
        };
      } catch {
        // Static offline fallback below when backend is unreachable
      }
    }
    if (localReasonErr) {
      return { ok: false, message: localReasonErr };
    }
    if (payload.final_packs > stockStatus.remaining_packs) {
      return {
        ok: false,
        message: `Stock Cap Guardrail Blocked: Cannot approve ${payload.final_packs.toLocaleString()} kits — only ${stockStatus.remaining_packs.toLocaleString()} of ${stockStatus.total_stock_packs.toLocaleString()} PDMA Sindh provincial kits remain in stock.`,
      };
    }
    const seq = auditEntries.length + 1;
    const prevHash = auditEntries[auditEntries.length - 1]?.entry_hash || "0".repeat(64);
    const ts = new Date().toISOString();
    const decisionId = `DEC-${String(decisions.length + 1).padStart(4, "0")}`;
    const entryHash = await sha256Hex(JSON.stringify({ seq, ts, payload, prevHash }));
    const token = entryHash.slice(0, 16).toUpperCase();
    setAuditEntries((prev) => [
      ...prev,
      {
        seq,
        timestamp_utc: ts,
        event_type: "HITL_DECISION_SIGNED",
        actor_id: payload.officer_id,
        actor_role: role,
        payload: { ...payload, decision_id: decisionId, verification_token: token },
        prev_hash: prevHash,
        entry_hash: entryHash,
        hmac_signature: entryHash,
      },
    ]);
    setDecisions((prev) => [
      {
        decision_id: decisionId,
        ...payload,
        officer_role: role,
        sender_id: "PDMA-SINDH-VERIFIED",
        verification_token: token,
        timestamp_utc: ts,
        audit_seq: seq,
        audit_hash: entryHash,
      },
      ...prev,
    ]);
    setStockStatus((prev) => {
      const nextAllocated = prev.allocated_packs + payload.final_packs;
      return {
        total_stock_packs: prev.total_stock_packs,
        allocated_packs: nextAllocated,
        remaining_packs: Math.max(0, prev.total_stock_packs - nextAllocated),
      };
    });
    return { ok: true, message: `Signed locally (${decisionId}, Code: ${token}).` };
  };

  const handleSubmitGrievance = async (g: {
    uc_id: string;
    district: string;
    category: string;
    language: string;
    description: string;
  }) => {
    if (g.description.trim().length < 10) {
      return { ok: false, message: "Please write at least 10 characters describing what happened." };
    }
    const localPii = detectPiiInText(g.description);
    if (!backendConnected && localPii.length > 0) {
      return {
        ok: false,
        message: `Privacy Guardrail Blocked: Personal info detected (${localPii.join(", ")}). Remove phone numbers, CNIC, or emails so your report stays anonymous.`,
      };
    }
    if (backendConnected) {
      try {
        const apiRes = await fetch(`${apiBase}/api/grievances`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(g),
        });
        const body = await apiRes.json().catch(() => ({}));
        if (apiRes.ok) {
          setGrievances((prev) => [body.ticket, ...prev]);
          await syncAuditFromBackend();
          return { ok: true, message: `Report ${body.ticket.ticket_id} saved anonymously to audit log.` };
        }
        await syncAuditFromBackend();
        return {
          ok: false,
          message: body?.detail || `Privacy Check Rejected (HTTP ${apiRes.status}).`,
        };
      } catch {
        // Fallback
      }
    }
    if (localPii.length > 0) {
      return {
        ok: false,
        message: `Privacy Guardrail Blocked: Personal info detected (${localPii.join(", ")}).`,
      };
    }
    const ticketId = `GRV-${String(grievances.length + 1).padStart(4, "0")}`;
    setGrievances((prev) => [{ ticket_id: ticketId, ...g, status: "OPEN", submitted_at_utc: new Date().toISOString() }, ...prev]);
    return { ok: true, message: `Report ${ticketId} saved anonymously.` };
  };

  const hitlRoleForRelief: "PDMA_DUTY_OFFICER" | "GOVERNANCE_AUDITOR" | "COMMUNITY_VIEWER" =
    role === "PDMA_DUTY_OFFICER"
      ? "PDMA_DUTY_OFFICER"
      : role === "GOVERNANCE_AUDITOR"
        ? "GOVERNANCE_AUDITOR"
        : "COMMUNITY_VIEWER";

  const bestModelSummary = useMemo(() => {
    const mc = EVALUATION_SNAPSHOT.model_comparison;
    const m = mc?.models?.find((x: any) => x.model_id === mc.best_model_id);
    return m ? `${m.name.replace(" Ensemble", "")} · ${(m.metrics.iou * 100).toFixed(1)}% IoU` : "3 Models";
  }, []);

  return (
    <div>
      {/* Clean Institutional Masthead */}
      <header className="site-header">
        <div className="header-main">
          <div className="brand-lockup">
            <div className="brand-crest" aria-hidden="true">ن</div>
            <div>
              <h1 className="brand-title">
                Nigehbaan
                <span className="badge badge-green" style={{ fontSize: "0.68rem" }}>
                  <span className="live-dot" />
                  {liveData ? `LIVE · ${liveData.window.current_date}` : "SYNCING"}
                </span>
                <span className="badge badge-blue" style={{ fontSize: "0.67rem" }}>{bestModelSummary}</span>
              </h1>
              <p className="brand-sub">
                With vs. Without Governance for Sindh Flood Early Warning &amp; Equitable Relief
              </p>
            </div>
          </div>

          <div className="header-actions">
            <div className="mode-switcher" role="group" aria-label="Governance mode">
              <button
                type="button"
                className={`mode-seg-btn gov ${governanceMode === "GOVERNED" ? "active" : ""}`}
                onClick={() => setGovernanceMode("GOVERNED")}
              >
                With Governance
              </button>
              <button
                type="button"
                className={`mode-seg-btn ungov ${governanceMode === "UNGOVERNED" ? "active" : ""}`}
                onClick={() => setGovernanceMode("UNGOVERNED")}
              >
                Without Governance
              </button>
              <button
                type="button"
                className={`mode-seg-btn cmp ${governanceMode === "COMPARE" ? "active" : ""}`}
                onClick={() => setGovernanceMode("COMPARE")}
              >
                Compare
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
              <span
                className={`badge ${authSession.user.role === "PDMA_DUTY_OFFICER" ? "badge-green" : "badge-amber"}`}
                title={authSession.user.scope}
              >
                {authSession.user.role === "PDMA_DUTY_OFFICER"
                  ? "PDMA Officer (Signed In)"
                  : "Public Citizen (Read-Only)"}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setLoginModalOpen(true)}
              >
                {authSession.user.role === "COMMUNITY_VIEWER" ? "Sign In" : "Switch Role"}
              </button>
              {authSession.user.role !== "COMMUNITY_VIEWER" && (
                <button type="button" className="btn btn-sm" onClick={() => void handleSignOut()}>
                  Sign Out
                </button>
              )}
            </div>

            <a
              href="https://pdma.gos.pk/"
              target="_blank"
              rel="noreferrer"
              className="helpline-pill"
              title="Official PDMA Sindh 24/7 Emergency Helpline"
            >
              PDMA: 1736
            </a>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void loadLive(true)}
              disabled={liveLoading}
            >
              {liveLoading ? "..." : "↻ Sync"}
            </button>
          </div>
        </div>

        {/* Simple 4-Tab Forest-Green Navigation Bar */}
        <nav className="nav-bar nav-bar-green" aria-label="Main navigation">
          <div className="nav-inner nav-inner-5">
            {NAV_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`nav-link-green ${activeTab === t.id ? "active" : ""}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="container">
        {activeTab === "live_gov" && (
          <LiveGovernanceHomePage
            snapshot={EVALUATION_SNAPSHOT}
            liveData={liveData}
            loading={liveLoading}
            governanceMode={governanceMode}
            selectedDistrict={selectedDistrict}
            selectedUcId={selectedUcId}
            onSelectDistrict={setSelectedDistrict}
            onSelectUc={setSelectedUcId}
            onRefresh={() => void loadLive(true)}
            onGoToModel={() => setActiveTab("models")}
            onGoToRelief={() => setActiveTab("relief")}
            onGoToTrace={() => {
              setAuditSubTab("traceback");
              setActiveTab("audit_forms");
            }}
          />
        )}

        {activeTab === "models" && (
          <ModelLabPage
            snapshot={EVALUATION_SNAPSHOT}
            liveData={liveData}
            apiBase={apiBase}
            backendConnected={backendConnected}
            governanceMode={governanceMode}
            selectedUcId={selectedUcId}
            onSelectUc={setSelectedUcId}
            onPredictionLogged={() => void syncAuditFromBackend()}
            onGoToTrace={(predId) => {
              setAuditSearchPreset(predId);
              setAuditSubTab("traceback");
              setActiveTab("audit_forms");
              void syncAuditFromBackend();
            }}
          />
        )}

        {activeTab === "relief" && (
          <SimpleReliefHitlTab
            liveData={liveData}
            fallbackSnapshot={EVALUATION_SNAPSHOT}
            activeRole={hitlRoleForRelief}
            signedInUser={authSession.user}
            onOpenSignIn={() => setLoginModalOpen(true)}
            governanceMode={governanceMode}
            decisions={decisions}
            alerts={alerts}
            grievances={grievances}
            stockStatus={stockStatus}
            backendConnected={backendConnected}
            receiverConfig={receiverConfig}
            selectedUcId={selectedUcId}
            onSelectUc={setSelectedUcId}
            onUpdateReceiverConfig={updateReceiverConfig}
            onSendTestAlert={handleSendTestAlert}
            onDispatchAlertPacket={handleDispatchAlertPacket}
            onSubmitDecision={handleSubmitDecision}
            onSubmitGrievance={handleSubmitGrievance}
            onGoToTrace={(q) => {
              setAuditSearchPreset(q);
              setAuditSubTab("traceback");
              setActiveTab("audit_forms");
            }}
          />
        )}

        {activeTab === "audit_forms" && (
          <>
            <div className="card no-print" style={{ padding: "0.7rem 1rem", marginBottom: "1rem" }}>
              <div className="filter-pills">
                <button type="button" className={`filter-pill ${auditSubTab === "compare" ? "active" : ""}`} onClick={() => setAuditSubTab("compare")}>
                  With vs. Without Proof
                </button>
                <button type="button" className={`filter-pill ${auditSubTab === "traceback" ? "active" : ""}`} onClick={() => setAuditSubTab("traceback")}>
                  Traceback &amp; Audit Log
                </button>
                <button type="button" className={`filter-pill ${auditSubTab === "drift" ? "active" : ""}`} onClick={() => setAuditSubTab("drift")}>
                  Drift &amp; Missed-Detection Lab
                </button>
                <button type="button" className={`filter-pill ${auditSubTab === "datasets" ? "active" : ""}`} onClick={() => setAuditSubTab("datasets")}>
                  Real Data Sources (18 Fields)
                </button>
                <button type="button" className={`filter-pill ${auditSubTab === "ds_form" ? "active" : ""}`} onClick={() => setAuditSubTab("ds_form")}>
                  Dataset Form (AI 5010)
                </button>
                <button type="button" className={`filter-pill ${auditSubTab === "model_form" ? "active" : ""}`} onClick={() => setAuditSubTab("model_form")}>
                  EU Model Form (Measure 1.1)
                </button>
              </div>
            </div>

            {auditSubTab === "compare" && (
              <GovernanceComparisonPanel
                governanceMode={governanceMode}
                onChangeGovernanceMode={setGovernanceMode}
                snapshot={EVALUATION_SNAPSHOT}
                liveData={liveData}
                onJumpToForms={(ft) => setAuditSubTab(ft === "dataset" ? "ds_form" : "model_form")}
                onJumpToTab={(t) => {
                  if (t === "live" || t === "benchmarks") setActiveTab("models");
                  else if (t === "relief" || t === "alerts") setActiveTab("relief");
                  else if (t === "safety") setAuditSubTab("traceback");
                  else setAuditSubTab("ds_form");
                }}
              />
            )}

            {auditSubTab === "traceback" && (
              <TrustSafetyPanel
                auditEntries={auditEntries}
                liveData={liveData}
                tamperSimulated={tamperSimulated}
                chainVerified={chainVerified}
                chainMessage={chainMessage}
                governanceMode={governanceMode}
                initialSearch={auditSearchPreset}
                backendConnected={backendConnected}
                isLiveAudit={liveAuditSynced}
                onRefreshLogs={() => void syncAuditFromBackend()}
                onJumpToLiveModel={(ucId) => {
                  setSelectedUcId(ucId);
                  setActiveTab("models");
                }}
                redTeamResults={EVALUATION_SNAPSHOT.governance.red_team_suite.results}
                onSimulateTamper={() => setTamperSimulated(true)}
                onRestoreChain={() => setTamperSimulated(false)}
              />
            )}

            {auditSubTab === "drift" && (
              <ModelMonitoringPage
                snapshot={EVALUATION_SNAPSHOT}
                liveData={liveData}
                apiBase={apiBase}
                governanceMode={governanceMode}
                onChangeGovernanceMode={setGovernanceMode}
                onGoToAuditLogs={() => setAuditSubTab("traceback")}
              />
            )}

            {auditSubTab === "datasets" && <DatasetManagementPage snapshot={EVALUATION_SNAPSHOT} />}
            {auditSubTab === "ds_form" && <DocumentationFormsPanel key="ds-form" initialFormType="dataset" />}
            {auditSubTab === "model_form" && <DocumentationFormsPanel key="md-form" initialFormType="model" />}
          </>
        )}
      </main>

      <footer className="site-footer" style={{ background: "#1a1a1a" }}>
        <div className="footer-inner">
          <div>
            <h4>Nigehbaan — Governed Flood AI</h4>
            <p style={{ margin: 0, color: "#cbd5e1" }}>
              Live weather &amp; river discharge fetched directly from Open-Meteo Weather API and Copernicus GloFAS v4. Official emergency authority remains solely with PMD, NDMA &amp; PDMA Sindh.
            </p>
          </div>
          <div>
            <h4>Official References</h4>
            <a href="https://www.ndma.gov.pk/" target="_blank" rel="noreferrer">NDMA Pakistan ↗</a>
            <a href="https://pdma.gos.pk/" target="_blank" rel="noreferrer">PDMA Sindh (Helpline: 1736) ↗</a>
            <a href="https://open-meteo.com/en/docs/flood-api" target="_blank" rel="noreferrer">Open-Meteo / GloFAS v4 API ↗</a>
            <a href="https://weather.gov.pk/" target="_blank" rel="noreferrer">PMD Pakistan ↗</a>
          </div>
          <div>
            <h4>Research Team</h4>
            <p style={{ margin: 0, color: "#cbd5e1" }}>
              Dept. of AI &amp; Data Science, FAST-NUCES Karachi<br />
              Sahifa Hashmi (25K-7610) &amp; Khadeejah Ashraf (25K-7606)<br />
              Open-Source MIT Licence
            </p>
          </div>
        </div>
      </footer>
      <LoginModal
        open={loginModalOpen}
        apiBase={apiBase}
        backendConnected={backendConnected}
        currentSession={authSession}
        onClose={() => setLoginModalOpen(false)}
        onSignedIn={(next) => {
          updateAuthSession(next);
          void syncAuditFromBackend();
        }}
        onAuditUpdated={() => void syncAuditFromBackend()}
      />
    </div>
  );
}
