# Nigehbaan AI Governance Policy

**Document ID:** NGB-GOV-001  
**Version:** 1.0  
**Effective Date:** December 2026  
**Owners:** Sahifa Hashmi (25K-7610, Governance & Risk Lead) & Khadeejah Ashraf (25K-7606, AI & Data Lead)  
**Institutional Affiliation:** Department of Artificial Intelligence and Data Science, FAST-NUCES Karachi  
**Regulatory Alignment:** NIST AI RMF 1.0 (NIST AI 100-1), ISO/IEC 42001:2023 (AIMS), EU AI Act (Reg. 2024/1689, Annex III High-Risk Emergency Dispatch), OECD AI Principles (2024), Sendai Framework (Target G), Pakistan National AI Policy (July 2025)

---

## 1. Purpose and Scope

This policy establishes mandatory governance controls for **Nigehbaan**, a human-in-the-loop AI decision-support system for riverine and hill-torrent flood early warning and equitable relief prioritisation in Sindh, Pakistan (pilot district: Dadu, with provincial comparative benchmarking across six Sindh districts).

### 1.1 In-Scope Activities
- Hydro-meteorological rainfall–runoff forecasting at 1- to 5-day lead times.
- Sentinel-1 Synthetic Aperture Radar (SAR) flood-extent segmentation.
- Union-council-level relief prioritisation and constrained allocation recommendations.
- Duty-officer decision workflows, audit logging, and multilingual alert template generation.

### 1.2 Explicit Out-of-Scope Boundaries
- Nigehbaan is a **decision-support prototype** and **never** autonomously transmits public evacuation orders or dispatches resources. Legal authority to issue public flood warnings remains strictly with the Pakistan Meteorological Department (PMD), NDMA, and PDMA Sindh.
- Individual-level tracking, biometric identification, or household surveillance is strictly prohibited. All vulnerability and exposure features are restricted to aggregate union-council statistics.

---

## 2. Core Governance Principles

1. **Human Agency and Named Accountability:** Every warning threshold crossing and relief allocation requires explicit approval, edit, or override by an authenticated PDMA duty officer with a mandatory written justification recorded in a tamper-evident audit ledger.
2. **Equitable Coverage and Non-Discrimination:** Predictive skill and allocation fairness are continuously disaggregated by district socio-economic wealth quintile, hydrological gauge density, and rural–urban status. Constrained optimisation enforces minimum district and high-vulnerability coverage floors.
3. **Calibrated Transparency and Contestability:** Forecasts must display calibrated prediction intervals rather than point estimates alone. Relief rankings must provide plain-language driver explanations alongside feature attributions. Affected communities have a structured grievance channel to contest missed warnings or inequitable allocations.
4. **Inclusive Last-Mile Dissemination:** Because women in Pakistan face a persistent mobile-phone ownership gap (27% gap in GSMA 2026 reporting), warnings cannot rely exclusively on smartphone apps or single-language text. Alert packages must combine Urdu and Sindhi SMS, interactive voice scripts, mosque loudspeakers, and community focal persons (including Lady Health Workers).
5. **Privacy by Aggregation and Data Minimisation:** Only union-council aggregate census and environmental telemetry are ingested. Role-Based Access Control (RBAC), cryptographic audit integrity, and 180-day operational log retention limits apply.
6. **Lifecycle Proportionality and Decommissioning:** Models are monitored for hydrological and climate-induced drift. Clear quantitative thresholds trigger mandatory suspension or decommissioning when reliability degrades below safe bounds.

---

## 3. Alignment Matrix with Standards

| Governance Requirement | NIST AI RMF 1.0 | ISO/IEC 42001:2023 | Pakistan National AI Policy 2025 | Nigehbaan Control |
| :--- | :--- | :--- | :--- | :--- |
| Accountability & Roles | GOVERN 1.1, 2.1 | Clause 5.3, A.3.2 | Institutional Governance Pillar | RACI Matrix (`02_raci_matrix.md`) & RBAC |
| Context & Impact Assessment | MAP 1.1, 5.1 | Clause 6.1.4, A.5 | Risk-Based Sectoral Regulation | Algorithmic Impact Assessment (`04_algorithmic_impact_assessment.md`) |
| Technical & Fairness Evaluation | MEASURE 2.5, 2.11 | Clause 9.1, A.6.2.4 | Ethical & Inclusive AI Mandate | Disaggregated Fairness CI Gates & Replay Benchmarks |
| Risk & Incident Management | MANAGE 1.3, 4.1 | Clause 6.1.2, 10.2 | Public Safety & Resilience | Living Risk Register (`03_ai_risk_register.md`) & Incident Plan |
| Documentation & Traceability | GOVERN 1.4, MAP 2.3 | Clause 7.5, A.6.2.8 | Transparency & Public Trust | Model Cards, Datasheets & Hash-Chained Audit Log |
| Human Oversight | MANAGE 2.4 | A.9.3 | Human-Centric Public Services | Mandatory HITL Sign-Off with Justification |

---

## 4. Oversight Structure and Review Cadence

- **AI Governance Oversight Committee:** Comprises the PDMA Sindh Operations Director (Chair), Hydrology Advisor, Independent AI Auditor, District Deputy Commissioner representative, and two Civil Society / Women's Community Representatives.
- **Pre-Monsoon Gate (Annual, May):** Full re-audit of datasheets, model cards, fairness metrics, and tabletop drill prior to the June–September monsoon season.
- **Post-Event Review (Within 14 days of any Level-2+ flood event):** Mandatory audit of override rates, community grievances, false negatives, and alert reach across gender and rural groups.
- **Continuous CI/CD Compliance Gate:** Automated software pipeline blocks code merges or deployments if fairness disparity exceeds policy thresholds (`POD gap > 0.12`), human sign-off coverage drops below `100%`, audit hash-chain verification fails, or red-team security tests fail.
