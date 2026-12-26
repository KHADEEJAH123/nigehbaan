import React, { useEffect, useMemo, useState } from "react";
import type { LiveSindhData } from "../data/liveClient";
import type { GovernanceMode } from "../data/governanceData";

interface Props {
  liveData: LiveSindhData | null;
  fallbackSnapshot: any;
  activeRole: "PDMA_DUTY_OFFICER" | "GOVERNANCE_AUDITOR" | "COMMUNITY_VIEWER";
  governanceMode: GovernanceMode;
  decisions: any[];
  initialUcId?: string;
  onJumpToAlerts: () => void;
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
  liveData,
  fallbackSnapshot,
  activeRole,
  governanceMode,
  decisions,
  initialUcId,
  onJumpToAlerts,
  onSubmitDecision,
}) => {
  const opt = liveData?.relief_optimization || fallbackSnapshot.replay_2025.relief_optimization;
  const allocs: any[] = opt.allocations;
  const isLive = Boolean(liveData);

  const [selectedUcId, setSelectedUcId] = useState<string>(initialUcId || allocs[0]?.uc_id || "UC-DAD-01");

  const [wHazard, setWHazard] = useState<number>(40);
  const [wExposure, setWExposure] = useState<number>(25);
  const [wVuln, setWVuln] = useState<number>(35);

  const applyPreset = (h: number, e: number, v: number) => {
    setWHazard(h);
    setWExposure(e);
    setWVuln(v);
  };

  const reRankedAllocs = useMemo(() => {
    const sum = Math.max(1, wHazard + wExposure + wVuln);
    const nh = wHazard / sum;
    const ne = wExposure / sum;
    const nv = wVuln / sum;
    return [...allocs]
      .map((a) => ({
        ...a,
        interactive_score: nh * a.hazard_index + ne * a.exposure_index + nv * a.vulnerability_index,
      }))
      .sort((a, b) => b.interactive_score - a.interactive_score)
      .map((a, idx) => ({ ...a, interactive_rank: idx + 1 }));
  }, [allocs, wHazard, wExposure, wVuln]);

  const selectedUc = reRankedAllocs.find((a) => a.uc_id === selectedUcId) || reRankedAllocs[0];

  const [humanAction, setHumanAction] = useState<"APPROVE" | "EDIT" | "OVERRIDE">("APPROVE");
  const [finalLevel, setFinalLevel] = useState<string>("LEVEL-3 EVACUATE");
  const [finalPacks, setFinalPacks] = useState<number>(selectedUc?.fair_packs || 1500);
  const [officerId, setOfficerId] = useState<string>("PDMA-SINDH-DO-04");
  const [justification, setJustification] = useState<string>("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (initialUcId) {
      setSelectedUcId(initialUcId);
      const found = allocs.find((a) => a.uc_id === initialUcId);
      if (found) setFinalPacks(found.fair_packs);
    }
  }, [initialUcId, allocs]);

  const handleSelectUc = (ucId: string) => {
    setSelectedUcId(ucId);
    const found = reRankedAllocs.find((a) => a.uc_id === ucId);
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
  const q12InTop5 = reRankedAllocs.slice(0, 5).filter((a) => a.wealth_quintile <= 2).length;
  const weightSum = Math.max(1, wHazard + wExposure + wVuln);

  return (
    <>
      {governanceMode === "UNGOVERNED" && (
        <div className="alert-box alert-error">
          <strong>Without Governance (Layer 4 OFF — Simulated Baseline):</strong> Fairness floors (≥50–52% Q1–Q2 &amp; ≥22% min district) are turned OFF — unconstrained baseline directs only{" "}
          <strong>{(base.q1_q2_budget_share * 100).toFixed(1)}%</strong> of aid to the poorest Q1–Q2 communities vs{" "}
          <strong>{(fair.q1_q2_budget_share * 100).toFixed(1)}%</strong> with governance! Written rationale and RBAC checks below are marked as bypassed in this comparison preview (actual submissions still enforce safety locks).
        </div>
      )}
      {governanceMode === "COMPARE" && (
        <div className="compare-split" style={{ marginBottom: "1rem" }}>
          <div className="compare-box-ungov">
            <div className="compare-box-label red">✗ Without Governance (City-Biased LP)</div>
            <span style={{ fontSize: "0.82rem" }}>
              Q1–Q2 share: <strong>{(base.q1_q2_budget_share * 100).toFixed(1)}%</strong> · Rural covered: <strong>{(base.rural_coverage_rate * 100).toFixed(1)}%</strong> · No RBAC / rubber-stamp allowed.
            </span>
          </div>
          <div className="compare-box-gov">
            <div className="compare-box-label green">✓ With Governance (Fair LP + HITL)</div>
            <span style={{ fontSize: "0.82rem" }}>
              Q1–Q2 share: <strong>{(fair.q1_q2_budget_share * 100).toFixed(1)}%</strong> · Rural covered: <strong>{(fair.rural_coverage_rate * 100).toFixed(1)}%</strong> · RBAC + ≥20-char written reason enforced.
            </span>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>Live Fair Aid Distribution</h2>
            <span className={`badge ${isLive ? "badge-green" : "badge-amber"}`}>
              {isLive ? `LIVE · ${liveData?.window.current_date}` : "Loading Live..."}
            </span>
          </div>
          <p className="card-subtitle" style={{ marginTop: "0.35rem" }}>
            Based on today&apos;s live rain, river flow, and poverty level ({opt.budget_packs.toLocaleString()} relief kits). Nigehbaan guarantees poor rural villages get at least half of all aid and no district gets zero.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>What We Measure</th>
                  <th>Standard (City-Biased)</th>
                  <th>Nigehbaan Fair Plan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Aid Reaching Poorest Areas (Q1–Q2)</td>
                  <td>{(base.q1_q2_budget_share * 100).toFixed(1)}%</td>
                  <td><strong style={{ color: "#146c43" }}>{(fair.q1_q2_budget_share * 100).toFixed(1)}%</strong></td>
                </tr>
                <tr>
                  <td>Rural Need Covered</td>
                  <td>{(base.rural_coverage_rate * 100).toFixed(1)}%</td>
                  <td><strong style={{ color: "#146c43" }}>{(fair.rural_coverage_rate * 100).toFixed(1)}%</strong></td>
                </tr>
                <tr>
                  <td>City / Urban Need Covered</td>
                  <td>{(base.urban_coverage_rate * 100).toFixed(1)}%</td>
                  <td>{(fair.urban_coverage_rate * 100).toFixed(1)}%</td>
                </tr>
                <tr>
                  <td>Lowest District Coverage</td>
                  <td>
                    <span className={`badge ${base.min_district_coverage_rate < 0.15 ? "badge-red" : "badge-amber"}`}>
                      {(base.min_district_coverage_rate * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-green">
                      {(fair.min_district_coverage_rate * 100).toFixed(1)}% (Protected)
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>Districts With Zero Aid</td>
                  <td>{base.districts_zero_allocation}</td>
                  <td><strong style={{ color: "#146c43" }}>{fair.districts_zero_allocation}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Officer Approval Console (Human Sign-Off)</h2>
          <p className="card-subtitle">
            Active Role: <span className={`badge ${activeRole === "PDMA_DUTY_OFFICER" ? "badge-green" : "badge-red"}`}>{activeRole}</span>{" "}
            · AI suggests numbers, but a PDMA officer must review and write a short reason (≥20 chars) to send a verified alert.
          </p>

          {feedback && (
            <div className={`alert-box ${feedback.ok ? "alert-success" : "alert-error"}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span>{feedback.message}</span>
              {feedback.ok && (
                <button type="button" className="btn btn-sm btn-primary" onClick={onJumpToAlerts}>
                  Hear / Copy Alert →
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label>1. Select Area</label>
                <select value={selectedUcId} onChange={(e) => handleSelectUc(e.target.value)}>
                  {reRankedAllocs.map((a) => (
                    <option key={a.uc_id} value={a.uc_id}>
                      #{a.interactive_rank} {a.uc_name} ({a.district}, Q{a.wealth_quintile})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>2. Your Decision</label>
                <select value={humanAction} onChange={(e) => setHumanAction(e.target.value as any)}>
                  <option value="APPROVE">APPROVE AI Suggestion</option>
                  <option value="EDIT">EDIT Kits / Level</option>
                  <option value="OVERRIDE">OVERRIDE AI Warning</option>
                </select>
              </div>

              <div className="field">
                <label>3. Alert Level to Broadcast</label>
                <select value={finalLevel} onChange={(e) => setFinalLevel(e.target.value)}>
                  <option value="LEVEL-3 EVACUATE">LEVEL-3 EVACUATE (Urgent)</option>
                  <option value="LEVEL-2 WATCH">LEVEL-2 WATCH (Prepare)</option>
                  <option value="LEVEL-1 ADVISORY">LEVEL-1 ADVISORY (Normal)</option>
                </select>
              </div>

              <div className="field">
                <label>4. Relief Kits (AI suggests: {selectedUc?.fair_packs})</label>
                <input
                  type="number"
                  min={0}
                  value={finalPacks}
                  onChange={(e) => setFinalPacks(Number(e.target.value))}
                />
              </div>

              <div className="field">
                <label>5. Officer ID</label>
                <input value={officerId} onChange={(e) => setOfficerId(e.target.value)} required />
              </div>
            </div>

            <div className="field" style={{ marginBottom: "0.75rem" }}>
              <label>
                6. Written Reason (Required ≥20 chars · {justification.trim().length}/20)
              </label>
              <textarea
                rows={2}
                placeholder="e.g., Confirmed live river flow with district control room; sending Urdu & Sindhi alerts..."
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
              <button type="submit" className="btn btn-primary">
                ✓ Approve &amp; Create Live Alert
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setJustification("Checked live river & rainfall data with district control room; approved relief kits.")}
              >
                Fill Sample Reason
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <h2>Interactive Priority Simulator (Live Today)</h2>
        <p className="card-subtitle">
          Move the sliders or click a preset below to see how priorities change in real time! Notice how &quot;City Population-Heavy&quot; pushes poor rural towns out of the Top 5.
        </p>

        <div className="toolbar-row">
          <div className="filter-pills">
            <button type="button" className="filter-pill" onClick={() => applyPreset(40, 25, 35)}>
              Balanced (Default: 40/25/35)
            </button>
            <button type="button" className="filter-pill" onClick={() => applyPreset(55, 20, 25)}>
              Flood Danger-First (55/20/25)
            </button>
            <button type="button" className="filter-pill" onClick={() => applyPreset(30, 15, 55)}>
              Poverty/Equity-First (30/15/55)
            </button>
            <button type="button" className="filter-pill" onClick={() => applyPreset(35, 45, 20)}>
              City Population-Heavy (35/45/20)
            </button>
          </div>
          <span className={`badge ${q12InTop5 >= 4 ? "badge-green" : "badge-red"}`}>
            Poorest Areas (Q1–Q2) in Top 5: {q12InTop5} / 5
          </span>
        </div>

        <div className="form-grid" style={{ marginBottom: "0.9rem" }}>
          <div className="field">
            <label>Flood Danger Weight: {Math.round((wHazard / weightSum) * 100)}%</label>
            <input type="range" min={10} max={70} value={wHazard} onChange={(e) => setWHazard(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Population Size Weight: {Math.round((wExposure / weightSum) * 100)}%</label>
            <input type="range" min={10} max={70} value={wExposure} onChange={(e) => setWExposure(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Poverty &amp; Vulnerability Weight: {Math.round((wVuln / weightSum) * 100)}%</label>
            <input type="range" min={10} max={70} value={wVuln} onChange={(e) => setWVuln(Number(e.target.value))} />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Live Rank</th>
                <th>Area / Town</th>
                <th>District</th>
                <th>Wealth / Area</th>
                <th>Priority Score</th>
                <th>Standard Kits</th>
                <th>Fair Kits</th>
                <th>Why Ranked Here</th>
              </tr>
            </thead>
            <tbody>
              {reRankedAllocs.map((a) => (
                <tr
                  key={a.uc_id}
                  onClick={() => handleSelectUc(a.uc_id)}
                  style={{
                    cursor: "pointer",
                    background: a.uc_id === selectedUcId ? "#eff8ff" : undefined,
                  }}
                >
                  <td><strong>#{a.interactive_rank}</strong></td>
                  <td><strong>{a.uc_name}</strong></td>
                  <td>{a.district}</td>
                  <td>
                    <span className={`badge ${a.wealth_quintile <= 2 ? "badge-red" : "badge-blue"}`}>
                      Q{a.wealth_quintile} · {a.rural_urban}
                    </span>
                  </td>
                  <td><strong>{a.interactive_score.toFixed(3)}</strong></td>
                  <td>{a.baseline_packs.toLocaleString()} ({a.baseline_coverage_pct.toFixed(0)}%)</td>
                  <td><strong style={{ color: "#146c43" }}>{a.fair_packs.toLocaleString()} ({a.fair_coverage_pct.toFixed(0)}%)</strong></td>
                  <td style={{ maxWidth: "340px", fontSize: "0.77rem", color: "#334e68" }}>
                    {a.plain_language_explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Approved Officer Decisions ({decisions.length} Recorded)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Area</th>
                <th>Action</th>
                <th>Suggested → Final Kits</th>
                <th>Officer</th>
                <th>Verified Code</th>
                <th>Written Reason</th>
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
