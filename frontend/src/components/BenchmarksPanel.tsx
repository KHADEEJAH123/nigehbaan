import React, { useState } from "react";
import { OverviewPanel } from "./OverviewPanel";
import { ForecastSarPanel } from "./ForecastSarPanel";

interface Props {
  data: any;
  hitlKpis: any;
}

export const BenchmarksPanel: React.FC<Props> = ({ data, hitlKpis }) => {
  const [season, setSeason] = useState<"2022" | "2025">("2022");
  const [section, setSection] = useState<"summary" | "forecast">("summary");

  return (
    <>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>Historical Flood Proof (2022 Mega-Flood &amp; 2025 Monsoon)</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              This tab shows how Nigehbaan&apos;s AI models and fairness rules performed when tested on past 2022 &amp; 2025 Sindh flood seasons (separate from the live monitor).
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${season === "2022" ? "active" : ""}`}
                onClick={() => setSeason("2022")}
              >
                2022 Mega-Flood
              </button>
              <button
                type="button"
                className={`filter-pill ${season === "2025" ? "active" : ""}`}
                onClick={() => setSeason("2025")}
              >
                2025 Monsoon
              </button>
            </div>
            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${section === "summary" ? "active" : ""}`}
                onClick={() => setSection("summary")}
              >
                Summary &amp; Fairness
              </button>
              <button
                type="button"
                className={`filter-pill ${section === "forecast" ? "active" : ""}`}
                onClick={() => setSection("forecast")}
              >
                Hydrograph &amp; Satellite Map
              </button>
            </div>
          </div>
        </div>
      </div>

      {section === "summary" ? (
        <OverviewPanel season={season} data={data} hitlKpis={hitlKpis} />
      ) : (
        <ForecastSarPanel season={season} data={data} />
      )}
    </>
  );
};
