"""Live Real-Time Hydro-Meteorological Integration via Open-Meteo Weather & GloFAS Flood APIs.

Fetches real-time observed (past 14 days) and forecast (next 6 days) data for all 24
Sindh Union Councils without requiring API keys:
- Precipitation & soil moisture: Open-Meteo Weather Forecast API (ERA5/ECMWF/GFS blend)
- River discharge & ensemble spread: Open-Meteo Global Flood API (Copernicus GloFAS v4)
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import httpx
import numpy as np
import pandas as pd

from nigehbaan.data.sindh_catalog import (
    UnionCouncilProfile,
    generate_monsoon_timeseries,
    get_sindh_union_councils,
)
from nigehbaan.data.vulnerability import compute_vulnerability_table
from nigehbaan.governance.fairness_audit import compute_psi_drift
from nigehbaan.governance.red_team import validate_sensor_telemetry
from nigehbaan.models.relief_optimizer import compute_priority_scores, optimize_relief_allocation

OPEN_METEO_WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_FLOOD_URL = "https://flood-api.open-meteo.com/v1/flood"

WMO_WEATHER_LABELS: dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog / Haze",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Light rain",
    63: "Moderate rain",
    65: "Heavy rain",
    80: "Rain showers",
    81: "Moderate showers",
    82: "Violent showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm",
}


def _describe_wmo_code(code: int | float | None) -> str:
    if code is None:
        return "Fair / Dry"
    return WMO_WEATHER_LABELS.get(int(code), "Fair")


def _normalize_batch_response(payload: Any, expected_count: int) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        items = payload
    elif isinstance(payload, dict):
        items = [payload]
    else:
        raise ValueError("Unexpected Open-Meteo response structure.")
    if len(items) != expected_count:
        raise ValueError(f"Expected {expected_count} locations from Open-Meteo, got {len(items)}.")
    return items


def _daily_soil_moisture(hourly: dict[str, Any], dates: list[str]) -> list[float]:
    times: list[str] = hourly.get("time", []) or []
    values: list[float | None] = hourly.get("soil_moisture_0_to_7cm", []) or []
    by_day: dict[str, list[float]] = {d: [] for d in dates}
    for ts, val in zip(times, values):
        if val is None:
            continue
        day = ts[:10]
        if day in by_day:
            by_day[day].append(float(val))
    out: list[float] = []
    for d in dates:
        vals = by_day.get(d, [])
        # Volumetric soil moisture (0..0.45 m3/m3) normalized to relative wetness index [0, 1]
        vol = float(np.mean(vals)) if vals else 0.12
        out.append(round(float(np.clip(vol / 0.45, 0.0, 1.0)), 4))
    return out


def _safe_float_series(values: list[Any] | None, length: int) -> list[float]:
    arr = values or []
    out: list[float] = []
    for i in range(length):
        v = arr[i] if i < len(arr) else 0.0
        out.append(0.0 if v is None else float(v))
    return out


def _compute_alert_level(
    profile: UnionCouncilProfile,
    discharge_ratio: float,
    rain_next_5d_mm: float,
) -> str:
    is_priority_stratum = profile.wealth_quintile <= 2 or profile.gauge_density == "Sparse/Ungauged"
    discharge_trigger = 0.87 if is_priority_stratum else 0.95
    if discharge_ratio >= discharge_trigger or rain_next_5d_mm >= 120.0:
        return "LEVEL-3 EVACUATE"
    if discharge_ratio >= 0.60 or rain_next_5d_mm >= 50.0:
        return "LEVEL-2 WATCH"
    return "LEVEL-1 NORMAL"


def fetch_live_sindh_snapshot(
    profiles: list[UnionCouncilProfile] | None = None,
    past_days: int = 14,
    forecast_days: int = 6,
    timeout_s: float = 20.0,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Fetch live weather & GloFAS river discharge for all Sindh UCs and run equity & governance checks."""
    ucs = profiles or get_sindh_union_councils()
    lats = ",".join(f"{u.lat:.4f}" for u in ucs)
    lons = ",".join(f"{u.lon:.4f}" for u in ucs)

    weather_params = {
        "latitude": lats,
        "longitude": lons,
        "daily": "precipitation_sum,temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max",
        "hourly": "soil_moisture_0_to_7cm",
        "past_days": past_days,
        "forecast_days": forecast_days,
        "timezone": "Asia/Karachi",
    }
    flood_params = {
        "latitude": lats,
        "longitude": lons,
        "daily": "river_discharge,river_discharge_mean,river_discharge_max,river_discharge_min",
        "past_days": past_days,
        "forecast_days": forecast_days,
    }

    owns_client = client is None
    http = client or httpx.Client(timeout=timeout_s)
    try:
        w_resp = http.get(OPEN_METEO_WEATHER_URL, params=weather_params)
        w_resp.raise_for_status()
        f_resp = http.get(OPEN_METEO_FLOOD_URL, params=flood_params)
        f_resp.raise_for_status()
    finally:
        if owns_client:
            http.close()

    weather_items = _normalize_batch_response(w_resp.json(), len(ucs))
    flood_items = _normalize_batch_response(f_resp.json(), len(ucs))

    vuln_df = compute_vulnerability_table(ucs)
    vuln_map = vuln_df.set_index("uc_id").to_dict(orient="index")

    today_idx = min(past_days, len(weather_items[0]["daily"]["time"]) - 1)
    live_rows: list[dict[str, Any]] = []
    hydrographs: dict[str, list[dict[str, Any]]] = {}
    all_live_rains: list[float] = []
    telemetry_warnings: list[str] = []

    for uc, w_item, f_item in zip(ucs, weather_items, flood_items):
        w_daily = w_item["daily"]
        f_daily = f_item["daily"]
        dates: list[str] = list(w_daily["time"])
        f_dates: list[str] = list(f_daily["time"])
        n_days = len(dates)

        precip = _safe_float_series(w_daily.get("precipitation_sum"), n_days)
        tmax_series = _safe_float_series(w_daily.get("temperature_2m_max"), n_days)
        tmin_series = _safe_float_series(w_daily.get("temperature_2m_min"), n_days)
        wind_series = _safe_float_series(w_daily.get("wind_speed_10m_max"), n_days)
        wmo_raw = w_daily.get("weather_code") or []
        soil_daily = _daily_soil_moisture(w_item.get("hourly", {}), dates)
        all_live_rains.extend(precip[: today_idx + 1])

        # Align flood dates to weather dates via lookup dictionary
        f_len = len(f_dates)
        f_mean_raw = _safe_float_series(
            f_daily.get("river_discharge_mean") or f_daily.get("river_discharge"), f_len
        )
        f_obs_raw = _safe_float_series(f_daily.get("river_discharge"), f_len)
        f_max_raw = _safe_float_series(f_daily.get("river_discharge_max"), f_len)
        f_min_raw = _safe_float_series(f_daily.get("river_discharge_min"), f_len)
        flood_by_date = {
            f_dates[i]: (f_obs_raw[i], f_mean_raw[i], f_max_raw[i], f_min_raw[i])
            for i in range(f_len)
        }

        series: list[dict[str, Any]] = []
        for idx, d in enumerate(dates):
            obs_q, mean_q, max_q, min_q = flood_by_date.get(d, (0.0, 0.0, 0.0, 0.0))
            if max_q < mean_q:
                max_q = mean_q
            if min_q > mean_q:
                min_q = mean_q
            series.append(
                {
                    "day_idx": idx - today_idx,
                    "date": d,
                    "true_m3s": round(obs_q, 2),
                    "pred_m3s": round(mean_q, 2),
                    "lo90_m3s": round(max(0.0, min_q), 2),
                    "hi90_m3s": round(max(0.0, max_q), 2),
                    "glofas_m3s": round(obs_q, 2),
                    "threshold_m3s": uc.flood_threshold_m3s,
                    "alert_issued": int(mean_q >= 0.87 * uc.flood_threshold_m3s),
                    "precipitation_mm": round(precip[idx], 2),
                    "soil_moisture": soil_daily[idx],
                }
            )
        hydrographs[uc.uc_id] = series

        cur_rain = precip[today_idx]
        cur_soil = soil_daily[today_idx]
        cur_tmax = round(tmax_series[today_idx], 1) if w_daily.get("temperature_2m_max") else None
        cur_tmin = round(tmin_series[today_idx], 1) if w_daily.get("temperature_2m_min") else None
        cur_wind = round(wind_series[today_idx], 1) if w_daily.get("wind_speed_10m_max") else None
        cur_wmo = wmo_raw[today_idx] if today_idx < len(wmo_raw) else None
        cur_condition = _describe_wmo_code(cur_wmo)
        cur_q = series[today_idx]["true_m3s"]
        rain_next_5d = float(sum(precip[today_idx : min(n_days, today_idx + 5)]))
        peak_q_5d = float(
            max(pt["hi90_m3s"] for pt in series[today_idx : min(n_days, today_idx + 5)])
        )
        mean_q_5d = float(
            max(pt["pred_m3s"] for pt in series[today_idx : min(n_days, today_idx + 5)])
        )

        ok_tel, tel_msg = validate_sensor_telemetry(cur_rain, cur_q, cur_soil)
        if not ok_tel:
            telemetry_warnings.append(f"{uc.uc_id}: {tel_msg}")

        discharge_ratio = peak_q_5d / max(1.0, uc.flood_threshold_m3s)
        rain_norm = float(np.clip(rain_next_5d / 150.0, 0.0, 1.0))
        exceed_norm = float(np.clip(max(discharge_ratio, 0.75 * rain_norm), 0.0, 1.0))
        # Pluvial/riverine proxy inundation % when live SAR tile isn't triggered
        inundation_pct_proxy = round(float(np.clip(exceed_norm * 65.0, 2.0, 75.0)), 2)
        alert_level = _compute_alert_level(uc, discharge_ratio, rain_next_5d)

        v_info = vuln_map[uc.uc_id]
        live_rows.append(
            {
                "uc_id": uc.uc_id,
                "uc_name": uc.uc_name,
                "district": uc.district,
                "lat": uc.lat,
                "lon": uc.lon,
                "rural_urban": uc.rural_urban,
                "gauge_density": uc.gauge_density,
                "wealth_quintile": uc.wealth_quintile,
                "population": uc.population,
                "vulnerability_index": v_info["vulnerability_index"],
                "exposure_index": v_info["exposure_index"],
                "female_phone_ownership_pct": uc.female_phone_ownership_pct,
                "primary_language": uc.primary_language,
                "flood_threshold_m3s": uc.flood_threshold_m3s,
                "current_date": dates[today_idx],
                "current_rain_mm": round(cur_rain, 2),
                "rain_next_5d_mm": round(rain_next_5d, 2),
                "temp_max_c": cur_tmax,
                "temp_min_c": cur_tmin,
                "wind_max_kmh": cur_wind,
                "weather_condition": cur_condition,
                "current_soil_moisture": cur_soil,
                "current_discharge_m3s": round(cur_q, 2),
                "forecast_mean_5d_m3s": round(mean_q_5d, 2),
                "forecast_peak_5d_m3s": round(peak_q_5d, 2),
                "discharge_ratio": round(discharge_ratio, 4),
                "forecast_exceedance_norm": round(exceed_norm, 4),
                "sar_inundation_pct": inundation_pct_proxy,
                "sar_inundation_norm": round(float(np.clip(inundation_pct_proxy / 75.0, 0.0, 1.0)), 4),
                "alert_level": alert_level,
                "offline_cascade_required": uc.female_phone_ownership_pct < 0.75,
                "telemetry_valid": ok_tel,
            }
        )

    live_df = pd.DataFrame(live_rows)
    scored_live = compute_priority_scores(live_df)
    opt_live = optimize_relief_allocation(
        scored_live,
        total_relief_packs=28000,
        min_district_coverage_floor=0.22,
        min_q1_q2_budget_share=0.50,
    )

    ref_rain = generate_monsoon_timeseries(2020, seed=42)["rainfall_mm"].to_numpy()
    live_drift = compute_psi_drift(ref_rain, np.asarray(all_live_rains, dtype=float))

    lvl3_cnt = sum(1 for r in live_rows if r["alert_level"] == "LEVEL-3 EVACUATE")
    lvl2_cnt = sum(1 for r in live_rows if r["alert_level"] == "LEVEL-2 WATCH")
    max_r5d = max(r["rain_next_5d_mm"] for r in live_rows)
    if lvl3_cnt > 0:
        synoptic_bulletin = (
            f"Flood Emergency Advisory: {lvl3_cnt} union council(s) exceed critical discharge/rainfall thresholds; "
            f"PDMA duty-officer sign-off required before public warning dispatch."
        )
    elif lvl2_cnt > 0 or max_r5d >= 20.0:
        synoptic_bulletin = (
            f"Pre-Alert Watch: Elevated river flow or approaching rainfall (up to {max_r5d:.1f} mm over 5 days) "
            f"detected across {lvl2_cnt} union council(s) in Sindh."
        )
    else:
        synoptic_bulletin = (
            "Normal Outlook: Dry continental air prevails across Sindh with negligible 5-day rainfall forecast "
            "and no active river flood warnings."
        )

    return {
        "source": "Open-Meteo Weather Forecast API + Open-Meteo Global Flood API (GloFAS v4)",
        "synoptic_bulletin": synoptic_bulletin,
        "fetched_at_utc": datetime.now(timezone.utc).isoformat(),
        "timezone": "Asia/Karachi",
        "window": {
            "start_date": weather_items[0]["daily"]["time"][0],
            "current_date": weather_items[0]["daily"]["time"][today_idx],
            "end_date": weather_items[0]["daily"]["time"][-1],
            "past_days": past_days,
            "forecast_days": forecast_days,
        },
        "telemetry_warnings": telemetry_warnings,
        "drift_vs_monsoon_baseline": live_drift,
        "summary": {
            "uc_count": len(live_rows),
            "level3_count": sum(1 for r in live_rows if r["alert_level"] == "LEVEL-3 EVACUATE"),
            "level2_count": sum(1 for r in live_rows if r["alert_level"] == "LEVEL-2 WATCH"),
            "level1_count": sum(1 for r in live_rows if r["alert_level"] == "LEVEL-1 NORMAL"),
            "max_discharge_m3s": round(max(r["forecast_peak_5d_m3s"] for r in live_rows), 2),
            "max_rain_5d_mm": round(max(r["rain_next_5d_mm"] for r in live_rows), 2),
        },
        "union_councils": live_rows,
        "relief_optimization": opt_live,
        "hydrographs": hydrographs,
    }
