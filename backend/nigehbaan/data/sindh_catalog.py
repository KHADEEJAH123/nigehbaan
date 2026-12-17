"""Calibrated Sindh Union-Council catalog and 2022/2025 monsoon hydro-meteorological benchmark.

Data design follows the Nigehbaan Datasheet (NGB-GOV-007):
- Strictly aggregate union-council (UC) level; zero personally identifiable information (PII).
- Primary pilot district: Dadu (8 union councils spanning Johi hill torrents, Khairpur Nathan Shah,
  Mehar, and Dadu/Manchar Lake basin).
- Comparative provincial benchmark: 16 union councils across Qambar Shahdadkot, Jacobabad, Badin,
  Sukkur, and Hyderabad covering all 5 socio-economic wealth quintiles (Q1-Q5), rural/urban strata,
  and High-Gauge vs. Sparse/Ungauged hydrological monitoring regimes.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class UnionCouncilProfile:
    uc_id: str
    uc_name: str
    district: str
    taluka: str
    lat: float
    lon: float
    is_pilot_district: bool
    rural_urban: str  # "Rural" | "Urban"
    gauge_density: str  # "High-Gauge" | "Sparse/Ungauged"
    wealth_quintile: int  # 1 (poorest) .. 5 (wealthiest)
    population: int
    kutcha_housing_pct: float  # Non-permanent mud/thatch dwellings (0-1)
    female_illiteracy_pct: float  # Adult female illiteracy rate (0-1)
    female_phone_ownership_pct: float  # GSMA-calibrated female phone ownership (0-1)
    dependent_pop_pct: float  # Children <5 + elderly >65 + PWD share (0-1)
    health_facility_km: float  # Mean distance to nearest BHU/RHC in km
    baseline_discharge_m3s: float  # Typical monsoon baseflow proxy
    flood_threshold_m3s: float  # Bankfull / breach discharge threshold
    catchment_response_days: float  # Hydrological concentration lag
    primary_language: str  # "Sindhi" | "Urdu"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def get_sindh_union_councils() -> list[UnionCouncilProfile]:
    """Return 24 calibrated Sindh union councils (8 in Dadu pilot + 16 provincial benchmark)."""
    return [
        # --- DADU PILOT DISTRICT (8 Union Councils: hardest-hit in 2022 Sindh floods) ---
        UnionCouncilProfile(
            "UC-DAD-01", "Johi Town & Kirthar Foothills", "Dadu", "Johi",
            26.692, 67.614, True, "Rural", "Sparse/Ungauged", 1,
            58400, 0.74, 0.68, 0.49, 0.34, 14.5, 420.0, 980.0, 1.3, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-02", "Chhinni (Nai Gaj Hill Torrent)", "Dadu", "Johi",
            26.821, 67.530, True, "Rural", "Sparse/Ungauged", 1,
            46200, 0.81, 0.73, 0.45, 0.36, 18.2, 360.0, 860.0, 1.2, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-03", "Khairpur Nathan Shah Rural", "Dadu", "K.N. Shah",
            27.092, 67.734, True, "Rural", "Sparse/Ungauged", 1,
            71500, 0.72, 0.65, 0.52, 0.33, 11.4, 510.0, 1150.0, 2.0, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-04", "Mehar Central & RBOD Belt", "Dadu", "Mehar",
            27.180, 67.821, True, "Rural", "Sparse/Ungauged", 2,
            82300, 0.64, 0.59, 0.56, 0.31, 9.0, 560.0, 1240.0, 2.2, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-05", "Faridabad (West Dadu)", "Dadu", "Mehar",
            27.125, 67.628, True, "Rural", "Sparse/Ungauged", 1,
            49800, 0.77, 0.70, 0.48, 0.35, 16.0, 390.0, 910.0, 1.6, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-06", "Bhan Saeedabad (Manchar Outfall)", "Dadu", "Sehwan-Dadu",
            26.471, 67.716, True, "Rural", "High-Gauge", 2,
            63100, 0.61, 0.57, 0.58, 0.30, 8.2, 680.0, 1450.0, 2.6, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-07", "Dadu Municipal Ward-1", "Dadu", "Dadu",
            26.731, 67.776, True, "Urban", "High-Gauge", 3,
            94600, 0.32, 0.39, 0.71, 0.25, 3.1, 740.0, 1580.0, 2.8, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-DAD-08", "Phulji Station & Indus Right Bank", "Dadu", "Dadu",
            26.862, 67.848, True, "Rural", "High-Gauge", 2,
            52900, 0.58, 0.54, 0.59, 0.29, 7.6, 650.0, 1390.0, 2.5, "Sindhi",
        ),
        # --- QAMBAR SHAHDADKOT (3 UCs: Q1-Q2 Sparse/Ungauged) ---
        UnionCouncilProfile(
            "UC-QSK-01", "Warah Agricultural Belt", "Qambar Shahdadkot", "Warah",
            27.448, 67.798, False, "Rural", "Sparse/Ungauged", 1,
            67400, 0.76, 0.69, 0.50, 0.34, 13.8, 460.0, 1020.0, 1.9, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-QSK-02", "Qubo Saeed Khan (Border Canal)", "Qambar Shahdadkot", "Qubo",
            27.791, 67.624, False, "Rural", "Sparse/Ungauged", 1,
            41800, 0.82, 0.75, 0.44, 0.37, 19.5, 340.0, 820.0, 1.5, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-QSK-03", "Shahdadkot Municipal", "Qambar Shahdadkot", "Shahdadkot",
            27.847, 67.906, False, "Urban", "Sparse/Ungauged", 3,
            88200, 0.39, 0.44, 0.67, 0.27, 4.2, 520.0, 1180.0, 2.1, "Sindhi",
        ),
        # --- JACOBABAD (3 UCs: Q1-Q2 Sparse/Ungauged) ---
        UnionCouncilProfile(
            "UC-JAC-01", "Thul Rural Plains", "Jacobabad", "Thul",
            28.240, 68.776, False, "Rural", "Sparse/Ungauged", 1,
            61200, 0.78, 0.72, 0.46, 0.35, 15.1, 430.0, 960.0, 1.8, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-JAC-02", "Garhi Khairo", "Jacobabad", "Garhi Khairo",
            28.060, 67.985, False, "Rural", "Sparse/Ungauged", 2,
            54900, 0.69, 0.63, 0.53, 0.32, 11.7, 470.0, 1060.0, 2.0, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-JAC-03", "Jacobabad City East", "Jacobabad", "Jacobabad",
            28.281, 68.438, False, "Urban", "High-Gauge", 3,
            106500, 0.36, 0.42, 0.69, 0.26, 3.5, 590.0, 1300.0, 2.3, "Sindhi",
        ),
        # --- BADIN (3 UCs: Q2-Q3 Lower Indus / LBOD) ---
        UnionCouncilProfile(
            "UC-BAD-01", "Golarchi (Shaheed Fazil Rahu)", "Badin", "Golarchi",
            24.648, 68.540, False, "Rural", "Sparse/Ungauged", 2,
            64700, 0.68, 0.64, 0.54, 0.31, 12.6, 540.0, 1180.0, 2.4, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-BAD-02", "Tando Bago (LBOD Drain)", "Badin", "Tando Bago",
            24.789, 68.965, False, "Rural", "Sparse/Ungauged", 2,
            58900, 0.66, 0.61, 0.55, 0.30, 10.9, 510.0, 1120.0, 2.3, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-BAD-03", "Badin Municipal", "Badin", "Badin",
            24.656, 68.838, False, "Urban", "High-Gauge", 4,
            91400, 0.27, 0.35, 0.75, 0.24, 2.8, 620.0, 1360.0, 2.7, "Sindhi",
        ),
        # --- SUKKUR (3 UCs: Q3-Q5 High-Gauge Barrage) ---
        UnionCouncilProfile(
            "UC-SUK-01", "Rohri Riverine Katcha", "Sukkur", "Rohri",
            27.692, 68.895, False, "Rural", "High-Gauge", 3,
            57300, 0.52, 0.50, 0.63, 0.28, 6.5, 1120.0, 2350.0, 3.1, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-SUK-02", "Sukkur Barrage Urban Core", "Sukkur", "Sukkur City",
            27.705, 68.857, False, "Urban", "High-Gauge", 5,
            162400, 0.14, 0.24, 0.84, 0.21, 1.8, 1280.0, 2650.0, 3.2, "Urdu",
        ),
        UnionCouncilProfile(
            "UC-SUK-03", "New Sukkur Township", "Sukkur", "New Sukkur",
            27.724, 68.818, False, "Urban", "High-Gauge", 4,
            128700, 0.21, 0.29, 0.79, 0.23, 2.4, 1190.0, 2480.0, 3.0, "Urdu",
        ),
        # --- HYDERABAD (4 UCs: Q4-Q5 High-Gauge Kotri Barrage) ---
        UnionCouncilProfile(
            "UC-HYD-01", "Qasimabad Urban", "Hyderabad", "Qasimabad",
            25.398, 68.338, False, "Urban", "High-Gauge", 5,
            184200, 0.11, 0.21, 0.87, 0.20, 1.5, 1340.0, 2780.0, 3.4, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-HYD-02", "Latifabad Unit-7 (Indus Left)", "Hyderabad", "Latifabad",
            25.365, 68.362, False, "Urban", "High-Gauge", 5,
            195600, 0.13, 0.23, 0.86, 0.21, 1.6, 1360.0, 2820.0, 3.5, "Urdu",
        ),
        UnionCouncilProfile(
            "UC-HYD-03", "Hyderabad Rural (Tando Jam)", "Hyderabad", "Hyderabad Rural",
            25.428, 68.530, False, "Rural", "High-Gauge", 4,
            76500, 0.35, 0.41, 0.72, 0.26, 5.2, 980.0, 2120.0, 3.0, "Sindhi",
        ),
        UnionCouncilProfile(
            "UC-HYD-04", "Kotri Barrage Downstream Belt", "Hyderabad", "City",
            25.380, 68.310, False, "Urban", "High-Gauge", 4,
            142800, 0.22, 0.30, 0.79, 0.23, 2.2, 1310.0, 2700.0, 3.3, "Urdu",
        ),
    ]


def generate_monsoon_timeseries(
    season: int,
    seed: int = 42,
    n_days: int = 120,
) -> pd.DataFrame:
    """Generate physically consistent daily hydro-meteorological series for Sindh union councils.

    Seasons:
    - 2019, 2020, 2021: historical training/calibration seasons (moderate-to-strong monsoons).
    - 2022: catastrophic mega-flood replay (extreme August rainfall + hill-torrent surges + RBOD/Manchar breach).
    - 2025: severe recurring monsoon replay (multi-pulse July-September Indus & hill-torrent peaks).

    Returns DataFrame with daily columns per UC:
        uc_id, district, day_idx, date, rainfall_mm, upstream_rain_mm, soil_moisture,
        upstream_inflow_m3s, discharge_m3s, flood_event, glofas_pred_m3s, gauge_noise_std
    """
    rng = np.random.default_rng(seed + season)
    ucs = get_sindh_union_councils()

    # Define regional synoptic monsoon pulses (start_day, peak_day, width, intensity_mm)
    if season == 2022:
        pulses = [
            (22, 27, 4.5, 62.0),   # Early July spell
            (46, 53, 5.0, 95.0),   # Late July spell
            (65, 74, 6.2, 168.0),  # Catastrophic mid-August Sindh cloudburst (500%+ anomaly)
            (80, 86, 5.5, 134.0),  # Late August Manchar/RBOD compounding peak
        ]
        start_date = pd.Timestamp("2022-06-15")
    elif season == 2025:
        pulses = [
            (18, 24, 4.0, 74.0),   # Late June / early July wave
            (44, 51, 4.8, 118.0),  # Early August wave
            (69, 76, 5.2, 129.0),  # Peak late-August monsoon wave
            (91, 96, 3.8, 78.0),   # Mid-September receding surge
        ]
        start_date = pd.Timestamp("2025-06-15")
    else:
        # Historical training seasons 2018-2021
        scale = 0.72 + 0.14 * ((season - 2018) % 4)
        pulses = [
            (20 + (season % 5), 25 + (season % 5), 4.2, 58.0 * scale),
            (52 + (season % 4), 58 + (season % 4), 5.0, 92.0 * scale),
            (78 - (season % 3), 84 - (season % 3), 4.8, 108.0 * scale),
        ]
        start_date = pd.Timestamp(f"{season}-06-15")

    days = np.arange(n_days)
    dates = [start_date + pd.Timedelta(days=int(d)) for d in days]

    # Synoptic regional rainfall baseline
    synoptic = np.zeros(n_days, dtype=float)
    for _, peak, width, intensity in pulses:
        synoptic += intensity * np.exp(-0.5 * ((days - peak) / width) ** 2)

    records: list[dict[str, Any]] = []
    for uc in ucs:
        # Spatial amplification: Dadu/QSK/Jacobabad received extreme anomaly in 2022;
        # Sukkur/Hyderabad are barrage-buffered riverine basins.
        if season == 2022 and uc.district in {"Dadu", "Qambar Shahdadkot", "Jacobabad"}:
            spatial_factor = 1.24 if uc.rural_urban == "Rural" else 1.12
        elif season == 2025 and uc.district in {"Dadu", "Badin", "Qambar Shahdadkot"}:
            spatial_factor = 1.15
        else:
            spatial_factor = 0.94 if uc.district in {"Sukkur", "Hyderabad"} else 1.04

        local_rain = np.clip(
            synoptic * spatial_factor * rng.lognormal(mean=0.0, sigma=0.16, size=n_days)
            + rng.gamma(shape=1.1, scale=2.2, size=n_days),
            0.0,
            260.0,
        )
        upstream_rain = np.clip(
            np.roll(synoptic, -2) * (spatial_factor * 0.96)
            + rng.gamma(shape=1.2, scale=3.5, size=n_days),
            0.0,
            240.0,
        )
        upstream_rain[-2:] = upstream_rain[-3]

        # Antecedent soil moisture & nonlinear rainfall-runoff routing (LSTM-learnable physics)
        soil = np.zeros(n_days, dtype=float)
        inflow = np.zeros(n_days, dtype=float)
        discharge = np.zeros(n_days, dtype=float)

        soil[0] = 0.28 + 0.05 * (1 if uc.rural_urban == "Rural" else 0)
        inflow[0] = uc.baseline_discharge_m3s * 0.85
        discharge[0] = uc.baseline_discharge_m3s

        lag_k = max(1, int(round(uc.catchment_response_days)))
        # Sparse/ungauged catchments exhibit higher hydrological stochasticity & unmeasured hill-torrent surges
        obs_noise_rel = 0.085 if uc.gauge_density == "Sparse/Ungauged" else 0.032

        for t in range(1, n_days):
            # Soil moisture saturation dynamics
            soil[t] = float(
                np.clip(0.86 * soil[t - 1] + 0.0042 * local_rain[t] + 0.0018 * upstream_rain[t], 0.15, 0.98)
            )
            # Upstream riverine/hill-torrent inflow
            r_lag = upstream_rain[max(0, t - lag_k)]
            inflow[t] = (
                0.72 * inflow[t - 1]
                + 0.28 * uc.baseline_discharge_m3s
                + 4.5 * r_lag * (0.55 + 0.95 * soil[t - 1])
            )
            # Local nonlinear runoff surge when soil > 0.58 + stochastic unmeasured tributary surge
            excess_runoff = max(0.0, soil[t] - 0.58) * local_rain[t] * 7.6
            hill_torrent_boost = 1.24 if uc.taluka in {"Johi", "K.N. Shah", "Qubo"} else 1.0
            unmeasured_surge = (
                rng.gamma(shape=1.5, scale=uc.baseline_discharge_m3s * 0.14)
                if (uc.gauge_density == "Sparse/Ungauged" and local_rain[t] > 35.0)
                else 0.0
            )
            q_true = (
                0.58 * discharge[t - 1]
                + 0.42 * inflow[t]
                + excess_runoff * hill_torrent_boost
                + unmeasured_surge
                + rng.normal(0.0, uc.baseline_discharge_m3s * obs_noise_rel)
            )
            discharge[t] = float(max(uc.baseline_discharge_m3s * 0.45, q_true))

        # Reference GloFAS benchmark (stronger in High-Gauge barrage basins, under-predicts ungauged hill-torrents)
        glofas_bias = 0.80 if uc.gauge_density == "Sparse/Ungauged" else 0.95
        glofas_noise = 0.185 if uc.gauge_density == "Sparse/Ungauged" else 0.095
        glofas_pred = np.zeros(n_days, dtype=float)
        for t in range(n_days):
            delayed = discharge[max(0, t - 1)]
            glofas_pred[t] = max(
                uc.baseline_discharge_m3s * 0.4,
                delayed * glofas_bias + rng.normal(0.0, uc.flood_threshold_m3s * glofas_noise),
            )

        for t in range(n_days):
            records.append(
                {
                    "season": season,
                    "uc_id": uc.uc_id,
                    "uc_name": uc.uc_name,
                    "district": uc.district,
                    "taluka": uc.taluka,
                    "is_pilot_district": uc.is_pilot_district,
                    "rural_urban": uc.rural_urban,
                    "gauge_density": uc.gauge_density,
                    "wealth_quintile": uc.wealth_quintile,
                    "day_idx": int(t),
                    "date": dates[t].strftime("%Y-%m-%d"),
                    "rainfall_mm": round(float(local_rain[t]), 2),
                    "upstream_rain_mm": round(float(upstream_rain[t]), 2),
                    "soil_moisture": round(float(soil[t]), 4),
                    "upstream_inflow_m3s": round(float(inflow[t]), 2),
                    "discharge_m3s": round(float(discharge[t]), 2),
                    "flood_threshold_m3s": float(uc.flood_threshold_m3s),
                    "flood_event": int(discharge[t] >= uc.flood_threshold_m3s),
                    "glofas_pred_m3s": round(float(glofas_pred[t]), 2),
                    "gauge_noise_rel": obs_noise_rel,
                }
            )

    return pd.DataFrame(records)
