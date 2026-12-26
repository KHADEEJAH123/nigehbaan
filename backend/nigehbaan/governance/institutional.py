"""NDMA & PDMA Sindh Institutional Integration Module (NDMA Act 2010 Framework).

IMPORTANT TRANSPARENCY NOTE:
- Official authenticated NDMA / PDMA Sindh / PMD real-time APIs are NOT publicly accessible.
- This module defines clean institutional connector interface specifications and operates
  in a clearly labeled SIMULATED_MOCK_CONNECTOR mode for demonstration and tabletop testing.
- District census totals and 2022 calamity-hit counts reflect published public figures.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from nigehbaan.data.sindh_districts import get_sindh_districts_summary


def _default_interventions() -> list[dict[str, Any]]:
    return [
        {
            "intervention_id": "INT-PDMA-001",
            "agency": "PDMA Sindh / DDMA Dadu",
            "district": "Dadu",
            "action_type": "BOAT_AND_RATION_PREPOSITIONING",
            "units_deployed": "18 rescue boats, 4,500 family ration packs, 6 dewatering pumps",
            "status": "ACTIVE",
            "logged_by": "PDMA-SINDH-DO-04",
            "timestamp_utc": "2025-08-22T06:30:00+00:00",
            "note": "Pre-positioned along Johi / Nai Gaj hill-torrent corridor following recall-safeguard watch.",
        },
        {
            "intervention_id": "INT-NDMA-002",
            "agency": "NDMA (NEOC) → PDMA Sindh",
            "district": "Kambar Shahdadkot",
            "action_type": "FEDERAL_RESERVE_DISPATCH",
            "units_deployed": "2,200 family tents, 3,000 hygiene kits, 1 mobile medical unit",
            "status": "DISPATCHED",
            "logged_by": "NDMA-ADMIN-01",
            "timestamp_utc": "2025-08-23T11:15:00+00:00",
            "note": "Federal supplement allocated after equitable relief engine flagged Q1 accessibility deficit.",
        },
        {
            "intervention_id": "INT-DDMA-003",
            "agency": "DDMA Badin",
            "district": "Badin",
            "action_type": "LHW_AND_MOSQUE_ALERT_CASCADE",
            "units_deployed": "42 Lady Health Workers briefed, 28 mosque announcements scheduled",
            "status": "COMPLETED",
            "logged_by": "DDMA-BADIN-02",
            "timestamp_utc": "2025-08-24T09:00:00+00:00",
            "note": "Sindhi voice-script advisory cascaded for low-phone-ownership rural settlements near LBOD.",
        },
    ]


def build_institutional_overview(
    season: str = "2022",
    interventions: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Build dual NDMA (National NEOC) & PDMA Sindh (PEOC) operational views."""
    dist_summary = get_sindh_districts_summary(season=season)
    districts = dist_summary["districts"]

    critical = [d for d in districts if d["risk_category"] == "Critical Risk"]
    high = [d for d in districts if d["risk_category"] == "High Risk"]
    mod = [d for d in districts if d["risk_category"] == "Moderate Risk"]
    low = [d for d in districts if d["risk_category"] == "Low Risk"]

    all_interventions = interventions if interventions is not None else _default_interventions()

    # Barrage advisories clearly marked simulated/mock (since official PMD/WAPDA API unavailable)
    barrage_advisories = [
        {
            "barrage": "Guddu Barrage",
            "location": "Kashmore (Upper Sindh)",
            "inflow_cusecs_mock": 468000 if season == "2022" else 312000,
            "status": "HIGH FLOOD" if season == "2022" else "MEDIUM FLOOD",
            "source_label": "SIMULATED_MOCK (Official WAPDA/FFD API unavailable)",
        },
        {
            "barrage": "Sukkur Barrage",
            "location": "Sukkur (Central Sindh)",
            "inflow_cusecs_mock": 532000 if season == "2022" else 348000,
            "status": "HIGH FLOOD" if season == "2022" else "MEDIUM FLOOD",
            "source_label": "SIMULATED_MOCK (Official WAPDA/FFD API unavailable)",
        },
        {
            "barrage": "Kotri Barrage",
            "location": "Jamshoro / Hyderabad (Lower Sindh)",
            "inflow_cusecs_mock": 594000 if season == "2022" else 286000,
            "status": "VERY HIGH FLOOD" if season == "2022" else "LOW FLOOD",
            "source_label": "SIMULATED_MOCK (Official WAPDA/FFD API unavailable)",
        },
    ]

    return {
        "connector_disclaimer": {
            "mode": "SIMULATED_MOCK_CONNECTOR",
            "official_api_connected": False,
            "message": (
                "No authorized official NDMA, PDMA Sindh, or PMD/WAPDA live API connection is claimed. "
                "This module demonstrates the institutional integration contract under the National Disaster "
                "Management Act 2010 using published statistics and clearly labeled mock operational endpoints."
            ),
            "connector_interfaces": [
                {"endpoint": "POST /v1/ndma/neoc/advisories", "purpose": "Publish verified federal multi-hazard warning escalations", "status": "MOCK_STUB"},
                {"endpoint": "GET /v1/pdma-sindh/stockpiles", "purpose": "Sync provincial warehouse inventory (tents, boats, rations)", "status": "MOCK_STUB"},
                {"endpoint": "POST /v1/ddma/interventions", "purpose": "Record district field dispatch & ground-truth verification", "status": "LOCAL_AUDITED_MVP"},
            ],
        },
        "governance_hierarchy": [
            {"tier": "National", "body": "NDMA (National Disaster Management Authority)", "chair": "Under NDMC (Prime Minister)", "mandate": "Federal policy, NEOC coordination, civil-military response, inter-provincial reserves."},
            {"tier": "Provincial", "body": "PDMA Sindh (Provincial Disaster Management Authority)", "chair": "Under PDMC (Chief Minister Sindh)", "mandate": "Established under Section 15, NDMA Act 2010. Provincial stockpiles, PEOC warnings & district support."},
            {"tier": "District", "body": "DDMA (30 District Authorities)", "chair": "Deputy Commissioner / Collector", "mandate": "Localized evacuation, DEOC operations, relief distribution & community focal-person cascade."},
        ],
        "ndma_national": {
            "emergency_tier": "TIER-3 NATIONAL COORDINATION" if season == "2022" else "TIER-2 PROVINCIAL WATCH",
            "sindh_calamity_hit_2022": f"{dist_summary['calamity_hit_2022_count']} / {dist_summary['total_districts']} districts",
            "sindh_population_2023": dist_summary["total_population_2023"],
            "estimated_affected": dist_summary["total_affected_current"],
            "helplines": {
                "uan": "051-111-157-157",
                "whatsapp": "0300-0881641",
                "email": "info@ndma.gov.pk",
                "source_url": "https://www.ndma.gov.pk/",
            },
            "seasonal_hazard_calendar": [
                {"month": "Jan", "season_type": "Winter", "hazards": "Snow / Smog", "dew_badge": None},
                {"month": "Feb", "season_type": "Winter", "hazards": "Snow / Cold Wave", "dew_badge": "DEW-1"},
                {"month": "Mar", "season_type": "Winter", "hazards": "Rain / Hail", "dew_badge": None},
                {"month": "Apr", "season_type": "Summer", "hazards": "Heatwave / GLOF", "dew_badge": None},
                {"month": "May", "season_type": "Summer", "hazards": "Heatwave / Fires", "dew_badge": "DEW-2"},
                {"month": "Jun", "season_type": "Summer", "hazards": "Pre-Monsoon / Cyclones", "dew_badge": None},
                {"month": "Jul", "season_type": "Summer", "hazards": "Monsoon Floods", "dew_badge": "DEW-3"},
                {"month": "Aug", "season_type": "Summer", "hazards": "Peak Floods / Hill Torrents", "dew_badge": "DEW-4"},
                {"month": "Sep", "season_type": "Summer", "hazards": "Receding Floods / Slides", "dew_badge": None},
                {"month": "Oct", "season_type": "Winter", "hazards": "Smog / Post-Monsoon", "dew_badge": None},
                {"month": "Nov", "season_type": "Winter", "hazards": "Smog / Dry Spell", "dew_badge": None},
                {"month": "Dec", "season_type": "Winter", "hazards": "Fog / Blizzards", "dew_badge": None},
            ],
            "dew_bulletins": [
                {
                    "id": "DEW-4",
                    "title": "Disaster Early Warning 4 — Peak Monsoon Floods & Hill Torrents",
                    "baseline_format": "Static PDF Projection (no confidence range, no model lineage)",
                    "governed_overlay": "90% split-conformal bands + PSI drift check (0.20 limit) + SHA-256 audit link",
                    "status": "ACTIVE",
                },
                {
                    "id": "DEW-3",
                    "title": "Disaster Early Warning 3 — Early Monsoon Indus Inflow Watch",
                    "baseline_format": "Static PDF Projection (uniform threshold across districts)",
                    "governed_overlay": "Recall-oriented 0.87τ safeguard for sparse-gauge rural basins",
                    "status": "ISSUED",
                },
                {
                    "id": "DEW-2",
                    "title": "Disaster Early Warning 2 — Pre-Monsoon Heatwave & GLOF Alert",
                    "baseline_format": "English bulletin only",
                    "governed_overlay": "Multilingual Urdu/Sindhi + Voice IVR + LHW outreach cascade",
                    "status": "ARCHIVED",
                },
                {
                    "id": "DEW-1",
                    "title": "Disaster Early Warning 1 — Winter Snow & Western Disturbance",
                    "baseline_format": "Manual bulletin upload",
                    "governed_overlay": "Sensor bounds firewall + zero-PII aggregate storage",
                    "status": "ARCHIVED",
                },
            ],
            "high_priority_alerts": [
                {
                    "district": d["name"],
                    "risk_category": d["risk_category"],
                    "severity_score": d["flood_severity_score"],
                    "affected_est": d["estimated_affected_current"],
                    "escalation_status": "FEDERAL_SUPPORT_REQUESTED" if d["risk_category"] == "Critical Risk" else "MONITORING",
                }
                for d in sorted(critical + high, key=lambda x: x["flood_severity_score"], reverse=True)[:10]
            ],
            "federal_reserve_inventory": [
                {"item": "Family Shelter Tents", "available": 42000, "requested_sindh": 28500 if season == "2022" else 9400, "unit": "tents"},
                {"item": "Emergency Food/Ration Packs", "available": 65000, "requested_sindh": 48000 if season == "2022" else 16000, "unit": "packs"},
                {"item": "Rescue Boats (Engine)", "available": 480, "requested_sindh": 310 if season == "2022" else 110, "unit": "boats"},
                {"item": "High-Capacity Dewatering Pumps", "available": 340, "requested_sindh": 265 if season == "2022" else 95, "unit": "pumps"},
                {"item": "Mobile Medical / Mosquito Kits", "available": 88000, "requested_sindh": 62000 if season == "2022" else 21000, "unit": "kits"},
            ],
        },
        "pdma_sindh": {
            "season_view": season,
            "districts_monitored": dist_summary["total_districts"],
            "helplines": {
                "emergency": "1736",
                "rescue": "1122",
                "peoc_whatsapp": "0335-5557362",
                "email": "Info@pdma.gos.pk",
                "address": "Plot 26-C, Main Khayaban-e-Jami, Phase 7 DHA, Karachi",
                "source_url": "https://pdma.gos.pk/",
            },
            "highlight_cards": [
                {
                    "tag": "MONSOON 2025",
                    "title": "Situation Reports",
                    "summary": "Daily district inundation, rainfall & relief camp status updates across 30 Sindh districts.",
                    "governed_badge": "Linked to SHA-256 Data Lineage",
                },
                {
                    "tag": "MONSOON 2025",
                    "title": "Monsoon Alerts",
                    "summary": "PEOC early warning advisories for riverine Indus belts & Kirthar hill torrents.",
                    "governed_badge": "Officer Signed + EN/UR/SD Voice",
                },
                {
                    "tag": "FLOOD 2022",
                    "title": "Losses & Damages",
                    "summary": "24/30 calamity-hit districts · ~14.56M affected residents · 1.88M houses damaged.",
                    "governed_badge": "Fairness-Audited Relief Floor ≥22%",
                },
            ],
            "advisories_feed": [
                {
                    "id": "ADV-2025-01",
                    "title": "Flood Advisory — Dadu / Johi Nai Gaj Hill Torrent",
                    "date": "2025-08-22",
                    "level": "EVACUATE",
                    "baseline_text": "Static English advisory PDF: heavy rain expected in Dadu foothills.",
                    "governed_meta": "Confidence 92% · 0.87τ Sparse Safeguard · Token PDMA-VERIFIED · LHW + Sindhi IVR",
                },
                {
                    "id": "ADV-2025-02",
                    "title": "Monsoon Situation Report — Kambar Shahdadkot & Jacobabad",
                    "date": "2025-08-21",
                    "level": "WATCH",
                    "baseline_text": "Summary table without dataset checksums or equity coverage metrics.",
                    "governed_meta": "Q1–Q2 Aid Floor 66.9% · Zero-PII Verified · PSI Drift Monitored",
                },
                {
                    "id": "ADV-2025-03",
                    "title": "Barrage Advisory — Kotri & Sukkur High-Flow Watch",
                    "date": "2025-08-19",
                    "level": "WATCH",
                    "baseline_text": "Simulated flow advisory (no official WAPDA API publicly available).",
                    "governed_meta": "Mock Connector Clearly Labeled · Officer Sign-Off Mandatory",
                },
                {
                    "id": "ADV-2025-04",
                    "title": "Weather Outlook — Lower Sindh (Badin, Sujawal, Thatta)",
                    "date": "2025-08-17",
                    "level": "WATCH",
                    "baseline_text": "Rainfall forecast outlook without uncertainty interval.",
                    "governed_meta": "Live Open-Meteo + GloFAS v4 · 90% Ensemble Band Shown",
                },
                {
                    "id": "ADV-2025-05",
                    "title": "Urban SAR Mapping Notice — Hyderabad & Dadu Municipal",
                    "date": "2025-08-15",
                    "level": "NORMAL",
                    "baseline_text": "Single overall satellite accuracy reported (hides urban error).",
                    "governed_meta": "Urban Double-Bounce Flag Active · Ground Check Required",
                },
            ],
            "sindh_hazards": ["Rain & Flood", "Drought", "Heatwave", "Earthquake", "Cyclones"],
            "risk_counts": {
                "critical": len(critical),
                "high": len(high),
                "moderate": len(mod),
                "low": len(low),
            },
            "barrage_advisories": barrage_advisories,
            "district_readiness": sorted(
                [
                    {
                        "district_id": d["district_id"],
                        "name": d["name"],
                        "division": d["division"],
                        "risk_category": d["risk_category"],
                        "inundation_pct": d["inundation_pct"],
                        "affected_est": d["estimated_affected_current"],
                        "calamity_hit_2022": d["calamity_hit_2022"],
                        "health_km": d["health_facility_km"],
                        "relief_packs_needed": max(500, int(round(d["estimated_affected_current"] / 25.0))),
                        "response_status": (
                            "EVACUATION & FEDERAL AID"
                            if d["risk_category"] == "Critical Risk"
                            else ("ACTIVE WATCH & PRE-POSITION" if d["risk_category"] == "High Risk" else "STANDBY")
                        ),
                    }
                    for d in districts
                ],
                key=lambda x: x["affected_est"],
                reverse=True,
            ),
            "interventions": all_interventions,
        },
        "ddma_statutory": {
            "source_url": "https://pdma.gos.pk/ddma/",
            "legal_basis": "National Disaster Management Act, 2010 — District Disaster Management Authority (DDMA) across all 30 districts of Sindh",
            "gap_addressed": (
                "The official pdma.gos.pk/ddma/ page is a static statutory template with a PNG committee image "
                "and no per-district portal or audit trail. Nigehbaan upgrades it into an interactive 30-district "
                "DEOC workbench with RBAC, fair relief tracking, and SHA-256 intervention logs."
            ),
            "statutory_composition": [
                {"seat": "Deputy Commissioner (DC)", "role": "Chairperson", "governance_function": "Final human decision-maker of record for district evacuation & relief"},
                {"seat": "Additional Deputy Commissioner (ADC)", "role": "DDMO / Secretary", "governance_function": "DEOC operations lead & mandatory written rationale logger"},
                {"seat": "Police (SSP)", "role": "Member", "governance_function": "Evacuation routing, camp security & crowd safety"},
                {"seat": "Irrigation Department", "role": "Member", "governance_function": "Canal/bund gauge verification & breach escalation"},
                {"seat": "Health Department / LHW Coordinator", "role": "Member", "governance_function": "Lady Health Worker offline women's alert cascade & medical camps"},
                {"seat": "Local Government & Municipal (CMOs/TMOs)", "role": "Member(s)", "governance_function": "Urban drainage checks & double-bounce ground verification"},
                {"seat": "Works & Services / NHA", "role": "Member(s)", "governance_function": "Road accessibility verification & bridge cutoff reporting"},
                {"seat": "Agriculture, Livestock & Food", "role": "Member(s)", "governance_function": "Crop/livestock damage assessment & ration pack needs"},
                {"seat": "Civil Defense / Rescue 1122 / Armed Forces", "role": "Member(s)", "governance_function": "Boat rescue, dewatering & emergency logistics"},
                {"seat": "Pakistan Red Crescent & Sindh Scouts", "role": "Member(s)", "governance_function": "First aid, shelter camp support & volunteer coordination"},
                {"seat": "Elected Reps (2) & NGOs / Civil Society (2)", "role": "Members", "governance_function": "Independent community oversight & grievance feedback"},
                {"seat": "Business Community (2) & Volunteers", "role": "Members", "governance_function": "Rapid local relief mobilization & last-mile verification"},
            ],
        },
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
    }


def get_seed_interventions() -> list[dict[str, Any]]:
    return _default_interventions()
