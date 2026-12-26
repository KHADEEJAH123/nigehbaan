import React, { useEffect, useRef, useState } from "react";

interface Props {
  grid: number[][];
  mode: "sar_db" | "probability" | "mask" | "error";
  title: string;
  subtitle?: string;
  size?: number;
}

function colorForValue(val: number, mode: Props["mode"]): [number, number, number] {
  if (mode === "sar_db") {
    // Map -26 dB (dark water) to -4 dB (bright urban/land)
    const t = Math.max(0, Math.min(1, (val + 26) / 22));
    const g = Math.round(t * 235);
    return [Math.round(t * 220), g, Math.round(25 + t * 210)];
  }
  if (mode === "probability") {
    // Blue-teal to amber-red probability ramp (0..1)
    const t = Math.max(0, Math.min(1, val));
    if (t < 0.35) {
      const k = t / 0.35;
      return [Math.round(226 - k * 140), Math.round(232 - k * 70), Math.round(240 + k * 15)];
    }
    if (t < 0.7) {
      const k = (t - 0.35) / 0.35;
      return [Math.round(86 - k * 60), Math.round(162 - k * 55), Math.round(255 - k * 45)];
    }
    const k = (t - 0.7) / 0.3;
    return [Math.round(26 - k * 16), Math.round(107 - k * 65), Math.round(210 - k * 75)];
  }
  if (mode === "error") {
    // 0=TN (light slate), 1=TP (emerald), 2=FP (amber), 3=FN (red missed flood!)
    if (val === 1) return [11, 107, 70];
    if (val === 2) return [217, 119, 6];
    if (val === 3) return [180, 35, 24];
    return [226, 232, 240];
  }
  // Binary mask: 1=flooded deep blue, 0=dry warm slate
  return val >= 0.5 ? [29, 78, 216] : [229, 231, 235];
}

export const SarGridCanvas: React.FC<Props> = ({ grid, mode, title, subtitle, size = 192 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

  const rows = grid.length || 32;
  const cols = grid[0]?.length || 32;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid.length) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cellW = canvas.width / cols;
    const cellH = canvas.height / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const [cr, cg, cb] = colorForValue(grid[r][c], mode);
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }
  }, [grid, mode, rows, cols]);

  const handleMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height - 1, e.clientY - rect.top));
    const c = Math.floor((x / rect.width) * cols);
    const r = Math.floor((y / rect.height) * rows);
    const val = grid[r]?.[c];
    if (val === undefined) return;
    const formatted =
      mode === "sar_db"
        ? `${val.toFixed(1)} dB`
        : mode === "probability"
          ? `${(val * 100).toFixed(1)}%`
          : mode === "error"
            ? ["TN", "TP", "FP", "FN (Missed)"][Math.round(val)] || String(val)
            : val >= 0.5
              ? "Flooded (1)"
              : "Dry (0)";
    setHoverInfo(`(${r},${c}): ${formatted}`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.3rem" }}>
      <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0f293d", textAlign: "center" }}>{title}</div>
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverInfo(null)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          maxWidth: "100%",
          borderRadius: "8px",
          border: "1px solid #cbd5e1",
          imageRendering: "pixelated",
          cursor: "crosshair",
        }}
      />
      <div style={{ fontSize: "0.68rem", color: "#64748b", minHeight: "1rem", textAlign: "center" }}>
        {hoverInfo || subtitle || (mode === "error" ? "Green=TP · Red=FN · Amber=FP" : "Hover pixel for value")}
      </div>
    </div>
  );
};
