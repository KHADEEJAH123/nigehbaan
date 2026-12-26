import React, { useState } from "react";

export interface HydroPoint {
  day_idx: number;
  date: string;
  true_m3s: number;
  pred_m3s: number;
  lo90_m3s: number;
  hi90_m3s: number;
  glofas_m3s: number;
  threshold_m3s: number;
  alert_issued: number;
  precipitation_mm?: number;
  soil_moisture?: number;
}

interface Props {
  data: readonly HydroPoint[];
  title: string;
  hideUncertaintyBands?: boolean;
}

export const HydrographChart: React.FC<Props> = ({ data, title, hideUncertaintyBands = false }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) return null;

  const W = 680;
  const H = 265;
  const padL = 54;
  const padR = 20;
  const padT = 24;
  const padB = 34;

  const minDay = data[0].day_idx;
  const maxDay = data[data.length - 1].day_idx;
  const maxY = Math.max(
    ...data.map((d) => Math.max(d.hi90_m3s, d.true_m3s, d.glofas_m3s, d.threshold_m3s * 1.15))
  );

  const sx = (day: number) => padL + ((day - minDay) / Math.max(1, maxDay - minDay)) * (W - padL - padR);
  const sy = (val: number) => H - padB - (val / Math.max(1, maxY)) * (H - padT - padB);

  const toLine = (getter: (d: HydroPoint) => number) =>
    data.map((d, i) => `${i === 0 ? "M" : "L"}${sx(d.day_idx).toFixed(1)},${sy(getter(d)).toFixed(1)}`).join(" ");

  const upperBand = data.map((d) => `${sx(d.day_idx).toFixed(1)},${sy(d.hi90_m3s).toFixed(1)}`).join(" ");
  const lowerBand = [...data]
    .reverse()
    .map((d) => `${sx(d.day_idx).toFixed(1)},${sy(d.lo90_m3s).toFixed(1)}`)
    .join(" ");

  const threshY = sy(data[0].threshold_m3s);
  const yTicks = [0, 0.25, 0.5, 0.75, 1.0].map((f) => Math.round(maxY * f));
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;
  const xStep = Math.max(1, Math.floor(data.length / 6));

  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.45rem" }}>
        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0e2a3b" }}>{title}</div>
        {activePoint ? (
          <div style={{ fontSize: "0.76rem", background: "#eff8ff", border: "1px solid #bfdbfe", borderRadius: "6px", padding: "0.2rem 0.55rem", color: "#102a43" }}>
            <strong>{activePoint.date}</strong> · Flow: <strong>{activePoint.true_m3s.toFixed(1)} m³/s</strong> · Forecast:{" "}
            <strong>{activePoint.pred_m3s.toFixed(1)}</strong> ({activePoint.lo90_m3s.toFixed(0)}–{activePoint.hi90_m3s.toFixed(0)})
            {activePoint.precipitation_mm !== undefined && <> · Rain: <strong>{activePoint.precipitation_mm} mm</strong></>}
          </div>
        ) : (
          <div style={{ fontSize: "0.74rem", color: "#52677a" }}>Hover over chart to inspect daily values</div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {yTicks.map((val) => {
          const y = sy(val);
          return (
            <g key={val}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#52677a">
                {val}
              </text>
            </g>
          );
        })}

        {!hideUncertaintyBands && (
          <polygon points={`${upperBand} ${lowerBand}`} fill="#3b82f6" fillOpacity="0.18" />
        )}

        <line x1={padL} y1={threshY} x2={W - padR} y2={threshY} stroke="#b42318" strokeWidth="1.5" strokeDasharray="6,4" />
        <text x={W - padR - 4} y={threshY - 5} textAnchor="end" fontSize="10" fontWeight="700" fill="#b42318">
          Danger Level ({Math.round(data[0].threshold_m3s)} m³/s)
        </text>

        <path d={toLine((d) => d.glofas_m3s)} fill="none" stroke="#d97706" strokeWidth="1.4" strokeDasharray="2,3" />
        <path d={toLine((d) => d.true_m3s)} fill="none" stroke="#102a43" strokeWidth="2.1" />
        <path d={toLine((d) => d.pred_m3s)} fill="none" stroke="#175cd3" strokeWidth="1.8" strokeDasharray="5,3" />

        {activePoint && (
          <g>
            <line
              x1={sx(activePoint.day_idx)}
              y1={padT}
              x2={sx(activePoint.day_idx)}
              y2={H - padB}
              stroke="#64748b"
              strokeWidth="1"
              strokeDasharray="2,2"
            />
            <circle cx={sx(activePoint.day_idx)} cy={sy(activePoint.true_m3s)} r="4" fill="#102a43" stroke="#fff" strokeWidth="1.5" />
            <circle cx={sx(activePoint.day_idx)} cy={sy(activePoint.pred_m3s)} r="4" fill="#175cd3" stroke="#fff" strokeWidth="1.5" />
          </g>
        )}

        {/* Invisible hover hit zones per day */}
        {data.map((d, idx) => {
          const x = sx(d.day_idx);
          const colW = (W - padL - padR) / Math.max(1, data.length);
          return (
            <rect
              key={d.day_idx}
              x={x - colW / 2}
              y={padT}
              width={colW}
              height={H - padT - padB}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          );
        })}

        {data
          .filter((_, idx) => idx % xStep === 0 || idx === data.length - 1)
          .map((d) => (
            <text key={d.day_idx} x={sx(d.day_idx)} y={H - 10} textAnchor="middle" fontSize="10" fill="#52677a">
              {d.date.slice(5)}
            </text>
          ))}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.75rem", color: "#52677a", marginTop: "0.35rem" }}>
        <span><strong style={{ color: "#102a43" }}>━━</strong> Observed / Current Water Flow</span>
        <span><strong style={{ color: "#175cd3" }}>┅┅</strong> Forecast Flow</span>
        {hideUncertaintyBands ? (
          <span><strong style={{ color: "#b42318" }}>⊘</strong> 90% Conformal Band hidden (Ungoverned Mode)</span>
        ) : (
          <span><strong style={{ color: "#3b82f6" }}>▮</strong> Expected Range (90% Uncertainty)</span>
        )}
        <span><strong style={{ color: "#d97706" }}>····</strong> Global Flood Model (GloFAS)</span>
      </div>
    </div>
  );
};
