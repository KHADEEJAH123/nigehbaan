"""Nigehbaan FastAPI Backend — Governed Flood Early Warning & Equitable Relief API."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from nigehbaan.data.open_meteo import fetch_live_sindh_snapshot
from nigehbaan.data.sindh_catalog import get_sindh_union_councils
from nigehbaan.evaluation.run_replay import run_full_evaluation
from nigehbaan.governance.alerts import GrievanceChannel, generate_inclusive_alert_packet
from nigehbaan.governance.audit_log import TamperEvidentAuditLog
from nigehbaan.governance.dispatcher import DispatchTargets, dispatch_realtime_alert
from nigehbaan.governance.documentation_forms import (
    build_pipeline_comparison,
    get_dataset_governance_form,
    get_model_documentation_forms,
)
from nigehbaan.governance.hitl_workflow import DecisionAction, HITLDecisionManager, Role
from nigehbaan.governance.red_team import run_red_team_suite, validate_sensor_telemetry

app = FastAPI(
    title="Nigehbaan Governed Flood Early-Warning API",
    version="1.0.0",
    description=(
        "Human-in-the-Loop AI decision-support API aligned with NIST AI RMF 1.0, "
        "ISO/IEC 42001:2023, and Pakistan National AI Policy 2025."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory operational state seeded deterministically on startup
_EVAL_CACHE: dict[str, Any] = {}
_LIVE_CACHE: dict[str, Any] = {"data": None, "expires_at": None}
_LIVE_TTL = timedelta(minutes=10)
_AUDIT_LOG = TamperEvidentAuditLog()
_HITL_MANAGER = HITLDecisionManager(_AUDIT_LOG)
_GRIEVANCE_CHANNEL = GrievanceChannel(_AUDIT_LOG)
_PROFILES = {p.uc_id: p for p in get_sindh_union_councils()}


def _get_eval() -> dict[str, Any]:
    if not _EVAL_CACHE:
        _EVAL_CACHE.update(run_full_evaluation(seed=42))
    return _EVAL_CACHE


def _get_live_sindh(refresh: bool = False) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    cached = _LIVE_CACHE["data"]
    expires = _LIVE_CACHE["expires_at"]
    if not refresh and cached is not None and expires is not None and now < expires:
        return cached
    try:
        live = fetch_live_sindh_snapshot(list(_PROFILES.values()))
    except (httpx.HTTPError, ValueError) as exc:
        if cached is not None:
            return {**cached, "stale_cache_warning": f"Live refresh failed: {exc}"}
        raise HTTPException(
            status_code=502,
            detail=f"Unable to fetch live Open-Meteo data: {exc}",
        ) from exc
    _LIVE_CACHE["data"] = live
    _LIVE_CACHE["expires_at"] = now + _LIVE_TTL
    return live


class DecisionSubmitRequest(BaseModel):
    uc_id: str
    decision_type: str = "FLOOD_WARNING_AND_RELIEF"
    ai_recommended_level: str = "LEVEL-3 EVACUATE"
    ai_recommended_packs: int = Field(ge=0)
    human_action: DecisionAction
    final_level: str
    final_packs: int = Field(ge=0)
    justification: str
    officer_id: str
    officer_role: Role
    sender_id: str = "PDMA-SINDH-VERIFIED"
    extra_metadata: dict[str, Any] | None = None
    notify_ntfy_topic: str | None = None
    notify_webhook_url: str | None = None
    notify_telegram_bot_token: str | None = None
    notify_telegram_chat_id: str | None = None


class AlertDispatchRequest(BaseModel):
    uc_name: str = "Johi Town & Kirthar Foothills"
    district: str = "Dadu"
    warning_level: str = "LEVEL-3 EVACUATE"
    verification_token: str = "PDMA-VERIFIED"
    title: str | None = None
    message: str
    urdu_summary: str = ""
    ntfy_topic: str | None = None
    webhook_url: str | None = None
    telegram_bot_token: str | None = None
    telegram_chat_id: str | None = None


class AlertTestRequest(BaseModel):
    ntfy_topic: str | None = None
    webhook_url: str | None = None
    telegram_bot_token: str | None = None
    telegram_chat_id: str | None = None


class GrievanceRequest(BaseModel):
    uc_id: str
    district: str
    category: str
    language: str = "Sindhi"
    description: str


class TelemetryCheckRequest(BaseModel):
    rainfall_mm: float
    discharge_m3s: float
    soil_moisture: float


@app.get("/api/health")
def health() -> dict[str, Any]:
    ok, msg = _AUDIT_LOG.verify_chain()
    return {"status": "ok", "system": "Nigehbaan v1.0.0", "audit_chain_verified": ok, "audit_msg": msg}


@app.get("/api/evaluation")
def get_evaluation() -> dict[str, Any]:
    return _get_eval()


@app.get("/api/live/sindh")
def get_live_sindh(refresh: bool = False) -> dict[str, Any]:
    """Fetch real-time Open-Meteo Weather & GloFAS v4 flood telemetry for all 24 Sindh UCs."""
    return _get_live_sindh(refresh=refresh)


@app.get("/api/live/uc/{uc_id}")
def get_live_uc(uc_id: str, refresh: bool = False) -> dict[str, Any]:
    """Fetch real-time 20-day weather & GloFAS river discharge series for a specific union council."""
    if uc_id not in _PROFILES:
        raise HTTPException(status_code=404, detail=f"Unknown union council: {uc_id}")
    live = _get_live_sindh(refresh=refresh)
    uc_row = next(r for r in live["union_councils"] if r["uc_id"] == uc_id)
    return {
        "source": live["source"],
        "fetched_at_utc": live["fetched_at_utc"],
        "union_council": uc_row,
        "hydrograph": live["hydrographs"][uc_id],
    }


@app.post("/api/hitl/decision")
def submit_hitl_decision(req: DecisionSubmitRequest) -> dict[str, Any]:
    profile = _PROFILES.get(req.uc_id)
    if profile is None:
        raise HTTPException(status_code=404, detail=f"Unknown union council: {req.uc_id}")
    try:
        rec = _HITL_MANAGER.submit_decision(
            uc_id=req.uc_id,
            uc_name=profile.uc_name,
            district=profile.district,
            decision_type=req.decision_type,
            ai_recommended_level=req.ai_recommended_level,
            ai_recommended_packs=req.ai_recommended_packs,
            human_action=req.human_action,
            final_level=req.final_level,
            final_packs=req.final_packs,
            justification=req.justification,
            officer_id=req.officer_id,
            officer_role=req.officer_role,
            sender_id=req.sender_id,
            extra_metadata=req.extra_metadata,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    alert_pkt = generate_inclusive_alert_packet(
        uc_id=profile.uc_id,
        uc_name=profile.uc_name,
        district=profile.district,
        warning_level=rec.final_level,
        lead_days=3,
        expected_peak_m3s=profile.flood_threshold_m3s * 1.18,
        uncertainty_lo_m3s=profile.flood_threshold_m3s * 1.02,
        uncertainty_hi_m3s=profile.flood_threshold_m3s * 1.34,
        female_phone_ownership_pct=profile.female_phone_ownership_pct,
        sender_id=rec.sender_id,
        verification_token=rec.verification_token,
    )
    targets = DispatchTargets.with_env_defaults(
        ntfy_topic=req.notify_ntfy_topic,
        webhook_url=req.notify_webhook_url,
        telegram_bot_token=req.notify_telegram_bot_token,
        telegram_chat_id=req.notify_telegram_chat_id,
    )
    dispatch_res = None
    if targets.has_any():
        try:
            dispatch_res = dispatch_realtime_alert(
                title=f"[PDMA-SINDH-VERIFIED] {rec.final_level}: {profile.uc_name} ({profile.district})",
                message=alert_pkt.sms_english,
                urdu_summary=alert_pkt.sms_urdu,
                warning_level=rec.final_level,
                verification_token=rec.verification_token,
                uc_name=profile.uc_name,
                district=profile.district,
                targets=targets,
                audit_log=_AUDIT_LOG,
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    return {
        "decision": rec.to_dict(),
        "alert_packet": alert_pkt.to_dict(),
        "realtime_dispatch": dispatch_res,
        "governance_kpis": _HITL_MANAGER.governance_metrics(),
    }


@app.get("/api/hitl/decisions")
def list_decisions() -> dict[str, Any]:
    return {
        "decisions": _HITL_MANAGER.list_decisions(),
        "governance_kpis": _HITL_MANAGER.governance_metrics(),
    }


@app.get("/api/audit/verify")
def verify_audit_chain() -> dict[str, Any]:
    ok, msg = _AUDIT_LOG.verify_chain()
    return {
        "verified": ok,
        "message": msg,
        "entry_count": len(_AUDIT_LOG),
        "entries": _AUDIT_LOG.list_entries(),
    }


@app.post("/api/grievances")
def submit_grievance(req: GrievanceRequest) -> dict[str, Any]:
    try:
        ticket = _GRIEVANCE_CHANNEL.submit_grievance(
            uc_id=req.uc_id,
            district=req.district,
            category=req.category,
            language=req.language,
            description=req.description,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"ticket": ticket.to_dict()}


@app.get("/api/grievances")
def list_grievances() -> dict[str, Any]:
    return {"grievances": _GRIEVANCE_CHANNEL.list_grievances()}


@app.get("/api/governance/red-team")
def red_team() -> dict[str, Any]:
    return run_red_team_suite()


@app.get("/api/governance/comparison")
def governance_comparison() -> dict[str, Any]:
    return build_pipeline_comparison(_get_eval())


@app.get("/api/governance/forms")
def governance_forms() -> dict[str, Any]:
    ev = _get_eval()
    return {
        "dataset_form": get_dataset_governance_form(ev),
        "model_forms": get_model_documentation_forms(ev),
    }


@app.post("/api/governance/telemetry-check")
def check_telemetry(req: TelemetryCheckRequest) -> dict[str, Any]:
    ok, msg = validate_sensor_telemetry(req.rainfall_mm, req.discharge_m3s, req.soil_moisture)
    return {"valid": ok, "message": msg}


@app.post("/api/alerts/dispatch")
def dispatch_alert_endpoint(req: AlertDispatchRequest) -> dict[str, Any]:
    targets = DispatchTargets.with_env_defaults(
        ntfy_topic=req.ntfy_topic,
        webhook_url=req.webhook_url,
        telegram_bot_token=req.telegram_bot_token,
        telegram_chat_id=req.telegram_chat_id,
    )
    try:
        return dispatch_realtime_alert(
            title=req.title or f"[Nigehbaan] {req.warning_level}: {req.uc_name} ({req.district})",
            message=req.message,
            urdu_summary=req.urdu_summary,
            warning_level=req.warning_level,
            verification_token=req.verification_token,
            uc_name=req.uc_name,
            district=req.district,
            targets=targets,
            audit_log=_AUDIT_LOG,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/alerts/test")
def send_test_alert(req: AlertTestRequest) -> dict[str, Any]:
    targets = DispatchTargets.with_env_defaults(
        ntfy_topic=req.ntfy_topic,
        webhook_url=req.webhook_url,
        telegram_bot_token=req.telegram_bot_token,
        telegram_chat_id=req.telegram_chat_id,
    )
    try:
        return dispatch_realtime_alert(
            title="Nigehbaan Real-Time Alert Test (Sindh)",
            message=(
                "Test connection successful! When a PDMA Duty Officer signs an emergency flood alert "
                "for Dadu or any Sindh district, you will receive it here instantly."
            ),
            urdu_summary="نگہبان ٹیسٹ الرٹ: آپ کا فون/ڈیش بورڈ اب لائیو سیلاب وارننگ وصول کرنے کے لیے منسلک ہے۔",
            warning_level="LEVEL-2 WATCH",
            verification_token="TEST-VERIFIED",
            uc_name="Dadu Pilot",
            district="Dadu",
            targets=targets,
            audit_log=_AUDIT_LOG,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
