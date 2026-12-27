"""Nigehbaan FastAPI Backend — Governed Flood Early Warning & Equitable Relief API."""

from __future__ import annotations

import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import httpx
import pandas as pd
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from nigehbaan.data.dataset_registry import get_dataset_registry
from nigehbaan.data.open_meteo import fetch_live_sindh_snapshot
from nigehbaan.data.sindh_catalog import generate_monsoon_timeseries, get_sindh_union_councils
from nigehbaan.data.sindh_districts import get_sindh_districts_summary
from nigehbaan.evaluation.literature_review import get_literature_review
from nigehbaan.evaluation.run_replay import run_full_evaluation
from nigehbaan.governance.alerts import GrievanceChannel, generate_inclusive_alert_packet
from nigehbaan.governance.audit_log import TamperEvidentAuditLog
from nigehbaan.governance.auth import authenticate_user, list_public_roles, verify_session_token
from nigehbaan.governance.dispatcher import DispatchTargets, dispatch_realtime_alert
from nigehbaan.governance.documentation_forms import (
    build_pipeline_comparison,
    get_dataset_governance_form,
    get_model_documentation_forms,
)
from nigehbaan.governance.hitl_workflow import DecisionAction, HITLDecisionManager, Role
from nigehbaan.governance.institutional import build_institutional_overview, get_seed_interventions
from nigehbaan.governance.justification_guard import evaluate_justification
from nigehbaan.governance.monitoring import compute_live_realtime_drift
from nigehbaan.governance.red_team import run_red_team_suite, validate_sensor_telemetry
from nigehbaan.governance.traceability import get_artifact_manifests
from nigehbaan.models.flood_detection_suite import get_flood_detection_suite, run_live_flood_inference
from nigehbaan.models.relief_optimizer import compute_priority_scores, optimize_relief_allocation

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
_LIVE_TTL = timedelta(minutes=30)
_LIVE_DISK_CACHE_PATH = Path(__file__).resolve().parents[2] / "artifacts" / "live_sindh_last.json"
_DEFAULT_LOG_PATH = Path(__file__).resolve().parents[2] / "logs" / "audit_ledger.jsonl"
_AUDIT_LOG = TamperEvidentAuditLog(
    storage_path=os.environ.get("NIGEHBAAN_AUDIT_LOG_PATH") or _DEFAULT_LOG_PATH
)
_HITL_MANAGER = HITLDecisionManager(_AUDIT_LOG)
_GRIEVANCE_CHANNEL = GrievanceChannel(_AUDIT_LOG)
_PROFILES = {p.uc_id: p for p in get_sindh_union_councils()}
_INTERVENTIONS: list[dict[str, Any]] = get_seed_interventions()
_TRAIN_DF_CACHE: dict[str, Any] = {}


def _get_train_df() -> Any:
    if "df" not in _TRAIN_DF_CACHE:
        import pandas as pd

        _TRAIN_DF_CACHE["df"] = pd.concat(
            [generate_monsoon_timeseries(yr, seed=42) for yr in (2018, 2019, 2020)],
            ignore_index=True,
        )
    return _TRAIN_DF_CACHE["df"]


def _get_eval() -> dict[str, Any]:
    if not _EVAL_CACHE:
        _EVAL_CACHE.update(run_full_evaluation(seed=42))
    return _EVAL_CACHE


def _load_disk_live_cache() -> dict[str, Any] | None:
    if not _LIVE_DISK_CACHE_PATH.exists():
        return None
    try:
        return json.loads(_LIVE_DISK_CACHE_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def _save_disk_live_cache(payload: dict[str, Any]) -> None:
    if os.environ.get("PYTEST_CURRENT_TEST"):
        return
    try:
        _LIVE_DISK_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
        _LIVE_DISK_CACHE_PATH.write_text(json.dumps(payload), encoding="utf-8")
    except OSError:
        pass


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
            return {**cached, "stale_cache_warning": f"Live refresh rate-limited or unavailable ({exc}); serving cached real telemetry."}
        disk_cached = _load_disk_live_cache()
        if disk_cached is not None:
            _LIVE_CACHE["data"] = disk_cached
            _LIVE_CACHE["expires_at"] = now + timedelta(minutes=5)
            return {
                **disk_cached,
                "stale_cache_warning": (
                    f"Upstream Open-Meteo rate-limited/unavailable ({exc}); "
                    f"serving last verified real Open-Meteo + PMD FFD capture ({disk_cached.get('fetched_at_utc', 'cached')})."
                ),
            }
        raise HTTPException(
            status_code=502,
            detail=f"Unable to fetch live Open-Meteo data: {exc}",
        ) from exc
    _LIVE_CACHE["data"] = live
    _LIVE_CACHE["expires_at"] = now + _LIVE_TTL
    _save_disk_live_cache(live)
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


class JustificationCheckRequest(BaseModel):
    justification: str


class LoginRequest(BaseModel):
    username: str
    password: str


class LivePredictRequest(BaseModel):
    model_id: str | None = None
    uc_id: str = "UC-DAD-01"
    scenario: str = "historical_2022"
    vv_shift_db: float = 0.0
    vh_shift_db: float = 0.0
    rainfall_5d_mm: float = 165.0
    soil_moisture: float = 0.84
    hand_offset_m: float = 0.0
    slope_deg_override: float | None = None
    apply_speckle_filter: bool = True
    threshold: float | None = None
    governance_enabled: bool = True
    custom_vv_grid: list[list[float]] | None = None
    custom_vh_grid: list[list[float]] | None = None


class InterventionRequest(BaseModel):
    agency: str
    district: str
    action_type: str
    units_deployed: str
    note: str
    officer_id: str
    officer_role: Role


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


@app.get("/api/live/relief-plan")
def get_live_relief_plan(stock_packs: int = 28000) -> dict[str, Any]:
    """Run real HiGHS fairness LP on today's 24 live Sindh stations for a given warehouse stock."""
    clamped = max(500, min(50000, int(stock_packs)))
    live = _get_live_sindh(refresh=False)
    live_df = pd.DataFrame(live["union_councils"])
    scored = compute_priority_scores(live_df)
    return optimize_relief_allocation(
        scored,
        total_relief_packs=clamped,
        min_district_coverage_floor=0.22,
        min_q1_q2_budget_share=0.50,
    )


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


@app.get("/api/auth/roles")
def auth_roles() -> dict[str, Any]:
    """List institutional RBAC roles, permissions, and MVP demo accounts."""
    return {"roles": list_public_roles(), "mode": "MVP_HMAC_SESSION_RBAC"}


@app.post("/api/auth/login")
def auth_login(req: LoginRequest) -> dict[str, Any]:
    """Authenticate an institutional user and return a signed session token."""
    try:
        return authenticate_user(req.username, req.password, audit_log=_AUDIT_LOG)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@app.post("/api/auth/logout")
def auth_logout(x_auth_token: str | None = Header(default=None)) -> dict[str, Any]:
    """Record explicit sign-out in the tamper-evident audit ledger."""
    if x_auth_token:
        try:
            claims = verify_session_token(x_auth_token)
            _AUDIT_LOG.append(
                event_type="USER_SIGNED_OUT",
                actor_id=claims["officer_id"],
                actor_role=claims["role"],
                payload={"agency": claims["agency"]},
            )
        except PermissionError:
            pass
    return {"signed_out": True}


@app.post("/api/hitl/decision")
def submit_hitl_decision(
    req: DecisionSubmitRequest,
    x_auth_token: str | None = Header(default=None),
) -> dict[str, Any]:
    profile = _PROFILES.get(req.uc_id)
    if profile is None:
        raise HTTPException(status_code=404, detail=f"Unknown union council: {req.uc_id}")
    effective_officer_id = req.officer_id
    effective_role = req.officer_role
    if x_auth_token:
        try:
            claims = verify_session_token(x_auth_token)
            effective_officer_id = claims["officer_id"]
            effective_role = Role(claims["role"])
        except PermissionError as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc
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
            officer_id=effective_officer_id,
            officer_role=effective_role,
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
        "stock_status": _HITL_MANAGER.stock_status(),
    }


@app.get("/api/hitl/decisions")
def list_decisions() -> dict[str, Any]:
    return {
        "decisions": _HITL_MANAGER.list_decisions(),
        "governance_kpis": _HITL_MANAGER.governance_metrics(),
        "stock_status": _HITL_MANAGER.stock_status(),
    }


@app.get("/api/hitl/stock")
def get_hitl_stock() -> dict[str, Any]:
    """Return current PDMA Sindh warehouse stock limit and remaining kits."""
    return _HITL_MANAGER.stock_status()


@app.get("/api/audit/verify")
def verify_audit_chain() -> dict[str, Any]:
    ok, msg = _AUDIT_LOG.verify_chain()
    return {
        "verified": ok,
        "message": msg,
        "entry_count": len(_AUDIT_LOG),
        "log_file": str(_AUDIT_LOG.storage_path) if _AUDIT_LOG.storage_path else "in-memory",
        "manifests": get_artifact_manifests(),
        "entries": _AUDIT_LOG.list_entries(),
    }


@app.get("/api/audit/logs")
def search_audit_logs(q: str = "", event_type: str = "") -> dict[str, Any]:
    ok, msg = _AUDIT_LOG.verify_chain()
    entries = _AUDIT_LOG.search_entries(query=q, event_type=event_type)
    return {
        "verified": ok,
        "message": msg,
        "entry_count": len(_AUDIT_LOG),
        "matched_count": len(entries),
        "log_file": str(_AUDIT_LOG.storage_path) if _AUDIT_LOG.storage_path else "in-memory",
        "manifests": get_artifact_manifests(),
        "entries": entries,
    }


@app.get("/api/audit/trace/{identifier}")
def trace_decision_or_entry(identifier: str) -> dict[str, Any]:
    matched = _AUDIT_LOG.find_by_trace(identifier)
    if not matched:
        raise HTTPException(status_code=404, detail=f"No audit entry found for trace identifier: {identifier}")
    traceback = next(
        (m["payload"]["lineage"] for m in reversed(matched) if isinstance(m.get("payload", {}).get("lineage"), dict)),
        None,
    )
    return {
        "identifier": identifier,
        "manifests": get_artifact_manifests(),
        "matched_entries": matched,
        "traceback": traceback,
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


@app.post("/api/governance/check-justification")
def check_justification_quality(req: JustificationCheckRequest) -> dict[str, Any]:
    """Run live NLP + OOD cosine-similarity governance check on an officer justification."""
    return evaluate_justification(req.justification)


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


@app.get("/api/districts/sindh")
def get_sindh_districts(season: str = "2022") -> dict[str, Any]:
    """Return all 30 Sindh districts with demographics, vulnerability & schematic GeoJSON."""
    return get_sindh_districts_summary(season=season)


@app.get("/api/datasets/catalog")
def get_datasets_catalog() -> dict[str, Any]:
    """Return immutable 18-field dataset registry and lineage DAG."""
    return get_dataset_registry()


@app.get("/api/research/literature")
def get_research_literature() -> dict[str, Any]:
    """Return 10 verified peer-reviewed / preprint research papers & model selection rationale."""
    return get_literature_review()


@app.get("/api/models/comparison")
def get_models_comparison() -> dict[str, Any]:
    """Return 3-model flood detection benchmark (Spatial U-Net CNN, XGBoost, Random Forest)."""
    return get_flood_detection_suite()


@app.post("/api/models/live-predict")
def run_model_live_predict(req: LivePredictRequest) -> dict[str, Any]:
    """Execute actual trained model inference returning all 9 visible pipeline stages."""
    try:
        return run_live_flood_inference(
            model_id=req.model_id,
            uc_id=req.uc_id,
            scenario=req.scenario,
            vv_shift_db=req.vv_shift_db,
            vh_shift_db=req.vh_shift_db,
            rainfall_5d_mm=req.rainfall_5d_mm,
            soil_moisture=req.soil_moisture,
            hand_offset_m=req.hand_offset_m,
            slope_deg_override=req.slope_deg_override,
            apply_speckle_filter=req.apply_speckle_filter,
            threshold=req.threshold,
            governance_enabled=req.governance_enabled,
            custom_vv_grid=req.custom_vv_grid,
            custom_vh_grid=req.custom_vh_grid,
            audit_log=_AUDIT_LOG,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/monitoring/drift")
def get_drift_monitoring() -> dict[str, Any]:
    """Return multi-feature PSI + KS-test drift reports with 9-point investigations."""
    ev = _get_eval()
    return {"drift_events": ev.get("drift_investigations", [])}


@app.get("/api/monitoring/live-drift")
def get_live_drift_monitoring(refresh: bool = False) -> dict[str, Any]:
    """Compute REAL-TIME drift directly from live Open-Meteo, GloFAS v4 & PMD FFD gauge data."""
    live = _get_live_sindh(refresh=refresh)
    report = compute_live_realtime_drift(live, _get_train_df())
    ev = _get_eval()
    return {
        **report,
        "archive_events": ev.get("drift_investigations", []),
    }


@app.get("/api/monitoring/missed-detections")
def get_missed_detections() -> dict[str, Any]:
    """Return real false-negative (missed flood) cases with measured evidence."""
    suite = get_flood_detection_suite()
    return {
        "model_id": suite["best_model_id"],
        "model_name": suite["best_model_name"],
        "cases": suite.get("missed_detection_cases", []),
        "summary": suite.get("missed_detection_summary", []),
    }


@app.get("/api/institutional/overview")
def get_institutional_overview(season: str = "2022") -> dict[str, Any]:
    """Return NDMA (National NEOC) & PDMA Sindh (PEOC) operational integration overview."""
    return build_institutional_overview(season=season, interventions=_INTERVENTIONS)


@app.post("/api/institutional/interventions")
def create_intervention(
    req: InterventionRequest,
    x_auth_token: str | None = Header(default=None),
) -> dict[str, Any]:
    """Log an audited DDMA/PDMA/NDMA field intervention (RBAC-enforced)."""
    effective_officer_id = req.officer_id.strip()
    effective_role = req.officer_role
    if x_auth_token:
        try:
            claims = verify_session_token(x_auth_token)
            effective_officer_id = claims["officer_id"]
            effective_role = Role(claims["role"])
        except PermissionError as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc
    allowed = {Role.NDMA_ADMINISTRATOR, Role.PDMA_DUTY_OFFICER, Role.DDMA_OFFICER}
    if effective_role not in allowed:
        raise HTTPException(
            status_code=403,
            detail=f"RBAC Violation: Role '{effective_role.value}' cannot log field interventions.",
        )
    if len(req.note.strip()) < 10:
        raise HTTPException(status_code=422, detail="Intervention note must be at least 10 characters.")
    iid = f"INT-LIVE-{len(_INTERVENTIONS) + 1:03d}"
    rec = {
        "intervention_id": iid,
        "agency": req.agency.strip(),
        "district": req.district.strip(),
        "action_type": req.action_type.strip(),
        "units_deployed": req.units_deployed.strip(),
        "status": "LOGGED",
        "logged_by": effective_officer_id,
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "note": req.note.strip(),
    }
    entry = _AUDIT_LOG.append(
        event_type="INSTITUTIONAL_INTERVENTION_LOGGED",
        actor_id=effective_officer_id,
        actor_role=effective_role.value,
        payload=dict(rec),
    )
    rec["audit_seq"] = entry.seq
    rec["audit_hash"] = entry.entry_hash
    _INTERVENTIONS.insert(0, rec)
    return {"intervention": rec}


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
