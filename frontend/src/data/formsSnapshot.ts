// Auto-generated from backend/nigehbaan/governance/documentation_forms.py
/* eslint-disable */
export const INITIAL_FORMS_SNAPSHOT = {
  "dataset_form": {
    "form_id": "NGB-FORM-DS-001",
    "title": "Dataset Governance Documentation Form",
    "subtitle": "Modelled on the EU General-Purpose AI Code of Practice Model Documentation Form, drawing on Article 10 of the EU AI Act and GDPR data governance duties.",
    "confidentiality_notice": "Any information from this form shared with regulators shall be treated in accordance with the confidentiality obligations and trade secret protections set out in Article 78 AI Act.",
    "last_updated": "2026-12-26",
    "form_version": "1.1",
    "cover_metadata": {
      "institution": "National University of Computer & Emerging Sciences (FAST-NUCES), Karachi Campus",
      "student_name": "Khadeejah Ashraf (Co-author: Sahifa Hashmi)",
      "roll_number": "25K-7606 (Co-author: 25K-7610)",
      "course_code": "AI 5010",
      "course_title": "AI Governance and Risk Management",
      "course_instructor": "Dr. Muhammad Farrukh Shahid",
      "submission_date": "October 11, 2026 (Updated December 26, 2026 for Viva)"
    },
    "audience_legend": [
      {
        "key": "gov",
        "label": "GOV",
        "full": "Internal Data Governance Board (on request)"
      },
      {
        "key": "reg",
        "label": "REG",
        "full": "Regulators / AI Office / DPAs (on request)"
      },
      {
        "key": "du",
        "label": "DU",
        "full": "Downstream Users (shared proactively)"
      }
    ],
    "sections": [
      {
        "id": "ds-sec-1",
        "number": 1,
        "title": "General information",
        "fields": [
          {
            "id": "owner",
            "label": "Legal name of dataset owner",
            "description": "The legal entity that owns or controls the dataset.",
            "value": "Nigehbaan Research Team, FAST-NUCES Karachi Campus (open-source public-interest release; underlying public feeds owned by Open-Meteo/Copernicus, PMD/PDMA, NASA GPM, ESA Sentinel-1, UNOSAT, and PBS).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "identifier",
            "label": "Dataset name and identifier",
            "description": "The unique identifier, the collection it belongs to, and any public names it is known by.",
            "value": "nigehbaan-sindh-flood-benchmark-v1.0 (Nigehbaan Sindh Flood Early-Warning & Equity Benchmark; 24 union councils, 6 districts).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "steward",
            "label": "Data steward and contact point",
            "description": "Name, role and contact email of the person accountable for the dataset.",
            "value": "Khadeejah Ashraf (Data Steward, 25k7606@nu.edu.pk) & Sahifa Hashmi (Co-Steward, 25k7610@nu.edu.pk), FAST-NUCES Karachi.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "version",
            "label": "Dataset version",
            "description": "Version number of the dataset described in this form.",
            "value": "1.0.0 (deterministic seed=42 replay + live Open-Meteo/GloFAS v4 API adapter).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "authenticity",
            "label": "Dataset authenticity",
            "description": "Evidence of integrity and provenance, e.g. a SHA-256 hash of the manifest and the storage location.",
            "value": "Reproducible deterministic build via backend/nigehbaan/evaluation/run_replay.py (seed=42); audit entries & decisions chained with SHA-256 + HMAC-SHA256. Stored in github.com/KHADEEJAH123/nigehbaan.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "creation_date",
            "label": "Creation date",
            "description": "Date the dataset version was frozen.",
            "value": "2026-10-11 (historical replay frozen); live telemetry fetched dynamically per request.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "release_date",
            "label": "Release date",
            "description": "Date the dataset was first made available for model development.",
            "value": "2026-10-11",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "dependencies",
            "label": "Dataset dependencies",
            "description": "If the dataset is derived from or merges other datasets, list them with versions. Otherwise write 'N/A'.",
            "value": "Open-Meteo Weather API (v1), Open-Meteo Flood / Copernicus GloFAS (v4), ERA5-Land precipitation profile, GPM IMERG rainfall conventions, Sen1Floods11 (v1.1) SAR conventions, UNOSAT 2022 flood extent statistics, PBS Census & PDNA 2022 district profiles.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "models_using",
            "label": "Models using this dataset",
            "description": "Models trained, tested or validated on this dataset, with versions.",
            "value": "Nigehbaan-LSTM Flood Forecaster v1.0.0; Nigehbaan Sentinel-1 SAR U-Net Flood Mapper v1.0.0; Nigehbaan Equitable Relief Prioritisation & HiGHS LP Optimiser v1.0.0.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          }
        ]
      },
      {
        "id": "ds-sec-2",
        "number": 2,
        "title": "Dataset composition and properties",
        "fields": [
          {
            "id": "modality",
            "label": "Data type / modality",
            "description": "Select all that apply.",
            "value": "Tabular hydro-meteorological & census indicators, Dual-polarisation SAR raster tiles (Images), and multilingual alert/grievance Text (English, Urdu, Sindhi).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            },
            "checkbox_options": [
              {
                "label": "Text",
                "checked": true
              },
              {
                "label": "Images",
                "checked": true
              },
              {
                "label": "Audio",
                "checked": false
              },
              {
                "label": "Video",
                "checked": false
              },
              {
                "label": "Tabular",
                "checked": true
              },
              {
                "label": "Code",
                "checked": false
              },
              {
                "label": "Other: Hydrological time series & SAR rasters",
                "checked": true
              }
            ]
          },
          {
            "id": "format_schema",
            "label": "Format and schema",
            "description": "File formats and the main fields or columns. [Recommended 100 words]",
            "value": "JSON, TypeScript snapshot module, Pandas DataFrames, and NumPy arrays. Core hydro-met fields: season, uc_id, district, taluka, day_idx, date, rainfall_mm, upstream_rain_mm, soil_moisture, upstream_inflow_m3s, discharge_m3s, glofas_d3_m3s, flood_threshold_m3s, gauge_density, rural_urban, wealth_quintile. Vulnerability fields: population, kutcha_housing_pct, female_illiteracy_pct, female_phone_ownership_pct, dependent_share, health_distance_km, social_vulnerability_index. SAR tile schema: 32x32 dual-pol VV/VH dB arrays with binary UNOSAT-aligned flood masks.",
            "audience": {
              "gov": true,
              "reg": false,
              "du": true
            }
          },
          {
            "id": "num_points",
            "label": "Number of data points",
            "description": "Size of training, testing and validation splits, with unit, to two significant figures.",
            "value": "Training: 7,632 LSTM windows (2018–2020) & 24,576 SAR pixels (24 tiles). Validation/Calibration: 2,544 windows (2021 conformal split). Testing: 5,100+ out-of-sample windows across 2022 & 2025 replays & 49,000 SAR pixels (2022 & 2025). Unit: 10-day UC windows / 32x32 SAR tile pixels.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "storage_size",
            "label": "Storage size",
            "description": "Total size on disk.",
            "value": "~12 MB (evaluation_results.json, frontend snapshot.ts, generated figures, and compact catalog/code generators).",
            "audience": {
              "gov": true,
              "reg": false,
              "du": false
            }
          },
          {
            "id": "size_range",
            "label": "Size range",
            "description": "The range the dataset falls in.",
            "value": "<1 GB",
            "audience": {
              "gov": false,
              "reg": true,
              "du": true
            },
            "checkbox_options": [
              {
                "label": "<1 GB",
                "checked": true
              },
              {
                "label": "1–100 GB",
                "checked": false
              },
              {
                "label": "100 GB–1 TB",
                "checked": false
              },
              {
                "label": "1–100 TB",
                "checked": false
              },
              {
                "label": ">100 TB",
                "checked": false
              }
            ]
          },
          {
            "id": "languages",
            "label": "Languages",
            "description": "Languages covered and their approximate share.",
            "value": "English (~70%, schemas, telemetry, officer UI & documentation), Urdu (~15%, verified SMS/IVR alerts & grievances), Sindhi (~15%, verified SMS/IVR alerts & grievances).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "domains",
            "label": "Domains",
            "description": "Subject areas.",
            "value": "Disaster Risk Reduction (DRR), Hydrology & Riverine Flood Forecasting, Satellite Remote Sensing (SAR), Humanitarian Relief Equity, Public-Sector AI Governance.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "geo_coverage",
            "label": "Geographic coverage",
            "description": "Regions the data comes from or describes.",
            "value": "Sindh, Pakistan — 24 union councils across 6 districts (2,101,300 residents): Dadu (primary pilot, 8 UCs), Qambar Shahdadkot (3), Jacobabad (3), Badin (3), Sukkur (3), Hyderabad (4).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "time_coverage",
            "label": "Time coverage",
            "description": "Earliest and latest collection dates of the data.",
            "value": "Historical replay: 2018 monsoon through 2025 monsoon (Train 2018–2020, Cal 2021, Test 2022 & 2025). Live operational layer: rolling 14-day past + 5-day forecast window from Open-Meteo & GloFAS v4.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          }
        ]
      },
      {
        "id": "ds-sec-3",
        "number": 3,
        "title": "Provenance and acquisition",
        "fields": [
          {
            "id": "provenance",
            "label": "Data provenance",
            "description": "Select all that apply using the AI Office Template categories.",
            "value": "Publicly available datasets, calibrated physics-informed Synthetic data for deterministic replays, and live public API telemetry.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            },
            "checkbox_options": [
              {
                "label": "Web crawling",
                "checked": false
              },
              {
                "label": "Licensed or purchased from third parties",
                "checked": false
              },
              {
                "label": "Publicly available datasets",
                "checked": true
              },
              {
                "label": "User data",
                "checked": false
              },
              {
                "label": "Synthetic data",
                "checked": true
              },
              {
                "label": "Data collected through other means (public API)",
                "checked": true
              }
            ]
          },
          {
            "id": "collection_methods",
            "label": "Collection methods",
            "description": "How the data was obtained and selected. [Recommended 300 words]",
            "value": "Historical replay series are deterministically generated (seed=42) in backend/nigehbaan/data/sindh_catalog.py, calibrated against published Pakistan PDNA 2022, PBS Census, ERA5-Land, GPM IMERG, and GloFAS monsoon hydrograph profiles for 24 Sindh union councils. Sentinel-1 SAR tiles follow Sen1Floods11 VV/VH dual-polarisation backscatter physics (open water specular low return vs urban double-bounce). Live operational telemetry queries Open-Meteo Weather API and Copernicus GloFAS v4 Flood API over HTTPS every 10 minutes (backend/nigehbaan/data/open_meteo.py) with browser fallback (frontend/src/data/liveClient.ts).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "third_party_register",
            "label": "Third-party source register",
            "description": "Supplier, contract or licence reference, date acquired and scope of permitted use.",
            "value": "1) Open-Meteo Weather & Flood API (GloFAS v4) — CC BY 4.0 / open API, non-commercial research & public warning prototype. 2) ESA Copernicus Sentinel-1 / Sen1Floods11 conventions — open public access. 3) UNOSAT 2022 Sindh Flood Extent summaries — open humanitarian attribution. 4) PBS Census & PDNA 2022 published district aggregates — public government statistics. 5) PMD / FFD CAP alert links — referenced via external official links only.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "opt_out",
            "label": "Opt-out and rights reservations",
            "description": "How machine-readable rights reservations were respected. [Recommended 200 words]",
            "value": "No automated web scraping or robots.txt circumvention is performed. All external data comes solely from documented public APIs (Open-Meteo / GloFAS v4) and published open-access statistical reports. No copyrighted creative works or paywalled media are ingested.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "user_data",
            "label": "User data",
            "description": "Which product or service the user data came from, and notice/terms.",
            "value": "N/A — no individual user data is collected for model training. Anonymous community grievance submissions store aggregate UC-level issue descriptions only and block CNIC/phone PII.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "synthetic_gen",
            "label": "Synthetic data generation",
            "description": "Models, prompts and methods used to create synthetic data, and share of dataset.",
            "value": "100% of historical benchmark replay time-series (2018–2022, 2025) and simulated dual-pol SAR backscatter tiles are physics-informed calibrated synthetic datasets (NumPy RNG, seed=42) modelling Indus/Kirthar rainfall-runoff lag, urban radar double-bounce, and monsoon noise—disclosed openly in the UI, datasheet, and IEEE report. Live operational tab uses 100% real-time Open-Meteo & GloFAS v4 telemetry.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "chain_of_custody",
            "label": "Chain of custody",
            "description": "Each transformation from raw source to this version, with system/team responsible.",
            "value": "Public specs & APIs -> sindh_catalog.py / open_meteo.py (Nigehbaan Data Layer) -> vulnerability.py Cutter index & bias audit -> lstm_forecaster.py scaler & 10-day window builder -> run_replay.py evaluation JSON -> snapshot.ts & FastAPI endpoints. All transformations version-controlled in Git with GitHub Actions CI verification.",
            "audience": {
              "gov": true,
              "reg": false,
              "du": false
            }
          }
        ]
      },
      {
        "id": "ds-sec-4",
        "number": 4,
        "title": "Legal basis, licensing and rights",
        "fields": [
          {
            "id": "licence",
            "label": "Dataset licence",
            "description": "Link to or copy of the licence under which the dataset can be used.",
            "value": "MIT License (repository root: LICENSE) for original code, schemas, and generated benchmark; upstream Open-Meteo / Copernicus data subject to CC BY 4.0 attribution.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "licence_type",
            "label": "Licence type",
            "description": "The category of licence for downstream use.",
            "value": "Open (MIT / CC-BY open public telemetry)",
            "audience": {
              "gov": false,
              "reg": false,
              "du": true
            },
            "checkbox_options": [
              {
                "label": "Open (e.g. CC-BY, CC0)",
                "checked": true
              },
              {
                "label": "Restricted open (e.g. non-commercial)",
                "checked": false
              },
              {
                "label": "Proprietary / internal only",
                "checked": false
              },
              {
                "label": "Terms of service only",
                "checked": false
              }
            ]
          },
          {
            "id": "copyright_ip",
            "label": "Copyright and IP assessment",
            "description": "Summary of copyright review: protected works present, exceptions, licences. [Recommended 200 words]",
            "value": "All source code and synthetic benchmark generators are original work by the Nigehbaan team released under the MIT License. Upstream meteorological/hydrological figures from Open-Meteo, GloFAS v4, ERA5-Land, and UNOSAT are factual open public datasets used with attribution. No copyrighted news articles, social media posts, or proprietary datasets are included.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "personal_data_present",
            "label": "Personal data present",
            "description": "Whether the dataset contains personal data.",
            "value": "No — strictly aggregate union-council resolution with automated PII blocking.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            },
            "checkbox_options": [
              {
                "label": "Yes",
                "checked": false
              },
              {
                "label": "No",
                "checked": true
              },
              {
                "label": "Unknown",
                "checked": false
              }
            ]
          },
          {
            "id": "categories_pd",
            "label": "Categories of personal data",
            "description": "Types of personal data and any GDPR Art. 9 special categories.",
            "value": "N/A — no names, CNICs, phone numbers, email addresses, voiceprints, or household GPS coordinates.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "lawful_basis",
            "label": "Lawful basis",
            "description": "GDPR Article 6 basis for processing, or N/A if non-personal.",
            "value": "N/A for personal data (non-personal aggregate statistical data). Public-interest disaster-risk processing aligns with Pakistan National AI Policy 2025 principles and GDPR Art. 6(1)(e) public-task governance norms if extended to real PDMA operational data.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "dpia_ref",
            "label": "DPIA reference",
            "description": "Reference and date of the Data Protection Impact Assessment (Article 35 GDPR).",
            "value": "NGB-GOV-004 Algorithmic Impact Assessment (governance_toolkit/04_algorithmic_impact_assessment.md, Version 1.0, October 2026).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "transfers",
            "label": "International transfers",
            "description": "Countries data was transferred to and transfer mechanism.",
            "value": "N/A — zero personal data transferred. Public meteorological coordinates (UC centroids) query Open-Meteo APIs over TLS/HTTPS.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          }
        ]
      },
      {
        "id": "ds-sec-5",
        "number": 5,
        "title": "Data quality and curation",
        "fields": [
          {
            "id": "cleaning",
            "label": "Cleaning and normalisation",
            "description": "Steps that turned raw data into usable data. [Recommended 300 words]",
            "value": "Training-only z-score feature standardisation (mean & std fitted strictly on 2018–2020 training split to prevent leakage); discharge and upstream inflow normalised by each union council's flood threshold τ_i; missing API values coerced safely with finite numeric checks; UTF-8 encoding enforced across English, Urdu, and Sindhi alert templates; Cutter Social Vulnerability Index normalised to [0, 1] using 6 weighted census indicators.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "deduplication",
            "label": "Deduplication",
            "description": "Method, threshold used and share of data removed.",
            "value": "Deterministic key deduplication on (season, uc_id, day_idx) for time-series windows and unique uc_id primary keys across the 24-UC catalog (0% duplicate records retained).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "quality_filtering",
            "label": "Quality filtering",
            "description": "Filters or classifiers applied, their thresholds and share removed.",
            "value": "Physical plausibility firewall validate_sensor_telemetry(): rainfall_mm ∈ [0, 500] mm/24h, discharge_m3s ∈ [0, 45,000] m³/s, soil_moisture ∈ [0, 1]. Out-of-range spikes are rejected before inference or alert creation (RT-02 verified).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "augmentation",
            "label": "Augmentation",
            "description": "Augmentation methods used and their share of the dataset.",
            "value": "Physics-informed Gaussian backscatter speckle, monsoon wind-roughening, boundary vegetation ambiguity (12% pixels), and urban double-bounce radar artifacts injected into SAR tile simulation to stress-test mapping robustness. No artificial augmentation of hold-out live telemetry.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "annotation",
            "label": "Annotation and labelling",
            "description": "Who labelled the data, guidelines, agreement. [Recommended 200 words]",
            "value": "Flood event binary labels derived deterministically from bankfull exceedance (discharge >= τ_i). SAR inundation ground-truth masks follow UNOSAT floodplain depression rules. Social vulnerability weights follow Cutter et al. (2003) (kutcha 0.25, female illiteracy 0.20, female phone exclusion 0.20, dependents 0.15, health distance 0.10, inverse wealth 0.10). Zero crowd-worker labelling.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "validation_metrics",
            "label": "Validation and quality metrics",
            "description": "How quality was checked and results.",
            "value": "Automated pytest suite (14+ unit, API, governance & red-team tests), Ruff lint, strict TypeScript checks, CI/CD governance gates enforcing fairness POD gap <= 0.12, minimum district coverage > 0, Q1–Q2 share >= 48%, SHA-256 chain verification, and 6/6 red-team attack blocks.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "known_limitations",
            "label": "Known limitations",
            "description": "Gaps, errors or noise known to remain in the dataset. [Recommended 150 words]",
            "value": "1) Historical replays (2018–2025) are calibrated synthetic simulations, not raw restricted PMD station archives. 2) Sparse gauge density (<1 station / 2,500 km²) in Kirthar hill-torrent UCs (Johi, Chhinni, K.N. Shah) increases flash-flood uncertainty under 24h concentration times. 3) Sentinel-1 SAR suffers radar double-bounce/layover in dense urban tiles (Urban IoU 0.822 vs Rural 0.960 in 2022). 4) Female mobile ownership gap (47.7% Q1 vs 85.7% Q5) limits digital-only alerts. 5) Global GloFAS v4 resolution may smooth hyper-local canal breaches.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          }
        ]
      },
      {
        "id": "ds-sec-6",
        "number": 6,
        "title": "Risk, safety and bias",
        "fields": [
          {
            "id": "unsuitable_sources",
            "label": "Measures to detect unsuitable data sources",
            "description": "Methods used to detect illegal content, CSAM, NCII, and unlawful personal data. [Recommended 400 words]",
            "value": "Nigehbaan ingests strictly numeric hydro-meteorological telemetry, Sentinel-1 radar backscatter numbers, and aggregate census ratios—zero open-web text, user photos, video, or social-media scraping, eliminating CSAM/NCII exposure at the source. Free-text community grievance and officer justification fields are screened by validate_no_pii() regex/key checks to block unlawful personal data (CNIC, mobile numbers, disallowed PII keys) before logging.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "pd_minimisation",
            "label": "Personal data minimisation",
            "description": "PII detection, redaction or pseudonymisation methods, and residual risk. [Recommended 200 words]",
            "value": "Privacy by aggregation restricts all model inputs to union-council granularity (~40k–190k people per UC). Officer IDs use institutional role identifiers (e.g., PDMA-SINDH-DO-04), and grievance submissions record anonymous tokens (COMMUNITY_CHANNEL_ANON). Automated middleware blocks CNIC (#####-#######-#) and Pakistani phone formats (+923 / 03). Residual risk is Low.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "identifiable_biases",
            "label": "Measures to detect identifiable biases",
            "description": "How representation across groups, languages and regions was measured and skew reduced. [Recommended 200 words]",
            "value": "analyze_data_gaps_and_bias() audits rural vs urban gauge coverage (73.3% vs 11.1% sparse), vulnerability disparity (0.804 sparse vs 0.283 high-gauge), and Q1 vs Q5 female phone ownership (47.7% vs 85.7%). Evaluation disaggregates forecast metrics across Q1–Q5 wealth quintiles and High-Gauge vs Sparse/Ungauged UCs, and SAR IoU across Rural vs Urban strata. Mitigations include 0.87τ recall-oriented thresholds, wider conformal bands for sparse gauges, ≥50–52% Q1–Q2 LP equity floor, and Urdu/Sindhi + Voice + LHW/Mosque cascade.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "sensitive_attributes",
            "label": "Sensitive attributes",
            "description": "Attributes such as gender, ethnicity, age or health in the data and how handled.",
            "value": "Aggregate gender-linked indicators (female illiteracy share, female mobile-phone ownership %) and age-dependency ratios appear solely at union-council aggregate level to increase vulnerability weighting and mandate offline outreach—never used for individual profiling or denial of aid.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "benchmark_contamination",
            "label": "Benchmark contamination",
            "description": "Checks for overlap with public evaluation benchmarks, and results.",
            "value": "Strict temporal split separates training (2018–2020), conformal calibration (2021), and out-of-sample evaluation (2022 mega-flood & 2025 monsoon). Feature scalers are fitted strictly on training data (fit_scaler=True only for train_df). Zero overlap with evaluation seasons.",
            "audience": {
              "gov": true,
              "reg": false,
              "du": true
            }
          },
          {
            "id": "residual_risk",
            "label": "Residual risk rating",
            "description": "Overall risk after mitigations, with a one-line rationale.",
            "value": "Medium — Rationale: Synthetic replay calibration and sparse hill-torrent gauges require pre-deployment validation on real PDMA/PMD historical station archives before live life-safety dispatch.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            },
            "checkbox_options": [
              {
                "label": "Low",
                "checked": false
              },
              {
                "label": "Medium",
                "checked": true
              },
              {
                "label": "High",
                "checked": false
              }
            ]
          }
        ]
      },
      {
        "id": "ds-sec-7",
        "number": 7,
        "title": "Access, security and retention",
        "fields": [
          {
            "id": "storage_location",
            "label": "Storage location",
            "description": "System, cloud provider and region where the dataset is stored.",
            "value": "GitHub repository (KHADEEJAH123/nigehbaan), static portal on GitHub Pages (HTTPS), FastAPI service on Render (nigehbaan-api-ocat.onrender.com), and local researcher environments. Live telemetry cached transiently in-memory (10-min TTL).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "access_controls",
            "label": "Access controls",
            "description": "Roles allowed to access the dataset and approval process for new access.",
            "value": "Read-only public transparency for aggregate benchmark & portal views. Operational sign-off actions restricted via RBAC to PDMA_DUTY_OFFICER; GOVERNANCE_AUDITOR and COMMUNITY_VIEWER are strictly read-only (HTTP 403 on write attempts).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "security_measures",
            "label": "Security measures",
            "description": "Encryption at rest and in transit, access logging and monitoring. [Recommended 100 words]",
            "value": "All hosted endpoints enforce TLS/HTTPS in transit. Signed HITL decisions and grievances are appended to a SHA-256 hash chain with HMAC-SHA256 authentication tokens preventing silent tampering. Sensor plausibility firewalls and PII checks run on every write path. Automated CI/CD executes 6 adversarial red-team tests on every push.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "retention_period",
            "label": "Retention period",
            "description": "How long dataset and raw sources are kept, and deletion trigger.",
            "value": "Versioned benchmark snapshots retained for 5 years (or archival academic/policy review); in-memory live telemetry cache expires every 10 minutes; production deployment should define statutory PDMA audit retention (minimum 7 years for disaster records).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "deletion_procedure",
            "label": "Deletion procedure",
            "description": "How data is deleted from storage, backups and derived datasets.",
            "value": "In-memory runtime caches clear on TTL/restart; versioned repository snapshots retired via documented pull request and Git release deprecation notice per NGB-GOV-005 Incident Response & Decommissioning Plan.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "dsr",
            "label": "Data subject requests",
            "description": "How erasure, access and objection requests are handled.",
            "value": "N/A for personal data (zero PII held). Community members can submit dispute/redress tickets anonymously through the Grievance Channel (tab: Alerts & Outreach), which generates a tracked GRV-XXXX audit reference.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "security_incidents",
            "label": "Security incidents",
            "description": "Any breaches or unauthorised access affecting this dataset.",
            "value": "None (all 6/6 automated red-team adversarial tests blocked).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          }
        ]
      },
      {
        "id": "ds-sec-8",
        "number": 8,
        "title": "Intended use and restrictions",
        "fields": [
          {
            "id": "intended_uses",
            "label": "Intended uses",
            "description": "Purposes the dataset is approved for. [Recommended 200 words]",
            "value": "Approved for academic evaluation, governance-by-design demonstration, retrospective flood replay benchmarking, humanitarian fairness auditing, human-in-the-loop (HITL) officer tabletop exercises, and decision-support prototyping for PDMA Sindh / DDMA duty officers during monsoon pre-positioning across Dadu and five comparative Sindh districts.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "prohibited_uses",
            "label": "Prohibited uses",
            "description": "Uses not allowed including high-risk uses under Annex III of the AI Act. [Recommended 200 words]",
            "value": "Strictly prohibited: (1) autonomous public evacuation broadcast or aid dispatch without signed PDMA human duty-officer verification; (2) individual credit, insurance, welfare-eligibility, or law-enforcement profiling; (3) surveillance or re-identification of households; (4) urban stormwater drainage dispatch in Karachi without dedicated recalibration; (5) operational life-safety reliance on synthetic replay outputs without live PMD/FFD verification.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "downstream_sharing",
            "label": "Downstream sharing",
            "description": "Who may receive the dataset or extracts, and on what conditions.",
            "value": "Publicly downloadable as part of the open-source MIT-licensed GitHub repository for research, civic auditing, and public-agency adaptation, provided attribution and safety disclaimers remain intact.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": true
            }
          },
          {
            "id": "attribution",
            "label": "Attribution and notices",
            "description": "Credits, licence notices or disclaimers that users must keep.",
            "value": "Cite Nigehbaan (Ashraf & Hashmi, FAST-NUCES Karachi, 2026) under MIT License; preserve Open-Meteo / Copernicus GloFAS v4 CC BY 4.0 credit and the disclaimer that historical replays are calibrated simulations while live feeds depend on external APIs and official PMD/PDMA verification.",
            "audience": {
              "gov": false,
              "reg": false,
              "du": true
            }
          }
        ]
      },
      {
        "id": "ds-sec-9",
        "number": 9,
        "title": "Lifecycle and accountability",
        "fields": [
          {
            "id": "review_cadence",
            "label": "Review cadence",
            "description": "How often this dataset and form are reviewed, and next review date.",
            "value": "Every 6 months (pre-monsoon audit in May & post-monsoon review in November). Next review: May 2027.",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "audit_trail",
            "label": "Audit trail",
            "description": "Where access logs, processing records and approvals are kept.",
            "value": "Git commit history, GitHub Actions CI governance artifacts (nigehbaan-governance-audit-artifacts), evaluation_results.json, and runtime SHA-256 + HMAC hash-chained audit ledger (/api/audit/verify).",
            "audience": {
              "gov": true,
              "reg": true,
              "du": false
            }
          },
          {
            "id": "retirement",
            "label": "Retirement criteria",
            "description": "Conditions under which the dataset will be withdrawn.",
            "value": "Dataset version retired or suspended if: (a) climate drift PSI > 0.20 persists unmitigated across consecutive monsoons; (b) Q1–Q5 POD fairness gap exceeds 0.12; (c) upstream API license revocation occurs; or (d) PDMA/regulator issues a decommissioning directive (per NGB-GOV-005).",
            "audience": {
              "gov": true,
              "reg": false,
              "du": true
            }
          }
        ]
      }
    ],
    "change_log": [
      {
        "version": "1.0",
        "date": "2026-10-11",
        "change": "Initial Dataset Governance Documentation Form completed for AI 5010 submission covering 24 Sindh UCs (2018–2025 calibrated replay).",
        "approved_by": "Khadeejah Ashraf & Sahifa Hashmi"
      },
      {
        "version": "1.1",
        "date": "2026-12-26",
        "change": "Added live Open-Meteo & GloFAS v4 API provenance, sensor plausibility firewall verification, and interactive portal integration for Pre-Viva demonstration.",
        "approved_by": "Khadeejah Ashraf (Data Steward)"
      }
    ],
    "approvals": [
      {
        "role": "Data steward",
        "name": "Khadeejah Ashraf (25K-7606)",
        "signature": "Digitally Signed — K. Ashraf",
        "date": "2026-12-26"
      },
      {
        "role": "Data Protection Officer",
        "name": "Sahifa Hashmi (25K-7610, Co-Lead)",
        "signature": "Digitally Signed — S. Hashmi",
        "date": "2026-12-26"
      },
      {
        "role": "Legal / IP counsel",
        "name": "Academic Prototype (MIT Open-Source Review)",
        "signature": "Pending institutional PDMA counsel",
        "date": "TBD"
      },
      {
        "role": "AI governance board chair",
        "name": "Dr. Muhammad Farrukh Shahid (Course Instructor)",
        "signature": "For Viva Review",
        "date": "2026-12-26"
      }
    ]
  },
  "model_forms": {
    "form_id": "NGB-FORM-MOD-001",
    "title": "Model Documentation Form",
    "subtitle": "EU General-Purpose AI Code of Practice — Measure 1.1 (Transparency Chapter). Completed for all three analytical models powering Nigehbaan.",
    "confidentiality_notice": "Any elements of information from the Model Documentation Form shared with the AIO and NCAs shall be treated in accordance with the confidentiality obligations and trade secret protections set out in Article 78 AI Act.",
    "last_updated": "2026-12-26",
    "document_version": "1.0",
    "audience_legend": [
      {
        "key": "aio",
        "label": "AIO",
        "full": "EU AI Office (on request)"
      },
      {
        "key": "ncas",
        "label": "NCAs",
        "full": "National Competent Authorities (on request)"
      },
      {
        "key": "dps",
        "label": "DPs",
        "full": "Downstream Providers (shared proactively)"
      }
    ],
    "models": [
      {
        "model_key": "lstm",
        "model_title": "Nigehbaan-LSTM Flood Forecaster (v1.0.0)",
        "badge": "Forecasting Model · Eq. (1)–(2)",
        "sections": [
          {
            "id": "m-sec-1",
            "number": 1,
            "title": "General information",
            "fields": [
              {
                "id": "provider",
                "label": "Legal name for the model provider",
                "description": "Organisation/team providing the model.",
                "value": "Nigehbaan Team — Khadeejah Ashraf (25K-7606) & Sahifa Hashmi (25K-7610), FAST-NUCES Karachi Campus.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "model_name",
                "label": "Model name",
                "description": "Unique identifier and publicly available versions.",
                "value": "nigehbaan-lstm-forecaster-v1.0.0 (collection: Nigehbaan Flood Early-Warning Suite v1.0.0).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "authenticity",
                "label": "Model authenticity",
                "description": "Provenance evidence (hash or endpoint).",
                "value": "Source & weights trained deterministically (seed=42) via backend/nigehbaan/models/lstm_forecaster.py; served at https://nigehbaan-api-ocat.onrender.com/api/overview and /api/live/sindh.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "release_date",
                "label": "Release date",
                "description": "Date model was first released.",
                "value": "2026-10-11 (updated 2026-12-26 with live telemetry pipeline).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "eu_release_date",
                "label": "Union market release date",
                "description": "Date placed on the EU market (if applicable).",
                "value": "N/A — academic & public-sector prototype developed for Sindh, Pakistan (not placed on the EU commercial market).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "dependencies",
                "label": "Model dependencies",
                "description": "Base models fine-tuned or modified.",
                "value": "N/A — trained from scratch using NumPy BPTT with Adam optimiser (no foundation/GPAI base model dependency).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "m-sec-2",
            "number": 2,
            "title": "Model properties",
            "fields": [
              {
                "id": "architecture",
                "label": "Model architecture",
                "description": "General description. [Recommended 20 words]",
                "value": "Single-layer recurrent LSTM encoder (H=24 hidden units, positive forget-gate bias) with direct residual skip linear readout to 5 forecast horizons.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "design_specs",
                "label": "Design specifications of the model",
                "description": "Key design choices, rationale and assumptions. [Recommended 100 words]",
                "value": "Processes a 10-day sliding window X_{t-9:t} ∈ ℝ^{10×7} covering local/upstream rainfall, soil moisture, inflow/discharge ratios, catchment lag, and sparse-gauge indicator. Equation (1) updates long-term hydrological memory c_t with forget/input gates; Equation (2) concatenates [h_t; x_t] to predict normalised discharge ratios ŷ_t ∈ ℝ^5 for 1–5 days ahead. Gauge-stratified split-conformal calibration (α=0.10) adds 90% prediction bands, and recall-oriented operating thresholds (0.87τ vs 0.95τ) suppress missed warnings in sparse-gauge Q1–Q2 union councils.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "input_modalities",
                "label": "Input modalities & max size",
                "description": "Selected modalities and maximum input sizes.",
                "value": "Tabular hydro-meteorological time-series matrix (max size: 10 days × 7 float64 features per UC inference window).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "Text",
                    "checked": false
                  },
                  {
                    "label": "Images",
                    "checked": false
                  },
                  {
                    "label": "Audio",
                    "checked": false
                  },
                  {
                    "label": "Video",
                    "checked": false
                  },
                  {
                    "label": "Other: Time-series tabular (10×7)",
                    "checked": true
                  }
                ]
              },
              {
                "id": "output_modalities",
                "label": "Output modalities & max size",
                "description": "Selected modalities and maximum output sizes.",
                "value": "Structured numeric vector (max size: 5 discharge point predictions + 5 lower/upper 90% conformal bounds + 7 SHAP-equivalent driver scores per window).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "Text",
                    "checked": false
                  },
                  {
                    "label": "Images",
                    "checked": false
                  },
                  {
                    "label": "Audio",
                    "checked": false
                  },
                  {
                    "label": "Video",
                    "checked": false
                  },
                  {
                    "label": "Other: Numeric forecast + uncertainty (ℝ⁵)",
                    "checked": true
                  }
                ]
              },
              {
                "id": "total_size",
                "label": "Total model size",
                "description": "Exact trainable parameters (≥2 sig figs).",
                "value": "3.2×10³ parameters (exact: 3,232 trainable floats — W_lstm 31×96=2,976, b_lstm=96, W_out 31×5=155, b_out=5).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": false
                }
              },
              {
                "id": "param_range",
                "label": "Parameter count range",
                "description": "Range within which total parameters fall.",
                "value": "1—500M (lightweight CPU-deployable model: 0.003M parameters).",
                "audience": {
                  "aio": false,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "1—500M",
                    "checked": true
                  },
                  {
                    "label": "500M—5B",
                    "checked": false
                  },
                  {
                    "label": "5B—15B",
                    "checked": false
                  },
                  {
                    "label": "15B—50B",
                    "checked": false
                  },
                  {
                    "label": "50B—100B",
                    "checked": false
                  },
                  {
                    "label": "100B—500B",
                    "checked": false
                  },
                  {
                    "label": "500B—1T",
                    "checked": false
                  },
                  {
                    "label": ">1T",
                    "checked": false
                  }
                ]
              }
            ]
          },
          {
            "id": "m-sec-3",
            "number": 3,
            "title": "Methods of distribution and licenses",
            "fields": [
              {
                "id": "dist_channels",
                "label": "Distribution channels (AIO/NCAs)",
                "description": "Distribution methods, links and access level.",
                "value": "Open-source GitHub repository (weights-level / full source access: https://github.com/KHADEEJAH123/nigehbaan), FastAPI REST API (https://nigehbaan-api-ocat.onrender.com), and interactive React portal (https://khadeejah123.github.io/nigehbaan/).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "dist_dp",
                "label": "Distribution channels for downstream providers",
                "description": "How downstream providers integrate/access the model.",
                "value": "Python package installation (`pip install -e backend`), REST JSON API endpoints (`/api/overview`, `/api/live/sindh`), and static TypeScript evaluation snapshot.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "license_link",
                "label": "Model licence link",
                "description": "Link to model license(s).",
                "value": "MIT License: https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "license_type",
                "label": "Licence type / category",
                "description": "Category for downstream providers.",
                "value": "Free and open-source software (MIT License) — open access, modification, and redistribution with attribution.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "additional_assets",
                "label": "Additional assets",
                "description": "Training data, processing, inference & evaluation code.",
                "value": "Synthetic benchmark generator (sindh_catalog.py), training/inference code (lstm_forecaster.py), replay & CI gate runner (run_replay.py), red-team suite (red_team.py), and 9+2 governance toolkit documents — all MIT licensed.",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "m-sec-4",
            "number": 4,
            "title": "Use",
            "fields": [
              {
                "id": "aup",
                "label": "Acceptable Use Policy",
                "description": "Link or attachment to applicable policy.",
                "value": "governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001): mandatory human-in-the-loop officer sign-off before any public flood warning.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "intended_uses",
                "label": "Intended uses (and restrictions)",
                "description": "Intended vs restricted/prohibited uses.",
                "value": "Intended: 1–5 day riverine & hill-torrent flood decision support for PDMA Sindh / DDMA officers (2022 3-day NSE=0.971). Prohibited: autonomous public alert broadcast, individual profiling/surveillance, uncalibrated Karachi urban drainage dispatch, or replacing official PMD/FFD verification.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "ai_system_type",
                "label": "Type and nature of AI systems for integration",
                "description": "Systems where model may/may not be integrated.",
                "value": "Suitable for Human-AI collaboration & emergency decision-support dashboards (HITL). Must NOT be integrated into fully autonomous alerting systems or punitive/scoring systems.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "integration_means",
                "label": "Technical means for model integration",
                "description": "Instructions/infrastructure required.",
                "value": "FastAPI REST JSON service or direct Python import `NigehbaanLSTMForecaster.fit()` / `predict_season()`; requires zero GPU.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "req_hardware",
                "label": "Required hardware",
                "description": "Minimum hardware specifications.",
                "value": "Standard CPU (≥1 vCPU, 512 MB RAM — runs smoothly on free Render instance or laptop); GPU N/A.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "req_software",
                "label": "Required software",
                "description": "Software versions required.",
                "value": "Python >= 3.10 (3.12 verified), numpy>=1.26, pandas>=2.2, scipy>=1.12, fastapi>=0.111, uvicorn>=0.29.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "m-sec-5",
            "number": 5,
            "title": "Training process",
            "fields": [
              {
                "id": "train_specs",
                "label": "Design specifications of the training process",
                "description": "Steps, optimiser, loss, epochs, key choices. [Recommended 400 words]",
                "value": "Weights initialised with Xavier/normal scaling and positive forget-gate bias (+1.0) to preserve multi-day soil saturation memory. Trained end-to-end with Adam (lr=0.015, 28 epochs) via Backpropagation Through Time (BPTT) on 7,632 sliding windows (2018–2020) using peak-weighted Mean Squared Error (1.65× weight above 0.85× bankfull) to prioritise extreme flood peaks. Held-out 2021 season (2,544 windows) computes split-conformal 90% prediction interval half-widths stratified by High-Gauge vs Sparse/Ungauged union councils.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "decision_rationale",
                "label": "Decision rationale",
                "description": "Why key training design choices were made. [Recommended 200 words]",
                "value": "Compact H=24 LSTM avoids overfitting on 24-UC regional hydro-met series while capturing catchment lag and antecedent soil saturation. Peak-weighted loss counteracts class imbalance toward dry days. Positive forget-gate bias improves memory across prolonged Indus floods. Stratified conformal calibration explicitly addresses higher epistemic uncertainty in sparse rural gauges (Risk R1 & R3) without relying on opaque black-box ensembles.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "m-sec-6",
            "number": 6,
            "title": "Information on the data used for training, testing, and validation",
            "fields": [
              {
                "id": "data_modality",
                "label": "Data type/modality",
                "description": "Modalities used.",
                "value": "Tabular hydro-meteorological time-series & aggregate union-council attributes (see Dataset Form NGB-FORM-DS-001).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_provenance",
                "label": "Data provenance",
                "description": "Sources used.",
                "value": "Publicly available hydro-met conventions (ERA5-Land, GPM IMERG, GloFAS v4) + physics-informed deterministic synthetic replay (seed=42).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_selection",
                "label": "How data was obtained and selected",
                "description": "Acquisition & temporal split.",
                "value": "Strict temporal split across 24 Sindh union councils: 2018–2020 (train), 2021 (calibration), 2022 mega-flood & 2025 monsoon (out-of-sample test).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_count",
                "label": "Number of data points",
                "description": "Splits to 1–2 significant figures.",
                "value": "Train: 7.6×10³ windows; Calibration: 2.5×10³ windows; Test: 5.1×10³ windows (unit: 10-day × 7-feature UC windows).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_scope",
                "label": "Scope and main characteristics",
                "description": "Domain, geography, language.",
                "value": "Sindh riverine & hill-torrent flood forecasting (24 UCs, 6 districts, Dadu pilot, 2.10M residents).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_curation",
                "label": "Data curation methodologies",
                "description": "Cleaning, normalisation, filtering.",
                "value": "Train-only z-score scaling, bankfull threshold normalisation, physical bounds firewall (0–500 mm rain, 0–45,000 m³/s flow).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_unsuitability",
                "label": "Measures to detect unsuitability of data sources",
                "description": "Filtering invalid/unlawful data.",
                "value": "Numeric-only telemetry prevents illegal/CSAM/NCII media exposure; validate_sensor_telemetry() & validate_no_pii() block poisoned or PII payloads.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_bias",
                "label": "Measures to detect identifiable biases",
                "description": "Bias measurement & mitigation.",
                "value": "Disaggregated evaluation across Q1–Q5 wealth quintiles and High-Gauge vs Sparse/Ungauged UCs; recall-oriented 0.87τ thresholds prevent under-warning in poor rural UCs.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "m-sec-7",
            "number": 7,
            "title": "Computational resources (during training)",
            "fields": [
              {
                "id": "train_time_range",
                "label": "Training time (range)",
                "description": "Duration category.",
                "value": "Less than 1 month (actual: ~3–8 seconds on standard laptop CPU).",
                "audience": {
                  "aio": false,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "train_time_exact",
                "label": "Training time (wall clock & hardware days)",
                "description": "Exact training period.",
                "value": "~6×10⁻⁵ wall-clock days (~5 seconds) and ~6×10⁻⁵ single-CPU days (0 GPU days).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": false
                }
              },
              {
                "id": "train_flops",
                "label": "Amount of computation used for training",
                "description": "Estimated FLOPs.",
                "value": "~4.5×10⁸ floating point operations (~10⁸ order of magnitude) across 28 epochs × 7,632 10-step BPTT windows.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "compute_method",
                "label": "Measurement methodology",
                "description": "How FLOPs were estimated.",
                "value": "Analytical multiply-accumulate count: ~2×(4×31×24 + 31×5)×10×2 (fwd+bwd) per window × 7,632 windows × 28 epochs.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "m-sec-8",
            "number": 8,
            "title": "Energy consumption (during training and inference)",
            "fields": [
              {
                "id": "train_energy",
                "label": "Amount of energy used for training",
                "description": "Estimated MWh (2 sig figs).",
                "value": "~9.0×10⁻⁸ MWh (estimated on 65W TDP CPU for ~5 seconds; negligible carbon footprint vs large foundation models).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "energy_method",
                "label": "Measurement methodology (training)",
                "description": "How training energy was estimated.",
                "value": "Estimated as TDP (0.065 kW) × runtime (0.0014 h) ≈ 9.0×10⁻⁸ MWh; hardware wall-power telemetry not metered directly.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "inf_flops",
                "label": "Benchmarked computation for inference",
                "description": "Estimated FLOPs per inference task.",
                "value": "~1.3×10⁵ floating point operations per 10-day UC forecast window (~3.1×10⁶ FLOPs for full 24-UC Sindh sweep).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "inf_method",
                "label": "Measurement methodology (inference)",
                "description": "Benchmark task & hardware.",
                "value": "Analytical forward-pass count over 10 LSTM timesteps (H=24, F=7) + linear readout (ℝ⁵) on 1 standard CPU core.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          }
        ]
      },
      {
        "model_key": "sar_unet",
        "model_title": "Sentinel-1 SAR U-Net Flood Mapper (v1.0.0)",
        "badge": "Satellite Mapping · Rural vs Urban IoU",
        "sections": [
          {
            "id": "s-sec-1",
            "number": 1,
            "title": "General information",
            "fields": [
              {
                "id": "provider",
                "label": "Legal name for the model provider",
                "description": "Organisation/team providing the model.",
                "value": "Nigehbaan Team — Khadeejah Ashraf & Sahifa Hashmi, FAST-NUCES Karachi Campus.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "model_name",
                "label": "Model name",
                "description": "Unique identifier.",
                "value": "nigehbaan-sar-unet-v1.0.0 (backend/nigehbaan/models/sar_unet.py).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "authenticity",
                "label": "Model authenticity",
                "description": "Provenance evidence.",
                "value": "Reproducible deterministic implementation (seed=42) in github.com/KHADEEJAH123/nigehbaan.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "release_date",
                "label": "Release date",
                "description": "Date first released.",
                "value": "2026-10-11",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "eu_release_date",
                "label": "Union market release date",
                "description": "EU market release date.",
                "value": "N/A — academic & public-sector prototype for Sindh, Pakistan.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "dependencies",
                "label": "Model dependencies",
                "description": "Base models.",
                "value": "Inspired by Sen1Floods11 dual-pol SAR segmentation conventions; trained from scratch in NumPy/SciPy.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "s-sec-2",
            "number": 2,
            "title": "Model properties",
            "fields": [
              {
                "id": "architecture",
                "label": "Model architecture",
                "description": "Architecture summary.",
                "value": "Lightweight multi-scale encoder–decoder U-Net-inspired feature pyramid over dual-pol VV/VH SAR backscatter with logistic pixel classifier.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "design_specs",
                "label": "Design specifications of the model",
                "description": "Key design choices.",
                "value": "Extracts 6 multi-scale channels (fine VV, fine VH, VV−VH ratio, 3×3 mid context, 7×7 coarse context, 5×5 local speckle texture std) to segment floodwater beneath monsoon cloud cover. Explicitly tags dense urban tiles with Double-Bounce Uncertainty Flag (Risk R9).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "input_modalities",
                "label": "Input modalities & max size",
                "description": "Input modality and dimensions.",
                "value": "Dual-polarisation Sentinel-1 SAR tiles (Images: 32×32×2 float64 VV/VH dB backscatter arrays per UC).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "Images",
                    "checked": true
                  },
                  {
                    "label": "Other: Dual-pol SAR rasters",
                    "checked": true
                  }
                ]
              },
              {
                "id": "output_modalities",
                "label": "Output modalities & max size",
                "description": "Output modality and dimensions.",
                "value": "Binary flood-extent segmentation mask (32×32), inundation %, disaggregated Rural/Urban IoU, F1, Recall, and Double-Bounce Flag.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "Images",
                    "checked": true
                  },
                  {
                    "label": "Other: Metrics & uncertainty flag",
                    "checked": true
                  }
                ]
              },
              {
                "id": "total_size",
                "label": "Total model size",
                "description": "Exact trainable parameters.",
                "value": "7 parameters (6 multi-scale channel weights + 1 scalar bias; lightweight CPU-ready prototype).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": false
                }
              },
              {
                "id": "param_range",
                "label": "Parameter count range",
                "description": "Parameter bracket.",
                "value": "1—500M (0.000007M parameters).",
                "audience": {
                  "aio": false,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "1—500M",
                    "checked": true
                  }
                ]
              }
            ]
          },
          {
            "id": "s-sec-3",
            "number": 3,
            "title": "Methods of distribution and licenses",
            "fields": [
              {
                "id": "dist_channels",
                "label": "Distribution channels (AIO/NCAs)",
                "description": "Distribution methods.",
                "value": "Open-source GitHub repo, FastAPI backend, React HITL portal.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "dist_dp",
                "label": "Distribution channels for downstream providers",
                "description": "Access for integrators.",
                "value": "Python module `Sentinel1UNetMapper` (MIT License).",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "license_link",
                "label": "Model licence link",
                "description": "License URL.",
                "value": "https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "license_type",
                "label": "Licence type / category",
                "description": "Category.",
                "value": "Free & open-source (MIT License).",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "additional_assets",
                "label": "Additional assets",
                "description": "Code & evaluation assets.",
                "value": "sar_unet.py, run_replay.py, generate_figures.py (fig3 Rural vs Urban IoU).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "s-sec-4",
            "number": 4,
            "title": "Use",
            "fields": [
              {
                "id": "aup",
                "label": "Acceptable Use Policy",
                "description": "Link to AUP.",
                "value": "governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "intended_uses",
                "label": "Intended uses (and restrictions)",
                "description": "Allowed vs prohibited.",
                "value": "Intended: cloud-penetrating flood-extent estimation feeding the Hazard component of relief allocation. Disaggregated 2022 IoU: Rural 0.960 vs Urban 0.822. Prohibited: unverified urban damage insurance/eviction claims without ground truth.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "ai_system_type",
                "label": "Type and nature of AI systems for integration",
                "description": "Integration scope.",
                "value": "Human-in-the-loop disaster situational-awareness dashboards only.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "integration_means",
                "label": "Technical means for model integration",
                "description": "Integration method.",
                "value": "Python `Sentinel1UNetMapper.fit()` & `evaluate_season()` returning JSON tile metrics.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "req_hardware",
                "label": "Required hardware",
                "description": "Hardware.",
                "value": "Standard CPU (≥512 MB RAM); GPU N/A.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "req_software",
                "label": "Required software",
                "description": "Software.",
                "value": "Python >= 3.10, numpy>=1.26, scipy>=1.12.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "s-sec-5",
            "number": 5,
            "title": "Training process",
            "fields": [
              {
                "id": "train_specs",
                "label": "Design specifications of the training process",
                "description": "Optimisation details.",
                "value": "Trained on 24 dual-pol tiles (24,576 pixels) via gradient descent on binary cross-entropy over standardised 6-channel multi-scale SAR features.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "decision_rationale",
                "label": "Decision rationale",
                "description": "Key choice rationale.",
                "value": "Multi-scale 3×3 / 7×7 skip contexts suppress radar speckle on flat rural floodplains while exposing lower Urban IoU transparently instead of hiding double-bounce errors inside an overall score.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "s-sec-6",
            "number": 6,
            "title": "Information on the data used for training, testing, and validation",
            "fields": [
              {
                "id": "data_modality",
                "label": "Data type/modality",
                "description": "Modalities.",
                "value": "Dual-pol VV/VH SAR backscatter raster tiles.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_provenance",
                "label": "Data provenance",
                "description": "Sources.",
                "value": "Physics-informed synthetic Sentinel-1 tiles calibrated on Sen1Floods11 & UNOSAT 2022 conventions.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_selection",
                "label": "How data was obtained and selected",
                "description": "Selection method.",
                "value": "24 UC tiles stratified across Rural agricultural floodplains (15) and Urban built-up tiles (9).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_count",
                "label": "Number of data points",
                "description": "Pixel count.",
                "value": "Train: 2.5×10⁴ pixels (24 tiles); Test: 4.9×10⁴ pixels across 2022 & 2025.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_scope",
                "label": "Scope and main characteristics",
                "description": "Geography & scope.",
                "value": "Sindh rural plains & dense urban towns (6 districts, Dadu pilot).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_curation",
                "label": "Data curation methodologies",
                "description": "Preprocessing.",
                "value": "Multi-scale uniform filtering & z-score channel normalisation.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_unsuitability",
                "label": "Measures to detect unsuitability of data sources",
                "description": "Safety checks.",
                "value": "Numeric radar dB arrays only; zero personal or optical face imagery.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_bias",
                "label": "Measures to detect identifiable biases",
                "description": "Bias checks.",
                "value": "Explicit Rural vs Urban IoU gap reporting + automatic Urban Double-Bounce Uncertainty Flag.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "s-sec-7",
            "number": 7,
            "title": "Computational resources (during training)",
            "fields": [
              {
                "id": "train_time_range",
                "label": "Training time (range)",
                "description": "Range.",
                "value": "Less than 1 month (~1 second on CPU).",
                "audience": {
                  "aio": false,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "train_time_exact",
                "label": "Training time (exact)",
                "description": "Wall clock.",
                "value": "~1.2×10⁻⁵ single-CPU days (0 GPU days).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": false
                }
              },
              {
                "id": "train_flops",
                "label": "Amount of computation used for training",
                "description": "FLOPs.",
                "value": "~2.0×10⁷ floating point operations.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "compute_method",
                "label": "Measurement methodology",
                "description": "Method.",
                "value": "Analytical matrix-multiply & SciPy uniform_filter convolution count.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "s-sec-8",
            "number": 8,
            "title": "Energy consumption (during training and inference)",
            "fields": [
              {
                "id": "train_energy",
                "label": "Amount of energy used for training",
                "description": "MWh.",
                "value": "~1.8×10⁻⁸ MWh (estimated on 65W CPU).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "energy_method",
                "label": "Measurement methodology (training)",
                "description": "Method.",
                "value": "Estimated TDP × runtime; negligible footprint.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "inf_flops",
                "label": "Benchmarked computation for inference",
                "description": "FLOPs.",
                "value": "~1.0×10⁵ FLOPs per 32×32 UC tile.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "inf_method",
                "label": "Measurement methodology (inference)",
                "description": "Method.",
                "value": "6-channel filter + dot product over 1,024 pixels on CPU.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          }
        ]
      },
      {
        "model_key": "relief_lp",
        "model_title": "Equitable Relief Prioritisation & HiGHS LP Optimiser (v1.0.0)",
        "badge": "Decision Optimiser · Fairness Floors",
        "sections": [
          {
            "id": "r-sec-1",
            "number": 1,
            "title": "General information",
            "fields": [
              {
                "id": "provider",
                "label": "Legal name for the model provider",
                "description": "Team/entity.",
                "value": "Nigehbaan Team — Khadeejah Ashraf & Sahifa Hashmi, FAST-NUCES Karachi Campus.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "model_name",
                "label": "Model name",
                "description": "Unique identifier.",
                "value": "nigehbaan-fair-relief-lp-v1.0.0 (backend/nigehbaan/models/relief_optimizer.py).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "authenticity",
                "label": "Model authenticity",
                "description": "Provenance.",
                "value": "Open-source deterministic HiGHS LP formulation in github.com/KHADEEJAH123/nigehbaan.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "release_date",
                "label": "Release date",
                "description": "Date first released.",
                "value": "2026-10-11",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "eu_release_date",
                "label": "Union market release date",
                "description": "EU release date.",
                "value": "N/A — academic & public-sector prototype for Sindh, Pakistan.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "dependencies",
                "label": "Model dependencies",
                "description": "Solver dependencies.",
                "value": "SciPy `linprog(method='highs')` open-source Simplex/Interior-Point LP solver.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "r-sec-2",
            "number": 2,
            "title": "Model properties",
            "fields": [
              {
                "id": "architecture",
                "label": "Model architecture",
                "description": "Summary.",
                "value": "Interpretable weighted additive priority scorer S_i = w_H H_i + w_E E_i + w_V V_i coupled to a constrained Linear Program (HiGHS).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "design_specs",
                "label": "Design specifications of the model",
                "description": "Constraints & rationale.",
                "value": "Default weights w_H=0.40, w_E=0.25, w_V=0.35 (stress-tested via interactive sensitivity sliders). Hard constraints enforce total pack budget B, per-UC demand caps, γ_dist=0.22 minimum district coverage floor, and γ_eq=0.50–0.52 minimum Q1–Q2 poorest-UC budget share (Risk R2).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "input_modalities",
                "label": "Input modalities & max size",
                "description": "Input table.",
                "value": "Tabular UC hazard, exposure, vulnerability, demand, district, and wealth quintile vector (24 UCs × 8 numeric fields).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "Tabular",
                    "checked": true
                  }
                ]
              },
              {
                "id": "output_modalities",
                "label": "Output modalities & max size",
                "description": "Output allocations.",
                "value": "Optimal pack allocation x_i per UC (24 integers), baseline vs fair equity KPIs, and plain-language priority driver notes.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "Tabular",
                    "checked": true
                  },
                  {
                    "label": "Text",
                    "checked": true
                  }
                ]
              },
              {
                "id": "total_size",
                "label": "Total model size",
                "description": "Parameters.",
                "value": "3 transparent policy weights + 2 fairness floor parameters (24 LP decision variables).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": false
                }
              },
              {
                "id": "param_range",
                "label": "Parameter count range",
                "description": "Bracket.",
                "value": "1—500M (convex deterministic LP — zero black-box neural weights).",
                "audience": {
                  "aio": false,
                  "ncas": true,
                  "dps": true
                },
                "checkbox_options": [
                  {
                    "label": "1—500M",
                    "checked": true
                  }
                ]
              }
            ]
          },
          {
            "id": "r-sec-3",
            "number": 3,
            "title": "Methods of distribution and licenses",
            "fields": [
              {
                "id": "dist_channels",
                "label": "Distribution channels (AIO/NCAs)",
                "description": "Channels.",
                "value": "GitHub repository, FastAPI `/api/overview` & `/api/live/sindh`, interactive React Relief & Approval tab.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "dist_dp",
                "label": "Distribution channels for downstream providers",
                "description": "Integrator access.",
                "value": "MIT-licensed Python function `optimize_relief_allocation()`.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "license_link",
                "label": "Model licence link",
                "description": "URL.",
                "value": "https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "license_type",
                "label": "Licence type / category",
                "description": "Category.",
                "value": "Free & open-source (MIT License).",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "additional_assets",
                "label": "Additional assets",
                "description": "Code & sensitivity tests.",
                "value": "relief_optimizer.py, test_relief_optimizer.py, fig4_relief_equity.pdf.",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "r-sec-4",
            "number": 4,
            "title": "Use",
            "fields": [
              {
                "id": "aup",
                "label": "Acceptable Use Policy",
                "description": "Link.",
                "value": "governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "intended_uses",
                "label": "Intended uses (and restrictions)",
                "description": "Allowed vs prohibited.",
                "value": "Intended: equitable humanitarian relief pre-positioning support (2022 Q1–Q2 share lifted 7.2% -> 66.9%). Prohibited: autonomous dispatch without signed officer approval and >=20-char written rationale.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "ai_system_type",
                "label": "Type and nature of AI systems for integration",
                "description": "Integration.",
                "value": "Human-AI collaborative humanitarian logistics & PDMA review portals.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "integration_means",
                "label": "Technical means for model integration",
                "description": "Means.",
                "value": "Python/SciPy HiGHS call or browser-side mirror in liveClient.ts.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "req_hardware",
                "label": "Required hardware",
                "description": "Hardware.",
                "value": "Standard CPU (solves in < 5 ms).",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              },
              {
                "id": "req_software",
                "label": "Required software",
                "description": "Software.",
                "value": "Python >= 3.10, scipy>=1.12, pandas>=2.2.",
                "audience": {
                  "aio": false,
                  "ncas": false,
                  "dps": true
                }
              }
            ]
          },
          {
            "id": "r-sec-5",
            "number": 5,
            "title": "Training process",
            "fields": [
              {
                "id": "train_specs",
                "label": "Design specifications of the training process",
                "description": "Optimisation details.",
                "value": "No gradient training required; deterministic convex Linear Program solved globally to optimality via HiGHS Simplex with stakeholder-configurable weights and hard equity constraints.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "decision_rationale",
                "label": "Decision rationale",
                "description": "Why not a black box?",
                "value": "Because life-saving aid allocation demands auditability, contestability, and guaranteed equity floors rather than opaque neural rankings susceptible to urban-population bias.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "r-sec-6",
            "number": 6,
            "title": "Information on the data used for training, testing, and validation",
            "fields": [
              {
                "id": "data_modality",
                "label": "Data type/modality",
                "description": "Modalities.",
                "value": "Aggregate UC hazard, exposure, vulnerability, demand, and wealth quintile tables.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_provenance",
                "label": "Data provenance",
                "description": "Sources.",
                "value": "Outputs of LSTM forecaster + SAR U-Net + PBS/PDNA-calibrated Cutter vulnerability table.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_selection",
                "label": "How data was obtained and selected",
                "description": "Selection.",
                "value": "All 24 Sindh benchmark union councils (2.10M residents).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_count",
                "label": "Number of data points",
                "description": "Count.",
                "value": "24 union councils per dispatch solve (zero individual/household rows).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_scope",
                "label": "Scope and main characteristics",
                "description": "Scope.",
                "value": "Dadu pilot (8 UCs) + 5 comparative Sindh districts (16 UCs).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_curation",
                "label": "Data curation methodologies",
                "description": "Curation.",
                "value": "Min-max / clipped [0, 1] normalisation of Hazard, Exposure (log-pop), and Vulnerability indices.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": true
                }
              },
              {
                "id": "data_unsuitability",
                "label": "Measures to detect unsuitability of data sources",
                "description": "Safety.",
                "value": "Demand caps, finite-value assertions, and strict zero-PII UC aggregation.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "data_bias",
                "label": "Measures to detect identifiable biases",
                "description": "Bias controls.",
                "value": "Compares unconstrained baseline vs fairness-constrained LP and runs stakeholder weight-sensitivity rank-inversion audit.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "r-sec-7",
            "number": 7,
            "title": "Computational resources (during training)",
            "fields": [
              {
                "id": "train_time_range",
                "label": "Training time (range)",
                "description": "Range.",
                "value": "Less than 1 month (convex LP — no training phase; solve < 0.01 s).",
                "audience": {
                  "aio": false,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "train_time_exact",
                "label": "Training time (exact)",
                "description": "Wall clock.",
                "value": "0 training days (online LP solve ~5 ms).",
                "audience": {
                  "aio": true,
                  "ncas": false,
                  "dps": false
                }
              },
              {
                "id": "train_flops",
                "label": "Amount of computation used for training",
                "description": "FLOPs.",
                "value": "N/A (no training); ~10⁴ FLOPs per LP solve.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "compute_method",
                "label": "Measurement methodology",
                "description": "Method.",
                "value": "Analytical simplex iteration estimate for 24 variables & 8 constraints.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          },
          {
            "id": "r-sec-8",
            "number": 8,
            "title": "Energy consumption (during training and inference)",
            "fields": [
              {
                "id": "train_energy",
                "label": "Amount of energy used for training",
                "description": "MWh.",
                "value": "0 MWh (no training phase).",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "energy_method",
                "label": "Measurement methodology (training)",
                "description": "Method.",
                "value": "Deterministic convex solver requires zero offline training.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "inf_flops",
                "label": "Benchmarked computation for inference",
                "description": "FLOPs.",
                "value": "~1.0×10⁴ FLOPs per 24-UC optimisation solve.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              },
              {
                "id": "inf_method",
                "label": "Measurement methodology (inference)",
                "description": "Method.",
                "value": "Single HiGHS LP execution on 1 CPU core.",
                "audience": {
                  "aio": true,
                  "ncas": true,
                  "dps": false
                }
              }
            ]
          }
        ]
      }
    ]
  }
};
