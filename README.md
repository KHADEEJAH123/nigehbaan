# Nigehbaan: A Governed, Human-in-the-Loop AI System for Flood Early Warning and Equitable Relief Prioritisation in Pakistan

[![CI — AI Governance & Fairness Gates](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/ci.yml/badge.svg)](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/ci.yml)
[![Deploy HITL Portal](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/KHADEEJAH123/nigehbaan/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

- **Live Interactive HITL Web Portal (CD via GitHub Pages):** https://khadeejah123.github.io/nigehbaan/
- **IEEE Conference Project Report (6 Pages):** [nigehban_report/nigehban_report.pdf](nigehban_report/nigehban_report.pdf)
- **AI Governance Toolkit (9 Documents):** [governance_toolkit/](governance_toolkit/)

> **Decision-Support Research Prototype:** *Nigehbaan* (Urdu for "guardian") pairs AI flood forecasting, Sentinel-1 SAR flood mapping, and fairness-constrained relief prioritisation with an explicit, enforceable AI governance layer aligned with **NIST AI RMF 1.0**, **ISO/IEC 42001:2023**, and **Pakistan's National AI Policy (July 2025)**. Legal authority to issue public flood warnings remains strictly with PMD, NDMA, and PDMA Sindh.

**Authors:** Sahifa Hashmi (`25K-7610`, Governance & Risk Lead) & Khadeejah Ashraf (`25K-7606`, AI & Data Lead)  
**Affiliation:** Department of Artificial Intelligence and Data Science, FAST-NUCES Karachi Campus  
**Pilot Focus:** Dadu District, Sindh (8 Union Councils) + 6-District Sindh Provincial Benchmark (24 Union Councils)

---

## Architecture Overview

Nigehbaan treats AI governance as a **first-class engineering deliverable** rather than a post-hoc checklist:

1. **Aggregate Data Layer (`backend/nigehbaan/data/`)**: Calibrated hydro-meteorological sequences (ERA5-Land / GPM IMERG profile), **live real-time Open-Meteo Weather + Copernicus GloFAS v4 river discharge feed (`open_meteo.py`)**, Sentinel-1 SAR backscatter tiles, and Cutter-adapted Union-Council Social Vulnerability Index (SoVI). Strict union-council aggregation with automated PII rejection (Risk R5).
2. **Governed AI Models (`backend/nigehbaan/models/`)**:
   - **LSTM Rainfall–Runoff Forecaster (`lstm_forecaster.py`)**: 1–5 day lead forecasts with split-conformal 90% prediction intervals stratified by gauge density, recall-oriented thresholds in Q1–Q2/sparsely gauged catchments (Risk R1), and SHAP/perturbation driver explanations.
   - **Sentinel-1 SAR U-Net Mapper (`sar_unet.py`)**: Multi-scale encoder–decoder segmentation over VV/VH backscatter reporting Rural vs. Urban IoU separately with an explicit Urban Double-Bounce Uncertainty Flag (Risk R9).
   - **Equitable Relief Optimiser (`relief_optimizer.py`)**: Interpretable `Hazard × Exposure × Vulnerability` scoring + HiGHS Linear Programming enforcing minimum district coverage floors and high-vulnerability (Q1–Q2) equity shares, plus plain-language explanations and weight sensitivity analysis (Risk R2).
3. **Governance & Human-in-the-Loop Layer (`backend/nigehbaan/governance/`)**:
   - **RBAC & Mandatory Justification (`hitl_workflow.py`)**: Only `PDMA_DUTY_OFFICER` can sign off (`APPROVE`, `EDIT`, `OVERRIDE`), requiring ≥ 20-character written rationale (Risk R3) and issuing cryptographically verified sender tokens (`PDMA-SINDH-VERIFIED`, Risk R8).
   - **Tamper-Evident Audit Ledger (`audit_log.py`)**: Append-only SHA-256 hash-chained & HMAC-SHA256 signed log (Risk R7).
   - **Disaggregated Fairness & Drift Monitor (`fairness_audit.py`)**: Disaggregates NSE, KGE, POD, FAR, CSI across wealth quintiles (Q1–Q5), gauge density, and rural–urban strata; tracks Population Stability Index (PSI) climate drift (Risk R6).
   - **Automated Red-Team Suite (`red_team.py`)**: 6 adversarial scenarios (spoofed alerts, corrupted telemetry, RBAC escalation, rubber-stamp bypass, PII injection, ledger tampering).
   - **Inclusive Dissemination, Real-Time Push & Grievance Channel (`alerts.py`, `dispatcher.py`)**: Verified Urdu, Sindhi & English SMS + IVR voice scripts, Lady Health Worker (LHW) & mosque announcement cascades (addressing Pakistan's 27% female mobile ownership gap, Risk R4), **real-time push delivery (`ntfy.sh`, Discord/Slack webhooks, Telegram Bot, and browser notifications)**, and anonymous community grievance tickets (Risk R10).
4. **Interactive Live HITL Web Portal (`frontend/`)**: React + TypeScript + Vite PDMA portal featuring a **Live Sindh Flood & Rain Monitor** (Open-Meteo + GloFAS v4), interactive hover hydrograph & rain/soil charts, live priority weight simulator, interactive RBAC sign-off, real-time alert receiver setup, live SHA-256 tamper simulation, and Urdu/Sindhi alert previews with audio playback.
5. **Reusable AI Governance Toolkit (`governance_toolkit/`)**: 9 institutional documents (Policy, RACI Matrix, Living Risk Register, AIA, Incident/Decommissioning Plan, Model Cards, Datasheets, Independent Audit Checklist, and Policy Brief for PDMA Sindh & National AI Council).
6. **IEEE Conference Report (`nigehban_report/`)**: Max 6-page IEEE formatted LaTeX manuscript & compiled PDF with reproducible figures and tables.

---

## CI/CD Governance-as-Code Pipeline (`.github/workflows/`)

Every push and pull request runs automated **Governance-as-Code Gates**:
- **`ci.yml`**:
  1. `backend-quality-and-tests`: Ruff linter + Pytest suite (forecasting, SAR, LP equity, audit chain, red-team, FastAPI endpoints).
  2. `ai-governance-and-fairness-gate`: Runs the deterministic 2022 & 2025 Sindh flood replay with `--enforce-gates`, automatically blocking merges if Q1–Q5 POD gap > `0.12`, Sparse-Gauge POD < `0.85`, any affected district receives zero aid, HITL sign-off < `100%`, SHA-256 chain fails, or any red-team attack succeeds.
  3. `frontend-typecheck-and-build`: TypeScript strict check + Vite production build.
- **`deploy-pages.yml`**: Re-verifies governance gates, refreshes the verified portal snapshot, builds the React HITL Web Portal, and deploys live to **GitHub Pages**.

---

## Quickstart (Local Development)

### 1. Backend API, Tests & Evaluation Replay
```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
pip install -e .

# Run lint & automated test suite
ruff check nigehbaan tests
pytest -v

# Run 2022 & 2025 Sindh retrospective replay + enforce CI governance gates
python -m nigehbaan.evaluation.run_replay \
  --out-json ../nigehban_report/evaluation_results.json \
  --frontend-snapshot ../frontend/src/data/snapshot.ts \
  --enforce-gates

# Start FastAPI server (http://127.0.0.1:8000/docs)
uvicorn nigehbaan.api.main:app --reload
```

### 2. Human-in-the-Loop Web Portal
```bash
cd frontend
npm install
npm run dev
```

### 3. Repository Structure
```text
nigehbaan/
├── .github/workflows/       # CI quality/fairness/red-team gates & GitHub Pages CD
├── backend/                 # Python LSTM, SAR U-Net, Fairness LP, Governance Engine & FastAPI
├── frontend/                # React + TypeScript + Vite PDMA Duty Officer HITL Portal
├── governance_toolkit/      # Standalone NIST AI RMF / ISO 42001 / National AI Policy 2025 docs
└── nigehban_report/         # 6-page IEEE Conference LaTeX manuscript, BibTeX & generated PDF
```

---

## License
Released under the [MIT License](LICENSE) for open academic and public-sector adoption.
