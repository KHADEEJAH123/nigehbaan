"""Tests for Tamper-Evident Audit Log, HITL RBAC Workflow, Multilingual Alerts, and Drift Monitor."""

import numpy as np
import pytest

from nigehbaan.governance.alerts import GrievanceChannel, generate_inclusive_alert_packet
from nigehbaan.governance.audit_log import TamperEvidentAuditLog
from nigehbaan.governance.fairness_audit import compute_psi_drift
from nigehbaan.governance.hitl_workflow import (
    DecisionAction,
    HITLDecisionManager,
    Role,
    verify_sender_token,
)


def test_audit_log_hash_chain_and_tamper_detection():
    log = TamperEvidentAuditLog()
    e1 = log.append("TEST_EVENT", "officer-1", "PDMA_DUTY_OFFICER", {"uc": "UC-DAD-01", "packs": 1200})
    e2 = log.append("TEST_EVENT", "officer-1", "PDMA_DUTY_OFFICER", {"uc": "UC-DAD-02", "packs": 950})
    assert e2.prev_hash == e1.entry_hash

    ok, _ = log.verify_chain()
    assert ok is True

    # Tamper with historical payload
    log._entries[0].payload["packs"] = 100
    ok_after, msg = log.verify_chain()
    assert ok_after is False
    assert "tamper" in msg.lower()


def test_hitl_rbac_justification_and_verified_sender():
    mgr = HITLDecisionManager()

    # Non-officer role must be denied
    with pytest.raises(PermissionError):
        mgr.submit_decision(
            uc_id="UC-DAD-01",
            uc_name="Johi",
            district="Dadu",
            decision_type="FLOOD_WARNING",
            ai_recommended_level="LEVEL-3 EVACUATE",
            ai_recommended_packs=1500,
            human_action=DecisionAction.APPROVE,
            final_level="LEVEL-3 EVACUATE",
            final_packs=1500,
            justification="Valid length justification from unauthorized auditor account.",
            officer_id="auditor-01",
            officer_role=Role.GOVERNANCE_AUDITOR,
        )

    # Short boilerplate justification must be rejected (Risk R3)
    with pytest.raises(ValueError):
        mgr.submit_decision(
            uc_id="UC-DAD-01",
            uc_name="Johi",
            district="Dadu",
            decision_type="FLOOD_WARNING",
            ai_recommended_level="LEVEL-3 EVACUATE",
            ai_recommended_packs=1500,
            human_action=DecisionAction.APPROVE,
            final_level="LEVEL-3 EVACUATE",
            final_packs=1500,
            justification="approved",
            officer_id="pdma-do-01",
            officer_role=Role.PDMA_DUTY_OFFICER,
        )

    # Valid duty officer approval succeeds and issues verifiable sender token
    rec = mgr.submit_decision(
        uc_id="UC-DAD-01",
        uc_name="Johi Town & Kirthar Foothills",
        district="Dadu",
        decision_type="FLOOD_WARNING",
        ai_recommended_level="LEVEL-3 EVACUATE",
        ai_recommended_packs=1500,
        human_action=DecisionAction.EDIT,
        final_level="LEVEL-3 EVACUATE",
        final_packs=1750,
        justification="Increased pack allocation after Johi field officer confirmed embankment breach.",
        officer_id="pdma-do-01",
        officer_role=Role.PDMA_DUTY_OFFICER,
    )
    assert verify_sender_token(rec.sender_id, rec.uc_id, rec.decision_id, rec.verification_token)
    assert mgr.governance_metrics()["signed_signoff_rate"] == 1.0
    assert mgr.governance_metrics()["audit_chain_verified"] is True


def test_multilingual_alerts_grievance_and_psi_drift():
    pkt = generate_inclusive_alert_packet(
        uc_id="UC-DAD-01",
        uc_name="Johi Town",
        district="Dadu",
        warning_level="LEVEL-3 EVACUATE",
        lead_days=3,
        expected_peak_m3s=1320.0,
        uncertainty_lo_m3s=1150.0,
        uncertainty_hi_m3s=1490.0,
        female_phone_ownership_pct=0.49,
        verification_token="ABCD1234EFGH5678",
    )
    assert pkt.offline_cascade_required is True
    assert any("Lady Health Worker" in ch for ch in pkt.focal_person_channels)
    assert "سیلاب" in pkt.sms_urdu
    assert "ٻوڏ" in pkt.sms_sindhi

    log = TamperEvidentAuditLog()
    grv = GrievanceChannel(log)
    t = grv.submit_grievance(
        uc_id="UC-DAD-02",
        district="Dadu",
        category="DISSEMINATION_BARRIER",
        language="Sindhi",
        description="Voice call arrived after sunset; please dispatch mosque loudspeaker notice earlier.",
    )
    assert t.ticket_id == "GRV-0001"
    assert log.verify_chain()[0] is True

    # PSI drift detection: identical distribution -> STABLE, shifted distribution -> RETRAIN_TRIGGERED
    rng = np.random.default_rng(7)
    ref = rng.normal(20.0, 5.0, 500)
    cur_same = rng.normal(20.0, 5.0, 500)
    cur_shift = rng.normal(38.0, 8.0, 500)
    assert compute_psi_drift(ref, cur_same)["status"] == "STABLE"
    assert compute_psi_drift(ref, cur_shift)["retrain_required"] is True
