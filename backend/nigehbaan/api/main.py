"""Nigehbaan FastAPI Backend — Governed Flood Early Warning & Equitable Relief API."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from nigehbaan.data.sindh_catalog import get_sindh_union_councils
from nigehbaan.evaluation.run_replay import run_full_evaluation
from nigehbaan.governance.alerts import GrievanceChannel, generate_inclusive_alert_packet
from nigehbaan.governance.audit_log import TamperEvidentAuditLog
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
_AUDIT_LOG = TamperEvidentAuditLog()
_HITL_MANAGER = HITLDecisionManager(_AUDIT_LOG)
_GRIEVANCE_CHANNEL = GrievanceChannel(_AUDIT_LOG)
_PROFILES = {p.uc_id: p for p in get_sindh_union_councils()}


def _get_eval() -> dict[str, Any]:
    if not _EVAL_CACHE:
        _EVAL_CACHE.update(run_full_evaluation(seed=42))
    return _EVAL_CACHE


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
    return {
        "decision": rec.to_dict(),
        "alert_packet": alert_pkt.to_dict(),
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


@app.post("/api/governance/telemetry-check")
def check_telemetry(req: TelemetryCheckRequest) -> dict[str, Any]:
    ok, msg = validate_sensor_telemetry(req.rainfall_mm, req.discharge_m3s, req.soil_moisture)
    return {"valid": ok, "message": msg}
