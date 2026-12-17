"""Offline unit tests for live Open-Meteo Weather & GloFAS v4 integration."""

from __future__ import annotations

import json
from typing import Any

import httpx
from fastapi.testclient import TestClient

from nigehbaan.api import main as api_main
from nigehbaan.data.open_meteo import fetch_live_sindh_snapshot
from nigehbaan.data.sindh_catalog import get_sindh_union_councils


def _make_mock_transport() -> httpx.MockTransport:
    ucs = get_sindh_union_councils()
    n_days = 20
    dates = [f"2026-08-{d:02d}" for d in range(1, n_days + 1)]
    hourly_times = [f"{d}T{h:02d}:00" for d in dates for h in range(24)]

    def handler(request: httpx.Request) -> httpx.Response:
        if "api.open-meteo.com" in str(request.url):
            payload: list[dict[str, Any]] = []
            for idx, uc in enumerate(ucs):
                precip = [12.0 if uc.district == "Dadu" else 2.5 for _ in range(n_days)]
                if idx == 0:
                    precip[14] = 48.0
                    precip[15] = 65.0
                soil = [0.28 if uc.district == "Dadu" else 0.14 for _ in hourly_times]
                payload.append(
                    {
                        "latitude": uc.lat,
                        "longitude": uc.lon,
                        "daily": {"time": dates, "precipitation_sum": precip},
                        "hourly": {"time": hourly_times, "soil_moisture_0_to_7cm": soil},
                    }
                )
            return httpx.Response(200, text=json.dumps(payload))

        if "flood-api.open-meteo.com" in str(request.url):
            payload = []
            for uc in ucs:
                base_q = uc.baseline_discharge_m3s
                if uc.uc_id == "UC-DAD-01":
                    q_mean = [base_q * 1.1] * 14 + [920.0, 960.0, 1010.0, 950.0, 880.0, 800.0]
                else:
                    q_mean = [base_q * 0.65 for _ in range(n_days)]
                payload.append(
                    {
                        "latitude": uc.lat,
                        "longitude": uc.lon,
                        "daily": {
                            "time": dates,
                            "river_discharge": q_mean,
                            "river_discharge_mean": q_mean,
                            "river_discharge_max": [round(v * 1.15, 2) for v in q_mean],
                            "river_discharge_min": [round(v * 0.85, 2) for v in q_mean],
                        },
                    }
                )
            return httpx.Response(200, text=json.dumps(payload))

        return httpx.Response(404)

    return httpx.MockTransport(handler)


def test_fetch_live_sindh_snapshot_with_mock_open_meteo():
    ucs = get_sindh_union_councils()
    with httpx.Client(transport=_make_mock_transport()) as client:
        snap = fetch_live_sindh_snapshot(profiles=ucs, client=client)

    assert snap["summary"]["uc_count"] == 24
    assert snap["summary"]["level3_count"] >= 1
    assert snap["telemetry_warnings"] == []
    assert snap["relief_optimization"]["fairness_constrained"]["districts_zero_allocation"] == 0
    assert snap["relief_optimization"]["fairness_constrained"]["q1_q2_budget_share"] >= 0.48
    assert len(snap["hydrographs"]["UC-DAD-01"]) == 20


def test_live_api_endpoints(monkeypatch):
    api_main._LIVE_CACHE["data"] = None
    api_main._LIVE_CACHE["expires_at"] = None

    def fake_fetch(profiles=None, **kwargs):
        with httpx.Client(transport=_make_mock_transport()) as client:
            return fetch_live_sindh_snapshot(profiles=profiles, client=client)

    monkeypatch.setattr(api_main, "fetch_live_sindh_snapshot", fake_fetch)

    client = TestClient(api_main.app)
    r_all = client.get("/api/live/sindh")
    assert r_all.status_code == 200
    body = r_all.json()
    assert body["summary"]["uc_count"] == 24
    assert "UC-SUK-02" in body["hydrographs"]

    r_uc = client.get("/api/live/uc/UC-DAD-01")
    assert r_uc.status_code == 200
    assert r_uc.json()["union_council"]["uc_id"] == "UC-DAD-01"
    assert len(r_uc.json()["hydrograph"]) == 20

    r_missing = client.get("/api/live/uc/UC-UNKNOWN")
    assert r_missing.status_code == 404
