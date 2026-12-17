import React, { useEffect, useState } from "react";

export interface ReceiverConfig {
  ntfyTopic: string;
  webhookUrl: string;
  telegramBotToken: string;
  telegramChatId: string;
  browserPushEnabled: boolean;
  autoPushOnApprove: boolean;
}

interface Props {
  alerts: any[];
  grievances: any[];
  receiverConfig: ReceiverConfig;
  onUpdateReceiverConfig: (next: ReceiverConfig) => void;
  onSendTestAlert: () => Promise<{ ok: boolean; message: string }>;
  onDispatchAlertPacket: (pkt: any) => Promise<{ ok: boolean; message: string }>;
  onSubmitGrievance: (g: {
    uc_id: string;
    district: string;
    category: string;
    language: string;
    description: string;
  }) => Promise<{ ok: boolean; message: string }>;
}

export const AlertsGrievancePanel: React.FC<Props> = ({
  alerts,
  grievances,
  receiverConfig,
  onUpdateReceiverConfig,
  onSendTestAlert,
  onDispatchAlertPacket,
  onSubmitGrievance,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const pkt = alerts[selectedIdx] || alerts[0];
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const [dispatchStatus, setDispatchStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, setSending] = useState<boolean>(false);
  const [showAdvancedChannels, setShowAdvancedChannels] = useState<boolean>(false);

  const [ucId, setUcId] = useState("UC-DAD-01");
  const [district, setDistrict] = useState("Dadu");
  const [category, setCategory] = useState("DISSEMINATION_BARRIER");
  const [language, setLanguage] = useState("Sindhi");
  const [description, setDescription] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard may be blocked in non-HTTPS contexts
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakText = (nativeText: string, langPrefix: "ur" | "sd" | "en") => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNote("Your browser does not support text-to-speech audio.");
      return;
    }
    window.speechSynthesis.cancel();
    const available = voices.length ? voices : window.speechSynthesis.getVoices();
    const matchedVoice = available.find((v) => v.lang.toLowerCase().startsWith(langPrefix));

    let textToSpeak = nativeText;
    let targetLang = langPrefix === "ur" ? "ur-PK" : langPrefix === "sd" ? "sd-PK" : "en-US";

    if (langPrefix !== "en" && !matchedVoice && pkt) {
      const langLabel = langPrefix === "ur" ? "Urdu" : "Sindhi";
      textToSpeak =
        `Assalam-o-Alaikum. This is a verified PDMA Sindh flood alert for ${pkt.uc_name} in district ${pkt.district}. ` +
        `Warning level: ${pkt.warning_level}, expected within ${pkt.lead_days} days. ` +
        `Please keep essential documents, medicines, and drinking water ready, and move women, elders, children, and livestock to higher safe ground. ` +
        `This alert is also being broadcast through Lady Health Workers and local mosques. Free helpline: 1700.`;
      targetLang = "en-US";
      setVoiceNote(
        `No ${langLabel} (${langPrefix}) voice is installed on this device, so playing the spoken English IVR announcement instead of skipping ${langLabel} text.`
      );
    } else {
      setVoiceNote(matchedVoice ? `Playing using ${matchedVoice.name} (${matchedVoice.lang}).` : null);
    }

    const utter = new SpeechSynthesisUtterance(textToSpeak);
    if (matchedVoice) utter.voice = matchedVoice;
    utter.lang = targetLang;
    utter.rate = 0.95;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleEnableBrowserNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setDispatchStatus({ ok: false, message: "Browser desktop notifications are not supported in this browser." });
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      onUpdateReceiverConfig({ ...receiverConfig, browserPushEnabled: true });
      new Notification("Nigehbaan Alerts Enabled", {
        body: "You will now receive instant desktop popups whenever a flood alert is sent.",
      });
      setDispatchStatus({ ok: true, message: "Browser desktop notifications enabled ✓" });
    } else {
      setDispatchStatus({ ok: false, message: "Notification permission was denied in browser settings." });
    }
  };

  const handleTestClick = async () => {
    setSending(true);
    setDispatchStatus(null);
    const res = await onSendTestAlert();
    setDispatchStatus(res);
    setSending(false);
  };

  const handlePushPacket = async () => {
    if (!pkt) return;
    setSending(true);
    setDispatchStatus(null);
    const res = await onDispatchAlertPacket(pkt);
    setDispatchStatus(res);
    setSending(false);
  };

  const handleGrievanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSubmitGrievance({ uc_id: ucId, district, category, language, description });
    setStatusMsg(res);
    if (res.ok) setDescription("");
  };

  const cleanTopic = receiverConfig.ntfyTopic.trim();

  return (
    <>
      <div className="card" style={{ borderColor: "#93c5fd", background: "linear-gradient(135deg, #f8fbff 0%, #ffffff 100%)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.5rem" }}>
          <div>
            <h2 style={{ margin: 0, display: "flex", alignItems: "center" }}>
              <span className="live-dot" />
              Receive Real-Time Flood Alerts (Phone, Desktop, Discord &amp; Telegram)
            </h2>
            <p className="card-subtitle" style={{ marginBottom: 0, marginTop: "0.25rem" }}>
              Connect your phone or computer in 10 seconds—no account required! Install the free <strong>ntfy</strong> app (Android/iOS) or open the live web feed link below, subscribe to your topic, and click <strong>Send Test Alert</strong>.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowAdvancedChannels((v) => !v)}
          >
            {showAdvancedChannels ? "Hide Discord / Telegram" : "+ Add Discord / Telegram"}
          </button>
        </div>

        {dispatchStatus && (
          <div className={`alert-box ${dispatchStatus.ok ? "alert-success" : "alert-error"}`}>
            {dispatchStatus.message}
          </div>
        )}

        <div className="form-grid" style={{ alignItems: "end" }}>
          <div className="field">
            <label>
              1. Phone / Web Push Topic (ntfy.sh — Free, Instant){" "}
              {cleanTopic && (
                <a
                  href={`https://ntfy.sh/${cleanTopic}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#175cd3", fontWeight: 700, marginLeft: "0.35rem" }}
                >
                  Open Live Feed ↗
                </a>
              )}
            </label>
            <input
              placeholder="e.g. nigehbaan-sindh-live"
              value={receiverConfig.ntfyTopic}
              onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, ntfyTopic: e.target.value })}
            />
          </div>

          <div className="field">
            <label>2. Desktop Popup Alerts</label>
            <button
              type="button"
              className={`btn ${receiverConfig.browserPushEnabled ? "btn-primary" : ""}`}
              style={{ width: "100%" }}
              onClick={() => void handleEnableBrowserNotifications()}
            >
              {receiverConfig.browserPushEnabled ? "✓ Browser Popups Active" : "🔔 Enable Browser Popups"}
            </button>
          </div>

          <div className="field">
            <label>3. Auto-Send When Officer Approves</label>
            <button
              type="button"
              className={`btn ${receiverConfig.autoPushOnApprove ? "btn-primary" : ""}`}
              style={{ width: "100%" }}
              onClick={() =>
                onUpdateReceiverConfig({
                  ...receiverConfig,
                  autoPushOnApprove: !receiverConfig.autoPushOnApprove,
                })
              }
            >
              {receiverConfig.autoPushOnApprove ? "✓ Auto-Push ON" : "Auto-Push OFF"}
            </button>
          </div>

          <div className="field">
            <label>4. Test Your Connection</label>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={sending}
              onClick={() => void handleTestClick()}
            >
              {sending ? "Sending..." : "📲 Send Test Alert Now"}
            </button>
          </div>
        </div>

        {showAdvancedChannels && (
          <div className="form-grid" style={{ marginTop: "0.5rem", paddingTop: "0.75rem", borderTop: "1px solid #d9e2ec" }}>
            <div className="field">
              <label>Discord / Slack Webhook URL (Optional)</label>
              <input
                type="url"
                placeholder="https://discord.com/api/webhooks/..."
                value={receiverConfig.webhookUrl}
                onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, webhookUrl: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Telegram Bot Token (Optional)</label>
              <input
                type="password"
                placeholder="123456:ABC-DEF..."
                value={receiverConfig.telegramBotToken}
                onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, telegramBotToken: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Telegram Chat ID (Optional)</label>
              <input
                placeholder="e.g. -1001234567890"
                value={receiverConfig.telegramChatId}
                onChange={(e) => onUpdateReceiverConfig({ ...receiverConfig, telegramChatId: e.target.value })}
              />
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>Urdu, Sindhi &amp; English Alerts (Reaching Everyone Safely)</h2>
            <p className="card-subtitle" style={{ marginTop: "0.25rem" }}>
              Select an alert below to copy, listen, or push it live to your connected phone/Discord/Telegram.
            </p>
          </div>
          {pkt && (
            <button type="button" className="btn btn-primary" disabled={sending} onClick={() => void handlePushPacket()}>
              {sending ? "Pushing..." : "📡 Push Selected Alert Live"}
            </button>
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
          {alerts.map((a, idx) => (
            <button
              key={a.uc_id + idx}
              className={`btn ${idx === selectedIdx ? "btn-primary" : ""}`}
              onClick={() => setSelectedIdx(idx)}
            >
              {a.uc_name} ({a.district})
            </button>
          ))}
        </div>

        {voiceNote && (
          <div className="info-callout" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span>{voiceNote}</span>
            {isSpeaking && (
              <button type="button" className="btn btn-sm btn-danger" onClick={stopSpeaking}>
                ■ Stop Audio
              </button>
            )}
          </div>
        )}

        {pkt && (
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.65rem" }}>
                <span className="badge badge-green">Verified Sender: {pkt.sender_id}</span>
                <span className="badge badge-blue mono">Code: {pkt.verification_token}</span>
                <span className={`badge ${pkt.offline_cascade_required ? "badge-amber" : "badge-green"}`}>
                  Women Phone Ownership: {pkt.female_phone_coverage_pct}%
                </span>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>ENGLISH SMS</strong>
                  <div style={{ display: "flex", gap: "0.35rem" }}>
                    <button type="button" className="btn btn-sm" onClick={() => speakText(pkt.sms_english, "en")}>
                      🔊 Listen
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => void copyText("en", pkt.sms_english)}>
                      {copiedKey === "en" ? "Copied ✓" : "Copy"}
                    </button>
                  </div>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #d9e2ec", borderRadius: "8px", padding: "0.65rem", fontSize: "0.84rem", marginTop: "0.25rem" }}>
                  {pkt.sms_english}
                </div>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>URDU SMS (اردو پیغام)</strong>
                  <button type="button" className="btn btn-sm" onClick={() => void copyText("ur", pkt.sms_urdu)}>
                    {copiedKey === "ur" ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <div className="rtl-box">{pkt.sms_urdu}</div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>SINDHI SMS (سنڌي اطلاع)</strong>
                  <button type="button" className="btn btn-sm" onClick={() => void copyText("sd", pkt.sms_sindhi)}>
                    {copiedKey === "sd" ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <div className="rtl-box">{pkt.sms_sindhi}</div>
              </div>
            </div>

            <div>
              <div style={{ marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>URDU VOICE CALL SCRIPT</strong>
                  <button type="button" className="btn btn-sm" onClick={() => speakText(pkt.voice_script_urdu, "ur")}>
                    🔊 Listen
                  </button>
                </div>
                <div className="rtl-box">{pkt.voice_script_urdu}</div>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>SINDHI VOICE CALL SCRIPT</strong>
                  <button type="button" className="btn btn-sm" onClick={() => speakText(pkt.voice_script_sindhi, "sd")}>
                    🔊 Listen
                  </button>
                </div>
                <div className="rtl-box">{pkt.voice_script_sindhi}</div>
              </div>

              <div>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>HOW THIS ALERT REACHES FAMILIES WITHOUT PHONES</strong>
                <ul style={{ margin: "0.4rem 0 0", paddingLeft: "1.15rem", fontSize: "0.83rem" }}>
                  {pkt.focal_person_channels.map((ch: string) => (
                    <li key={ch} style={{ marginBottom: "0.25rem" }}>{ch}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Report a Problem / Community Complaint (Anonymous)</h2>
          <p className="card-subtitle">
            Anyone in a community can report a missed warning or unfair relief distribution without sharing personal phone numbers or CNIC.
          </p>
          {statusMsg && (
            <div className={`alert-box ${statusMsg.ok ? "alert-success" : "alert-error"}`}>
              {statusMsg.message}
            </div>
          )}
          <form onSubmit={handleGrievanceSubmit}>
            <div className="form-grid">
              <div className="field">
                <label>Area (Union Council)</label>
                <select value={ucId} onChange={(e) => setUcId(e.target.value)}>
                  <option value="UC-DAD-01">UC-DAD-01 (Johi, Dadu)</option>
                  <option value="UC-DAD-02">UC-DAD-02 (Chhinni, Dadu)</option>
                  <option value="UC-DAD-03">UC-DAD-03 (K.N. Shah, Dadu)</option>
                  <option value="UC-QSK-01">UC-QSK-01 (Warah, Qambar Shahdadkot)</option>
                  <option value="UC-JAC-01">UC-JAC-01 (Thul, Jacobabad)</option>
                </select>
              </div>
              <div className="field">
                <label>District</label>
                <input value={district} onChange={(e) => setDistrict(e.target.value)} />
              </div>
              <div className="field">
                <label>Problem Type</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="DISSEMINATION_BARRIER">People Without Phones Missed Alert</option>
                  <option value="MISSED_WARNING">Warning Arrived Too Late / Never Arrived</option>
                  <option value="INEQUITABLE_RELIEF">Relief Kits Not Distributed Fairly</option>
                  <option value="SPOOF_REPORT">Suspicious / Fake Flood Message</option>
                </select>
              </div>
              <div className="field">
                <label>Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="Sindhi">Sindhi</option>
                  <option value="Urdu">Urdu</option>
                  <option value="English">English</option>
                </select>
              </div>
            </div>
            <div className="field" style={{ marginBottom: "0.75rem" }}>
              <label>What happened? (Do NOT enter CNIC or phone number)</label>
              <textarea
                rows={2}
                placeholder="Write a short description of what happened..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">Submit Anonymous Report</button>
          </form>
        </div>

        <div className="card">
          <h2>Community Reports Log ({grievances.length})</h2>
          <p className="card-subtitle">Every report is saved permanently to the tamper-proof audit log.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Area</th>
                  <th>Issue</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {grievances.map((g) => (
                  <tr key={g.ticket_id}>
                    <td className="mono">{g.ticket_id}</td>
                    <td>{g.uc_id} ({g.district})</td>
                    <td><span className="badge badge-amber">{g.category}</span></td>
                    <td><span className="badge badge-blue">{g.status}</span></td>
                    <td style={{ fontSize: "0.78rem" }}>{g.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
};
