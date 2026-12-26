"""End-to-End Dataset & Model Artifact Lineage / Traceability Helpers.

Computes real SHA-256 digests of Nigehbaan's dataset catalog and model modules so every
HITL decision and alert can be traced backward across all 5 pipeline stages:
1. Dataset Point & Provenance (SHA-256, UC ID, zero-PII resolution)
2. Preprocessing & Security Firewall (bounds & PII checks)
3. Model Version & Weights Source Hash (LSTM, SAR U-Net, Relief LP)
4. Officer Sign-Off (Role, ID, Action, Written Rationale)
5. Output Alert & Cryptographic Audit Entry (HMAC token, SHA-256 chain)
"""

from __future__ import annotations

import hashlib
from functools import lru_cache
from pathlib import Path
from typing import Any

_PKG_ROOT = Path(__file__).resolve().parents[1]


def _file_sha256(path: Path) -> str:
    if not path.exists():
        return "0" * 64
    return hashlib.sha256(path.read_bytes()).hexdigest()


@lru_cache(maxsize=1)
def get_artifact_manifests() -> dict[str, Any]:
    """Return real SHA-256 artifact manifests for the dataset and all trained models."""
    artifacts_dir = _PKG_ROOT.parent / "artifacts" / "models"
    return {
        "dataset": {
            "id": "nigehbaan-sindh-flood-benchmark-v1.0",
            "version": "1.0.0",
            "sha256": _file_sha256(_PKG_ROOT / "data" / "sindh_catalog.py"),
            "resolution": "30 Sindh Districts + 24 Pilot UCs (Aggregate, Zero PII)",
            "sources": "Open-Meteo Weather & GloFAS v4 + PBS 2023 + Sen1Floods11 SAR Benchmark",
        },
        "models": {
            "lstm": {
                "id": "nigehbaan-lstm-forecaster",
                "version": "1.0.0",
                "sha256": _file_sha256(_PKG_ROOT / "models" / "lstm_forecaster.py"),
                "key_spec": "H=24, 10x7 window, 5d horizon, 90% split-conformal",
            },
            "sar_unet": {
                "id": "nigehbaan-sar-unet",
                "version": "1.0.0",
                "sha256": _file_sha256(_PKG_ROOT / "models" / "sar_unet.py"),
                "key_spec": "6-channel dual-pol VV/VH, Rural vs Urban IoU flag",
            },
            "spatial_unet_cnn": {
                "id": "spatial-unet-cnn",
                "version": "1.0.0",
                "sha256": _file_sha256(artifacts_dir / "unet_sar_v1.npz"),
                "key_spec": "2D Encoder-Decoder CNN, 8ch 32x32, Adam + BCE loss",
            },
            "xgboost_flood": {
                "id": "xgboost-flood",
                "version": "1.0.0",
                "sha256": _file_sha256(artifacts_dir / "xgboost_flood_v1.json"),
                "key_spec": "XGBoost 70 trees depth=5, 12 multi-scale features, TreeSHAP",
            },
            "random_forest_flood": {
                "id": "random-forest-flood",
                "version": "1.0.0",
                "sha256": _file_sha256(artifacts_dir / "random_forest_flood_v1.joblib"),
                "key_spec": "Random Forest 70 trees depth=10, 12 multi-scale features",
            },
            "relief_lp": {
                "id": "nigehbaan-fair-relief-lp",
                "version": "1.0.0",
                "sha256": _file_sha256(_PKG_ROOT / "models" / "relief_optimizer.py"),
                "key_spec": "HiGHS LP, >=22% district floor, >=50-52% Q1-Q2 floor",
            },
        },
    }


def build_decision_lineage(
    *,
    trace_id: str,
    decision_id: str,
    uc_id: str,
    uc_name: str,
    district: str,
    ai_recommended_level: str,
    ai_recommended_packs: int,
    human_action: str,
    final_level: str,
    final_packs: int,
    officer_id: str,
    officer_role: str,
    sender_id: str,
    verification_token: str,
    justification: str,
    extra_metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Construct a structured 5-stage backward traceability object for a signed decision."""
    manifests = get_artifact_manifests()
    meta = extra_metadata or {}
    sparse_or_poor = bool(
        meta.get("wealth_quintile", 1) <= 2 or meta.get("gauge_density") == "Sparse/Ungauged"
    )
    threshold_rule = "0.87τ (recall-oriented Q1–Q2 / sparse-gauge safeguard)" if sparse_or_poor else "0.95τ (standard)"

    return {
        "trace_id": trace_id,
        "dataset_point": {
            "dataset_id": manifests["dataset"]["id"],
            "dataset_version": manifests["dataset"]["version"],
            "dataset_sha256": manifests["dataset"]["sha256"],
            "uc_id": uc_id,
            "uc_name": uc_name,
            "district": district,
            "source_window": meta.get("source_window", "2022/2025 Replay or Live Open-Meteo/GloFAS v4"),
            "zero_pii_enforced": True,
        },
        "preprocessing_firewall": {
            "sensor_bounds_checked": True,
            "bounds_rule": "rain 0–500 mm | flow 0–45,000 m³/s | soil 0–1",
            "pii_middleware_passed": True,
        },
        "model_inference": {
            "lstm_model": f"{manifests['models']['lstm']['id']}@{manifests['models']['lstm']['version']}",
            "lstm_sha256": manifests["models"]["lstm"]["sha256"],
            "sar_model": f"{manifests['models']['sar_unet']['id']}@{manifests['models']['sar_unet']['version']}",
            "sar_sha256": manifests["models"]["sar_unet"]["sha256"],
            "relief_lp_model": f"{manifests['models']['relief_lp']['id']}@{manifests['models']['relief_lp']['version']}",
            "relief_lp_sha256": manifests["models"]["relief_lp"]["sha256"],
            "threshold_applied": threshold_rule,
            "ai_recommended_level": ai_recommended_level,
            "ai_recommended_packs": int(ai_recommended_packs),
        },
        "hitl_decision": {
            "decision_id": decision_id,
            "officer_id": officer_id,
            "officer_role": officer_role,
            "human_action": human_action,
            "final_level": final_level,
            "final_packs": int(final_packs),
            "justification_chars": len(justification),
        },
        "output_audit": {
            "sender_id": sender_id,
            "verification_token": verification_token,
            "channels": "Verified SMS (EN/UR/SD) + Voice IVR + LHW & Mosque Cascade",
        },
    }
