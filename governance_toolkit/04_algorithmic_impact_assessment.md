# Algorithmic Impact Assessment (AIA) — Nigehbaan

**Document ID:** NGB-GOV-004  
**Version:** 1.0  
**Assessment Date:** December 2026  
**Risk Tier Classification:** **HIGH-RISK PUBLIC DECISION SYSTEM** (aligned with EU AI Act Annex III §5(c) Emergency First-Response Dispatch & Pakistan National AI Policy 2025 Public-Sector Safeguards)

---

## 1. System Overview & Intended Use
- **System Name:** Nigehbaan (v1.0)
- **Intended Users:** PDMA Sindh Duty Officers, District Disaster Management Authority (DDMA) Coordinators, Independent AI Governance Auditors, and Humanitarian NGO Liaison Officers.
- **Affected Populations:** ~2.3 million residents across Dadu pilot district and ~14.8 million residents across the six benchmarked Sindh districts (Dadu, Qambar Shahdadkot, Jacobabad, Badin, Sukkur, Hyderabad), including rural agricultural communities, women, children, elderly persons, and low-literacy households.
- **Prohibited Uses:** Autonomous issuance of public evacuation warnings without human sign-off; individual-level citizen profiling or tracking; law-enforcement or security repurposing.

## 2. Rights, Safety, and Equity Impact Screening

| Impact Domain | Severity Without Controls | Key Vulnerability in Sindh Context | Implemented Safeguard in Nigehbaan | Residual Risk |
| :--- | :--- | :--- | :--- | :---: |
| **Right to Life & Physical Safety** | Critical | Ungauged hill-torrent zones (e.g., Johi / Kirthar foothills in Dadu) suffer delayed warnings due to sparse river gauges. | Recall-oriented thresholds for Q1–Q2 vulnerability union councils; multi-source satellite precipitation (GPM IMERG + ERA5-Land); uncertainty bands. | Low–Moderate |
| **Non-Discrimination & Distributive Justice** | High | Unconstrained loss-minimisation models systematically prioritise dense urban centres (Hyderabad, Sukkur) over poorer rural union councils with lower monetised asset value. | Cutter-adapted Social Vulnerability Index weighting + fairness-constrained LP optimisation guaranteeing minimum coverage floors per affected district and high-vulnerability UCs. | Low |
| **Gender Equity & Digital Inclusion** | High | 27% gender gap in mobile phone ownership in Pakistan (68% women vs. 93% men, GSMA 2026); low female literacy in rural Sindh. | Multi-channel alert packets: Urdu & Sindhi SMS, voice-call scripts, Lady Health Worker (LHW) briefing sheets, and mosque announcements. | Moderate (requires field execution) |
| **Privacy & Data Protection** | Moderate | Relief datasets containing CNICs or phone numbers could be leaked or repurposed for surveillance. | Strict aggregate union-council schema; automated PII field rejection middleware; RBAC; 180-day log retention cap. | Low |
| **Procedural Fairness & Contestability** | High | Citizens and union-council councillors cannot challenge opaque black-box relief rankings. | Interpretable linear priority score (`H × E × V`), plain-language explanations per UC, and portal-integrated community grievance channel with audit trail. | Low |

## 3. Data Provenance & Representation Bias Audit
- **Gauge Density Skew:** Only 2 of 6 benchmarked districts (Sukkur, Hyderabad) lie directly along major barrage gauging stations; rural districts (Dadu-Johi, Qambar Shahdadkot, Badin) rely more heavily on satellite rainfall and reanalysis proxies.
- **Mitigation:** All evaluation metrics (NSE, KGE, POD, FAR, CSI, SAR IoU) are **mandatorily disaggregated** by (a) gauge density (High vs. Sparse/Ungauged), (b) rural vs. urban status, and (c) socio-economic wealth quintile (Q1 poorest to Q5 wealthiest).

## 4. Sign-Off & Review Determination
- **Assessment Verdict:** **APPROVED FOR RESEARCH PROTOTYPE & TABLETOP PILOT** subject to continuous compliance with CI/CD fairness gates (`POD gap ≤ 0.12`, `100% HITL sign-off`, `0 red-team bypasses`).
- **Next Scheduled Review:** Prior to any live PDMA Sindh pre-monsoon operational trial (May 2027).
