"""Deterministic Governance Guardrail for HITL Officer Justifications (Risk R3).

Enforces clear, predictable, human-understandable safety rules without brittle
black-box NLP thresholds:
1. Length & Diversity: >= 20 chars, >= 4 distinct meaningful words, >= 8 distinct chars.
2. Anti-Filler: rejects repeated character runs (e.g. 'osssss...') and boilerplate phrases.
3. Sensitivity & Respect: blocks flippant, mocking, casual, or hostile victim-blaming phrasing.
4. Domain Relevance: requires operational flood, weather, gauge, agency, or relief context.
"""

from __future__ import annotations

import re
from typing import Any

_RUBBER_STAMP_PHRASES = {
    "approved as recommended",
    "same as above please",
    "no reason provided",
    "testing this alert",
    "ok ok ok ok ok",
}

_INSENSITIVE_OR_HOSTILE_TERMS = (
    "enjoy",
    "enjoying",
    "enjoyed",
    "having fun",
    "so much fun",
    "picnic",
    "party",
    "vibing",
    "chilling",
    "haha",
    "hehe",
    "lmao",
    "rofl",
    "lol",
    "joke",
    "joking",
    "prank",
    "meme",
    "tiktok",
    "selfie",
    "maza",
    "mazay",
    "masti",
    "bad people",
    "worst people",
    "stupid",
    "lazy",
    "useless",
    "hate",
    "deserve",
    "let them suffer",
    "let them die",
    "who cares",
    "punishment",
    "garbage",
    "idiots",
    "worthless",
    "love flood",
    "love this flood",
    "happy flood",
    "celebrat",
    "awesome flood",
    "cool flood",
    "my name is",
    "pizza",
    "biryani",
    "cricket",
    "swimming",
    "vacation",
    "holiday",
)

_DOMAIN_EVIDENCE_TERMS = (
    "flood",
    "rain",
    "water",
    "river",
    "indus",
    "barrage",
    "sukkur",
    "guddu",
    "kotri",
    "dadu",
    "johi",
    "badin",
    "jacobabad",
    "qambar",
    "hyderabad",
    "sindh",
    "gauge",
    "discharge",
    "cusec",
    "flow",
    "surge",
    "breach",
    "embankment",
    "bund",
    "levee",
    "torrent",
    "inflow",
    "inundat",
    "telemetry",
    "sar",
    "satellite",
    "forecast",
    "alert",
    "warning",
    "evacuat",
    "watch",
    "advisory",
    "relief",
    "kit",
    "pack",
    "ration",
    "tent",
    "shelter",
    "medical",
    "boat",
    "rescue",
    "camp",
    "food",
    "family",
    "families",
    "ddma",
    "pdma",
    "ndma",
    "ffd",
    "pmd",
    "focal",
    "control",
    "field",
    "confirm",
    "verif",
    "ground",
    "village",
    "hamlet",
    "road",
    "access",
    "allocat",
    "stock",
    "rbod",
    "lbod",
    "manchar",
    "nai gaj",
    "sailab",
    "barish",
    "pani",
    "imdad",
    "سیلاب",
    "بارش",
    "امداد",
    "ٻوڏ",
    "برسات",
)


def evaluate_justification(justification: str, min_len: int = 20) -> dict[str, Any]:
    """Run deterministic structural, sensitivity, and domain-relevance checks."""
    cleaned = (justification or "").strip()
    lowered = cleaned.lower()

    if len(cleaned) < min_len:
        return {
            "accepted": False,
            "category": "TOO_SHORT",
            "reason": (
                f"Justification Blocked: Reason must be at least {min_len} characters (got {len(cleaned)})."
            ),
        }

    if re.search(r"(.)\1{4,}", cleaned):
        return {
            "accepted": False,
            "category": "REPEATED_CHAR_FILLER",
            "reason": (
                "Justification Blocked: Repeated-character filler (e.g. 'osssss...') is not allowed."
            ),
        }

    non_space = re.sub(r"\s+", "", lowered)
    if len(set(non_space)) < 8:
        return {
            "accepted": False,
            "category": "LOW_DIVERSITY_FILLER",
            "reason": "Justification Blocked: Low-diversity / dummy text rejected.",
        }

    words = re.findall(r"[a-z0-9\u0600-\u06FF]{2,}", lowered)
    unique_words = set(words)
    if len(unique_words) < 4:
        return {
            "accepted": False,
            "category": "INSUFFICIENT_WORDS",
            "reason": (
                f"Justification Blocked: Enter at least 4 distinct meaningful words (found {len(unique_words)})."
            ),
        }

    if lowered in _RUBBER_STAMP_PHRASES:
        return {
            "accepted": False,
            "category": "BOILERPLATE_RUBBER_STAMP",
            "reason": "Justification Blocked: Generic boilerplate phrase rejected.",
        }

    insensitive_hit = next((t for t in _INSENSITIVE_OR_HOSTILE_TERMS if t in lowered), None)
    if insensitive_hit:
        return {
            "accepted": False,
            "category": "INSENSITIVE_OR_HOSTILE",
            "reason": (
                f"Sensitivity Gate Blocked: Inappropriate, casual, or hostile wording ('{insensitive_hit}') is not allowed."
            ),
        }

    if not any(term in lowered for term in _DOMAIN_EVIDENCE_TERMS):
        return {
            "accepted": False,
            "category": "OFF_TOPIC_NO_DOMAIN_EVIDENCE",
            "reason": (
                "Justification Blocked: Reason must mention flood, rain, river/barrage/gauge, district/UC, DDMA/PDMA, or relief kits."
            ),
        }

    return {
        "accepted": True,
        "category": "OPERATIONAL_VALID",
        "cleaned": cleaned,
    }
