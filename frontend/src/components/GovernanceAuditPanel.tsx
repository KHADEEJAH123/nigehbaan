import React from "react";

interface Props {
  season: "2022" | "2025";
  data: any;
  auditEntries: any[];
  tamperSimulated: boolean;
  chainVerified: boolean;
  chainMessage: string;
  onSimulateTamper: () => void;
  onRestoreChain: () => void;
}

const RISK_REGISTER = [
  { id: "R1", risk: "Missed warning in data-scarce rural districts", li: "M / H", control: "Recall-oriented Q1–Q2 thresholds; GloFAS ensemble; disaggregated POD CI gate", owner: "KA", status: "Mitigated" },
  { id: "R2", risk: "Relief prioritisation biased toward urban areas", li: "M / H", control: "Interpretable H×E×V score; LP min-district coverage floor & Q1–Q2 share constraint", owner: "SH", status: "Mitigated" },
  { id: "R3", risk: "Automation bias: officials rubber-stamp AI outputs", li: "H / M", control: "90% conformal uncertainty bands; mandatory ≥20-char written justification; override monitoring", owner: "SH", status: "Active Monitor" },
  { id: "R4", risk: "Exclusion in dissemination (women, elderly, low-literacy)", li: "H / H", control: "Urdu/Sindhi SMS & IVR voice scripts; Lady Health Worker & mosque announcements", owner: "SH", status: "Mitigated" },
  { id: "R5", risk: "Privacy breach / misuse of citizen location data", li: "L / H", control: "Strict union-council aggregation; automated PII schema rejection; RBAC; 180d cap", owner: "KA", status: "Enforced" },
  { id: "R6", risk: "Hydrological & climate drift degrading forecast skill", li: "M / M", control: "Automated PSI input drift monitor & retraining trigger (PSI ≥ 0.20)", owner: "KA", status: "Automated" },
  { id: "R7", risk: "Accountability vacuum after wrong decision", li: "M / H", control: "RACI decision-maker of record; SHA-256 hash-chained & HMAC-signed audit log", owner: "SH", status: "Cryptographic" },
  { id: "R8", risk: "Spoofed alerts or corrupted sensor telemetry", li: "L / H", control: "Verified sender IDs + HMAC tokens; sensor plausibility bounds; 6-test red-team CI suite", owner: "SH, KA", status: "CI-Gated" },
];

export const GovernanceAuditPanel: React.FC<Props> = ({
  season,
  data,
  auditEntries,
  tamperSimulated,
  chainVerified,
  chainMessage,
  onSimulateTamper,
  onRestoreChain,
}) => {
  const replay = season === "2022" ? data.replay_2022 : data.replay_2025;
  const gov = replay.fairness_governed;
  const unm = replay.fairness_unmitigated_ablation;
  const rt = data.governance.red_team_suite;

  return (
    <>
      <div className="grid-2">
        <div className="card">
          <h2>Disaggregated Fairness Audit ({season} · 3-Day Lead)</h2>
          <p className="card-subtitle">
            Comparing Unmitigated LSTM vs. Nigehbaan Governed LSTM across Wealth Quintiles (Q1–Q5) and Gauge Density.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subgroup</th>
                  <th>Unmitigated POD</th>
                  <th>Governed POD</th>
                  <th>Governed FAR</th>
                  <th>90% Band Cov.</th>
                </tr>
              </thead>
              <tbody>
                {(["Q1", "Q2", "Q3", "Q4", "Q5"] as const).map((q) => (
                  <tr key={q}>
                    <td><strong>Wealth {q}</strong></td>
                    <td>{unm.by_wealth_quintile[q].pod.toFixed(3)}</td>
                    <td><strong style={{ color: "#146c43" }}>{gov.by_wealth_quintile[q].pod.toFixed(3)}</strong></td>
                    <td>{gov.by_wealth_quintile[q].far.toFixed(3)}</td>
                    <td>{(gov.by_wealth_quintile[q].interval_90_coverage * 100).toFixed(1)}%</td>
                  </tr>
                ))}
                {(["Sparse/Ungauged", "High-Gauge"] as const).map((g) => (
                  <tr key={g} style={{ background: "#f8fafc" }}>
                    <td><strong>{g}</strong></td>
                    <td>{unm.by_gauge_density[g].pod.toFixed(3)}</td>
                    <td><strong style={{ color: "#146c43" }}>{gov.by_gauge_density[g].pod.toFixed(3)}</strong></td>
                    <td>{gov.by_gauge_density[g].far.toFixed(3)}</td>
                    <td>{(gov.by_gauge_density[g].interval_90_coverage * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Automated Red-Team Security &amp; Governance Suite</h2>
          <p className="card-subtitle">
            Executed automatically in GitHub Actions CI on every commit ·{" "}
            <span className="badge badge-green">{rt.blocked_count}/{rt.total_tests} Adversarial Scenarios Blocked</span>
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Risk</th>
                  <th>Adversarial Scenario</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {rt.results.map((r: any) => (
                  <tr key={r.test_id}>
                    <td className="mono">{r.test_id}</td>
                    <td><span className="badge badge-blue">{r.risk_ref}</span></td>
                    <td style={{ fontSize: "0.78rem" }}>
                      <strong>{r.attack_scenario}</strong>
                      <div style={{ color: "#52677a", marginTop: "0.15rem" }}>{r.evidence}</div>
                    </td>
                    <td>
                      <span className={`badge ${r.blocked ? "badge-green" : "badge-red"}`}>
                        {r.blocked ? "BLOCKED" : "FAIL"}
                      </span>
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
            <h2>Tamper-Evident SHA-256 Hash-Chained Audit Ledger</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Every signed decision and community grievance is cryptographically chained. Test integrity below:
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {!tamperSimulated ? (
              <button className="btn btn-danger" onClick={onSimulateTamper}>
                Simulate Tamper Attack on Entry #1
              </button>
            ) : (
              <button className="btn btn-primary" onClick={onRestoreChain}>
                Restore Valid Cryptographic Ledger
              </button>
            )}
          </div>
        </div>

        <div className={`alert-box ${chainVerified ? "alert-success" : "alert-error"}`}>
          <strong>Chain Status: {chainVerified ? "VERIFIED ✓" : "TAMPER DETECTED ✗"}</strong> — {chainMessage}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Seq</th>
                <th>Event Type</th>
                <th>Actor / Role</th>
                <th>Previous Hash (prefix)</th>
                <th>Entry SHA-256 (prefix)</th>
              </tr>
            </thead>
            <tbody>
              {auditEntries.slice(-8).map((e: any) => (
                <tr key={e.seq} style={tamperSimulated && e.seq === 1 ? { background: "#fee4e2" } : undefined}>
                  <td className="mono">#{e.seq}</td>
                  <td><span className="badge badge-blue">{e.event_type}</span></td>
                  <td className="mono">{e.actor_id} ({e.actor_role})</td>
                  <td className="mono">{String(e.prev_hash).slice(0, 18)}…</td>
                  <td className="mono">{String(e.entry_hash).slice(0, 18)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Living AI Risk Register (NIST AI RMF MANAGE — R1–R8)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Risk</th>
                <th>Inherent L/I</th>
                <th>Mitigation &amp; Governance Control</th>
                <th>Owner</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {RISK_REGISTER.map((row) => (
                <tr key={row.id}>
                  <td className="mono"><strong>{row.id}</strong></td>
                  <td><strong>{row.risk}</strong></td>
                  <td>{row.li}</td>
                  <td style={{ fontSize: "0.79rem" }}>{row.control}</td>
                  <td><strong>{row.owner}</strong></td>
                  <td><span className="badge badge-green">{row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
