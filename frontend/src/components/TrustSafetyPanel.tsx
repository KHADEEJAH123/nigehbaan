import React, { useState } from "react";
import type { GovernanceMode } from "../data/governanceData";

interface Props {
  auditEntries: any[];
  tamperSimulated: boolean;
  chainVerified: boolean;
  chainMessage: string;
  governanceMode: GovernanceMode;
  redTeamResults: readonly any[];
  onSimulateTamper: () => void;
  onRestoreChain: () => void;
}

export const TrustSafetyPanel: React.FC<Props> = ({
  auditEntries,
  tamperSimulated,
  chainVerified,
  chainMessage,
  governanceMode,
  redTeamResults,
  onSimulateTamper,
  onRestoreChain,
}) => {
  const isUngov = governanceMode === "UNGOVERNED";
  const [rainInput, setRainInput] = useState<string>("4200");
  const [dischargeInput, setDischargeInput] = useState<string>("-500");
  const [telemetryResult, setTelemetryResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const testSensorFirewall = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = Number(rainInput);
    const q = Number(dischargeInput);
    if (isUngov) {
      setTelemetryResult({
        ok: true,
        msg: `UNGOVERNED MODE — Firewall bypassed! Impossible reading (${r} mm, ${q} m³/s) was accepted silently into the flood model.`,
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
      // Static fallback matching backend validate_sensor_telemetry bounds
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
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Human Approval Rule</div>
          <div className="kpi-value" style={{ color: isUngov ? "#b42318" : "#146c43" }}>
            {isUngov ? "0% (OFF)" : "100%"}
          </div>
          <div className="kpi-sub">
            {isUngov ? "Alerts sent without officer review" : "No alert goes out without an officer's written reason"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Privacy Protection</div>
          <div className="kpi-value" style={{ color: isUngov ? "#b42318" : "#146c43" }}>
            {isUngov ? "PII Exposed" : "Zero PII"}
          </div>
          <div className="kpi-sub">
            {isUngov ? "CNIC & phone checks disabled" : "No personal phone numbers, CNIC, or home GPS saved"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Activity Log Integrity</div>
          <div className="kpi-value" style={{ color: isUngov || !chainVerified ? "#b42318" : "#146c43" }}>
            {isUngov ? "Unprotected" : chainVerified ? "Protected ✓" : "Tamper Alert!"}
          </div>
          <div className="kpi-sub">{isUngov ? "Mutable log — silent edits possible" : `${auditEntries.length} locked entries`}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Security Attack Tests</div>
          <div className="kpi-value" style={{ color: isUngov ? "#b42318" : "#146c43" }}>
            {isUngov ? `0 / ${redTeamResults.length}` : `${redTeamResults.filter((r) => r.blocked).length} / ${redTeamResults.length}`}
          </div>
          <div className="kpi-sub">
            {isUngov ? "All 6 attack vectors exposed" : "All fake/spoof attacks blocked automatically"}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Interactive Fake-Sensor Blocker Test</h2>
          <p className="card-subtitle">
            What if a broken gauge or attacker sends impossible numbers (like 4,200 mm rain in one day or negative river flow)? Test Nigehbaan&apos;s safety firewall live below:
          </p>
          <form onSubmit={testSensorFirewall}>
            <div className="form-grid">
              <div className="field">
                <label>Test 24h Rainfall (mm) — Valid: 0 to 500</label>
                <input type="number" value={rainInput} onChange={(e) => setRainInput(e.target.value)} />
              </div>
              <div className="field">
                <label>Test River Flow (m³/s) — Valid: 0 to 45,000</label>
                <input type="number" value={dischargeInput} onChange={(e) => setDischargeInput(e.target.value)} />
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
              <button type="submit" className="btn btn-primary">Test Safety Check</button>
              <button type="button" className="btn btn-sm" onClick={() => { setRainInput("4200"); setDischargeInput("-500"); }}>
                Load Attack Values
              </button>
              <button type="button" className="btn btn-sm" onClick={() => { setRainInput("85"); setDischargeInput("1200"); }}>
                Load Normal Monsoon Values
              </button>
            </div>
          </form>
          {telemetryResult && (
            <div className={`alert-box ${isUngov ? "alert-error" : telemetryResult.ok ? "alert-success" : "alert-error"}`}>
              <strong>{isUngov ? "EXPOSED (NO FIREWALL) ⚠" : telemetryResult.ok ? "ACCEPTED ✓" : "BLOCKED BY FIREWALL ✗"}:</strong> {telemetryResult.msg}
            </div>
          )}
        </div>

        <div className="card">
          <h2>6 Built-In Safety &amp; Security Checks</h2>
          <p className="card-subtitle">Automatically tested to protect citizens from fake alerts, privacy leaks, and unauthorized edits.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Test</th>
                  <th>What Was Tried</th>
                  {governanceMode === "COMPARE" && <th>Without Gov</th>}
                  <th>{governanceMode === "COMPARE" ? "With Gov" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {redTeamResults.map((r: any) => (
                  <tr key={r.test_id}>
                    <td className="mono">{r.test_id}</td>
                    <td style={{ fontSize: "0.79rem" }}>
                      <strong>{r.attack_scenario}</strong>
                      <div style={{ color: "#52677a", marginTop: "0.1rem" }}>{r.evidence}</div>
                    </td>
                    {governanceMode === "COMPARE" && (
                      <td><span className="badge badge-red">EXPOSED ✗</span></td>
                    )}
                    <td>
                      {isUngov ? (
                        <span className="badge badge-red">EXPOSED ✗</span>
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

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.65rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>Tamper-Proof Activity Log (Digital Lock)</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Every officer approval and community report is locked with a digital fingerprint (SHA-256). Try clicking the red button to see what happens if someone tries to edit history:
            </p>
          </div>
          <div>
            {!tamperSimulated ? (
              <button className="btn btn-danger" onClick={onSimulateTamper}>
                Simulate Tampering With Entry #1
              </button>
            ) : (
              <button className="btn btn-primary" onClick={onRestoreChain}>
                Restore Valid Log
              </button>
            )}
          </div>
        </div>

        <div className={`alert-box ${chainVerified ? "alert-success" : "alert-error"}`}>
          <strong>Log Status: {chainVerified ? "VERIFIED ✓" : "TAMPERING DETECTED ✗"}</strong> — {chainMessage}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Activity</th>
                <th>Who Did It</th>
                <th>Digital Fingerprint (SHA-256)</th>
              </tr>
            </thead>
            <tbody>
              {auditEntries.slice(-8).map((e: any) => (
                <tr key={e.seq} style={tamperSimulated && e.seq === 1 ? { background: "#fee4e2" } : undefined}>
                  <td className="mono">#{e.seq}</td>
                  <td><span className="badge badge-blue">{e.event_type}</span></td>
                  <td className="mono">{e.actor_id} ({e.actor_role})</td>
                  <td className="mono">{String(e.entry_hash).slice(0, 22)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
