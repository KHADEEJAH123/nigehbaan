# Dataset Governance Documentation Form (NGB-FORM-DS-001)

> Modelled on the EU General-Purpose AI Code of Practice Model Documentation Form, drawing on Article 10 of the EU AI Act and GDPR data governance duties.

> **Confidentiality Notice (Article 78 AI Act):** Any information from this form shared with regulators shall be treated in accordance with the confidentiality obligations and trade secret protections set out in Article 78 AI Act.

**Last Updated:** 2026-12-26 | **Form Version:** 1.1

## Cover Metadata
| Field | Value |
|---|---|
| Institution | National University of Computer & Emerging Sciences (FAST-NUCES), Karachi Campus |
| Student Name | Khadeejah Ashraf (Co-author: Sahifa Hashmi) |
| Roll Number | 25K-7606 (Co-author: 25K-7610) |
| Course Code | AI 5010 |
| Course Title | AI Governance and Risk Management |
| Course Instructor | Dr. Muhammad Farrukh Shahid |
| Submission Date | October 11, 2026 (Updated December 26, 2026 for Viva) |

## 1. General information
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Legal name of dataset owner** | Nigehbaan Research Team, FAST-NUCES Karachi Campus (open-source public-interest release; underlying public feeds owned by Open-Meteo/Copernicus, PMD/PDMA, NASA GPM, ESA Sentinel-1, UNOSAT, and PBS). | ☒ | ☒ | ☒ |
| **Dataset name and identifier** | nigehbaan-sindh-flood-benchmark-v1.0 (Nigehbaan Sindh Flood Early-Warning & Equity Benchmark; 24 union councils, 6 districts). | ☒ | ☒ | ☒ |
| **Data steward and contact point** | Khadeejah Ashraf (Data Steward, 25k7606@nu.edu.pk) & Sahifa Hashmi (Co-Steward, 25k7610@nu.edu.pk), FAST-NUCES Karachi. | ☒ | ☒ | ☒ |
| **Dataset version** | 1.0.0 (deterministic seed=42 replay + live Open-Meteo/GloFAS v4 API adapter). | ☒ | ☒ | ☒ |
| **Dataset authenticity** | Reproducible deterministic build via backend/nigehbaan/evaluation/run_replay.py (seed=42); audit entries & decisions chained with SHA-256 + HMAC-SHA256. Stored in github.com/KHADEEJAH123/nigehbaan. | ☒ | ☒ | ☐ |
| **Creation date** | 2026-10-11 (historical replay frozen); live telemetry fetched dynamically per request. | ☒ | ☒ | ☒ |
| **Release date** | 2026-10-11 | ☒ | ☒ | ☒ |
| **Dataset dependencies** | Open-Meteo Weather API (v1), Open-Meteo Flood / Copernicus GloFAS (v4), ERA5-Land precipitation profile, GPM IMERG rainfall conventions, Sen1Floods11 (v1.1) SAR conventions, UNOSAT 2022 flood extent statistics, PBS Census & PDNA 2022 district profiles. | ☒ | ☒ | ☒ |
| **Models using this dataset** | Nigehbaan-LSTM Flood Forecaster v1.0.0; Nigehbaan Sentinel-1 SAR U-Net Flood Mapper v1.0.0; Nigehbaan Equitable Relief Prioritisation & HiGHS LP Optimiser v1.0.0. | ☒ | ☒ | ☐ |

## 2. Dataset composition and properties
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Data type / modality** | Tabular hydro-meteorological & census indicators, Dual-polarisation SAR raster tiles (Images), and multilingual alert/grievance Text (English, Urdu, Sindhi). | ☒ | ☒ | ☒ |
| **Format and schema** | JSON, TypeScript snapshot module, Pandas DataFrames, and NumPy arrays. Core hydro-met fields: season, uc_id, district, taluka, day_idx, date, rainfall_mm, upstream_rain_mm, soil_moisture, upstream_inflow_m3s, discharge_m3s, glofas_d3_m3s, flood_threshold_m3s, gauge_density, rural_urban, wealth_quintile. Vulnerability fields: population, kutcha_housing_pct, female_illiteracy_pct, female_phone_ownership_pct, dependent_share, health_distance_km, social_vulnerability_index. SAR tile schema: 32x32 dual-pol VV/VH dB arrays with binary UNOSAT-aligned flood masks. | ☒ | ☐ | ☒ |
| **Number of data points** | Training: 7,632 LSTM windows (2018–2020) & 24,576 SAR pixels (24 tiles). Validation/Calibration: 2,544 windows (2021 conformal split). Testing: 5,100+ out-of-sample windows across 2022 & 2025 replays & 49,000 SAR pixels (2022 & 2025). Unit: 10-day UC windows / 32x32 SAR tile pixels. | ☒ | ☒ | ☒ |
| **Storage size** | ~12 MB (evaluation_results.json, frontend snapshot.ts, generated figures, and compact catalog/code generators). | ☒ | ☐ | ☐ |
| **Size range** | <1 GB | ☐ | ☒ | ☒ |
| **Languages** | English (~70%, schemas, telemetry, officer UI & documentation), Urdu (~15%, verified SMS/IVR alerts & grievances), Sindhi (~15%, verified SMS/IVR alerts & grievances). | ☒ | ☒ | ☒ |
| **Domains** | Disaster Risk Reduction (DRR), Hydrology & Riverine Flood Forecasting, Satellite Remote Sensing (SAR), Humanitarian Relief Equity, Public-Sector AI Governance. | ☒ | ☒ | ☒ |
| **Geographic coverage** | Sindh, Pakistan — 24 union councils across 6 districts (2,101,300 residents): Dadu (primary pilot, 8 UCs), Qambar Shahdadkot (3), Jacobabad (3), Badin (3), Sukkur (3), Hyderabad (4). | ☒ | ☒ | ☒ |
| **Time coverage** | Historical replay: 2018 monsoon through 2025 monsoon (Train 2018–2020, Cal 2021, Test 2022 & 2025). Live operational layer: rolling 14-day past + 5-day forecast window from Open-Meteo & GloFAS v4. | ☒ | ☒ | ☒ |

## 3. Provenance and acquisition
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Data provenance** | Publicly available datasets, calibrated physics-informed Synthetic data for deterministic replays, and live public API telemetry. | ☒ | ☒ | ☒ |
| **Collection methods** | Historical replay series are deterministically generated (seed=42) in backend/nigehbaan/data/sindh_catalog.py, calibrated against published Pakistan PDNA 2022, PBS Census, ERA5-Land, GPM IMERG, and GloFAS monsoon hydrograph profiles for 24 Sindh union councils. Sentinel-1 SAR tiles follow Sen1Floods11 VV/VH dual-polarisation backscatter physics (open water specular low return vs urban double-bounce). Live operational telemetry queries Open-Meteo Weather API and Copernicus GloFAS v4 Flood API over HTTPS every 10 minutes (backend/nigehbaan/data/open_meteo.py) with browser fallback (frontend/src/data/liveClient.ts). | ☒ | ☒ | ☐ |
| **Third-party source register** | 1) Open-Meteo Weather & Flood API (GloFAS v4) — CC BY 4.0 / open API, non-commercial research & public warning prototype. 2) ESA Copernicus Sentinel-1 / Sen1Floods11 conventions — open public access. 3) UNOSAT 2022 Sindh Flood Extent summaries — open humanitarian attribution. 4) PBS Census & PDNA 2022 published district aggregates — public government statistics. 5) PMD / FFD CAP alert links — referenced via external official links only. | ☒ | ☒ | ☐ |
| **Opt-out and rights reservations** | No automated web scraping or robots.txt circumvention is performed. All external data comes solely from documented public APIs (Open-Meteo / GloFAS v4) and published open-access statistical reports. No copyrighted creative works or paywalled media are ingested. | ☒ | ☒ | ☒ |
| **User data** | N/A — no individual user data is collected for model training. Anonymous community grievance submissions store aggregate UC-level issue descriptions only and block CNIC/phone PII. | ☒ | ☒ | ☐ |
| **Synthetic data generation** | 100% of historical benchmark replay time-series (2018–2022, 2025) and simulated dual-pol SAR backscatter tiles are physics-informed calibrated synthetic datasets (NumPy RNG, seed=42) modelling Indus/Kirthar rainfall-runoff lag, urban radar double-bounce, and monsoon noise—disclosed openly in the UI, datasheet, and IEEE report. Live operational tab uses 100% real-time Open-Meteo & GloFAS v4 telemetry. | ☒ | ☒ | ☒ |
| **Chain of custody** | Public specs & APIs -> sindh_catalog.py / open_meteo.py (Nigehbaan Data Layer) -> vulnerability.py Cutter index & bias audit -> lstm_forecaster.py scaler & 10-day window builder -> run_replay.py evaluation JSON -> snapshot.ts & FastAPI endpoints. All transformations version-controlled in Git with GitHub Actions CI verification. | ☒ | ☐ | ☐ |

## 4. Legal basis, licensing and rights
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Dataset licence** | MIT License (repository root: LICENSE) for original code, schemas, and generated benchmark; upstream Open-Meteo / Copernicus data subject to CC BY 4.0 attribution. | ☒ | ☒ | ☒ |
| **Licence type** | Open (MIT / CC-BY open public telemetry) | ☐ | ☐ | ☒ |
| **Copyright and IP assessment** | All source code and synthetic benchmark generators are original work by the Nigehbaan team released under the MIT License. Upstream meteorological/hydrological figures from Open-Meteo, GloFAS v4, ERA5-Land, and UNOSAT are factual open public datasets used with attribution. No copyrighted news articles, social media posts, or proprietary datasets are included. | ☒ | ☒ | ☐ |
| **Personal data present** | No — strictly aggregate union-council resolution with automated PII blocking. | ☒ | ☒ | ☒ |
| **Categories of personal data** | N/A — no names, CNICs, phone numbers, email addresses, voiceprints, or household GPS coordinates. | ☒ | ☒ | ☐ |
| **Lawful basis** | N/A for personal data (non-personal aggregate statistical data). Public-interest disaster-risk processing aligns with Pakistan National AI Policy 2025 principles and GDPR Art. 6(1)(e) public-task governance norms if extended to real PDMA operational data. | ☒ | ☒ | ☐ |
| **DPIA reference** | NGB-GOV-004 Algorithmic Impact Assessment (governance_toolkit/04_algorithmic_impact_assessment.md, Version 1.0, October 2026). | ☒ | ☒ | ☐ |
| **International transfers** | N/A — zero personal data transferred. Public meteorological coordinates (UC centroids) query Open-Meteo APIs over TLS/HTTPS. | ☒ | ☒ | ☐ |

## 5. Data quality and curation
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Cleaning and normalisation** | Training-only z-score feature standardisation (mean & std fitted strictly on 2018–2020 training split to prevent leakage); discharge and upstream inflow normalised by each union council's flood threshold τ_i; missing API values coerced safely with finite numeric checks; UTF-8 encoding enforced across English, Urdu, and Sindhi alert templates; Cutter Social Vulnerability Index normalised to [0, 1] using 6 weighted census indicators. | ☒ | ☒ | ☒ |
| **Deduplication** | Deterministic key deduplication on (season, uc_id, day_idx) for time-series windows and unique uc_id primary keys across the 24-UC catalog (0% duplicate records retained). | ☒ | ☒ | ☒ |
| **Quality filtering** | Physical plausibility firewall validate_sensor_telemetry(): rainfall_mm ∈ [0, 500] mm/24h, discharge_m3s ∈ [0, 45,000] m³/s, soil_moisture ∈ [0, 1]. Out-of-range spikes are rejected before inference or alert creation (RT-02 verified). | ☒ | ☒ | ☐ |
| **Augmentation** | Physics-informed Gaussian backscatter speckle, monsoon wind-roughening, boundary vegetation ambiguity (12% pixels), and urban double-bounce radar artifacts injected into SAR tile simulation to stress-test mapping robustness. No artificial augmentation of hold-out live telemetry. | ☒ | ☒ | ☒ |
| **Annotation and labelling** | Flood event binary labels derived deterministically from bankfull exceedance (discharge >= τ_i). SAR inundation ground-truth masks follow UNOSAT floodplain depression rules. Social vulnerability weights follow Cutter et al. (2003) (kutcha 0.25, female illiteracy 0.20, female phone exclusion 0.20, dependents 0.15, health distance 0.10, inverse wealth 0.10). Zero crowd-worker labelling. | ☒ | ☒ | ☐ |
| **Validation and quality metrics** | Automated pytest suite (14+ unit, API, governance & red-team tests), Ruff lint, strict TypeScript checks, CI/CD governance gates enforcing fairness POD gap <= 0.12, minimum district coverage > 0, Q1–Q2 share >= 48%, SHA-256 chain verification, and 6/6 red-team attack blocks. | ☒ | ☒ | ☒ |
| **Known limitations** | 1) Historical replays (2018–2025) are calibrated synthetic simulations, not raw restricted PMD station archives. 2) Sparse gauge density (<1 station / 2,500 km²) in Kirthar hill-torrent UCs (Johi, Chhinni, K.N. Shah) increases flash-flood uncertainty under 24h concentration times. 3) Sentinel-1 SAR suffers radar double-bounce/layover in dense urban tiles (Urban IoU 0.822 vs Rural 0.960 in 2022). 4) Female mobile ownership gap (47.7% Q1 vs 85.7% Q5) limits digital-only alerts. 5) Global GloFAS v4 resolution may smooth hyper-local canal breaches. | ☒ | ☒ | ☒ |

## 6. Risk, safety and bias
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Measures to detect unsuitable data sources** | Nigehbaan ingests strictly numeric hydro-meteorological telemetry, Sentinel-1 radar backscatter numbers, and aggregate census ratios—zero open-web text, user photos, video, or social-media scraping, eliminating CSAM/NCII exposure at the source. Free-text community grievance and officer justification fields are screened by validate_no_pii() regex/key checks to block unlawful personal data (CNIC, mobile numbers, disallowed PII keys) before logging. | ☒ | ☒ | ☐ |
| **Personal data minimisation** | Privacy by aggregation restricts all model inputs to union-council granularity (~40k–190k people per UC). Officer IDs use institutional role identifiers (e.g., PDMA-SINDH-DO-04), and grievance submissions record anonymous tokens (COMMUNITY_CHANNEL_ANON). Automated middleware blocks CNIC (#####-#######-#) and Pakistani phone formats (+923 / 03). Residual risk is Low. | ☒ | ☒ | ☒ |
| **Measures to detect identifiable biases** | analyze_data_gaps_and_bias() audits rural vs urban gauge coverage (73.3% vs 11.1% sparse), vulnerability disparity (0.804 sparse vs 0.283 high-gauge), and Q1 vs Q5 female phone ownership (47.7% vs 85.7%). Evaluation disaggregates forecast metrics across Q1–Q5 wealth quintiles and High-Gauge vs Sparse/Ungauged UCs, and SAR IoU across Rural vs Urban strata. Mitigations include 0.87τ recall-oriented thresholds, wider conformal bands for sparse gauges, ≥50–52% Q1–Q2 LP equity floor, and Urdu/Sindhi + Voice + LHW/Mosque cascade. | ☒ | ☒ | ☒ |
| **Sensitive attributes** | Aggregate gender-linked indicators (female illiteracy share, female mobile-phone ownership %) and age-dependency ratios appear solely at union-council aggregate level to increase vulnerability weighting and mandate offline outreach—never used for individual profiling or denial of aid. | ☒ | ☒ | ☐ |
| **Benchmark contamination** | Strict temporal split separates training (2018–2020), conformal calibration (2021), and out-of-sample evaluation (2022 mega-flood & 2025 monsoon). Feature scalers are fitted strictly on training data (fit_scaler=True only for train_df). Zero overlap with evaluation seasons. | ☒ | ☐ | ☒ |
| **Residual risk rating** | Medium — Rationale: Synthetic replay calibration and sparse hill-torrent gauges require pre-deployment validation on real PDMA/PMD historical station archives before live life-safety dispatch. | ☒ | ☒ | ☐ |

## 7. Access, security and retention
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Storage location** | GitHub repository (KHADEEJAH123/nigehbaan), static portal on GitHub Pages (HTTPS), FastAPI service on Render (nigehbaan-api-ocat.onrender.com), and local researcher environments. Live telemetry cached transiently in-memory (10-min TTL). | ☒ | ☒ | ☐ |
| **Access controls** | Read-only public transparency for aggregate benchmark & portal views. Operational sign-off actions restricted via RBAC to PDMA_DUTY_OFFICER; GOVERNANCE_AUDITOR and COMMUNITY_VIEWER are strictly read-only (HTTP 403 on write attempts). | ☒ | ☒ | ☒ |
| **Security measures** | All hosted endpoints enforce TLS/HTTPS in transit. Signed HITL decisions and grievances are appended to a SHA-256 hash chain with HMAC-SHA256 authentication tokens preventing silent tampering. Sensor plausibility firewalls and PII checks run on every write path. Automated CI/CD executes 6 adversarial red-team tests on every push. | ☒ | ☒ | ☐ |
| **Retention period** | Versioned benchmark snapshots retained for 5 years (or archival academic/policy review); in-memory live telemetry cache expires every 10 minutes; production deployment should define statutory PDMA audit retention (minimum 7 years for disaster records). | ☒ | ☒ | ☐ |
| **Deletion procedure** | In-memory runtime caches clear on TTL/restart; versioned repository snapshots retired via documented pull request and Git release deprecation notice per NGB-GOV-005 Incident Response & Decommissioning Plan. | ☒ | ☒ | ☐ |
| **Data subject requests** | N/A for personal data (zero PII held). Community members can submit dispute/redress tickets anonymously through the Grievance Channel (tab: Alerts & Outreach), which generates a tracked GRV-XXXX audit reference. | ☒ | ☒ | ☐ |
| **Security incidents** | None (all 6/6 automated red-team adversarial tests blocked). | ☒ | ☒ | ☐ |

## 8. Intended use and restrictions
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Intended uses** | Approved for academic evaluation, governance-by-design demonstration, retrospective flood replay benchmarking, humanitarian fairness auditing, human-in-the-loop (HITL) officer tabletop exercises, and decision-support prototyping for PDMA Sindh / DDMA duty officers during monsoon pre-positioning across Dadu and five comparative Sindh districts. | ☒ | ☒ | ☒ |
| **Prohibited uses** | Strictly prohibited: (1) autonomous public evacuation broadcast or aid dispatch without signed PDMA human duty-officer verification; (2) individual credit, insurance, welfare-eligibility, or law-enforcement profiling; (3) surveillance or re-identification of households; (4) urban stormwater drainage dispatch in Karachi without dedicated recalibration; (5) operational life-safety reliance on synthetic replay outputs without live PMD/FFD verification. | ☒ | ☒ | ☒ |
| **Downstream sharing** | Publicly downloadable as part of the open-source MIT-licensed GitHub repository for research, civic auditing, and public-agency adaptation, provided attribution and safety disclaimers remain intact. | ☒ | ☒ | ☒ |
| **Attribution and notices** | Cite Nigehbaan (Ashraf & Hashmi, FAST-NUCES Karachi, 2026) under MIT License; preserve Open-Meteo / Copernicus GloFAS v4 CC BY 4.0 credit and the disclaimer that historical replays are calibrated simulations while live feeds depend on external APIs and official PMD/PDMA verification. | ☐ | ☐ | ☒ |

## 9. Lifecycle and accountability
| Field | Value | GOV | REG | DU |
|---|---|:---:|:---:|:---:|
| **Review cadence** | Every 6 months (pre-monsoon audit in May & post-monsoon review in November). Next review: May 2027. | ☒ | ☒ | ☐ |
| **Audit trail** | Git commit history, GitHub Actions CI governance artifacts (nigehbaan-governance-audit-artifacts), evaluation_results.json, and runtime SHA-256 + HMAC hash-chained audit ledger (/api/audit/verify). | ☒ | ☒ | ☐ |
| **Retirement criteria** | Dataset version retired or suspended if: (a) climate drift PSI > 0.20 persists unmitigated across consecutive monsoons; (b) Q1–Q5 POD fairness gap exceeds 0.12; (c) upstream API license revocation occurs; or (d) PDMA/regulator issues a decommissioning directive (per NGB-GOV-005). | ☒ | ☐ | ☒ |

## Change Log (newest first)
| Version | Date | Change | Approved by |
|---|---|---|---|
| 1.0 | 2026-10-11 | Initial Dataset Governance Documentation Form completed for AI 5010 submission covering 24 Sindh UCs (2018–2025 calibrated replay). | Khadeejah Ashraf & Sahifa Hashmi |
| 1.1 | 2026-12-26 | Added live Open-Meteo & GloFAS v4 API provenance, sensor plausibility firewall verification, and interactive portal integration for Pre-Viva demonstration. | Khadeejah Ashraf (Data Steward) |

## Approval and Sign-Off
| Role | Name | Signature | Date |
|---|---|---|---|
| Data steward | Khadeejah Ashraf (25K-7606) | Digitally Signed — K. Ashraf | 2026-12-26 |
| Data Protection Officer | Sahifa Hashmi (25K-7610, Co-Lead) | Digitally Signed — S. Hashmi | 2026-12-26 |
| Legal / IP counsel | Academic Prototype (MIT Open-Source Review) | Pending institutional PDMA counsel | TBD |
| AI governance board chair | Dr. Muhammad Farrukh Shahid (Course Instructor) | For Viva Review | 2026-12-26 |
