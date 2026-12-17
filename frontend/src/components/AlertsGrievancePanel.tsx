import React, { useState } from "react";

interface Props {
  alerts: any[];
  grievances: any[];
  onSubmitGrievance: (g: {
    uc_id: string;
    district: string;
    category: string;
    language: string;
    description: string;
  }) => Promise<{ ok: boolean; message: string }>;
}

export const AlertsGrievancePanel: React.FC<Props> = ({ alerts, grievances, onSubmitGrievance }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const pkt = alerts[selectedIdx] || alerts[0];

  const [ucId, setUcId] = useState("UC-DAD-01");
  const [district, setDistrict] = useState("Dadu");
  const [category, setCategory] = useState("DISSEMINATION_BARRIER");
  const [language, setLanguage] = useState("Sindhi");
  const [description, setDescription] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; message: string } | null>(null);

  const handleGrievanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSubmitGrievance({ uc_id: ucId, district, category, language, description });
    setStatusMsg(res);
    if (res.ok) setDescription("");
  };

  return (
    <>
      <div className="card">
        <h2>Inclusive Multilingual Alert Generator (Risk R4 &amp; R8 Safeguards)</h2>
        <p className="card-subtitle">
          Bridges Pakistan&apos;s 27% female mobile phone ownership divide (GSMA 2026) with verified Urdu &amp; Sindhi SMS, IVR voice scripts, Lady Health Worker (LHW) outreach, and mosque loudspeaker cascades.
        </p>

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

        {pkt && (
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.65rem" }}>
                <span className="badge badge-green">Verified Sender: {pkt.sender_id}</span>
                <span className="badge badge-blue mono">HMAC Token: {pkt.verification_token}</span>
                <span className={`badge ${pkt.offline_cascade_required ? "badge-amber" : "badge-green"}`}>
                  Women Phone Ownership: {pkt.female_phone_coverage_pct}%
                </span>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>ENGLISH SMS (160–220 CHARS)</strong>
                <div style={{ background: "#f8fafc", border: "1px solid #d9e2ec", borderRadius: "8px", padding: "0.65rem", fontSize: "0.84rem", marginTop: "0.25rem" }}>
                  {pkt.sms_english}
                </div>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>URDU SMS (اردو تصدیق شدہ پیغام)</strong>
                <div className="rtl-box">{pkt.sms_urdu}</div>
              </div>

              <div>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>SINDHI SMS (سنڌي تصديق ٿيل اطلاع)</strong>
                <div className="rtl-box">{pkt.sms_sindhi}</div>
              </div>
            </div>

            <div>
              <div style={{ marginBottom: "0.75rem" }}>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>URDU IVR VOICE SCRIPT (LOW-LITERACY ACCESS)</strong>
                <div className="rtl-box">{pkt.voice_script_urdu}</div>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>SINDHI IVR VOICE SCRIPT</strong>
                <div className="rtl-box">{pkt.voice_script_sindhi}</div>
              </div>

              <div>
                <strong style={{ fontSize: "0.8rem", color: "#52677a" }}>MANDATORY MULTI-CHANNEL DISSEMINATION CASCADE</strong>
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
          <h2>Submit Community Grievance / Contest Decision (Risk R10)</h2>
          <p className="card-subtitle">
            Anonymous union-council contestability channel (zero PII collected) directly linked into Nigehbaan&apos;s tamper-evident audit trail.
          </p>
          {statusMsg && (
            <div className={`alert-box ${statusMsg.ok ? "alert-success" : "alert-error"}`}>
              {statusMsg.message}
            </div>
          )}
          <form onSubmit={handleGrievanceSubmit}>
            <div className="form-grid">
              <div className="field">
                <label>Union Council ID</label>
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
                <label>Grievance Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="DISSEMINATION_BARRIER">Dissemination / Exclusion Barrier</option>
                  <option value="MISSED_WARNING">Missed or Late Warning</option>
                  <option value="INEQUITABLE_RELIEF">Disputed Relief Allocation</option>
                  <option value="SPOOF_REPORT">Suspected Spoofed Alert</option>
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
              <label>Grievance Description (no personal phone/CNIC required)</label>
              <textarea
                rows={2}
                placeholder="Describe missed alert, access barrier, or allocation concern..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">Log Grievance to Audit Trail</button>
          </form>
        </div>

        <div className="card">
          <h2>Logged Community Grievances ({grievances.length})</h2>
          <p className="card-subtitle">Audited during the mandatory 14-day post-event governance review.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>UC / District</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Description</th>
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
