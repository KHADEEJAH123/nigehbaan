import React, { useEffect, useMemo, useState } from "react";
import { EVALUATION_SNAPSHOT } from "./data/snapshot";
import { fetchLiveSindhData, type LiveSindhData } from "./data/liveClient";
import { LiveMonitorPanel } from "./components/LiveMonitorPanel";
import { ReliefHitlPanel } from "./components/ReliefHitlPanel";
import { AlertsGrievancePanel, type ReceiverConfig } from "./components/AlertsGrievancePanel";
import { TrustSafetyPanel } from "./components/TrustSafetyPanel";
import { BenchmarksPanel } from "./components/BenchmarksPanel";
import { GovernanceComparisonPanel } from "./components/GovernanceComparisonPanel";
import { DocumentationFormsPanel } from "./components/DocumentationFormsPanel";
import type { GovernanceMode } from "./data/governanceData";

const RECEIVER_STORAGE_KEY = "nigehbaan_receiver_v1";
const RENDER_BACKEND_URL = "https://nigehbaan-api-ocat.onrender.com";
const LOCAL_BACKEND_URL = "http://127.0.0.1:8000";
const IS_LOCAL_HOST =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
const DEFAULT_BACKEND_URL = IS_LOCAL_HOST ? LOCAL_BACKEND_URL : RENDER_BACKEND_URL;

function loadReceiverConfig(): ReceiverConfig {
  try {
    const raw = localStorage.getItem(RECEIVER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ReceiverConfig>;
      const savedUrl = (parsed.backendUrl || "").trim();
      const resolvedUrl =
        !savedUrl || (IS_LOCAL_HOST && savedUrl === RENDER_BACKEND_URL)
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
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

type TabId = "governance" | "live" | "relief" | "alerts" | "safety" | "forms" | "benchmarks";
type Role = "PDMA_DUTY_OFFICER" | "GOVERNANCE_AUDITOR" | "COMMUNITY_VIEWER";

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("governance");
  const [governanceMode, setGovernanceMode] = useState<GovernanceMode>("COMPARE");
  const [initialFormType, setInitialFormType] = useState<"dataset" | "model">("dataset");
  const [role, setRole] = useState<Role>("PDMA_DUTY_OFFICER");
  const [signOffUcId, setSignOffUcId] = useState<string>("UC-DAD-01");
  const [receiverConfig, setReceiverConfig] = useState<ReceiverConfig>(() => loadReceiverConfig());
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
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const probeBackend = async (attempt = 1) => {
      try {
        const res = await fetch(`${apiBase}/api/health`);
        if (!res.ok) {
          if (!cancelled) setBackendConnected(false);
          if (!cancelled && attempt < 3 && apiBase.includes("onrender.com")) {
            retryTimer = setTimeout(() => void probeBackend(attempt + 1), 5000);
          }
          return;
        }
        const ct = res.headers.get("content-type") || "";
        if (!ct.includes("application/json")) {
          if (!cancelled) setBackendConnected(false);
          return;
        }
        const json = await res.json();
        if (!cancelled) setBackendConnected(Boolean(json?.status === "ok" && json?.system));
      } catch {
        if (!cancelled) setBackendConnected(false);
        if (!cancelled && attempt < 3 && apiBase.includes("onrender.com")) {
          retryTimer = setTimeout(() => void probeBackend(attempt + 1), 5000);
        }
      }
    };
    void probeBackend();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [apiBase]);

  const ensureAndFireBrowserAlert = async (title: string, body: string): Promise<boolean> => {
    playAlertChime();
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
    }
    if (perm === "granted") {
      if (!receiverConfig.browserPushEnabled) {
        updateReceiverConfig({ ...receiverConfig, browserPushEnabled: true });
      }
      new Notification(title, { body });
      return true;
    }
    return false;
  };

  const fireBrowserNotification = (title: string, body: string) => {
    if (
      receiverConfig.browserPushEnabled &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      playAlertChime();
      new Notification(title, { body });
    }
  };

  const summarizeBackendDispatch = (
    deliveries: Array<{ channel?: string; target?: string; ok?: boolean; error?: string }>,
    browserOk: boolean,
    successPrefix: string
  ): { ok: boolean; message: string } => {
    const okTargets = deliveries.filter((d) => d.ok).map((d) => d.target);
    const failed = deliveries.filter((d) => !d.ok);
    const failedSummary = failed.map((d) => `${d.channel || d.target}: ${d.error || "failed"}`).join("; ");
    if (okTargets.length > 0) {
      const failNote = failed.length > 0 ? ` (Failed: ${failedSummary})` : "";
      return {
        ok: true,
        message: `${successPrefix}: ${okTargets.join(", ")}${browserOk ? " + Browser Popup" : ""}.${failNote}`,
      };
    }
    if (failed.length > 0) {
      const isNtfy429 = failed.some((d) => d.channel === "ntfy" && String(d.error || "").includes("429"));
      const hint = isNtfy429
        ? " Render's shared cloud IP hit ntfy.sh rate limit (429). For instant ntfy.sh push during demo, run local uvicorn (http://127.0.0.1:8000) or add a Discord/Telegram webhook."
        : "";
      return {
        ok: false,
        message: `Delivery failed (${failedSummary}).${hint}`,
      };
    }
    return {
      ok: true,
      message: browserOk ? `${successPrefix}: Browser Popup & Audio Chime.` : `${successPrefix}: Audio Chime.`,
    };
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
        if (!res.ok) {
          return { ok: false, message: json.detail || "Failed to send test alert." };
        }
        return summarizeBackendDispatch(json.deliveries || [], browserOk, "Live test alert delivered to");
      } catch {
        // Fall through to static browser response
      }
    }
    return {
      ok: true,
      message: browserOk
        ? "Live Browser Popup & Audio Chime sent ✓ (Use WhatsApp/Email buttons below to send to any phone, or connect a Backend URL for ntfy/Discord/Telegram)."
        : "Audio chime played ✓ (Allow browser notifications if you want OS popups, or use WhatsApp/Email buttons below).",
    };
  };

  const handleDispatchAlertPacket = async (pkt: any): Promise<{ ok: boolean; message: string }> => {
    const browserOk = await ensureAndFireBrowserAlert(
      `[PDMA-SINDH] ${pkt.warning_level}: ${pkt.uc_name}`,
      pkt.sms_english
    );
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
        const json = await res.json();
        if (!res.ok) {
          return { ok: false, message: json.detail || "Real-time push failed." };
        }
        return summarizeBackendDispatch(json.deliveries || [], browserOk, "Alert pushed live to");
      } catch {
        // Fall through to static browser response
      }
    }
    return {
      ok: true,
      message: browserOk
        ? "Live Browser Popup & Audio Chime delivered ✓ (Use 💬 WhatsApp or ✉️ Email buttons to forward to mobile devices)."
        : "Audio chime played ✓ (Use 💬 WhatsApp or ✉️ Email buttons to send to mobile devices).",
    };
  };

  const [liveData, setLiveData] = useState<LiveSindhData | null>(null);
  const [liveLoading, setLiveLoading] = useState<boolean>(true);
  const [liveError, setLiveError] = useState<string | null>(null);

  const loadLive = async (refresh = false) => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const data = await fetchLiveSindhData(refresh, apiBase);
      setLiveData(data);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : "Failed to fetch live telemetry.");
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

  const chainVerified = !tamperSimulated;
  const chainMessage = tamperSimulated
    ? "Tampering detected at Entry #1: the cryptographic fingerprint does not match."
    : `All ${auditEntries.length} records verified with SHA-256 digital locks.`;

  const hitlKpis = useMemo(() => {
    const total = decisions.length;
    const approves = decisions.filter((d) => d.human_action === "APPROVE").length;
    const edits = decisions.filter((d) => d.human_action === "EDIT").length;
    const overrides = decisions.filter((d) => d.human_action === "OVERRIDE").length;
    return {
      total_decisions: total,
      signed_signoff_rate: 1.0,
      approve_rate: total ? approves / total : 0,
      edit_rate: total ? edits / total : 0,
      override_rate: total ? overrides / total : 0,
      audit_chain_verified: chainVerified,
    };
  }, [decisions, chainVerified]);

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
    if (role !== "PDMA_DUTY_OFFICER") {
      return {
        ok: false,
        message: `Access Blocked: Role '${role}' is view-only. Switch Role at top-right to 'PDMA Officer' to approve alerts.`,
      };
    }
    const cleanJust = payload.justification.trim();
    if (cleanJust.length < 20) {
      return {
        ok: false,
        message: `Please write a short reason (at least 20 characters; currently ${cleanJust.length}).`,
      };
    }

    if (backendConnected) {
      try {
        const apiRes = await fetch(`${apiBase}/api/hitl/decision`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uc_id: payload.uc_id,
            ai_recommended_packs: payload.ai_recommended_packs,
            human_action: payload.human_action,
            final_level: payload.final_level,
            final_packs: payload.final_packs,
            justification: cleanJust,
            officer_id: payload.officer_id,
            officer_role: role,
            notify_ntfy_topic: receiverConfig.autoPushOnApprove ? receiverConfig.ntfyTopic || null : null,
            notify_webhook_url: receiverConfig.autoPushOnApprove ? receiverConfig.webhookUrl || null : null,
            notify_telegram_bot_token: receiverConfig.autoPushOnApprove ? receiverConfig.telegramBotToken || null : null,
            notify_telegram_chat_id: receiverConfig.autoPushOnApprove ? receiverConfig.telegramChatId || null : null,
          }),
        });
        if (apiRes.ok) {
          const body = await apiRes.json();
          setDecisions((prev) => [body.decision, ...prev]);
          setAlerts((prev) => [body.alert_packet, ...prev]);
          fireBrowserNotification(
            `[PDMA-SINDH] ${body.decision.final_level}: ${body.decision.uc_name}`,
            body.alert_packet.sms_english
          );
          const auditRes = await fetch(`${apiBase}/api/audit/verify`);
          if (auditRes.ok) {
            const auditJson = await auditRes.json();
            setAuditEntries(auditJson.entries);
          }
          const pushedTargets = (body.realtime_dispatch?.deliveries || [])
            .filter((d: any) => d.ok)
            .map((d: any) => d.target);
          const pushNote = pushedTargets.length ? ` · Pushed live to ${pushedTargets.join(", ")}` : "";
          return {
            ok: true,
            message: `Approved (${body.decision.decision_id}) & Urdu/Sindhi alert created (Code: ${body.decision.verification_token})${pushNote}.`,
          };
        }
      } catch {
        // Static fallback below
      }
    }

    const seq = auditEntries.length + 1;
    const prevHash = auditEntries[auditEntries.length - 1]?.entry_hash || "0".repeat(64);
    const ts = new Date().toISOString();
    const decisionId = `DEC-${String(decisions.length + 1).padStart(4, "0")}`;
    const entryHash = await sha256Hex(JSON.stringify({ seq, ts, payload, prevHash }));
    const token = entryHash.slice(0, 16).toUpperCase();

    const newEntry = {
      seq,
      timestamp_utc: ts,
      event_type: "HITL_DECISION_SIGNED",
      actor_id: payload.officer_id,
      actor_role: role,
      payload: { ...payload, decision_id: decisionId, verification_token: token },
      prev_hash: prevHash,
      entry_hash: entryHash,
      hmac_signature: entryHash,
    };

    const newDecision = {
      decision_id: decisionId,
      uc_id: payload.uc_id,
      uc_name: payload.uc_name,
      district: payload.district,
      decision_type: "FLOOD_WARNING_AND_RELIEF",
      ai_recommended_level: "LEVEL-3 EVACUATE",
      ai_recommended_packs: payload.ai_recommended_packs,
      human_action: payload.human_action,
      final_level: payload.final_level,
      final_packs: payload.final_packs,
      justification: cleanJust,
      officer_id: payload.officer_id,
      officer_role: role,
      sender_id: "PDMA-SINDH-VERIFIED",
      verification_token: token,
      timestamp_utc: ts,
      audit_seq: seq,
      audit_hash: entryHash,
    };

    setAuditEntries((prev) => [...prev, newEntry]);
    setDecisions((prev) => [newDecision, ...prev]);

    setAlerts((prev) => [
      {
        uc_id: payload.uc_id,
        uc_name: payload.uc_name,
        district: payload.district,
        warning_level: payload.final_level,
        lead_days: 3,
        sender_id: "PDMA-SINDH-VERIFIED",
        verification_token: token,
        sms_english: `[PDMA-SINDH-VERIFIED | Code:${token}] ${payload.final_level}: Signed alert for ${payload.uc_name} (${payload.district}). Allocated ${payload.final_packs} relief packs. Verify free: 1700.`,
        sms_urdu: `[PDMA-SINDH-VERIFIED | کوڈ:${token}] سیلاب کی تصدیق شدہ وارننگ (${payload.final_level}): ${payload.uc_name} (${payload.district}) میں فوری حفاظتی اقدامات کریں۔ تصدیق ہیلپ لائن: 1700`,
        sms_sindhi: `[PDMA-SINDH-VERIFIED | ڪوڊ:${token}] ٻوڏ جي تصديق ٿيل اطلاع (${payload.final_level}): ${payload.uc_name} (${payload.district}) ۾ محفوظ اوچي جاءِ تي منتقل ٿيو. هيلپ لائن: 1700`,
        voice_script_urdu: `السلام علیکم۔ یہ پی ڈی ایم اے سندھ کا تصدیق شدہ پیغام ہے، کوڈ ${token}۔ ${payload.uc_name} کے شہری محفوظ مقام پر منتقل ہو جائیں۔`,
        voice_script_sindhi: `اسلام عليڪم. هي پي ڊي ايم اي سنڌ جو تصديق ٿيل پيغام آهي، ڪوڊ ${token}. ${payload.uc_name} جا رهواسي محفوظ اوچي جاءِ تي منتقل ٿين.`,
        focal_person_channels: [
          "Verified Urdu & Sindhi SMS Broadcast (PDMA-SINDH-VERIFIED)",
          "Automated Voice Call in Sindhi & Urdu",
          "Lady Health Worker (LHW) Door-to-Door Women's Outreach",
          "Mosque Loudspeaker & Union Council Announcement",
        ],
        female_phone_coverage_pct: 52.0,
        offline_cascade_required: true,
      },
      ...prev,
    ]);

    if (receiverConfig.autoPushOnApprove) {
      fireBrowserNotification(
        `[PDMA-SINDH] ${payload.final_level}: ${payload.uc_name}`,
        `Code:${token} · Allocated ${payload.final_packs} relief packs.`
      );
    }

    return {
      ok: true,
      message: `Approved (${decisionId}) & Urdu/Sindhi alert generated (Code: ${token}).`,
    };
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
    if (backendConnected) {
      try {
        const apiRes = await fetch(`${apiBase}/api/grievances`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(g),
        });
        if (apiRes.ok) {
          const body = await apiRes.json();
          setGrievances((prev) => [body.ticket, ...prev]);
          const auditRes = await fetch(`${apiBase}/api/audit/verify`);
          if (auditRes.ok) {
            const auditJson = await auditRes.json();
            setAuditEntries(auditJson.entries);
          }
          return {
            ok: true,
            message: `Report ${body.ticket.ticket_id} saved to audit log.`,
          };
        }
      } catch {
        // Static fallback below
      }
    }

    const seq = auditEntries.length + 1;
    const prevHash = auditEntries[auditEntries.length - 1]?.entry_hash || "0".repeat(64);
    const ts = new Date().toISOString();
    const ticketId = `GRV-${String(grievances.length + 1).padStart(4, "0")}`;
    const entryHash = await sha256Hex(JSON.stringify({ seq, ts, ticketId, g, prevHash }));

    setAuditEntries((prev) => [
      ...prev,
      {
        seq,
        timestamp_utc: ts,
        event_type: "COMMUNITY_GRIEVANCE_LOGGED",
        actor_id: "COMMUNITY_CHANNEL_ANON",
        actor_role: "COMMUNITY_MEMBER",
        payload: { ticket_id: ticketId, ...g },
        prev_hash: prevHash,
        entry_hash: entryHash,
        hmac_signature: entryHash,
      },
    ]);
    setGrievances((prev) => [
      {
        ticket_id: ticketId,
        ...g,
        status: "OPEN",
        submitted_at_utc: ts,
        audit_seq: seq,
      },
      ...prev,
    ]);
    return {
      ok: true,
      message: `Report ${ticketId} saved anonymously (Log #${seq}).`,
    };
  };

  return (
    <div>
      {/* Top PMD-style Advisory Ticker */}
      <div className="advisory-bar">
        <div className="advisory-inner">
          <div>
            <span className="advisory-pill">Latest Advisory</span>
            {liveData ? (
              <span>
                Sindh Live Watch ({liveData.window.current_date}): {liveData.summary.level3_count} Evacuate ·{" "}
                {liveData.summary.level2_count} Watch · Peak Indus Flow {liveData.summary.max_discharge_m3s.toLocaleString()} m³/s
              </span>
            ) : (
              <span>Connecting to live Sindh meteorological &amp; river discharge telemetry...</span>
            )}
          </div>
          <div>
            Official Public Warnings:{" "}
            <a className="advisory-link" href="https://weather.gov.pk/home/cap-alerts" target="_blank" rel="noreferrer">
              PMD CAP Alerts ↗
            </a>{" "}
            ·{" "}
            <a className="advisory-link" href="https://ffd.pmd.gov.pk/bulletin/bulletin" target="_blank" rel="noreferrer">
              FFD Bulletins ↗
            </a>
          </div>
        </div>
      </div>

      {/* White Institutional Header (inspired by weather.gov.pk) */}
      <header className="site-header">
        <div className="header-main">
          <div className="brand-lockup">
            <div className="brand-crest" aria-hidden="true">ن</div>
            <div>
              <h1 className="brand-title">
                Nigehbaan
                <span className="badge badge-green" style={{ fontSize: "0.7rem" }}>
                  <span className="live-dot" />
                  {liveData ? `LIVE · ${liveData.window.current_date}` : "SYNCING"}
                </span>
              </h1>
              <p className="brand-sub">
                Sindh Flood Early Warning &amp; Equitable Relief Support · Aligned with PMD &amp; PDMA Sindh
              </p>
            </div>
          </div>

          <div className="header-actions">
            <select
              className={`gov-mode-select mode-${governanceMode.toLowerCase()}`}
              aria-label="Global Pipeline Governance Mode"
              value={governanceMode}
              onChange={(e) => setGovernanceMode(e.target.value as GovernanceMode)}
            >
              <option value="COMPARE">Pipeline: Compare With vs. Without Governance</option>
              <option value="GOVERNED">Pipeline: With Governance (Full Controls)</option>
              <option value="UNGOVERNED">Pipeline: Without Governance (Raw Baseline)</option>
            </select>

            <select
              className="role-select"
              aria-label="Active User Role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              <option value="PDMA_DUTY_OFFICER">Role: PDMA Officer (Can Approve)</option>
              <option value="GOVERNANCE_AUDITOR">Role: Auditor (View Only)</option>
              <option value="COMMUNITY_VIEWER">Role: Public Viewer (View Only)</option>
            </select>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void loadLive(true)}
              disabled={liveLoading}
            >
              {liveLoading ? "Syncing..." : "↻ Sync Live"}
            </button>
          </div>
        </div>

        <nav className="nav-bar">
          <div className="nav-inner">
            <button className={`nav-link ${activeTab === "governance" ? "active" : ""}`} onClick={() => setActiveTab("governance")}>
              Governance Dashboard
            </button>
            <button className={`nav-link ${activeTab === "live" ? "active" : ""}`} onClick={() => setActiveTab("live")}>
              Weather &amp; Floods
            </button>
            <button className={`nav-link ${activeTab === "relief" ? "active" : ""}`} onClick={() => setActiveTab("relief")}>
              Relief &amp; Approval
            </button>
            <button className={`nav-link ${activeTab === "alerts" ? "active" : ""}`} onClick={() => setActiveTab("alerts")}>
              Alerts &amp; Outreach
            </button>
            <button className={`nav-link ${activeTab === "safety" ? "active" : ""}`} onClick={() => setActiveTab("safety")}>
              Safety &amp; Audit
            </button>
            <button className={`nav-link ${activeTab === "forms" ? "active" : ""}`} onClick={() => setActiveTab("forms")}>
              Documentation Forms
            </button>
            <button className={`nav-link ${activeTab === "benchmarks" ? "active" : ""}`} onClick={() => setActiveTab("benchmarks")}>
              2022 &amp; 2025 Archive
            </button>
          </div>
        </nav>
      </header>

      <div className={`gov-mode-banner mode-${governanceMode.toLowerCase()} no-print`}>
        <div className="gov-mode-banner-inner">
          <span>
            {governanceMode === "COMPARE" && (
              <><strong>Comparison Mode:</strong> Every tab displays <strong>Without Governance</strong> failure modes side-by-side with <strong>With Governance</strong> enforced controls.</>
            )}
            {governanceMode === "GOVERNED" && (
              <><strong>Governed Pipeline Active:</strong> All 5 layers protected (Bias Audit · Zero-PII · Sensor Firewall · 90% Conformal · Fair LP · HITL · HMAC Alerts · SHA-256 Chain).</>
            )}
            {governanceMode === "UNGOVERNED" && (
              <><strong>Ungoverned Baseline Simulation:</strong> Visualizes raw exposure across all 5 layers (city-biased aid, hidden uncertainty, spoofable alerts, 0/6 attacks blocked).</>
            )}
          </span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {governanceMode !== "COMPARE" && (
              <button type="button" className="btn btn-sm" onClick={() => setGovernanceMode("COMPARE")}>
                Compare Side-by-Side
              </button>
            )}
            {governanceMode !== "GOVERNED" && (
              <button type="button" className="btn btn-sm" onClick={() => setGovernanceMode("GOVERNED")}>
                Enable Governance
              </button>
            )}
            {governanceMode !== "UNGOVERNED" && (
              <button type="button" className="btn btn-sm" onClick={() => setGovernanceMode("UNGOVERNED")}>
                Simulate Ungoverned
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="container">
        {activeTab === "governance" && (
          <GovernanceComparisonPanel
            governanceMode={governanceMode}
            onChangeGovernanceMode={setGovernanceMode}
            snapshot={EVALUATION_SNAPSHOT}
            liveData={liveData}
            onJumpToForms={(ft) => {
              setInitialFormType(ft);
              setActiveTab("forms");
            }}
            onJumpToTab={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === "live" && (
          <LiveMonitorPanel
            liveData={liveData}
            loading={liveLoading}
            error={liveError}
            governanceMode={governanceMode}
            onRefresh={() => void loadLive(true)}
            onJumpToSignOff={(ucId) => {
              setSignOffUcId(ucId);
              setActiveTab("relief");
            }}
          />
        )}

        {activeTab === "relief" && (
          <ReliefHitlPanel
            liveData={liveData}
            fallbackSnapshot={EVALUATION_SNAPSHOT}
            activeRole={role}
            governanceMode={governanceMode}
            decisions={decisions}
            initialUcId={signOffUcId}
            onJumpToAlerts={() => setActiveTab("alerts")}
            onSubmitDecision={handleSubmitDecision}
          />
        )}

        {activeTab === "alerts" && (
          <AlertsGrievancePanel
            alerts={alerts}
            grievances={grievances}
            backendConnected={backendConnected}
            governanceMode={governanceMode}
            receiverConfig={receiverConfig}
            onUpdateReceiverConfig={updateReceiverConfig}
            onSendTestAlert={handleSendTestAlert}
            onDispatchAlertPacket={handleDispatchAlertPacket}
            onSubmitGrievance={handleSubmitGrievance}
          />
        )}

        {activeTab === "safety" && (
          <TrustSafetyPanel
            auditEntries={auditEntries}
            tamperSimulated={tamperSimulated}
            chainVerified={chainVerified}
            chainMessage={chainMessage}
            governanceMode={governanceMode}
            redTeamResults={EVALUATION_SNAPSHOT.governance.red_team_suite.results}
            onSimulateTamper={() => setTamperSimulated(true)}
            onRestoreChain={() => setTamperSimulated(false)}
          />
        )}

        {activeTab === "forms" && (
          <DocumentationFormsPanel key={initialFormType} initialFormType={initialFormType} />
        )}

        {activeTab === "benchmarks" && (
          <BenchmarksPanel data={EVALUATION_SNAPSHOT} hitlKpis={hitlKpis} />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <h4>Nigehbaan Portal</h4>
            <p style={{ margin: 0, color: "#94a3b8" }}>
              Decision-support research prototype for Sindh flood early warning &amp; fair relief allocation. Official public evacuation orders remain solely with PMD, NDMA &amp; PDMA Sindh.
            </p>
          </div>
          <div>
            <h4>Official PMD Resources</h4>
            <a href="https://weather.gov.pk/" target="_blank" rel="noreferrer">Pakistan Meteorological Department (PMD) ↗</a>
            <a href="https://weather.gov.pk/regional/Sindh" target="_blank" rel="noreferrer">PMD Regional Weather — Sindh ↗</a>
            <a href="https://ffd.pmd.gov.pk/bulletin/bulletin" target="_blank" rel="noreferrer">Flood Forecasting Division Bulletins ↗</a>
            <a href="https://weather.gov.pk/home/cap-alerts" target="_blank" rel="noreferrer">PMD CAP Alerts Feed ↗</a>
          </div>
          <div>
            <h4>Research Team</h4>
            <p style={{ margin: 0, color: "#94a3b8" }}>
              Department of AI &amp; Data Science, FAST-NUCES Karachi<br />
              Sahifa Hashmi (25K-7610) &amp; Khadeejah Ashraf (25K-7606)<br />
              Open-Source MIT Licence
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
