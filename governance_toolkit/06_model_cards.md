# Nigehbaan Model Cards (Mitchell et al., 2019)

**Document ID:** NGB-GOV-006  
**Version:** 1.0  

---

## Model Card 1: Nigehbaan-LSTM Flood Forecaster (`v1.0.0`)

- **Model Details:** Multi-step rainfall–runoff Long Short-Term Memory (LSTM) sequence forecaster (with lightweight calibrated Ridge/GRU fallback for edge deployment) producing 1- to 5-day ahead river discharge and flood-exceedance probability forecasts with split-conformal 90% prediction intervals.
- **Intended Use:** Decision support for PDMA Sindh and DDMA duty officers during monsoon pre-positioning and early warning review in Dadu and surrounding Sindh districts.
- **Out-of-Scope Uses:** Autonomous public alert broadcast; urban stormwater drainage forecasting in Karachi.
- **Inputs:** 14-day lagged ERA5-Land basin precipitation, GPM IMERG satellite rainfall, antecedent soil moisture index, upstream barrage inflow proxies, and basin elevation/catchment static attributes.
- **Explainability:** Feature-level perturbation / SHAP-equivalent attributions reported per forecast day (e.g., 72h upstream precipitation, soil saturation, barrage inflow).
- **Disaggregated Performance:** Evaluated across High-Gauge vs. Sparse/Ungauged catchments, Rural vs. Urban districts, and Wealth Quintiles Q1–Q5 using NSE, KGE, POD, FAR, and CSI (see Evaluation Report & IEEE Paper Table I–II).
- **Known Limitations & Ethical Risks:** Hill-torrent flash floods in the Kirthar range (Johi taluka, Dadu) exhibit shorter concentration times (< 24h) than riverine Indus floods; recall-oriented operating thresholds are enforced in Q1–Q2 union councils to suppress dangerous false negatives (Risk R1).

---

## Model Card 2: Nigehbaan-UNet Sentinel-1 SAR Flood Mapper (`v1.0.0`)

- **Model Details:** Encoder–decoder U-Net semantic segmentation model pre-trained on Sen1Floods11 (VV/VH dual-polarisation backscatter) and fine-tuned on calibrated Sindh 2022 flood tiles verified against UNOSAT flood extents.
- **Intended Use:** All-weather, cloud-penetrating monsoon inundation extent mapping at union-council resolution to feed the Hazard component of the relief prioritisation score.
- **Performance Disaggregation:** Explicitly reports Intersection-over-Union (IoU), F1, and recall separately for **Rural agricultural/floodplain tiles** and **Urban built-up tiles**.
- **Known Limitations:** SAR side-looking radar exhibits double-bounce backscatter and layover shadowing in dense built-up areas, yielding lower Urban IoU than Rural IoU (Risk R9). Urban tiles automatically display a "Double-Bounce Uncertainty Flag" in the duty-officer portal.

---

## Model Card 3: Nigehbaan Equitable Relief Prioritisation & Fairness Optimiser (`v1.0.0`)

- **Model Details:** Transparent, interpretable additive-multiplicative priority scoring engine (`Priority = w_H·Hazard + w_E·Exposure + w_V·Vulnerability`, plus composite risk index) coupled with a Linear Programming (LP) constrained relief allocator enforcing:
  1. Total relief pack budget constraint.
  2. Demand cap per union council.
  3. **Minimum District Coverage Floor** (`≥ 15%` of affected need in every impacted district).
  4. **High-Vulnerability Equity Floor** (`≥ 40%` of total allocated packs directed to Q1–Q2 most vulnerable union councils).
- **Why Not a Black Box?** Allocation decisions directly govern life-saving aid distribution; stakeholders and community representatives must be able to inspect, debate, and stress-test weights (`w_H, w_E, w_V`) via sensitivity analysis and receive plain-language driver statements for every ranked union council.
