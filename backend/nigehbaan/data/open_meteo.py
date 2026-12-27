"""Live Real-Time Hydro-Meteorological Integration via Open-Meteo Weather & GloFAS Flood APIs.

Fetches real-time observed (past 14 days) and forecast (next 6 days) data for all 24
Sindh Union Councils without requiring API keys:
- Precipitation & soil moisture: Open-Meteo Weather Forecast API (ERA5/ECMWF/GFS blend)
- River discharge & ensemble spread: Open-Meteo Global Flood API (Copernicus GloFAS v4)
"""

from __future__ import annotations

import re
import time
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
from nigehbaan.models.flood_detection_suite import predict_live_sindh_batch
from nigehbaan.models.relief_optimizer import compute_priority_scores, optimize_relief_allocation

OPEN_METEO_WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_FLOOD_URL = "https://flood-api.open-meteo.com/v1/flood"
PMD_FFD_URL = "https://ffd.pmd.gov.pk/"

# Official PMD FFD Indus River Low-Flood threshold (~200,000 cusecs = 5,663.4 m3/s)
INDUS_LOW_FLOOD_CUSECS = 200_000
INDUS_LOW_FLOOD_M3S = 5663.4


def _is_indus_mainstem_uc(uc: UnionCouncilProfile) -> bool:
    name_l = uc.uc_name.lower()
    return (
        uc.district in {"Sukkur", "Hyderabad"}
        or "indus" in name_l
        or "manchar" in name_l
        or "kotri" in name_l
    )

SINDH_BARRAGES: list[dict[str, Any]] = [
    {"id": "BAR-GUDDU", "key": "Guddu", "name": "Guddu Barrage", "district": "Kashmore", "lat": 28.419, "lon": 69.708},
    {"id": "BAR-SUKKUR", "key": "Sukkur", "name": "Sukkur Barrage", "district": "Sukkur", "lat": 27.694, "lon": 68.847},
    {"id": "BAR-KOTRI", "key": "Kotri", "name": "Kotri Barrage", "district": "Jamshoro / Hyderabad", "lat": 25.435, "lon": 68.316},
]

_FFD_NODE_PATTERN = re.compile(
    r"<title[^>]*data-sch-title[^>]*>\s*(Guddu|Sukkur|Kotri)\s*[—–-]\s*([^,]+),\s*([\d,]+)\s*cusecs,\s*([^·]+)·\s*([^<]+)</title>",
    re.IGNORECASE,
)


def _parse_pmd_ffd_barrages(html: str) -> dict[str, dict[str, Any]]:
    """Extract official measured gauge readings (cusecs, status, trend, PKT time) from ffd.pmd.gov.pk."""
    parsed: dict[str, dict[str, Any]] = {}
    for m in _FFD_NODE_PATTERN.finditer(html):
        key = m.group(1).strip().title()
        status = m.group(2).strip()
        cusecs = int(m.group(3).replace(",", ""))
        trend = m.group(4).strip()
        observed_at = m.group(5).strip()
        parsed[key] = {
            "discharge_cusecs": cusecs,
            "discharge_m3s": round(cusecs / 35.3147, 1),
            "status": status,
            "trend": trend,
            "observed_at_pkt": observed_at,
        }
    return parsed


def fetch_live_indus_barrages(
    past_days: int = 3,
    forecast_days: int = 6,
    timeout_s: float = 15.0,
    client: httpx.Client | None = None,
) -> list[dict[str, Any]]:
    """Fetch REAL official measured barrage gauges from PMD FFD (ffd.pmd.gov.pk) + live weather."""
    lats = ",".join(f"{b['lat']:.4f}" for b in SINDH_BARRAGES)
    lons = ",".join(f"{b['lon']:.4f}" for b in SINDH_BARRAGES)

    owns_client = client is None
    http = client or httpx.Client(
        timeout=timeout_s,
        follow_redirects=True,
        verify=False,
        headers={"User-Agent": "Mozilla/5.0 (Nigehbaan Flood Governance MVP)"},
    )
    try:
        ffd_resp = http.get(PMD_FFD_URL)
        ffd_resp.raise_for_status()
        parsed = _parse_pmd_ffd_barrages(ffd_resp.text)
        if not parsed:
            return []

        w_map: dict[str, dict[str, Any]] = {}
        try:
            w_resp = http.get(
                OPEN_METEO_WEATHER_URL,
                params={
                    "latitude": lats,
                    "longitude": lons,
                    "current": "temperature_2m,relative_humidity_2m,precipitation",
                    "daily": "precipitation_sum",
                    "past_days": past_days,
                    "forecast_days": forecast_days,
                    "timezone": "Asia/Karachi",
                },
            )
            w_resp.raise_for_status()
            w_items = _normalize_batch_response(w_resp.json(), len(SINDH_BARRAGES))
            for b, wi in zip(SINDH_BARRAGES, w_items):
                wd = wi.get("daily", {})
                cur = wi.get("current", {})
                dates = wd.get("time", []) or []
                idx = min(past_days, max(0, len(dates) - 1))
                p_arr = _safe_float_series(wd.get("precipitation_sum"), len(dates))
                w_map[b["key"]] = {
                    "temp_c": round(float(cur.get("temperature_2m", 0.0) or 0.0), 1),
                    "humidity_pct": int(round(float(cur.get("relative_humidity_2m", 0) or 0))),
                    "rain_now_mm": round(float(cur.get("precipitation", 0.0) or 0.0), 1),
                    "rain_5d_mm": round(float(sum(p_arr[idx : idx + 5])), 1),
                }
        except (httpx.HTTPError, ValueError):
            w_map = {}
    finally:
        if owns_client:
            http.close()

    out: list[dict[str, Any]] = []
    for b in SINDH_BARRAGES:
        gauge = parsed.get(b["key"])
        if gauge is None:
            continue
        wx = w_map.get(b["key"], {"temp_c": 0.0, "humidity_pct": 0, "rain_now_mm": 0.0, "rain_5d_mm": 0.0})
        out.append(
            {
                "id": b["id"],
                "name": b["name"],
                "district": b["district"],
                "lat": b["lat"],
                "lon": b["lon"],
                "date": gauge["observed_at_pkt"],
                "discharge_cusecs": gauge["discharge_cusecs"],
                "discharge_m3s": gauge["discharge_m3s"],
                "status": gauge["status"],
                "trend": gauge["trend"],
                "observed_at_pkt": gauge["observed_at_pkt"],
                "forecast_min_5d_m3s": gauge["discharge_m3s"],
                "forecast_max_5d_m3s": gauge["discharge_m3s"],
                **wx,
                "data_kind": "MEASURED_GAUGE",
                "source": "Official PMD Flood Forecasting Division (ffd.pmd.gov.pk) — Measured Gauge",
                "source_url": PMD_FFD_URL,
            }
        )
    return out


def _get_with_retry(
    http: httpx.Client,
    url: str,
    params: dict[str, Any],
    max_attempts: int = 3,
) -> httpx.Response:
    """Perform GET with short backoff on HTTP 429/5xx transient upstream responses."""
    last_exc: Exception | None = None
    for attempt in range(max_attempts):
        resp = http.get(url, params=params)
        if resp.status_code not in {429, 502, 503, 504}:
            resp.raise_for_status()
            return resp
        try:
            resp.raise_for_status()
        except httpx.HTTPStatusError as exc:
            last_exc = exc
        if attempt < max_attempts - 1:
            retry_hdr = resp.headers.get("Retry-After", "")
            try:
                delay = min(3.0, max(0.8, float(retry_hdr)))
            except ValueError:
                delay = 1.0 * (attempt + 1)
            time.sleep(delay)
    assert last_exc is not None
    raise last_exc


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
        "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation",
        "daily": "precipitation_sum,temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset,wind_speed_10m_max",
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
        w_resp = _get_with_retry(http, OPEN_METEO_WEATHER_URL, params=weather_params)
        f_resp = _get_with_retry(http, OPEN_METEO_FLOOD_URL, params=flood_params)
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

    live_barrages: list[dict[str, Any]] = []
    if client is None:
        try:
            live_barrages = fetch_live_indus_barrages(timeout_s=timeout_s)
        except (httpx.HTTPError, ValueError):
            live_barrages = []
    official_indus_normal = bool(live_barrages) and all(
        b["discharge_cusecs"] < INDUS_LOW_FLOOD_CUSECS for b in live_barrages
    )

    for uc, w_item, f_item in zip(ucs, weather_items, flood_items):
        effective_threshold_m3s = (
            INDUS_LOW_FLOOD_M3S
            if (client is None and _is_indus_mainstem_uc(uc))
            else uc.flood_threshold_m3s
        )
        w_daily = w_item["daily"]
        f_daily = f_item["daily"]
        dates: list[str] = list(w_daily["time"])
        f_dates: list[str] = list(f_daily["time"])
        n_days = len(dates)

        precip = _safe_float_series(w_daily.get("precipitation_sum"), n_days)
        t_max = _safe_float_series(w_daily.get("temperature_2m_max"), n_days)
        t_min = _safe_float_series(w_daily.get("temperature_2m_min"), n_days)
        w_codes = w_daily.get("weather_code") or [0] * n_days
        wind_max = _safe_float_series(w_daily.get("wind_speed_10m_max"), n_days)
        sunrises = w_daily.get("sunrise") or [""] * n_days
        sunsets = w_daily.get("sunset") or [""] * n_days
        cur_weather = w_item.get("current") or {}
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
                    "threshold_m3s": effective_threshold_m3s,
                    "alert_issued": int(mean_q >= 0.87 * effective_threshold_m3s),
                    "precipitation_mm": round(precip[idx], 2),
                    "soil_moisture": soil_daily[idx],
                }
            )
        hydrographs[uc.uc_id] = series

        cur_rain = precip[today_idx]
        cur_soil = soil_daily[today_idx]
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

        discharge_ratio = peak_q_5d / max(1.0, effective_threshold_m3s)
        rain_norm = float(np.clip(rain_next_5d / 150.0, 0.0, 1.0))
        exceed_norm = float(np.clip(max(discharge_ratio, 0.75 * rain_norm), 0.0, 1.0))
        # Pluvial/riverine proxy inundation % when live SAR tile isn't triggered
        inundation_pct_proxy = round(float(np.clip(exceed_norm * 65.0, 2.0, 75.0)), 2)
        alert_level = _compute_alert_level(uc, discharge_ratio, rain_next_5d)
        if official_indus_normal and _is_indus_mainstem_uc(uc) and rain_next_5d < 50.0:
            alert_level = "LEVEL-1 NORMAL"
            gauge_cross_check = "Verified Normal against official PMD FFD barrage gauges (<200,000 cusecs)"
        else:
            gauge_cross_check = "Standard hydro-met evaluation"

        v_info = vuln_map[uc.uc_id]
        forecast_5d = [
            {
                "date": dates[i],
                "temp_max_c": round(t_max[i], 1),
                "temp_min_c": round(t_min[i], 1),
                "weather_code": int(w_codes[i] or 0) if i < len(w_codes) else 0,
                "rain_mm": round(precip[i], 1),
                "wind_max_kmh": round(wind_max[i], 1),
                "discharge_m3s": series[i]["pred_m3s"],
            }
            for i in range(today_idx, min(n_days, today_idx + 5))
        ]
        sr_str = str(sunrises[today_idx]) if today_idx < len(sunrises) else ""
        ss_str = str(sunsets[today_idx]) if today_idx < len(sunsets) else ""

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
                "flood_threshold_m3s": effective_threshold_m3s,
                "effective_threshold_m3s": effective_threshold_m3s,
                "gauge_cross_check": gauge_cross_check,
                "current_date": dates[today_idx],
                "current_temp_c": round(float(cur_weather.get("temperature_2m", t_max[today_idx])), 1),
                "current_humidity_pct": int(round(float(cur_weather.get("relative_humidity_2m", 50)))),
                "current_wind_kmh": round(float(cur_weather.get("wind_speed_10m", wind_max[today_idx])), 1),
                "current_weather_code": int(cur_weather.get("weather_code", w_codes[today_idx] if today_idx < len(w_codes) else 0) or 0),
                "today_temp_max_c": round(t_max[today_idx], 1),
                "today_temp_min_c": round(t_min[today_idx], 1),
                "sunrise": sr_str[-5:] if len(sr_str) >= 5 else "",
                "sunset": ss_str[-5:] if len(ss_str) >= 5 else "",
                "forecast_5d": forecast_5d,
                "current_rain_mm": round(cur_rain, 2),
                "rain_next_5d_mm": round(rain_next_5d, 2),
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

    live_ai = predict_live_sindh_batch(live_rows)
    per_uc_ai = live_ai["per_uc"]
    for row in live_rows:
        ai_info = per_uc_ai.get(row["uc_id"], {})
        row["ai_model_id"] = ai_info.get("ai_model_id", live_ai["best_model"]["model_id"])
        row["ai_flood_prob"] = ai_info.get("ai_flood_prob", 0.0)
        row["ai_flood_extent_pct"] = ai_info.get("ai_flood_extent_pct", 0.0)
        row["ai_risk_tier"] = ai_info.get("ai_risk_tier", "Low Risk")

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

    return {
        "source": "Open-Meteo Weather Forecast API + Open-Meteo Global Flood API (GloFAS v4) + PMD FFD Official Gauges",
        "fetched_at_utc": datetime.now(timezone.utc).isoformat(),
        "timezone": "Asia/Karachi",
        "official_indus_normal": official_indus_normal,
        "active_live_model": live_ai["best_model"],
        "window": {
            "start_date": weather_items[0]["daily"]["time"][0],
            "current_date": weather_items[0]["daily"]["time"][today_idx],
            "end_date": weather_items[0]["daily"]["time"][-1],
            "past_days": past_days,
            "forecast_days": forecast_days,
        },
        "telemetry_warnings": telemetry_warnings,
        "drift_vs_monsoon_baseline": live_drift,
        "barrages": live_barrages,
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
