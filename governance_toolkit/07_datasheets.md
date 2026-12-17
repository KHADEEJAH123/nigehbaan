# Datasheets for Datasets (Gebru et al., 2021) — Nigehbaan

**Document ID:** NGB-GOV-007  
**Version:** 1.0  

---

## 1. Motivation
- **Why was the dataset created?** To evaluate flood forecasting, SAR inundation mapping, and equitable relief prioritisation across Sindh, Pakistan (2022 mega-flood and 2025 monsoon seasons) with explicit socio-economic and geographical bias disaggregation.
- **Creators:** Khadeejah Ashraf (25K-7606) and Sahifa Hashmi (25K-7610), FAST-NUCES Karachi.

## 2. Composition & Sources
Nigehbaan integrates four public/open-data layers at **aggregate union-council (UC) resolution** (24 benchmarked union councils spanning Dadu pilot district + 5 comparative Sindh districts: Qambar Shahdadkot, Jacobabad, Badin, Sukkur, Hyderabad):
1. **Hydro-Meteorological Series:** Calibrated daily rainfall (GPM IMERG / ERA5-Land profile), antecedent soil moisture, and Indus/Right-Bank discharge time series covering the 2022 monsoon (Jun–Oct 2022) and 2025 monsoon (Jun–Sep 2025), alongside GloFAS reference benchmark forecasts.
2. **Sentinel-1 SAR Inundation Tiles:** Dual-polarisation (VV, VH) backscatter rasters and UNOSAT-aligned flood masks stratified by Rural vs. Urban land cover (modeled on Sen1Floods11 conventions).
3. **Census Socio-Economic Vulnerability Table:** Union-council aggregate indicators adapted from Pakistan Bureau of Statistics (PBS) Census / PDNA 2022 profiles: female literacy gap, female mobile-phone ownership proxy, kutcha (non-permanent) housing share, poverty/wealth quintile (Q1–Q5), healthcare distance, and dependent population share.
4. **Data-Gap & Coverage Audit Profile:** Gauge density classification (`High-Gauge` vs. `Sparse/Ungauged`), satellite revisit lag, and missingness rates per district.

## 3. Collection, Preprocessing & Bias Quantification
- **Privacy Safeguard:** Zero personally identifiable information (PII). No names, CNIC numbers, household coordinates, or phone numbers are included.
- **Known Sampling Biases:**
  - *Gauge Bias:* Barrage-adjacent urban districts (Sukkur, Hyderabad) have dense telemetry, whereas rural hill-torrent union councils (Johi, Khairpur Nathan Shah, Qambar) have sparse gauge density (`< 1 station / 2,500 km²`).
  - *Mapping Bias:* Rural agricultural floodplains are well-detected by Sentinel-1 SAR, whereas dense urban quarters experience radar layover.
  - *Digital Divide Bias:* Female mobile ownership in rural Q1 union councils averages ~54% compared to ~82% in urban Q5 union councils, motivating non-smartphone dissemination.

## 4. Distribution & Maintenance
- Released under the MIT Licence in the open-source Nigehbaan GitHub repository (`backend/nigehbaan/data/`).
- Updated annually before each monsoon season (May) with revised PDMA/PMD statistics and versioned changelog entries.
