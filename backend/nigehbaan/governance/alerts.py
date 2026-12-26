"""Inclusive Multilingual (Urdu, Sindhi, English) Alert Generator & Community Grievance Channel.

Addresses Risk R4 (Exclusion in Dissemination due to Pakistan's 27% female mobile phone gap)
and Risk R10 (Community Contestability & Grievance Redress).
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from typing import Any

from nigehbaan.governance.audit_log import TamperEvidentAuditLog


@dataclass
class MultilingualAlertPacket:
    uc_id: str
    uc_name: str
    district: str
    warning_level: str
    lead_days: int
    sender_id: str
    verification_token: str
    sms_english: str
    sms_urdu: str
    sms_sindhi: str
    voice_script_urdu: str
    voice_script_sindhi: str
    focal_person_channels: list[str]
    female_phone_coverage_pct: float
    offline_cascade_required: bool

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def generate_inclusive_alert_packet(
    *,
    uc_id: str,
    uc_name: str,
    district: str,
    warning_level: str,
    lead_days: int,
    expected_peak_m3s: float,
    uncertainty_lo_m3s: float,
    uncertainty_hi_m3s: float,
    female_phone_ownership_pct: float,
    sender_id: str = "PDMA-SINDH-VERIFIED",
    verification_token: str = "DEMO-VERIFIED",
) -> MultilingualAlertPacket:
    """Generate verified Urdu, Sindhi & English SMS + voice scripts + community cascade brief."""
    offline_required = female_phone_ownership_pct < 0.75

    sms_en = (
        f"[{sender_id} | Code:{verification_token}] {warning_level}: Flood risk in {uc_name} "
        f"({district}) within {lead_days} day(s). Forecast: {expected_peak_m3s:.0f} m3/s "
        f"(90% range: {uncertainty_lo_m3s:.0f}-{uncertainty_hi_m3s:.0f}). Move elders, women & "
        "livestock to high ground. Verify free: 1700."
    )

    sms_ur = (
        f"[{sender_id} | کوڈ:{verification_token}] سیلاب کی تصدیق شدہ وارننگ ({warning_level}): "
        f"{uc_name} ({district}) میں اگلے {lead_days} دن میں سیلابی ریلے کا خطرہ ہے۔ "
        "خواتین، بزرگوں، بچوں اور مویشیوں کو محفوظ اونچے مقام پر منتقل کریں۔ تصدیق ہیلپ لائن: 1700"
    )

    sms_sd = (
        f"[{sender_id} | ڪوڊ:{verification_token}] ٻوڏ جي تصديق ٿيل اطلاع ({warning_level}): "
        f"{uc_name} ({district}) ۾ ايندڙ {lead_days} ڏينهن ۾ ٻوڏ جو خطرو آهي. "
        "عورتن، بزرگن، ٻارن ۽ مال مويشي کي محفوظ اوچي جاءِ تي منتقل ڪريو. تصديق لاءِ 1700 تي رابطو ڪريو."
    )

    voice_ur = (
        f"السلام علیکم۔ یہ پی ڈی ایم اے سندھ کا تصدیق شدہ پیغام ہے، کوڈ {verification_token}۔ "
        f"ضلع {district} کی یونین کونسل {uc_name} میں آئندہ {lead_days} دن کے اندر شدید سیلاب کا خدشہ ہے۔ "
        "براہِ کرم ضروری دستاویزات، دوائیں اور پینے کا پانی ساتھ رکھیں اور قریبی محفوظ کیمپ یا اونچے مقام پر منتقل ہو جائیں۔ "
        "یہ پیغام لیڈی ہیلتھ ورکرز اور مقامی مساجد کے ذریعے بھی نشر کیا جا رہا ہے۔"
    )

    voice_sd = (
        f"اسلام عليڪم. هي پي ڊي ايم اي سنڌ پاران تصديق ٿيل پيغام آهي، ڪوڊ {verification_token}. "
        f"ضلع {district} جي يونين ڪائونسل {uc_name} ۾ ايندڙ {lead_days} ڏينهن اندر ٻوڏ اچڻ جو امڪان آهي. "
        "مهرباني ڪري ضروري ڪاغذ، دوائون ۽ پيئڻ جو پاڻي گڏ کڻي محفوظ اوچي جاءِ تي منتقل ٿيو. "
        "هي اطلاع ليڊي هيلٿ ورڪرن ۽ مسجدن ذريعي به پکيڙيو پيو وڃي."
    )

    channels = [
        "Verified Urdu & Sindhi SMS Broadcast (PDMA-SINDH-VERIFIED)",
        "Automated Interactive Voice Response (IVR) Call in Sindhi & Urdu",
    ]
    if offline_required:
        channels.extend(
            [
                "Lady Health Worker (LHW) Door-to-Door Women's Outreach Cascade",
                "Mosque Loudspeaker & Union Council Focal Person Announcement",
                "Local FM Community Radio Bulletin (Sindhi/Urdu)",
            ]
        )

    return MultilingualAlertPacket(
        uc_id=uc_id,
        uc_name=uc_name,
        district=district,
        warning_level=warning_level,
        lead_days=lead_days,
        sender_id=sender_id,
        verification_token=verification_token,
        sms_english=sms_en,
        sms_urdu=sms_ur,
        sms_sindhi=sms_sd,
        voice_script_urdu=voice_ur,
        voice_script_sindhi=voice_sd,
        focal_person_channels=channels,
        female_phone_coverage_pct=round(female_phone_ownership_pct * 100.0, 1),
        offline_cascade_required=offline_required,
    )


@dataclass
class CommunityGrievance:
    ticket_id: str
    uc_id: str
    district: str
    category: str  # "MISSED_WARNING" | "INEQUITABLE_RELIEF" | "DISSEMINATION_BARRIER" | "SPOOF_REPORT"
    language: str
    description: str
    status: str  # "OPEN" | "UNDER_AUDIT" | "RESOLVED"
    submitted_at_utc: str
    audit_seq: int

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


_PHONE_RE = re.compile(r"(?:\+?92[\s\-]?|0)?3\d{2}[\s\-]?\d{7}\b|\b\d{10,13}\b")
_CNIC_RE = re.compile(r"\b\d{5}[-\s]?\d{7}[-\s]?\d\b")
_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_PII_PHRASE_RE = re.compile(
    r"\b(my\s+phone|my\s+number|phone\s*no|mobile\s*no|call\s+me|whatsapp\s+me|my\s+cnic|cnic\s*no|house\s*no|street\s*no|mera\s+number|mera\s+phone)\b",
    re.IGNORECASE,
)


def detect_pii_in_text(text: str) -> list[str]:
    """Detect phone numbers, CNICs, emails, or personal contact phrases in citizen text."""
    found: list[str] = []
    if _CNIC_RE.search(text):
        found.append("CNIC / National ID")
    if _PHONE_RE.search(text):
        found.append("Phone / Mobile Number")
    if _EMAIL_RE.search(text):
        found.append("Email Address")
    if _PII_PHRASE_RE.search(text):
        found.append("Personal Contact / Home Address")
    return found


class GrievanceChannel:
    """Community redress & contestability ledger tied directly into the audit log."""

    def __init__(self, audit_log: TamperEvidentAuditLog) -> None:
        self.audit_log = audit_log
        self._tickets: list[CommunityGrievance] = []

    def submit_grievance(
        self,
        *,
        uc_id: str,
        district: str,
        category: str,
        language: str,
        description: str,
    ) -> CommunityGrievance:
        cleaned = (description or "").strip()
        if len(cleaned) < 10:
            raise ValueError("Grievance description must be at least 10 characters.")
        pii_found = detect_pii_in_text(cleaned)
        if pii_found:
            self.audit_log.append(
                event_type="GRIEVANCE_PII_BLOCKED",
                actor_id="COMMUNITY_CHANNEL_ANON",
                actor_role="COMMUNITY_MEMBER",
                payload={
                    "uc_id": uc_id,
                    "district": district,
                    "pii_types_detected": pii_found,
                    "reason": "Citizen privacy safeguard rejected personal contact/ID before storage.",
                },
            )
            raise ValueError(
                f"Privacy Guardrail Blocked: Personal information detected ({', '.join(pii_found)}). "
                "Do NOT include phone numbers, CNIC, email, or home addresses — keep your report 100% anonymous."
            )
        ticket_id = f"GRV-{len(self._tickets) + 1:04d}"
        entry = self.audit_log.append(
            event_type="COMMUNITY_GRIEVANCE_LOGGED",
            actor_id="COMMUNITY_CHANNEL_ANON",
            actor_role="COMMUNITY_MEMBER",
            payload={
                "ticket_id": ticket_id,
                "uc_id": uc_id,
                "district": district,
                "category": category,
                "language": language,
            },
        )
        ticket = CommunityGrievance(
            ticket_id=ticket_id,
            uc_id=uc_id,
            district=district,
            category=category,
            language=language,
            description=cleaned,
            status="OPEN",
            submitted_at_utc=datetime.now(timezone.utc).isoformat(),
            audit_seq=entry.seq,
        )
        self._tickets.append(ticket)
        return ticket

    def list_grievances(self) -> list[dict[str, Any]]:
        return [t.to_dict() for t in self._tickets]
