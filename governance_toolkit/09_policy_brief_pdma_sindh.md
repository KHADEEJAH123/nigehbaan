# Policy Brief: Operationalising Responsible AI for Flood Early Warning in Sindh

**Document ID:** NGB-GOV-009  
**Prepared For:** Provincial Disaster Management Authority (PDMA) Sindh & National AI Council of Pakistan  
**Authors:** Sahifa Hashmi (25K-7610) & Khadeejah Ashraf (25K-7606), Department of AI & Data Science, FAST-NUCES Karachi  

---

## Executive Summary
Pakistan's 2022 monsoon floods caused over US$30 billion in damages and losses—with Sindh bearing nearly 70%—and the 2025 monsoon season claimed over 1,000 additional lives. While AI flood forecasting and Sentinel-1 satellite mapping can provide 1- to 5-day advance warnings even in sparsely gauged river basins, **deploying ungoverned AI in emergency management introduces acute risks**: missed warnings in poorer rural districts, relief bias toward wealthier urban centres, automation bias among time-pressed duty officers, and systematic exclusion of women who lack mobile phones.

**Nigehbaan** demonstrates how Pakistan's **National AI Policy (July 2025)** can be translated into concrete, low-cost engineering and institutional practice aligned with the **NIST AI RMF 1.0** and **ISO/IEC 42001:2023**.

## Key Empirical Findings from Nigehbaan (2022 & 2025 Sindh Replay)
1. **Fairness-Aware Thresholding Closes Rural Warning Gaps:** Calibrating recall-oriented thresholds for sparsely gauged, high-vulnerability union councils (e.g., Johi, Khairpur Nathan Shah, Qambar) cuts the Probability of Detection (POD) gap between poorest (Q1) and wealthiest (Q5) quintiles below `0.06` while maintaining manageable false-alarm ratios.
2. **Constrained Relief Optimisation Prevents Urban Crowding-Out:** Compared to unconstrained exposure-maximising allocation, Nigehbaan's fairness-constrained Linear Program raises aid coverage in Q1–Q2 rural union councils substantially while sacrificing minimal aggregate population-weighted risk reduction.
3. **Human-in-the-Loop Controls Are Lightweight and Auditable:** Requiring authenticated officer sign-off with mandatory justification and SHA-256 hash-chained logging guarantees 100% traceability without blocking rapid emergency triage.

## Five Policy Recommendations for PDMA Sindh & the National AI Council
1. **Mandate Human-in-the-Loop Sign-Off for Emergency AI:** Classify disaster early-warning and relief-dispatch AI as High-Risk Public Systems requiring a named decision-maker of record and tamper-evident audit logs.
2. **Require Disaggregated Fairness Audits Before Monsoon Deployment:** Require annual pre-monsoon reporting of forecast skill and SAR accuracy disaggregated by district wealth quintile, gauge density, and rural–urban status.
3. **Institutionalise Multi-Channel Gender-Inclusive Dissemination:** Pair every digital warning with Urdu and Sindhi voice alerts, mosque announcements, and Lady Health Worker (LHW) focal-person cascades to bridge Pakistan's 27% female phone-ownership gap.
4. **Adopt Interpretable Allocation Formulas with Community Contestability:** Prohibit opaque black-box relief scoring; publish union-council priority drivers and maintain a public grievance channel.
5. **Leverage Open-Source Governance Toolkits via the AI Innovation Fund:** Fund open, model-agnostic governance templates and annual independent audits under the National AI Policy 2025 AI Innovation Fund so provincial PDMAs can adopt responsible AI sustainably.
