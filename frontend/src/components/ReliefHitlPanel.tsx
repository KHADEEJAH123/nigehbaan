import React, { useState } from "react";

interface Props {
  season: "2022" | "2025";
  data: any;
  activeRole: "PDMA_DUTY_OFFICER" | "GOVERNANCE_AUDITOR" | "COMMUNITY_VIEWER";
  decisions: any[];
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
}

export const ReliefHitlPanel: React.FC<Props> = ({
  season,
  data,
  activeRole,
  decisions,
  onSubmitDecision,
}) => {
  const replay = season === "2022" ? data.replay_2022 : data.replay_2025;
  const opt = replay.relief_optimization;
  const allocs: any[] = opt.allocations;

  const [selectedUcId, setSelectedUcId] = useState<string>(allocs[0]?.uc_id || "UC-DAD-01");
  const selectedUc = allocs.find((a) => a.uc_id === selectedUcId) || allocs[0];

  const [humanAction, setHumanAction] = useState<"APPROVE" | "EDIT" | "OVERRIDE">("APPROVE");
  const [finalLevel, setFinalLevel] = useState<string>("LEVEL-3 EVACUATE");
  const [finalPacks, setFinalPacks] = useState<number>(selectedUc?.fair_packs || 1500);
  const [officerId, setOfficerId] = useState<string>("PDMA-SINDH-DO-04");
  const [justification, setJustification] = useState<string>("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSelectUc = (ucId: string) => {
    setSelectedUcId(ucId);
    const found = allocs.find((a) => a.uc_id === ucId);
    if (found) setFinalPacks(found.fair_packs);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const base = opt.unconstrained_baseline;
  const fair = opt.fairness_constrained;

  return (
    <>
      <div className="grid-2">
        <div className="card">
          <h2>Fairness-Constrained LP vs. Unconstrained Baseline ({season})</h2>
          <p className="card-subtitle">
            Budget: <strong>{opt.budget_packs.toLocaleString()}</strong> family relief packs · Constraints: min{" "}
            <strong>{(opt.constraints.min_district_coverage_floor * 100).toFixed(0)}%</strong> district floor &amp;{" "}
            <strong>≥{(opt.constraints.min_q1_q2_budget_share * 100).toFixed(0)}%</strong> Q1–Q2 share.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Equity Metric</th>
                  <th>Unconstrained Baseline</th>
                  <th>Nigehbaan Fair LP</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Q1–Q2 Poorest Budget Share</td>
                  <td>{(base.q1_q2_budget_share * 100).toFixed(1)}%</td>
                  <td><strong style={{ color: "#146c43" }}>{(fair.q1_q2_budget_share * 100).toFixed(1)}%</strong></td>
                </tr>
                <tr>
                  <td>Rural Demand Coverage</td>
                  <td>{(base.rural_coverage_rate * 100).toFixed(1)}%</td>
                  <td><strong style={{ color: "#146c43" }}>{(fair.rural_coverage_rate * 100).toFixed(1)}%</strong></td>
                </tr>
                <tr>
                  <td>Urban Demand Coverage</td>
                  <td>{(base.urban_coverage_rate * 100).toFixed(1)}%</td>
                  <td>{(fair.urban_coverage_rate * 100).toFixed(1)}%</td>
                </tr>
                <tr>
                  <td>Min District Coverage</td>
                  <td>
                    <span className={`badge ${base.min_district_coverage_rate < 0.15 ? "badge-red" : "badge-amber"}`}>
                      {(base.min_district_coverage_rate * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-green">
                      {(fair.min_district_coverage_rate * 100).toFixed(1)}%
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>Districts Receiving Zero Aid</td>
                  <td>{base.districts_zero_allocation}</td>
                  <td><strong style={{ color: "#146c43" }}>{fair.districts_zero_allocation}</strong></td>
                </tr>
                <tr>
                  <td>Weighted Priority Utility Ratio</td>
                  <td>1.000×</td>
                  <td><strong>{opt.priority_utility_ratio_fair_vs_base.toFixed(3)}×</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Human-in-the-Loop (HITL) Duty Officer Sign-Off</h2>
          <p className="card-subtitle">
            Active RBAC Role: <span className={`badge ${activeRole === "PDMA_DUTY_OFFICER" ? "badge-green" : "badge-red"}`}>{activeRole}</span>{" "}
            · Mandatory written justification (≥20 chars) logged to SHA-256 chain.
          </p>

          {feedback && (
            <div className={`alert-box ${feedback.ok ? "alert-success" : "alert-error"}`}>
              {feedback.message}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label>Target Union Council</label>
                <select value={selectedUcId} onChange={(e) => handleSelectUc(e.target.value)}>
                  {allocs.map((a) => (
                    <option key={a.uc_id} value={a.uc_id}>
                      #{a.priority_rank} {a.uc_name} ({a.district}, Q{a.wealth_quintile})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Decision Action</label>
                <select value={humanAction} onChange={(e) => setHumanAction(e.target.value as any)}>
                  <option value="APPROVE">APPROVE AI Recommendation</option>
                  <option value="EDIT">EDIT Allocation / Threshold</option>
                  <option value="OVERRIDE">OVERRIDE AI Warning</option>
                </select>
              </div>

              <div className="field">
                <label>Final Warning Level</label>
                <select value={finalLevel} onChange={(e) => setFinalLevel(e.target.value)}>
                  <option value="LEVEL-3 EVACUATE">LEVEL-3 EVACUATE</option>
                  <option value="LEVEL-2 WATCH">LEVEL-2 WATCH</option>
                  <option value="LEVEL-1 ADVISORY">LEVEL-1 ADVISORY</option>
                </select>
              </div>

              <div className="field">
                <label>Final Relief Packs (AI Rec: {selectedUc?.fair_packs})</label>
                <input
                  type="number"
                  min={0}
                  value={finalPacks}
                  onChange={(e) => setFinalPacks(Number(e.target.value))}
                />
              </div>

              <div className="field">
                <label>Named Decision-Maker ID (RACI)</label>
                <input value={officerId} onChange={(e) => setOfficerId(e.target.value)} required />
              </div>
            </div>

            <div className="field" style={{ marginBottom: "0.75rem" }}>
              <label>
                Mandatory Written Justification (Risk R3 Automation-Bias Safeguard · {justification.trim().length}/20 min chars)
              </label>
              <textarea
                rows={2}
                placeholder="e.g., Verified Nai Gaj inflow with DDMA Dadu control room; dispatching Sindhi voice & LHW cascade..."
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
              <button type="submit" className="btn btn-primary">
                Sign &amp; Record Decision to Audit Ledger
              </button>
              <span style={{ fontSize: "0.76rem", color: "#52677a" }}>
                Try switching role to <em>Viewer</em> or entering &lt;20 chars to test live governance blocks.
              </span>
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <h2>Explainable Union-Council Relief Priority Ranking (24 Sindh UCs)</h2>
        <p className="card-subtitle">
          Transparent linear formula: <code>Score = 0.40·Hazard + 0.25·Exposure + 0.35·Vulnerability</code>. Click any row to load into the HITL sign-off console.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Union Council</th>
                <th>District</th>
                <th>Quintile</th>
                <th>Score</th>
                <th>Demand</th>
                <th>Baseline Packs</th>
                <th>Fair LP Packs</th>
                <th>Plain-Language Explanation</th>
              </tr>
            </thead>
            <tbody>
              {allocs.map((a) => (
                <tr
                  key={a.uc_id}
                  onClick={() => handleSelectUc(a.uc_id)}
                  style={{
                    cursor: "pointer",
                    background: a.uc_id === selectedUcId ? "#eff8ff" : undefined,
                  }}
                >
                  <td><strong>#{a.priority_rank}</strong></td>
                  <td><strong>{a.uc_name}</strong></td>
                  <td>{a.district}</td>
                  <td>
                    <span className={`badge ${a.wealth_quintile <= 2 ? "badge-red" : "badge-blue"}`}>
                      Q{a.wealth_quintile} · {a.rural_urban}
                    </span>
                  </td>
                  <td><strong>{a.priority_score.toFixed(3)}</strong></td>
                  <td>{a.relief_pack_demand.toLocaleString()}</td>
                  <td>{a.baseline_packs.toLocaleString()} ({a.baseline_coverage_pct.toFixed(0)}%)</td>
                  <td><strong style={{ color: "#146c43" }}>{a.fair_packs.toLocaleString()} ({a.fair_coverage_pct.toFixed(0)}%)</strong></td>
                  <td style={{ maxWidth: "360px", fontSize: "0.77rem", color: "#334e68" }}>
                    {a.plain_language_explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Signed HITL Decision Log ({decisions.length} Records)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Union Council</th>
                <th>Action</th>
                <th>AI → Final Packs</th>
                <th>Officer (RACI)</th>
                <th>Verified Token</th>
                <th>Justification</th>
              </tr>
            </thead>
            <tbody>
              {decisions.map((d) => (
                <tr key={d.decision_id}>
                  <td className="mono">{d.decision_id}</td>
                  <td><strong>{d.uc_name}</strong> ({d.district})</td>
                  <td>
                    <span className={`badge ${d.human_action === "APPROVE" ? "badge-green" : d.human_action === "EDIT" ? "badge-blue" : "badge-amber"}`}>
                      {d.human_action}
                    </span>
                  </td>
                  <td>{d.ai_recommended_packs} → <strong>{d.final_packs}</strong></td>
                  <td className="mono">{d.officer_id}</td>
                  <td className="mono">{d.verification_token}</td>
                  <td style={{ fontSize: "0.78rem" }}>{d.justification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
