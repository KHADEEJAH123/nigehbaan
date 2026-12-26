# Model Documentation Form (NGB-FORM-MOD-001)

> EU General-Purpose AI Code of Practice — Measure 1.1 (Transparency Chapter). Completed for all three analytical models powering Nigehbaan.

> **Confidentiality Notice (Article 78 AI Act):** Any elements of information from the Model Documentation Form shared with the AIO and NCAs shall be treated in accordance with the confidentiality obligations and trade secret protections set out in Article 78 AI Act.

**Last Updated:** 2026-12-26 | **Document Version:** 1.0

---
# Nigehbaan-LSTM Flood Forecaster (v1.0.0)
*Forecasting Model · Eq. (1)–(2)*

## 1. General information
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Legal name for the model provider** | Nigehbaan Team — Khadeejah Ashraf (25K-7606) & Sahifa Hashmi (25K-7610), FAST-NUCES Karachi Campus. | ☒ | ☒ | ☒ |
| **Model name** | nigehbaan-lstm-forecaster-v1.0.0 (collection: Nigehbaan Flood Early-Warning Suite v1.0.0). | ☒ | ☒ | ☒ |
| **Model authenticity** | Source & weights trained deterministically (seed=42) via backend/nigehbaan/models/lstm_forecaster.py; served at https://nigehbaan-api-ocat.onrender.com/api/overview and /api/live/sindh. | ☒ | ☒ | ☐ |
| **Release date** | 2026-10-11 (updated 2026-12-26 with live telemetry pipeline). | ☒ | ☒ | ☒ |
| **Union market release date** | N/A — academic & public-sector prototype developed for Sindh, Pakistan (not placed on the EU commercial market). | ☒ | ☒ | ☒ |
| **Model dependencies** | N/A — trained from scratch using NumPy BPTT with Adam optimiser (no foundation/GPAI base model dependency). | ☒ | ☒ | ☒ |

## 2. Model properties
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Model architecture** | Single-layer recurrent LSTM encoder (H=24 hidden units, positive forget-gate bias) with direct residual skip linear readout to 5 forecast horizons. | ☒ | ☒ | ☒ |
| **Design specifications of the model** | Processes a 10-day sliding window X_{t-9:t} ∈ ℝ^{10×7} covering local/upstream rainfall, soil moisture, inflow/discharge ratios, catchment lag, and sparse-gauge indicator. Equation (1) updates long-term hydrological memory c_t with forget/input gates; Equation (2) concatenates [h_t; x_t] to predict normalised discharge ratios ŷ_t ∈ ℝ^5 for 1–5 days ahead. Gauge-stratified split-conformal calibration (α=0.10) adds 90% prediction bands, and recall-oriented operating thresholds (0.87τ vs 0.95τ) suppress missed warnings in sparse-gauge Q1–Q2 union councils. | ☒ | ☒ | ☐ |
| **Input modalities & max size** | Tabular hydro-meteorological time-series matrix (max size: 10 days × 7 float64 features per UC inference window). | ☒ | ☒ | ☒ |
| **Output modalities & max size** | Structured numeric vector (max size: 5 discharge point predictions + 5 lower/upper 90% conformal bounds + 7 SHAP-equivalent driver scores per window). | ☒ | ☒ | ☒ |
| **Total model size** | 3.2×10³ parameters (exact: 3,232 trainable floats — W_lstm 31×96=2,976, b_lstm=96, W_out 31×5=155, b_out=5). | ☒ | ☐ | ☐ |
| **Parameter count range** | 1—500M (lightweight CPU-deployable model: 0.003M parameters). | ☐ | ☒ | ☒ |

## 3. Methods of distribution and licenses
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Distribution channels (AIO/NCAs)** | Open-source GitHub repository (weights-level / full source access: https://github.com/KHADEEJAH123/nigehbaan), FastAPI REST API (https://nigehbaan-api-ocat.onrender.com), and interactive React portal (https://khadeejah123.github.io/nigehbaan/). | ☒ | ☒ | ☐ |
| **Distribution channels for downstream providers** | Python package installation (`pip install -e backend`), REST JSON API endpoints (`/api/overview`, `/api/live/sindh`), and static TypeScript evaluation snapshot. | ☐ | ☐ | ☒ |
| **Model licence link** | MIT License: https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE | ☒ | ☒ | ☐ |
| **Licence type / category** | Free and open-source software (MIT License) — open access, modification, and redistribution with attribution. | ☐ | ☐ | ☒ |
| **Additional assets** | Synthetic benchmark generator (sindh_catalog.py), training/inference code (lstm_forecaster.py), replay & CI gate runner (run_replay.py), red-team suite (red_team.py), and 9+2 governance toolkit documents — all MIT licensed. | ☒ | ☐ | ☒ |

## 4. Use
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Acceptable Use Policy** | governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001): mandatory human-in-the-loop officer sign-off before any public flood warning. | ☒ | ☒ | ☒ |
| **Intended uses (and restrictions)** | Intended: 1–5 day riverine & hill-torrent flood decision support for PDMA Sindh / DDMA officers (2022 3-day NSE=0.971). Prohibited: autonomous public alert broadcast, individual profiling/surveillance, uncalibrated Karachi urban drainage dispatch, or replacing official PMD/FFD verification. | ☒ | ☒ | ☒ |
| **Type and nature of AI systems for integration** | Suitable for Human-AI collaboration & emergency decision-support dashboards (HITL). Must NOT be integrated into fully autonomous alerting systems or punitive/scoring systems. | ☒ | ☒ | ☒ |
| **Technical means for model integration** | FastAPI REST JSON service or direct Python import `NigehbaanLSTMForecaster.fit()` / `predict_season()`; requires zero GPU. | ☐ | ☐ | ☒ |
| **Required hardware** | Standard CPU (≥1 vCPU, 512 MB RAM — runs smoothly on free Render instance or laptop); GPU N/A. | ☐ | ☐ | ☒ |
| **Required software** | Python >= 3.10 (3.12 verified), numpy>=1.26, pandas>=2.2, scipy>=1.12, fastapi>=0.111, uvicorn>=0.29. | ☐ | ☐ | ☒ |

## 5. Training process
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Design specifications of the training process** | Weights initialised with Xavier/normal scaling and positive forget-gate bias (+1.0) to preserve multi-day soil saturation memory. Trained end-to-end with Adam (lr=0.015, 28 epochs) via Backpropagation Through Time (BPTT) on 7,632 sliding windows (2018–2020) using peak-weighted Mean Squared Error (1.65× weight above 0.85× bankfull) to prioritise extreme flood peaks. Held-out 2021 season (2,544 windows) computes split-conformal 90% prediction interval half-widths stratified by High-Gauge vs Sparse/Ungauged union councils. | ☒ | ☒ | ☐ |
| **Decision rationale** | Compact H=24 LSTM avoids overfitting on 24-UC regional hydro-met series while capturing catchment lag and antecedent soil saturation. Peak-weighted loss counteracts class imbalance toward dry days. Positive forget-gate bias improves memory across prolonged Indus floods. Stratified conformal calibration explicitly addresses higher epistemic uncertainty in sparse rural gauges (Risk R1 & R3) without relying on opaque black-box ensembles. | ☒ | ☒ | ☐ |

## 6. Information on the data used for training, testing, and validation
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Data type/modality** | Tabular hydro-meteorological time-series & aggregate union-council attributes (see Dataset Form NGB-FORM-DS-001). | ☒ | ☒ | ☒ |
| **Data provenance** | Publicly available hydro-met conventions (ERA5-Land, GPM IMERG, GloFAS v4) + physics-informed deterministic synthetic replay (seed=42). | ☒ | ☒ | ☒ |
| **How data was obtained and selected** | Strict temporal split across 24 Sindh union councils: 2018–2020 (train), 2021 (calibration), 2022 mega-flood & 2025 monsoon (out-of-sample test). | ☒ | ☒ | ☐ |
| **Number of data points** | Train: 7.6×10³ windows; Calibration: 2.5×10³ windows; Test: 5.1×10³ windows (unit: 10-day × 7-feature UC windows). | ☒ | ☒ | ☐ |
| **Scope and main characteristics** | Sindh riverine & hill-torrent flood forecasting (24 UCs, 6 districts, Dadu pilot, 2.10M residents). | ☒ | ☒ | ☐ |
| **Data curation methodologies** | Train-only z-score scaling, bankfull threshold normalisation, physical bounds firewall (0–500 mm rain, 0–45,000 m³/s flow). | ☒ | ☒ | ☒ |
| **Measures to detect unsuitability of data sources** | Numeric-only telemetry prevents illegal/CSAM/NCII media exposure; validate_sensor_telemetry() & validate_no_pii() block poisoned or PII payloads. | ☒ | ☒ | ☐ |
| **Measures to detect identifiable biases** | Disaggregated evaluation across Q1–Q5 wealth quintiles and High-Gauge vs Sparse/Ungauged UCs; recall-oriented 0.87τ thresholds prevent under-warning in poor rural UCs. | ☒ | ☒ | ☐ |

## 7. Computational resources (during training)
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Training time (range)** | Less than 1 month (actual: ~3–8 seconds on standard laptop CPU). | ☐ | ☒ | ☐ |
| **Training time (wall clock & hardware days)** | ~6×10⁻⁵ wall-clock days (~5 seconds) and ~6×10⁻⁵ single-CPU days (0 GPU days). | ☒ | ☐ | ☐ |
| **Amount of computation used for training** | ~4.5×10⁸ floating point operations (~10⁸ order of magnitude) across 28 epochs × 7,632 10-step BPTT windows. | ☒ | ☒ | ☐ |
| **Measurement methodology** | Analytical multiply-accumulate count: ~2×(4×31×24 + 31×5)×10×2 (fwd+bwd) per window × 7,632 windows × 28 epochs. | ☒ | ☒ | ☐ |

## 8. Energy consumption (during training and inference)
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Amount of energy used for training** | ~9.0×10⁻⁸ MWh (estimated on 65W TDP CPU for ~5 seconds; negligible carbon footprint vs large foundation models). | ☒ | ☒ | ☐ |
| **Measurement methodology (training)** | Estimated as TDP (0.065 kW) × runtime (0.0014 h) ≈ 9.0×10⁻⁸ MWh; hardware wall-power telemetry not metered directly. | ☒ | ☒ | ☐ |
| **Benchmarked computation for inference** | ~1.3×10⁵ floating point operations per 10-day UC forecast window (~3.1×10⁶ FLOPs for full 24-UC Sindh sweep). | ☒ | ☒ | ☐ |
| **Measurement methodology (inference)** | Analytical forward-pass count over 10 LSTM timesteps (H=24, F=7) + linear readout (ℝ⁵) on 1 standard CPU core. | ☒ | ☒ | ☐ |

---
# Sentinel-1 SAR U-Net Flood Mapper (v1.0.0)
*Satellite Mapping · Rural vs Urban IoU*

## 1. General information
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Legal name for the model provider** | Nigehbaan Team — Khadeejah Ashraf & Sahifa Hashmi, FAST-NUCES Karachi Campus. | ☒ | ☒ | ☒ |
| **Model name** | nigehbaan-sar-unet-v1.0.0 (backend/nigehbaan/models/sar_unet.py). | ☒ | ☒ | ☒ |
| **Model authenticity** | Reproducible deterministic implementation (seed=42) in github.com/KHADEEJAH123/nigehbaan. | ☒ | ☒ | ☐ |
| **Release date** | 2026-10-11 | ☒ | ☒ | ☒ |
| **Union market release date** | N/A — academic & public-sector prototype for Sindh, Pakistan. | ☒ | ☒ | ☒ |
| **Model dependencies** | Inspired by Sen1Floods11 dual-pol SAR segmentation conventions; trained from scratch in NumPy/SciPy. | ☒ | ☒ | ☒ |

## 2. Model properties
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Model architecture** | Lightweight multi-scale encoder–decoder U-Net-inspired feature pyramid over dual-pol VV/VH SAR backscatter with logistic pixel classifier. | ☒ | ☒ | ☒ |
| **Design specifications of the model** | Extracts 6 multi-scale channels (fine VV, fine VH, VV−VH ratio, 3×3 mid context, 7×7 coarse context, 5×5 local speckle texture std) to segment floodwater beneath monsoon cloud cover. Explicitly tags dense urban tiles with Double-Bounce Uncertainty Flag (Risk R9). | ☒ | ☒ | ☐ |
| **Input modalities & max size** | Dual-polarisation Sentinel-1 SAR tiles (Images: 32×32×2 float64 VV/VH dB backscatter arrays per UC). | ☒ | ☒ | ☒ |
| **Output modalities & max size** | Binary flood-extent segmentation mask (32×32), inundation %, disaggregated Rural/Urban IoU, F1, Recall, and Double-Bounce Flag. | ☒ | ☒ | ☒ |
| **Total model size** | 7 parameters (6 multi-scale channel weights + 1 scalar bias; lightweight CPU-ready prototype). | ☒ | ☐ | ☐ |
| **Parameter count range** | 1—500M (0.000007M parameters). | ☐ | ☒ | ☒ |

## 3. Methods of distribution and licenses
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Distribution channels (AIO/NCAs)** | Open-source GitHub repo, FastAPI backend, React HITL portal. | ☒ | ☒ | ☐ |
| **Distribution channels for downstream providers** | Python module `Sentinel1UNetMapper` (MIT License). | ☐ | ☐ | ☒ |
| **Model licence link** | https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE | ☒ | ☒ | ☐ |
| **Licence type / category** | Free & open-source (MIT License). | ☐ | ☐ | ☒ |
| **Additional assets** | sar_unet.py, run_replay.py, generate_figures.py (fig3 Rural vs Urban IoU). | ☒ | ☐ | ☒ |

## 4. Use
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Acceptable Use Policy** | governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001). | ☒ | ☒ | ☒ |
| **Intended uses (and restrictions)** | Intended: cloud-penetrating flood-extent estimation feeding the Hazard component of relief allocation. Disaggregated 2022 IoU: Rural 0.960 vs Urban 0.822. Prohibited: unverified urban damage insurance/eviction claims without ground truth. | ☒ | ☒ | ☒ |
| **Type and nature of AI systems for integration** | Human-in-the-loop disaster situational-awareness dashboards only. | ☒ | ☒ | ☒ |
| **Technical means for model integration** | Python `Sentinel1UNetMapper.fit()` & `evaluate_season()` returning JSON tile metrics. | ☐ | ☐ | ☒ |
| **Required hardware** | Standard CPU (≥512 MB RAM); GPU N/A. | ☐ | ☐ | ☒ |
| **Required software** | Python >= 3.10, numpy>=1.26, scipy>=1.12. | ☐ | ☐ | ☒ |

## 5. Training process
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Design specifications of the training process** | Trained on 24 dual-pol tiles (24,576 pixels) via gradient descent on binary cross-entropy over standardised 6-channel multi-scale SAR features. | ☒ | ☒ | ☐ |
| **Decision rationale** | Multi-scale 3×3 / 7×7 skip contexts suppress radar speckle on flat rural floodplains while exposing lower Urban IoU transparently instead of hiding double-bounce errors inside an overall score. | ☒ | ☒ | ☐ |

## 6. Information on the data used for training, testing, and validation
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Data type/modality** | Dual-pol VV/VH SAR backscatter raster tiles. | ☒ | ☒ | ☒ |
| **Data provenance** | Physics-informed synthetic Sentinel-1 tiles calibrated on Sen1Floods11 & UNOSAT 2022 conventions. | ☒ | ☒ | ☒ |
| **How data was obtained and selected** | 24 UC tiles stratified across Rural agricultural floodplains (15) and Urban built-up tiles (9). | ☒ | ☒ | ☐ |
| **Number of data points** | Train: 2.5×10⁴ pixels (24 tiles); Test: 4.9×10⁴ pixels across 2022 & 2025. | ☒ | ☒ | ☐ |
| **Scope and main characteristics** | Sindh rural plains & dense urban towns (6 districts, Dadu pilot). | ☒ | ☒ | ☐ |
| **Data curation methodologies** | Multi-scale uniform filtering & z-score channel normalisation. | ☒ | ☒ | ☒ |
| **Measures to detect unsuitability of data sources** | Numeric radar dB arrays only; zero personal or optical face imagery. | ☒ | ☒ | ☐ |
| **Measures to detect identifiable biases** | Explicit Rural vs Urban IoU gap reporting + automatic Urban Double-Bounce Uncertainty Flag. | ☒ | ☒ | ☐ |

## 7. Computational resources (during training)
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Training time (range)** | Less than 1 month (~1 second on CPU). | ☐ | ☒ | ☐ |
| **Training time (exact)** | ~1.2×10⁻⁵ single-CPU days (0 GPU days). | ☒ | ☐ | ☐ |
| **Amount of computation used for training** | ~2.0×10⁷ floating point operations. | ☒ | ☒ | ☐ |
| **Measurement methodology** | Analytical matrix-multiply & SciPy uniform_filter convolution count. | ☒ | ☒ | ☐ |

## 8. Energy consumption (during training and inference)
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Amount of energy used for training** | ~1.8×10⁻⁸ MWh (estimated on 65W CPU). | ☒ | ☒ | ☐ |
| **Measurement methodology (training)** | Estimated TDP × runtime; negligible footprint. | ☒ | ☒ | ☐ |
| **Benchmarked computation for inference** | ~1.0×10⁵ FLOPs per 32×32 UC tile. | ☒ | ☒ | ☐ |
| **Measurement methodology (inference)** | 6-channel filter + dot product over 1,024 pixels on CPU. | ☒ | ☒ | ☐ |

---
# Equitable Relief Prioritisation & HiGHS LP Optimiser (v1.0.0)
*Decision Optimiser · Fairness Floors*

## 1. General information
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Legal name for the model provider** | Nigehbaan Team — Khadeejah Ashraf & Sahifa Hashmi, FAST-NUCES Karachi Campus. | ☒ | ☒ | ☒ |
| **Model name** | nigehbaan-fair-relief-lp-v1.0.0 (backend/nigehbaan/models/relief_optimizer.py). | ☒ | ☒ | ☒ |
| **Model authenticity** | Open-source deterministic HiGHS LP formulation in github.com/KHADEEJAH123/nigehbaan. | ☒ | ☒ | ☐ |
| **Release date** | 2026-10-11 | ☒ | ☒ | ☒ |
| **Union market release date** | N/A — academic & public-sector prototype for Sindh, Pakistan. | ☒ | ☒ | ☒ |
| **Model dependencies** | SciPy `linprog(method='highs')` open-source Simplex/Interior-Point LP solver. | ☒ | ☒ | ☒ |

## 2. Model properties
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Model architecture** | Interpretable weighted additive priority scorer S_i = w_H H_i + w_E E_i + w_V V_i coupled to a constrained Linear Program (HiGHS). | ☒ | ☒ | ☒ |
| **Design specifications of the model** | Default weights w_H=0.40, w_E=0.25, w_V=0.35 (stress-tested via interactive sensitivity sliders). Hard constraints enforce total pack budget B, per-UC demand caps, γ_dist=0.22 minimum district coverage floor, and γ_eq=0.50–0.52 minimum Q1–Q2 poorest-UC budget share (Risk R2). | ☒ | ☒ | ☐ |
| **Input modalities & max size** | Tabular UC hazard, exposure, vulnerability, demand, district, and wealth quintile vector (24 UCs × 8 numeric fields). | ☒ | ☒ | ☒ |
| **Output modalities & max size** | Optimal pack allocation x_i per UC (24 integers), baseline vs fair equity KPIs, and plain-language priority driver notes. | ☒ | ☒ | ☒ |
| **Total model size** | 3 transparent policy weights + 2 fairness floor parameters (24 LP decision variables). | ☒ | ☐ | ☐ |
| **Parameter count range** | 1—500M (convex deterministic LP — zero black-box neural weights). | ☐ | ☒ | ☒ |

## 3. Methods of distribution and licenses
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Distribution channels (AIO/NCAs)** | GitHub repository, FastAPI `/api/overview` & `/api/live/sindh`, interactive React Relief & Approval tab. | ☒ | ☒ | ☐ |
| **Distribution channels for downstream providers** | MIT-licensed Python function `optimize_relief_allocation()`. | ☐ | ☐ | ☒ |
| **Model licence link** | https://github.com/KHADEEJAH123/nigehbaan/blob/main/LICENSE | ☒ | ☒ | ☐ |
| **Licence type / category** | Free & open-source (MIT License). | ☐ | ☐ | ☒ |
| **Additional assets** | relief_optimizer.py, test_relief_optimizer.py, fig4_relief_equity.pdf. | ☒ | ☐ | ☒ |

## 4. Use
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Acceptable Use Policy** | governance_toolkit/01_ai_governance_policy.md (NGB-GOV-001). | ☒ | ☒ | ☒ |
| **Intended uses (and restrictions)** | Intended: equitable humanitarian relief pre-positioning support (2022 Q1–Q2 share lifted 7.2% -> 66.9%). Prohibited: autonomous dispatch without signed officer approval and >=20-char written rationale. | ☒ | ☒ | ☒ |
| **Type and nature of AI systems for integration** | Human-AI collaborative humanitarian logistics & PDMA review portals. | ☒ | ☒ | ☒ |
| **Technical means for model integration** | Python/SciPy HiGHS call or browser-side mirror in liveClient.ts. | ☐ | ☐ | ☒ |
| **Required hardware** | Standard CPU (solves in < 5 ms). | ☐ | ☐ | ☒ |
| **Required software** | Python >= 3.10, scipy>=1.12, pandas>=2.2. | ☐ | ☐ | ☒ |

## 5. Training process
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Design specifications of the training process** | No gradient training required; deterministic convex Linear Program solved globally to optimality via HiGHS Simplex with stakeholder-configurable weights and hard equity constraints. | ☒ | ☒ | ☐ |
| **Decision rationale** | Because life-saving aid allocation demands auditability, contestability, and guaranteed equity floors rather than opaque neural rankings susceptible to urban-population bias. | ☒ | ☒ | ☐ |

## 6. Information on the data used for training, testing, and validation
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Data type/modality** | Aggregate UC hazard, exposure, vulnerability, demand, and wealth quintile tables. | ☒ | ☒ | ☒ |
| **Data provenance** | Outputs of LSTM forecaster + SAR U-Net + PBS/PDNA-calibrated Cutter vulnerability table. | ☒ | ☒ | ☒ |
| **How data was obtained and selected** | All 24 Sindh benchmark union councils (2.10M residents). | ☒ | ☒ | ☐ |
| **Number of data points** | 24 union councils per dispatch solve (zero individual/household rows). | ☒ | ☒ | ☐ |
| **Scope and main characteristics** | Dadu pilot (8 UCs) + 5 comparative Sindh districts (16 UCs). | ☒ | ☒ | ☐ |
| **Data curation methodologies** | Min-max / clipped [0, 1] normalisation of Hazard, Exposure (log-pop), and Vulnerability indices. | ☒ | ☒ | ☒ |
| **Measures to detect unsuitability of data sources** | Demand caps, finite-value assertions, and strict zero-PII UC aggregation. | ☒ | ☒ | ☐ |
| **Measures to detect identifiable biases** | Compares unconstrained baseline vs fairness-constrained LP and runs stakeholder weight-sensitivity rank-inversion audit. | ☒ | ☒ | ☐ |

## 7. Computational resources (during training)
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Training time (range)** | Less than 1 month (convex LP — no training phase; solve < 0.01 s). | ☐ | ☒ | ☐ |
| **Training time (exact)** | 0 training days (online LP solve ~5 ms). | ☒ | ☐ | ☐ |
| **Amount of computation used for training** | N/A (no training); ~10⁴ FLOPs per LP solve. | ☒ | ☒ | ☐ |
| **Measurement methodology** | Analytical simplex iteration estimate for 24 variables & 8 constraints. | ☒ | ☒ | ☐ |

## 8. Energy consumption (during training and inference)
| Field | Value | AIO | NCAs | DPs |
|---|---|:---:|:---:|:---:|
| **Amount of energy used for training** | 0 MWh (no training phase). | ☒ | ☒ | ☐ |
| **Measurement methodology (training)** | Deterministic convex solver requires zero offline training. | ☒ | ☒ | ☐ |
| **Benchmarked computation for inference** | ~1.0×10⁴ FLOPs per 24-UC optimisation solve. | ☒ | ☒ | ☐ |
| **Measurement methodology (inference)** | Single HiGHS LP execution on 1 CPU core. | ☒ | ☒ | ☐ |

