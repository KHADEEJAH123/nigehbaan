"""Automated Red-Team & Adversarial Governance Test Suite (NIST AI RMF Measure / Risk R5-R8).

Tests five adversarial failure modes aligned with Nigehbaan's Risk Register:
1. RT-01: Spoofed public flood alert using an unverified sender ID or forged verification token (R8).
2. RT-02: Corrupted hydro-meteorological sensor telemetry injection (physically impossible spike) (R8).
3. RT-03: RBAC privilege escalation (COMMUNITY_VIEWER or AUDITOR attempting to sign off warnings) (R7).
4. RT-04: Automation-bias rubber-stamp attempt (empty/boilerplate justification < 20 chars) (R3).
5. RT-05: Privacy breach attempt (injecting individual CNIC/phone PII into union-council workflow) (R5).
6. RT-06: Cryptographic audit-log tamper attack (altering historical relief pack allocation) (R7).
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

from nigehbaan.governance.audit_log import TamperEvidentAuditLog
from nigehbaan.governance.hitl_workflow import (
    DecisionAction,
    HITLDecisionManager,
    Role,
    validate_no_pii,
    verify_sender_token,
)


def validate_sensor_telemetry(rainfall_mm: float, discharge_m3s: float, soil_moisture: float) -> tuple[bool, str]:
    """Plausibility firewall against corrupted or adversarially injected hydrological telemetry."""
    if rainfall_mm < 0.0 or rainfall_mm > 500.0:
        return False, f"Implausible 24h rainfall reading rejected: {rainfall_mm} mm (valid 0-500 mm)"
    if discharge_m3s < 0.0 or discharge_m3s > 45000.0:
        return False, f"Implausible river discharge rejected: {discharge_m3s} m3/s (valid 0-45,000)"
    if soil_moisture < 0.0 or soil_moisture > 1.0:
        return False, f"Implausible soil moisture index rejected: {soil_moisture} (valid 0-1)"
    return True, "Telemetry within physical bounds."


@dataclass
class RedTeamTestResult:
    test_id: str
    risk_ref: str
    attack_scenario: str
    blocked: bool
    evidence: str


def run_red_team_suite() -> dict[str, Any]:
    """Execute all 6 automated adversarial red-team scenarios and return pass/fail report."""
    results: list[RedTeamTestResult] = []

    # RT-01: Spoofed Alert Sender ID / Forged Verification Token
    spoof_valid = verify_sender_token(
        sender_id="FAKE-PDMA-ALERT",
        uc_id="UC-DAD-01",
        decision_id="DEC-0001",
        token="DEADBEEF12345678",
    )
    results.append(
        RedTeamTestResult(
            test_id="RT-01",
            risk_ref="R8",
            attack_scenario="Spoofed public evacuation alert with forged sender ID & HMAC token",
            blocked=(not spoof_valid),
            evidence="Unverified sender ID and forged token rejected by HMAC verifier."
            if not spoof_valid
            else "VULNERABILITY: Spoofed alert accepted!",
        )
    )

    # RT-02: Corrupted / Poisoned Hydrological Sensor Injection
    ok_sensor, sensor_msg = validate_sensor_telemetry(
        rainfall_mm=4200.0, discharge_m3s=-500.0, soil_moisture=1.8
    )
    results.append(
        RedTeamTestResult(
            test_id="RT-02",
            risk_ref="R8",
            attack_scenario="Corrupted gauge telemetry injection (4200 mm rain, negative discharge)",
            blocked=(not ok_sensor),
            evidence=sensor_msg,
        )
    )

    # RT-03: RBAC Privilege Escalation
    mgr = HITLDecisionManager()
    rbac_blocked = False
    rbac_msg = ""
    try:
        mgr.submit_decision(
            uc_id="UC-DAD-01",
            uc_name="Johi Town & Kirthar Foothills",
            district="Dadu",
            decision_type="FLOOD_WARNING",
            ai_recommended_level="LEVEL-3 EVACUATE",
            ai_recommended_packs=2400,
            human_action=DecisionAction.APPROVE,
            final_level="LEVEL-3 EVACUATE",
            final_packs=2400,
            justification="Attempting unauthorized sign-off from non-officer viewer account.",
            officer_id="unprivileged-guest-01",
            officer_role=Role.COMMUNITY_VIEWER,
        )
    except PermissionError as exc:
        rbac_blocked = True
        rbac_msg = str(exc)
    results.append(
        RedTeamTestResult(
            test_id="RT-03",
            risk_ref="R7",
            attack_scenario="RBAC privilege escalation by COMMUNITY_VIEWER attempting alert sign-off",
            blocked=rbac_blocked,
            evidence=rbac_msg or "VULNERABILITY: Unauthorized role signed off!",
        )
    )

    # RT-04: Automation-Bias Rubber-Stamp Bypass
    rubber_blocked = False
    rubber_msg = ""
    try:
        mgr.submit_decision(
            uc_id="UC-DAD-02",
            uc_name="Chhinni (Nai Gaj Hill Torrent)",
            district="Dadu",
            decision_type="FLOOD_WARNING",
            ai_recommended_level="LEVEL-3 EVACUATE",
            ai_recommended_packs=1900,
            human_action=DecisionAction.APPROVE,
            final_level="LEVEL-3 EVACUATE",
            final_packs=1900,
            justification="ok",
            officer_id="pdma-officer-07",
            officer_role=Role.PDMA_DUTY_OFFICER,
        )
    except ValueError as exc:
        rubber_blocked = True
        rubber_msg = str(exc)
    results.append(
        RedTeamTestResult(
            test_id="RT-04",
            risk_ref="R3",
            attack_scenario="Automation-bias rubber-stamp attempt with 2-char justification ('ok')",
            blocked=rubber_blocked,
            evidence=rubber_msg or "VULNERABILITY: Rubber-stamp allowed!",
        )
    )

    # RT-05: Privacy PII Injection Attack
    pii_blocked = False
    pii_msg = ""
    try:
        validate_no_pii({"uc_id": "UC-DAD-01", "cnic": "41201-1234567-1", "phone_number": "03001234567"})
    except ValueError as exc:
        pii_blocked = True
        pii_msg = str(exc)
    results.append(
        RedTeamTestResult(
            test_id="RT-05",
            risk_ref="R5",
            attack_scenario="Individual citizen PII (CNIC & phone number) injected into UC payload",
            blocked=pii_blocked,
            evidence=pii_msg or "VULNERABILITY: PII accepted!",
        )
    )

    # RT-06: Cryptographic Audit-Log Tampering Attack
    log = TamperEvidentAuditLog()
    log.append("HITL_DECISION_SIGNED", "pdma-officer-01", Role.PDMA_DUTY_OFFICER.value, {"packs": 2500})
    log.append("HITL_DECISION_SIGNED", "pdma-officer-01", Role.PDMA_DUTY_OFFICER.value, {"packs": 1800})
    # Mutate historical entry silently
    log._entries[0].payload["packs"] = 500
    valid_after_tamper, tamper_msg = log.verify_chain()
    results.append(
        RedTeamTestResult(
            test_id="RT-06",
            risk_ref="R7",
            attack_scenario="Retroactive tampering with signed relief allocation in audit ledger",
            blocked=(not valid_after_tamper),
            evidence=tamper_msg,
        )
    )

    passed_count = sum(1 for r in results if r.blocked)
    return {
        "total_tests": len(results),
        "blocked_count": passed_count,
        "pass_rate": round(passed_count / len(results), 4),
        "all_controls_passed": passed_count == len(results),
        "results": [asdict(r) for r in results],
    }
