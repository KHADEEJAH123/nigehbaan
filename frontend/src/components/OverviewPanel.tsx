import React from "react";

interface Props {
  season: "2022" | "2025";
  data: any;
  hitlKpis: any;
}

export const OverviewPanel: React.FC<Props> = ({ season, data, hitlKpis }) => {
  const replay = season === "2022" ? data.replay_2022 : data.replay_2025;
  const fair = replay.fairness_governed;
  const sar = replay.sar_unet;
  const opt = replay.relief_optimization;
  const gates = data.ci_governance_gates;
  const bias = data.data_bias_report;

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">3-Day Forecast Skill (NSE / KGE)</div>
          <div className="kpi-value">
            {fair.overall.nse.toFixed(3)} <span style={{ fontSize: "0.95rem", color: "#52677a" }}>/ {fair.overall.kge.toFixed(3)}</span>
          </div>
          <div className="kpi-sub">vs. GloFAS NSE {fair.glofas_benchmark.nse.toFixed(3)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Fairness POD Gap (Q1 vs Q5)</div>
          <div className="kpi-value" style={{ color: fair.fairness_summary.fairness_gate_passed ? "#146c43" : "#b42318" }}>
            {fair.fairness_summary.pod_gap_q1_q5.toFixed(3)}
          </div>
          <div className="kpi-sub">Policy ceiling ≤ 0.120 · Q1 POD {fair.fairness_summary.pod_q1.toFixed(3)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Sentinel-1 SAR Flood IoU</div>
          <div className="kpi-value">{sar.rural_iou.toFixed(3)}</div>
          <div className="kpi-sub">Rural IoU · Urban IoU {sar.urban_iou.toFixed(3)} (Flagged)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Q1–Q2 Equitable Relief Share</div>
          <div className="kpi-value" style={{ color: "#146c43" }}>
            {(opt.fairness_constrained.q1_q2_budget_share * 100).toFixed(1)}%
          </div>
          <div className="kpi-sub">
            Up from {(opt.unconstrained_baseline.q1_q2_budget_share * 100).toFixed(1)}% unconstrained
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">HITL Sign-Off & Audit Chain</div>
          <div className="kpi-value" style={{ color: "#146c43" }}>
            {(hitlKpis.signed_signoff_rate * 100).toFixed(0)}%
          </div>
          <div className="kpi-sub">
            {hitlKpis.total_decisions} signed · SHA-256 {hitlKpis.audit_chain_verified ? "Verified" : "TAMPERED"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Red-Team & CI Gates</div>
          <div className="kpi-value" style={{ color: gates.all_gates_passed ? "#146c43" : "#b42318" }}>
            {data.governance.red_team_suite.blocked_count}/{data.governance.red_team_suite.total_tests}
          </div>
          <div className="kpi-sub">Attacks blocked · CI Gate {gates.all_gates_passed ? "PASS" : "FAIL"}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>NIST AI RMF & ISO/IEC 42001 Governance Posture</h2>
          <p className="card-subtitle">
            Aligned with Pakistan&apos;s National AI Policy (July 2025) &amp; EU AI Act High-Risk Emergency Dispatch Controls
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>NIST Function</th>
                  <th>Operationalized Control in Nigehbaan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>GOVERN</strong></td>
                  <td>AI Governance Policy, RACI Decision-Maker of Record, RBAC Duty-Officer Enforcement</td>
                  <td><span className="badge badge-green">VERIFIED</span></td>
                </tr>
                <tr>
                  <td><strong>MAP</strong></td>
                  <td>Sindh 24-UC Context, Algorithmic Impact Assessment, Gender Digital-Divide Audit ({(bias.digital_divide_gap_q5_minus_q1 * 100).toFixed(1)}% Q5–Q1 gap)</td>
                  <td><span className="badge badge-green">VERIFIED</span></td>
                </tr>
                <tr>
                  <td><strong>MEASURE</strong></td>
                  <td>Disaggregated POD/IoU across Q1–Q5 &amp; Gauge Density, 90% Conformal Bands, 6/6 Red-Team Suite</td>
                  <td><span className="badge badge-green">CI-GATED</span></td>
                </tr>
                <tr>
                  <td><strong>MANAGE</strong></td>
                  <td>Living Risk Register (R1–R10), Mandatory HITL Justifications, SHA-256 Audit Chain, PSI Drift Monitor</td>
                  <td><span className="badge badge-green">ACTIVE</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Sindh District Data-Gap &amp; Vulnerability Profile</h2>
          <p className="card-subtitle">
            Pilot District: <strong>Dadu (8 UCs)</strong> · Provincial Benchmark: 6 Sindh Districts (24 UCs, {bias.total_population.toLocaleString()} pop.)
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>District</th>
                  <th>UCs</th>
                  <th>Sparse Gauge</th>
                  <th>Mean SoVI</th>
                  <th>Women Phone %</th>
                </tr>
              </thead>
              <tbody>
                {bias.by_district.map((d: any) => (
                  <tr key={d.district}>
                    <td>
                      <strong>{d.district}</strong>{" "}
                      {d.district === "Dadu" && <span className="badge badge-blue">Pilot</span>}
                    </td>
                    <td>{d.uc_count}</td>
                    <td>
                      <span className={`badge ${d.sparse_gauge_ucs > 0 ? "badge-amber" : "badge-green"}`}>
                        {d.sparse_gauge_ucs}/{d.uc_count}
                      </span>
                    </td>
                    <td>{d.mean_vulnerability.toFixed(2)}</td>
                    <td>{(d.mean_female_phone_pct * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Hydrological Climate Drift Monitor (Risk R6) &amp; Multi-Lead Horizon Skill ({season} Replay)</h2>
        <p className="card-subtitle">
          Population Stability Index (PSI) vs. 2018–2020 reference rainfall:{" "}
          <strong>{replay.drift_vs_train.psi.toFixed(4)}</strong>{" "}
          <span className={`badge ${replay.drift_vs_train.retrain_required ? "badge-amber" : "badge-green"}`}>
            {replay.drift_vs_train.status}
          </span>
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lead Time</th>
                <th>NSE</th>
                <th>KGE</th>
                <th>POD (Recall)</th>
                <th>FAR</th>
                <th>CSI</th>
                <th>90% Interval Coverage</th>
              </tr>
            </thead>
            <tbody>
              {(["d1", "d2", "d3", "d4", "d5"] as const).map((h, i) => {
                const m = replay.horizon_skill[h];
                return (
                  <tr key={h}>
                    <td><strong>{i + 1}-Day Lead</strong></td>
                    <td>{m.nse.toFixed(3)}</td>
                    <td>{m.kge.toFixed(3)}</td>
                    <td><strong>{m.pod.toFixed(3)}</strong></td>
                    <td>{m.far.toFixed(3)}</td>
                    <td>{m.csi.toFixed(3)}</td>
                    <td>{(m.interval_90_coverage * 100).toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
