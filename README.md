# Nigehbaan: Live, Governed, and Traceable AI for Flood Early Warning & Equitable Relief in Sindh, Pakistan

[![CI — AI Governance & Fairness Gates](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/ci.yml/badge.svg)](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/ci.yml)
[![Deploy HITL Portal](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

- **Live Interactive HITL Web Portal (CD via GitHub Pages):** https://khadeejah123.github.io/nigehbaan/
- **IEEE Research Paper (6 Full Pages, Two-Column):** [paper/nigehbaan_ieee_paper.pdf](paper/nigehbaan_ieee_paper.pdf)
- **AI Governance Toolkit (11 Documents):** [governance_toolkit/](governance_toolkit/)

> **Decision-Support Research MVP:** *Nigehbaan* (Urdu for "guardian") pairs real-time Sindh weather & river telemetry, a cached 3-model AI flood detection suite, and fairness-constrained emergency relief allocation with an enforceable AI governance layer aligned with **NIST AI RMF 1.0**, **ISO/IEC 42001:2023**, the **EU AI Act**, and **Pakistan's National AI Policy (July 2025)**. Legal authority to issue public flood warnings remains strictly with **PMD**, **NDMA**, **PDMA Sindh**, and **DDMAs**.

**Authors:** Sahifa Hashmi (`25K-7610`, Governance & Risk Lead) & Khadeejah Ashraf (`25K-7606`, AI & Data Lead)  
**Affiliation:** Department of Artificial Intelligence and Data Science, FAST-NUCES Karachi Campus  
**Coverage:** 24 Union Councils (UCs) across 6 Sindh districts (`2.10M` aggregate population, zero PII)

---

## Key Capabilities (Current Live MVP)

### 1. Side-by-Side Pipeline: With Governance vs. Without Governance
Rather than artificially degrading model accuracy, both modes execute identical trained weights on identical live Sindh data:
- **Without Governance:** Blindly trusts unverified global GloFAS runoff, routes scarce relief kits toward dense cities (`5.7%` to poorest Q1–Q2 rural villages under the 3,500-kit scarcity test), allows open sign-off with arbitrary text or stock over-allocation, accepts phone numbers/CNICs in citizen complaints, disables drift monitoring, and stores no audit trail.
- **With Governance:** Cross-checks flows against official PMD FFD Indus barrage gauges (Guddu, Sukkur, Kotri), lifts poorest Q1–Q2 relief share to **`60.3%`** via HiGHS Linear Programming, enforces two-role RBAC + warehouse stock limits + deterministic rationale checks, blocks PII with `HTTP 422`, tracks live PSI/KS drift, and seals every event in a SHA-256 + HMAC audit chain.

### 2. Cached 2022–2026 3-Model Comparison & Live Deployment (`backend/nigehbaan/models/flood_detection_suite.py`)
All three classifiers are trained and evaluated on an identical leakage-free spatial-temporal split (`54` train tiles, `18` val tiles, `48` test tiles including held-out unseen districts **Jacobabad** and **Hyderabad**) across `12` Sentinel-1 SAR, terrain (SRTM/HydroSHEDS), precipitation, and soil moisture features:

| Rank | Model Architecture | Accuracy | IoU | FNR (Missed Floods) | Unseen District IoU | Composite Score |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **#1 (Live)** | **Random Forest Ensemble** | **97.04%** | **93.87%** | **5.38%** | **91.28%** | **0.9486** |
| #2 | XGBoost Trees | 96.51% | 92.77% | 6.40% | 91.20% | 0.9433 |
| #3 | Spatial U-Net CNN | 95.96% | 91.65% | 7.28% | 89.23% | 0.9320 |

Results are cached in `backend/artifacts/models/comparison_report_v1.json` with SHA-256 checksummed model artifacts, and the dynamically selected **#1 Random Forest Ensemble** runs live batch inference whenever Open-Meteo telemetry refreshes (`1.84 ms`/tile CPU).

### 3. Four-Tab Dashboard Structure (`frontend/src/App.tsx`)
1. **Tab 1 — Live Flood & Governance:** Official PMD FFD Guddu/Sukkur/Kotri barrage gauges, side-by-side With vs. Without Governance cards, interactive 24-UC Leaflet map, live 20-day Copernicus GloFAS v4 river hydrograph, and real-time Random Forest UC probability table.
2. **Tab 2 — AI Models & Live Demo:** Interactive 4-step live inference (*Step 1 Weather Inputs & Threshold → Step 2 Classification & Risk → Step 3 XAI Feature Drivers → Step 4 Model Info & SHA-256 Traceability*) plus the cached *Model Comparison (2022–2026 & Governance)* view.
3. **Tab 3 — Relief & Human Approval:** Live `28,000`-kit warehouse stock view and interactive `3,500`-kit shortage stress test, two-role sign-in (`PDMA_DUTY_OFFICER` vs. Public Citizen), deterministic HITL reason gate (`>=20` chars & `>=4` real words), Urdu/Sindhi/Voice alerts, one-click `mailto:` coordination drafts for NDMA & DDMAs, and citizen complaint submission with PII blocking.
4. **Tab 4 — Traceability, Drift & Forms:** Side-by-side governance proof, real-time SHA-256 audit log with one-click prediction traceback & red 5-step plain-English failure views, live PSI/KS *Drift Lab* + missed-detection forensics, 18-field authentic dataset catalog, and EU/Dataset documentation forms.

---

## Authentic Live Feeds & Reference Datasets

| ID | Source | Scope | Role |
| :--- | :--- | :--- | :--- |
| `DS-01` | ESA Sentinel-1 SAR & Sen1Floods11 | 24 Sindh UCs (tiles) | 3-model segmentation/classification benchmark |
| `DS-02` | Open-Meteo Weather Forecast API | 24 UCs (live JSON) | Real-time rain, temperature, humidity, wind, soil moisture |
| `DS-03` | Copernicus GloFAS v4 Flood API | 24 UCs (20-day series) | Live river discharge hydrographs (crossed with PMD FFD) |
| `DS-04` | PMD Flood Forecasting Division (FFD) | Guddu, Sukkur, Kotri | Official Indus River measured barrage gauges (cusecs) |
| `DS-05` | UNOSAT `FL20220808PAK` | Sindh districts | Historical satellite flood reference |
| `DS-06` | PBS 7th Census 2023 | 24 UCs (`2.10M` pop.) | Aggregate poverty quintiles (`Q1`–`Q5`), zero PII |
| `DS-07` | USGS SRTM 30m & WWF HydroSHEDS | Sindh DEM & drainage | Elevation, HAND, slope, catchment features |

---

## Quickstart (Local Development)

### 1. Backend API & Tests (Python 3.11+)
```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
pip install -e .

# Lint & run automated test suite (28/28 tests + 6/6 red-team gates)
ruff check nigehbaan tests
pytest -v

# Start FastAPI backend (http://127.0.0.1:8000/docs)
uvicorn nigehbaan.api.main:app --reload
```

### 2. Frontend Portal (Node 18+)
```bash
cd frontend
npm install
npm run dev
```

### 3. Repository Structure
```text
nigehbaan/
├── .github/workflows/       # CI quality/fairness/red-team gates & GitHub Pages CD
├── backend/                 # Python 3-model suite, live Open-Meteo/PMD feeds, HiGHS LP & FastAPI
├── frontend/                # React + TypeScript + Vite 4-tab PDMA/Citizen Portal
├── governance_toolkit/      # 11 NIST AI RMF / ISO 42001 / National AI Policy 2025 documents
└── paper/                   # 6-page IEEE LaTeX paper, BibTeX, SVG figures & compiled PDF
```

---

## CI/CD Governance-as-Code Pipeline (`.github/workflows/`)
Every push to `main` automatically verifies:
- `ruff check nigehbaan tests` and `pytest -v` (`28/28` tests passing)
- `python -m nigehbaan.evaluation.run_replay --enforce-gates` (equity floors, audit hash chain, red-team suite)
- `npm run typecheck` and `npm run build` for the React portal, deploying to GitHub Pages.

## License
Released under the [MIT License](LICENSE) for open academic and public-sector research.
