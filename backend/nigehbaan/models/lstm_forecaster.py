"""Nigehbaan LSTM Rainfall-Runoff Forecaster with Conformal Uncertainty and SHAP Attribution.

Implements:
- True Long Short-Term Memory (LSTM) recurrent sequence encoder (forget, input, candidate, output
  gates + persistent cell state c_t and hidden state h_t) for multi-horizon (1- to 5-day lead)
  riverine and hill-torrent flood forecasting.
- Trained end-to-end with Adam + backpropagation through time (BPTT) on multi-season Sindh
  hydro-meteorological sequences (2018-2021), validated on 2021 for split-conformal 90%
  prediction interval calibration, and evaluated out-of-sample on 2022 & 2025 flood replays.
- Recall-oriented operating thresholds for high-vulnerability (Q1-Q2) and sparsely gauged
  union councils to mitigate Risk R1 (missed warnings in data-scarce districts).
- Feature-level permutation/SHAP-equivalent attributions per forecast.
- Hydrological skill metrics: Nash-Sutcliffe Efficiency (NSE), Kling-Gupta Efficiency (KGE),
  Probability of Detection (POD), False-Alarm Ratio (FAR), and Critical Success Index (CSI).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    "rainfall_mm",
    "upstream_rain_mm",
    "soil_moisture",
    "upstream_inflow_norm",
    "discharge_norm",
    "catchment_lag_norm",
    "sparse_gauge_flag",
]

FEATURE_DISPLAY_NAMES = {
    "rainfall_mm": "Local 24h Rainfall (GPM IMERG)",
    "upstream_rain_mm": "Upstream Catchment Rainfall (ERA5-Land)",
    "soil_moisture": "Antecedent Soil Saturation Index",
    "upstream_inflow_norm": "Upstream Barrage / Hill-Torrent Inflow",
    "discharge_norm": "Recent River Discharge Trajectory",
    "catchment_lag_norm": "Catchment Response Time Profile",
    "sparse_gauge_flag": "Sparse-Gauge Catchment Adjustment",
}


def _sigmoid(x: np.ndarray) -> np.ndarray:
    x_clipped = np.clip(x, -30.0, 30.0)
    return 1.0 / (1.0 + np.exp(-x_clipped))


def compute_nse(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    """Nash-Sutcliffe Efficiency (1.0 is optimal; >0.75 is strong hydrological skill)."""
    denom = float(np.sum((y_true - np.mean(y_true)) ** 2))
    if denom <= 1e-9:
        return 0.0
    num = float(np.sum((y_true - y_pred) ** 2))
    return round(1.0 - num / denom, 4)


def compute_kge(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    """Kling-Gupta Efficiency combining correlation, variability ratio, and bias ratio."""
    std_t = float(np.std(y_true))
    std_p = float(np.std(y_pred))
    mean_t = float(np.mean(y_true))
    mean_p = float(np.mean(y_pred))
    if std_t <= 1e-9 or std_p <= 1e-9 or abs(mean_t) <= 1e-9:
        return 0.0
    r = float(np.corrcoef(y_true, y_pred)[0, 1])
    alpha = std_p / std_t
    beta = mean_p / mean_t
    kge = 1.0 - np.sqrt((r - 1.0) ** 2 + (alpha - 1.0) ** 2 + (beta - 1.0) ** 2)
    return round(float(kge), 4)


def compute_warning_metrics(y_event: np.ndarray, y_alert: np.ndarray) -> dict[str, float]:
    """Compute POD, FAR, CSI, and contingency counts for binary flood warnings."""
    hits = int(np.sum((y_event == 1) & (y_alert == 1)))
    misses = int(np.sum((y_event == 1) & (y_alert == 0)))
    false_alarms = int(np.sum((y_event == 0) & (y_alert == 1)))
    correct_neg = int(np.sum((y_event == 0) & (y_alert == 0)))

    pod = hits / (hits + misses) if (hits + misses) > 0 else 1.0
    far = false_alarms / (hits + false_alarms) if (hits + false_alarms) > 0 else 0.0
    csi = hits / (hits + misses + false_alarms) if (hits + misses + false_alarms) > 0 else 1.0
    return {
        "pod": round(float(pod), 4),
        "far": round(float(far), 4),
        "csi": round(float(csi), 4),
        "hits": hits,
        "misses": misses,
        "false_alarms": false_alarms,
        "correct_negatives": correct_neg,
    }


@dataclass
class ForecastConfig:
    seq_len: int = 10
    hidden_size: int = 24
    horizons: tuple[int, ...] = (1, 2, 3, 4, 5)
    epochs: int = 28
    learning_rate: float = 0.015
    conformal_alpha: float = 0.10  # 90% calibrated prediction interval
    seed: int = 42


class NigehbaanLSTMForecaster:
    """Multi-horizon (1-5 day) LSTM rainfall-runoff forecaster with calibrated intervals."""

    def __init__(self, config: ForecastConfig | None = None) -> None:
        self.config = config or ForecastConfig()
        self.input_dim = len(FEATURE_COLUMNS)
        self.n_horizons = len(self.config.horizons)
        self.rng = np.random.default_rng(self.config.seed)

        # Feature normalisation stats fitted strictly on training data
        self.feat_mean: np.ndarray | None = None
        self.feat_std: np.ndarray | None = None

        # LSTM parameters: concatenated [x_t, h_{t-1}] -> 4 * hidden_size gates [i, f, g, o]
        h = self.config.hidden_size
        d = self.input_dim
        scale = 1.0 / np.sqrt(d + h)
        self.W_lstm = self.rng.normal(0.0, scale, size=(d + h, 4 * h))
        self.b_lstm = np.zeros(4 * h, dtype=float)
        self.b_lstm[h : 2 * h] = 1.0  # Positive forget-gate bias for hydrological memory

        # Linear readout from final LSTM hidden state + last-day residual skip connection
        self.W_out = self.rng.normal(0.0, 1.0 / np.sqrt(h + d), size=(h + d, self.n_horizons))
        self.b_out = np.zeros(self.n_horizons, dtype=float)

        # Split-conformal half-widths per horizon, stratified by gauge density
        self.conformal_q_high: np.ndarray = np.full(self.n_horizons, 0.12)
        self.conformal_q_sparse: np.ndarray = np.full(self.n_horizons, 0.16)
        self.is_fitted: bool = False

    def _build_windows(
        self, df: pd.DataFrame, fit_scaler: bool = False
    ) -> tuple[np.ndarray, np.ndarray, pd.DataFrame]:
        """Construct (N, seq_len, F) sequences and (N, H) normalised target discharge ratios."""
        work = df.copy()
        work["upstream_inflow_norm"] = work["upstream_inflow_m3s"] / work["flood_threshold_m3s"]
        work["discharge_norm"] = work["discharge_m3s"] / work["flood_threshold_m3s"]
        work["catchment_lag_norm"] = np.where(work["taluka"].isin(["Johi", "K.N. Shah", "Qubo"]), 0.35, 0.75)
        work["sparse_gauge_flag"] = (work["gauge_density"] == "Sparse/Ungauged").astype(float)

        raw_feats = work[FEATURE_COLUMNS].to_numpy(dtype=float)
        if fit_scaler or self.feat_mean is None or self.feat_std is None:
            self.feat_mean = raw_feats.mean(axis=0)
            self.feat_std = np.where(raw_feats.std(axis=0) < 1e-6, 1.0, raw_feats.std(axis=0))

        norm_feats = (raw_feats - self.feat_mean) / self.feat_std
        work_norm = work.copy()
        for idx, col in enumerate(FEATURE_COLUMNS):
            work_norm[f"_n_{col}"] = norm_feats[:, idx]

        seq_len = self.config.seq_len
        max_h = max(self.config.horizons)
        n_cols = [f"_n_{c}" for c in FEATURE_COLUMNS]

        X_list: list[np.ndarray] = []
        Y_list: list[np.ndarray] = []
        meta_rows: list[dict[str, Any]] = []

        for (_, _), grp in work_norm.groupby(["season", "uc_id"], sort=False):
            grp = grp.sort_values("day_idx").reset_index(drop=True)
            F_mat = grp[n_cols].to_numpy(dtype=float)
            y_ratio = grp["discharge_norm"].to_numpy(dtype=float)
            thresholds = grp["flood_threshold_m3s"].to_numpy(dtype=float)

            for t in range(seq_len - 1, len(grp) - max_h):
                X_list.append(F_mat[t - seq_len + 1 : t + 1])
                Y_list.append(np.array([y_ratio[t + h] for h in self.config.horizons], dtype=float))
                row = grp.iloc[t]
                meta_rows.append(
                    {
                        "season": int(row["season"]),
                        "uc_id": str(row["uc_id"]),
                        "uc_name": str(row["uc_name"]),
                        "district": str(row["district"]),
                        "rural_urban": str(row["rural_urban"]),
                        "gauge_density": str(row["gauge_density"]),
                        "wealth_quintile": int(row["wealth_quintile"]),
                        "is_pilot_district": bool(row["is_pilot_district"]),
                        "day_idx": int(row["day_idx"]),
                        "date": str(row["date"]),
                        "flood_threshold_m3s": float(thresholds[t]),
                        "actual_d1_m3s": float(grp.iloc[t + 1]["discharge_m3s"]),
                        "actual_d3_m3s": float(grp.iloc[t + 3]["discharge_m3s"]),
                        "actual_d5_m3s": float(grp.iloc[t + 5]["discharge_m3s"]),
                        "glofas_d1_m3s": float(grp.iloc[t + 1]["glofas_pred_m3s"]),
                        "glofas_d3_m3s": float(grp.iloc[t + 3]["glofas_pred_m3s"]),
                        "glofas_d5_m3s": float(grp.iloc[t + 5]["glofas_pred_m3s"]),
                    }
                )

        return np.asarray(X_list, dtype=float), np.asarray(Y_list, dtype=float), pd.DataFrame(meta_rows)

    def _forward_batch(self, X: np.ndarray) -> tuple[np.ndarray, dict[str, Any]]:
        """Run vectorized LSTM forward pass over batch (B, T, D) -> predictions (B, H)."""
        B, T, D = X.shape
        H = self.config.hidden_size

        h_t = np.zeros((B, H), dtype=float)
        c_t = np.zeros((B, H), dtype=float)

        cache_z: list[np.ndarray] = []
        cache_i: list[np.ndarray] = []
        cache_f: list[np.ndarray] = []
        cache_g: list[np.ndarray] = []
        cache_o: list[np.ndarray] = []
        cache_c: list[np.ndarray] = [c_t.copy()]
        cache_h: list[np.ndarray] = [h_t.copy()]

        for t in range(T):
            z = np.concatenate([X[:, t, :], h_t], axis=1)
            gates = z @ self.W_lstm + self.b_lstm
            i = _sigmoid(gates[:, 0:H])
            f = _sigmoid(gates[:, H : 2 * H])
            g = np.tanh(gates[:, 2 * H : 3 * H])
            o = _sigmoid(gates[:, 3 * H : 4 * H])

            c_t = f * c_t + i * g
            h_t = o * np.tanh(c_t)

            cache_z.append(z)
            cache_i.append(i)
            cache_f.append(f)
            cache_g.append(g)
            cache_o.append(o)
            cache_c.append(c_t)
            cache_h.append(h_t)

        feat_out = np.concatenate([h_t, X[:, -1, :]], axis=1)
        y_hat = feat_out @ self.W_out + self.b_out

        cache = {
            "X": X,
            "z": cache_z,
            "i": cache_i,
            "f": cache_f,
            "g": cache_g,
            "o": cache_o,
            "c": cache_c,
            "h": cache_h,
            "feat_out": feat_out,
        }
        return y_hat, cache

    def fit(self, train_df: pd.DataFrame, cal_df: pd.DataFrame) -> dict[str, Any]:
        """Train LSTM with Adam + BPTT on historical seasons and calibrate conformal intervals."""
        X_train, Y_train, _ = self._build_windows(train_df, fit_scaler=True)
        X_cal, Y_cal, meta_cal = self._build_windows(cal_df, fit_scaler=False)

        H = self.config.hidden_size
        params = [self.W_lstm, self.b_lstm, self.W_out, self.b_out]
        m_adam = [np.zeros_like(p) for p in params]
        v_adam = [np.zeros_like(p) for p in params]
        beta1, beta2, eps = 0.9, 0.999, 1e-8

        batch_size = 128
        n_samples = len(X_train)
        step = 0
        loss_history: list[float] = []

        # Asymmetric loss emphasises flood peaks (recall-oriented weighting)
        for _epoch in range(self.config.epochs):
            perm = self.rng.permutation(n_samples)
            epoch_loss = 0.0
            n_batches = 0

            for start in range(0, n_samples, batch_size):
                idx = perm[start : start + batch_size]
                Xb, Yb = X_train[idx], Y_train[idx]
                B, T, _ = Xb.shape

                y_hat, cache = self._forward_batch(Xb)
                diff = y_hat - Yb
                peak_weight = np.where(Yb >= 0.85, 1.65, 1.0)
                loss = float(np.mean(peak_weight * (diff ** 2)))
                epoch_loss += loss
                n_batches += 1

                # Output layer gradients
                dy = (2.0 / (B * self.n_horizons)) * peak_weight * diff
                dW_out = cache["feat_out"].T @ dy
                db_out = np.sum(dy, axis=0)
                dh_next = (dy @ self.W_out.T)[:, :H]
                dc_next = np.zeros((B, H), dtype=float)

                dW_lstm = np.zeros_like(self.W_lstm)
                db_lstm = np.zeros_like(self.b_lstm)

                # Backpropagation through time (last 6 steps sufficient for monsoon lag)
                for t in reversed(range(max(0, T - 6), T)):
                    c_t = cache["c"][t + 1]
                    c_prev = cache["c"][t]
                    i_t = cache["i"][t]
                    f_t = cache["f"][t]
                    g_t = cache["g"][t]
                    o_t = cache["o"][t]
                    z_t = cache["z"][t]

                    tanh_c = np.tanh(c_t)
                    do = dh_next * tanh_c
                    dc = dh_next * o_t * (1.0 - tanh_c ** 2) + dc_next
                    df = dc * c_prev
                    di = dc * g_t
                    dg = dc * i_t

                    di_raw = di * i_t * (1.0 - i_t)
                    df_raw = df * f_t * (1.0 - f_t)
                    dg_raw = dg * (1.0 - g_t ** 2)
                    do_raw = do * o_t * (1.0 - o_t)

                    dgates = np.concatenate([di_raw, df_raw, dg_raw, do_raw], axis=1)
                    dW_lstm += z_t.T @ dgates
                    db_lstm += np.sum(dgates, axis=0)

                    dz = dgates @ self.W_lstm.T
                    dh_next = dz[:, self.input_dim :]
                    dc_next = dc * f_t

                grads = [
                    np.clip(dW_lstm, -2.0, 2.0),
                    np.clip(db_lstm, -2.0, 2.0),
                    np.clip(dW_out, -2.0, 2.0),
                    np.clip(db_out, -2.0, 2.0),
                ]
                step += 1
                lr = self.config.learning_rate * (0.96 ** (_epoch // 4))
                for k, (p, g_arr) in enumerate(zip(params, grads)):
                    m_adam[k] = beta1 * m_adam[k] + (1.0 - beta1) * g_arr
                    v_adam[k] = beta2 * v_adam[k] + (1.0 - beta2) * (g_arr ** 2)
                    m_hat = m_adam[k] / (1.0 - beta1 ** step)
                    v_hat = v_adam[k] / (1.0 - beta2 ** step)
                    p -= lr * m_hat / (np.sqrt(v_hat) + eps)

            loss_history.append(round(epoch_loss / max(1, n_batches), 5))

        # Split-conformal calibration stratified by gauge density
        y_cal_hat, _ = self._forward_batch(X_cal)
        abs_res = np.abs(Y_cal - y_cal_hat)
        sparse_mask = (meta_cal["gauge_density"] == "Sparse/Ungauged").to_numpy()
        q_level = 1.0 - self.config.conformal_alpha

        if np.any(sparse_mask):
            self.conformal_q_sparse = np.quantile(abs_res[sparse_mask], q_level, axis=0)
        if np.any(~sparse_mask):
            self.conformal_q_high = np.quantile(abs_res[~sparse_mask], q_level, axis=0)

        self.is_fitted = True
        return {
            "train_windows": int(n_samples),
            "calibration_windows": int(len(X_cal)),
            "final_train_loss": loss_history[-1],
            "conformal_90_halfwidth_high_gauge": [round(float(v), 4) for v in self.conformal_q_high],
            "conformal_90_halfwidth_sparse_gauge": [round(float(v), 4) for v in self.conformal_q_sparse],
        }

    def predict_season(
        self,
        season_df: pd.DataFrame,
        fairness_aware_thresholds: bool = True,
    ) -> pd.DataFrame:
        """Forecast 1-5 day discharge with 90% conformal bands and warning triggers."""
        if not self.is_fitted:
            raise RuntimeError("Forecaster must be fitted before prediction.")

        X, Y_true, meta = self._build_windows(season_df, fit_scaler=False)
        y_hat_ratio, _ = self._forward_batch(X)

        out = meta.copy()
        thresholds = out["flood_threshold_m3s"].to_numpy(dtype=float)
        sparse_mask = (out["gauge_density"] == "Sparse/Ungauged").to_numpy()
        q_mat = np.where(sparse_mask[:, None], self.conformal_q_sparse[None, :], self.conformal_q_high[None, :])

        for idx, h in enumerate(self.config.horizons):
            pred_m3s = np.maximum(0.0, y_hat_ratio[:, idx] * thresholds)
            lo_m3s = np.maximum(0.0, (y_hat_ratio[:, idx] - q_mat[:, idx]) * thresholds)
            hi_m3s = np.maximum(0.0, (y_hat_ratio[:, idx] + q_mat[:, idx]) * thresholds)
            true_m3s = Y_true[:, idx] * thresholds

            out[f"pred_d{h}_m3s"] = np.round(pred_m3s, 2)
            out[f"lo90_d{h}_m3s"] = np.round(lo_m3s, 2)
            out[f"hi90_d{h}_m3s"] = np.round(hi_m3s, 2)
            out[f"true_d{h}_m3s"] = np.round(true_m3s, 2)
            out[f"true_flood_d{h}"] = (true_m3s >= thresholds).astype(int)

            # Governance Risk R1 mitigation: recall-oriented operating threshold for
            # Q1-Q2 / sparsely gauged union councils so data-scarce areas do not suffer missed warnings.
            if fairness_aware_thresholds:
                ratio_trigger = np.where(
                    (out["wealth_quintile"].to_numpy() <= 2) | sparse_mask,
                    0.87,
                    0.95,
                )
            else:
                ratio_trigger = np.full(len(out), 0.96)

            out[f"alert_d{h}"] = (y_hat_ratio[:, idx] >= ratio_trigger).astype(int)

        # Standard GloFAS warning baseline (trigger at >= 0.95 threshold)
        out["glofas_alert_d1"] = (out["glofas_d1_m3s"] >= 0.95 * out["flood_threshold_m3s"]).astype(int)
        out["glofas_alert_d3"] = (out["glofas_d3_m3s"] >= 0.95 * out["flood_threshold_m3s"]).astype(int)
        return out

    def explain_forecast(
        self, season_df: pd.DataFrame, uc_id: str, target_day_idx: int, horizon_idx: int = 2
    ) -> list[dict[str, Any]]:
        """Compute occlusion/SHAP-style feature attributions for a specific UC and forecast day."""
        if not self.is_fitted:
            raise RuntimeError("Forecaster must be fitted before explanation.")

        X, _, meta = self._build_windows(season_df, fit_scaler=False)
        match = meta[(meta["uc_id"] == uc_id) & (meta["day_idx"] == target_day_idx)]
        if match.empty:
            match = meta[meta["uc_id"] == uc_id].iloc[[-1]]
        row_i = int(match.index[0])

        x_sample = X[row_i : row_i + 1]
        base_pred, _ = self._forward_batch(x_sample)
        base_val = float(base_pred[0, horizon_idx])
        thresh = float(meta.iloc[row_i]["flood_threshold_m3s"])

        attributions: list[dict[str, Any]] = []
        for f_idx, col in enumerate(FEATURE_COLUMNS):
            x_masked = x_sample.copy()
            x_masked[:, :, f_idx] = 0.0  # Mean-baseline occlusion in standardized space
            masked_pred, _ = self._forward_batch(x_masked)
            delta_m3s = (base_val - float(masked_pred[0, horizon_idx])) * thresh
            attributions.append(
                {
                    "feature": col,
                    "display_name": FEATURE_DISPLAY_NAMES[col],
                    "contribution_m3s": round(delta_m3s, 2),
                    "direction": "increases_risk" if delta_m3s >= 0 else "reduces_risk",
                }
            )

        attributions.sort(key=lambda item: abs(item["contribution_m3s"]), reverse=True)
        return attributions
