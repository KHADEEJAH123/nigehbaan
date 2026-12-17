# Nigehbaan RACI Responsibility Matrix

**Document ID:** NGB-GOV-002  
**Version:** 1.0  
**Purpose:** Eliminate the "accountability vacuum" (Risk R7) by assigning exactly one **Accountable (A)** decision-maker of record for every operational and governance activity.

## Legend
- **R** = Responsible (executes the task)
- **A** = Accountable (single decision-maker of record; signs off)
- **C** = Consulted (provides domain, technical, or community input)
- **I** = Informed (receives transparent output or status notification)

## Responsibility Matrix

| Lifecycle Activity | PDMA Duty Officer | AI & Data Lead (KA) | Governance & Risk Lead (SH) | Independent AI Auditor | Hydrology Advisor | Community Focal Persons / LHWs | Oversight Committee |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Data ingestion, cleaning & datasheet updates | I | **R/A** | C | I | C | I | I |
| Vulnerability index weight calibration | C | R | **A** | I | I | C | C |
| LSTM & U-Net model training, calibration & model cards | I | **R/A** | C | I | C | I | I |
| Pre-monsoon fairness & disparity audit | I | C | R | **A** | C | C | I |
| CI/CD governance & red-team gate approval | I | R | **A** | C | I | I | I |
| Approving / editing / overriding a flood warning | **R/A** | I | I | I | C | I | I |
| Approving / editing / overriding relief allocation | **R/A** | I | I | I | I | C | I |
| Issuing multilingual SMS/voice & focal-person alerts | **A** | I | C | I | I | **R** | I |
| Logging and resolving community grievances | C | I | **R/A** | I | I | C | I |
| Incident response (missed warning / spoofed alert) | R | R | **A** | C | C | I | I |
| Post-event audit & risk register update | C | C | R | **A** | C | C | I |
| System suspension or decommissioning decision | C | C | R | C | C | I | **A** |

## Decision-Maker of Record Rule

Under Nigehbaan policy (`NGB-GOV-001`), **no AI model output is legally or operationally actionable** until an authenticated `PDMA_DUTY_OFFICER` submits a signed decision (`APPROVE`, `EDIT`, or `OVERRIDE`) with a non-empty justification (minimum 20 characters). The cryptographically chained audit log binds the officer's user ID, role, timestamp (UTC), input payload digest, AI recommendation digest, final decision, and rationale.
