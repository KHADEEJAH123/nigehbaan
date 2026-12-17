import React from "react";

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
}

interface Props {
  data: readonly HydroPoint[];
  title: string;
}

export const HydrographChart: React.FC<Props> = ({ data, title }) => {
  if (!data.length) return null;

  const W = 680;
  const H = 260;
  const padL = 54;
  const padR = 20;
  const padT = 22;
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

  return (
    <div>
      <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.4rem", color: "#0e2a3b" }}>
        {title}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {/* Grid lines */}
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

        {/* 90% Conformal Uncertainty Band */}
        <polygon points={`${upperBand} ${lowerBand}`} fill="#3b82f6" fillOpacity="0.18" />

        {/* Flood Threshold Line */}
        <line
          x1={padL}
          y1={threshY}
          x2={W - padR}
          y2={threshY}
          stroke="#b42318"
          strokeWidth="1.5"
          strokeDasharray="6,4"
        />
        <text x={W - padR - 4} y={threshY - 5} textAnchor="end" fontSize="10" fontWeight="700" fill="#b42318">
          Flood Threshold ({Math.round(data[0].threshold_m3s)} m³/s)
        </text>

        {/* GloFAS Baseline */}
        <path d={toLine((d) => d.glofas_m3s)} fill="none" stroke="#d97706" strokeWidth="1.4" strokeDasharray="2,3" />

        {/* Observed Discharge */}
        <path d={toLine((d) => d.true_m3s)} fill="none" stroke="#102a43" strokeWidth="2" />

        {/* Nigehbaan LSTM 3-day Forecast */}
        <path d={toLine((d) => d.pred_m3s)} fill="none" stroke="#175cd3" strokeWidth="1.8" strokeDasharray="5,3" />

        {/* X axis ticks */}
        {data
          .filter((_, idx) => idx % 18 === 0 || idx === data.length - 1)
          .map((d) => (
            <text key={d.day_idx} x={sx(d.day_idx)} y={H - 10} textAnchor="middle" fontSize="10" fill="#52677a">
              {d.date.slice(5)}
            </text>
          ))}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.75rem", color: "#52677a", marginTop: "0.35rem" }}>
        <span><strong style={{ color: "#102a43" }}>━━</strong> Observed Discharge</span>
        <span><strong style={{ color: "#175cd3" }}>┅┅</strong> Nigehbaan LSTM (3d Lead)</span>
        <span><strong style={{ color: "#3b82f6" }}>▮</strong> 90% Conformal Uncertainty Band</span>
        <span><strong style={{ color: "#d97706" }}>····</strong> GloFAS Baseline</span>
      </div>
    </div>
  );
};
