# Independent AI Governance Audit Checklist (Raji et al. / ISO 42001)

**Document ID:** NGB-GOV-008  
**Audit Framework:** Adapted from SMACTR Internal Algorithmic Auditing (Raji et al., 2020), NIST AI RMF 1.0, and ISO/IEC 42001:2023  

| Audit ID | NIST Function | Control Requirement | Verification Method | Evidence Artifact | Result |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **AUD-01** | GOVERN | Formal AI Governance Policy aligned with National AI Policy 2025 | Document inspection | `01_ai_governance_policy.md` | PASS |
| **AUD-02** | GOVERN | Single Accountable decision-maker of record assigned per action | RACI & RBAC code audit | `02_raci_matrix.md`, `hitl_workflow.py` | PASS |
| **AUD-03** | MAP | Completed Algorithmic Impact Assessment covering rights & digital divide | Document & rubric check | `04_algorithmic_impact_assessment.md` | PASS |
| **AUD-04** | MAP | Datasheets documenting provenance & coverage gaps by gauge density | Datasheet & bias report | `07_datasheets.md`, `vulnerability.py` | PASS |
| **AUD-05** | MEASURE | Technical forecast & SAR metrics disaggregated by rural/urban & quintile | Automated replay test | `run_replay.py` output JSON | PASS |
| **AUD-06** | MEASURE | POD fairness gap between Q1 and Q5 districts ≤ 0.12 | CI Fairness Gate | `.github/workflows/ci.yml` | PASS |
| **AUD-07** | MEASURE | Relief optimiser enforces minimum district coverage floor & equity share | LP constraint unit test | `test_relief_optimizer.py` | PASS |
| **AUD-08** | MEASURE | Calibrated uncertainty bands & plain-language explanations on every output | UI & API schema check | `lstm_forecaster.py`, `relief_optimizer.py` | PASS |
| **AUD-09** | MANAGE | 100% of warnings & allocations carry logged human sign-off + justification | HITL workflow enforcement | `test_governance_and_audit.py` | PASS |
| **AUD-10** | MANAGE | Tamper-evident SHA-256 hash chain + HMAC signature integrity verified | Tamper injection test | `audit_log.py` | PASS |
| **AUD-11** | MANAGE | Red-team tests block spoofed alerts, corrupted sensors, PII injection & RBAC bypass | Automated red-team suite | `red_team.py`, `test_red_team_and_api.py` | PASS |
| **AUD-12** | MANAGE | Inclusive multilingual (Urdu + Sindhi) SMS/voice + LHW/mosque templates & grievance channel | Portal & template verification | `alerts.py`, Web Portal | PASS |
| **AUD-13** | MANAGE | Explicit drift triggers, incident playbooks & decommissioning criteria | Document & drift unit test | `05_incident_response_decommissioning.md`, `fairness_audit.py` | PASS |

**Independent Governance Audit Score:** **13 / 13 Controls Verified (100% Compliance for Research Prototype Tier)**
