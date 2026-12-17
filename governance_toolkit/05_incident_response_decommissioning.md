# Incident Response, Drift Monitoring & Decommissioning Plan

**Document ID:** NGB-GOV-005  
**Version:** 1.0  
**Framework Alignment:** NIST AI RMF 1.0 (MANAGE 2.4, 4.1–4.3), ISO/IEC 42001:2023 Clauses 8.4 & 10.2

---

## 1. Incident Severity Classification

| Severity | Definition | Examples in Nigehbaan | Response SLA | Escalation Authority |
| :--- | :--- | :--- | :---: | :--- |
| **SEV-1 (Critical)** | Direct threat to life safety, public panic, or cryptographic integrity failure | Missed Level-3 flood warning in populated UC; spoofed alert sent using forged PDMA sender ID; audit log hash-chain tampering detected | Immediate (< 15 min) | PDMA Operations Director + Governance Lead |
| **SEV-2 (High)** | Systemic fairness violation, model degradation, or unauthorised access | POD gap across wealth quintiles > 0.12; sustained sensor telemetry corruption; RBAC privilege escalation attempt | < 2 hours | Governance Lead + AI Lead |
| **SEV-3 (Medium)** | Operational friction, UI confusion, or non-critical coverage gap | Urban SAR double-bounce misclassification on isolated tile; officer override rate > 40% over 7 days; community grievance unresolved > 7 days | < 24 hours | AI Lead + DDMA Liaison |

## 2. Automated Drift Monitoring & Retraining Triggers

Nigehbaan runs automated drift diagnostics after every monsoon batch and seasonal replay:
1. **Input Distribution Drift (PSI):** Population Stability Index computed on rainfall intensity and upstream inflow features against the training reference distribution.
   - `PSI < 0.10`: Normal operation.
   - `0.10 ≤ PSI < 0.20`: Warning logged to Risk Register (R6); hydrology review scheduled.
   - `PSI ≥ 0.20`: **Mandatory retraining trigger**; model flagged `DRIFT_WARNING` on duty-officer dashboard.
2. **Predictive Skill Drift:** Rolling 14-day Nash–Sutcliffe Efficiency (NSE) drops by `> 0.10` or Probability of Detection (POD) drops below `0.80` in any Q1–Q2 district.
   - Triggers immediate fallback to the calibrated GloFAS + PMD rule-based ensemble while retraining and re-calibration proceed.

## 3. Suspension and Decommissioning Criteria

The AI Governance Oversight Committee shall **immediately suspend** AI recommendations (reverting the dashboard to manual PMD/GloFAS display mode) if any of the following occur:
1. **Cryptographic Audit Failure:** `audit_log.verify_chain()` returns `False` due to unexplained tampering.
2. **Unmitigated Disparity:** Disaggregated POD gap between lowest-wealth (Q1) and highest-wealth (Q5) union councils exceeds `0.15` for two consecutive flood episodes despite threshold recalibration.
3. **Automation Bias Collapse:** Tabletop or operational audit shows `> 95%` uncritical rubber-stamp approvals with boilerplate justifications over a 30-day period.
4. **Regulatory Non-Compliance:** Mandate from NDMA, PDMA Sindh, or the National AI Council under Pakistan's National AI Policy 2025.

**Decommissioning Protocol:** Archive all versioned model weights, datasheets, model cards, and signed audit logs in read-only institutional storage for 5 years; purge operational telemetry caches beyond the 180-day retention cap; publish a public decommissioning notice.
