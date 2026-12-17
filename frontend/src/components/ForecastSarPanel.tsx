import React from "react";
import { HydrographChart } from "./HydrographChart";

interface Props {
  season: "2022" | "2025";
  data: any;
}

export const ForecastSarPanel: React.FC<Props> = ({ season, data }) => {
  const replay = season === "2022" ? data.replay_2022 : data.replay_2025;
  const sar = replay.sar_unet;
  const shap = data.replay_2022.dadu_johi_shap_drivers;
  const maxAbsShap = Math.max(...shap.map((s: any) => Math.abs(s.contribution_m3s)), 1);

  return (
    <>
      <div className="grid-2">
        <div className="card">
          <h2>1–5 Day LSTM Flood Forecast with Calibrated Uncertainty</h2>
          <p className="card-subtitle">
            Showing split-conformal 90% prediction bands (stratified by gauge density) so officers never see overconfident point estimates (Risk R3).
          </p>
          <HydrographChart
            data={replay.dadu_johi_hydrograph}
            title={`Dadu Pilot — Johi Town & Kirthar Foothills (UC-DAD-01) · ${season} Replay (3-Day Lead)`}
          />
        </div>

        <div className="card">
          <h2>SHAP / Perturbation Drivers (Peak Flood Day — Johi UC)</h2>
          <p className="card-subtitle">
            Plain-language attribution explaining why Nigehbaan triggered a Level-3 flood warning in sparsely gauged Johi.
          </p>
          {shap.map((item: any) => {
            const pct = Math.min(100, (Math.abs(item.contribution_m3s) / maxAbsShap) * 100);
            const pos = item.contribution_m3s >= 0;
            return (
              <div className="bar-row" key={item.feature}>
                <div style={{ fontWeight: 600, color: "#102a43" }}>{item.display_name}</div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${pct}%`,
                      background: pos ? "#b42318" : "#175cd3",
                    }}
                  />
                </div>
                <div style={{ textAlign: "right", fontWeight: 700, color: pos ? "#b42318" : "#175cd3" }}>
                  {pos ? "+" : ""}{item.contribution_m3s.toFixed(0)}
                </div>
              </div>
            );
          })}
          <div style={{ marginTop: "0.85rem", fontSize: "0.8rem", color: "#52677a", background: "#f8fafc", padding: "0.65rem", borderRadius: "6px", border: "1px solid #d9e2ec" }}>
            <strong>Governance Note (Risk R1):</strong> Johi is a <em>Sparse/Ungauged</em> Q1 hill-torrent catchment; Nigehbaan automatically applies a recall-oriented operating threshold (0.87× bankfull) and ensembles against GloFAS to minimise missed warnings.
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Sentinel-1 SAR U-Net Flood-Extent Mapping ({season} Replay)</h2>
        <p className="card-subtitle">
          Cloud-penetrating VV/VH radar segmentation · Rural IoU: <strong>{sar.rural_iou.toFixed(3)}</strong> · Urban IoU:{" "}
          <strong>{sar.urban_iou.toFixed(3)}</strong> (Double-bounce radar interference explicitly flagged per Risk R9).
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>UC ID</th>
                <th>Union Council</th>
                <th>District</th>
                <th>Stratum</th>
                <th>Mapped Flood %</th>
                <th>IoU</th>
                <th>F1</th>
                <th>Governance Flag</th>
              </tr>
            </thead>
            <tbody>
              {sar.tiles.map((t: any) => (
                <tr key={t.uc_id}>
                  <td className="mono">{t.uc_id}</td>
                  <td><strong>{t.uc_name}</strong></td>
                  <td>{t.district}</td>
                  <td>{t.rural_urban}</td>
                  <td>{t.pred_inundation_pct.toFixed(1)}%</td>
                  <td><strong>{t.iou.toFixed(3)}</strong></td>
                  <td>{t.f1.toFixed(3)}</td>
                  <td>
                    {t.urban_double_bounce_flag ? (
                      <span className="badge badge-amber">Urban Double-Bounce Uncertainty (R9)</span>
                    ) : (
                      <span className="badge badge-green">Rural Open-Water High Confidence</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
