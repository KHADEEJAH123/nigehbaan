import React, { useEffect, useState } from "react";
import { GovernanceComparisonPanel } from "./GovernanceComparisonPanel";
import { DocumentationFormsPanel } from "./DocumentationFormsPanel";
import { BenchmarksPanel } from "./BenchmarksPanel";
import type { GovernanceMode } from "../data/governanceData";
import type { LiveSindhData } from "../data/liveClient";

export type CompareSubTab = "summary" | "dataset_form" | "model_form" | "proof";

interface Props {
  governanceMode: GovernanceMode;
  onChangeGovernanceMode: (mode: GovernanceMode) => void;
  snapshot: any;
  liveData: LiveSindhData | null;
  hitlKpis: any;
  initialSubTab?: CompareSubTab;
  onGoToTab: (tab: "flood" | "relief" | "trace") => void;
}

export const SimpleCompareFormsTab: React.FC<Props> = ({
  governanceMode,
  onChangeGovernanceMode,
  snapshot,
  liveData,
  hitlKpis,
  initialSubTab = "summary",
  onGoToTab,
}) => {
  const [subTab, setSubTab] = useState<CompareSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <>
      <div className="card no-print" style={{ padding: "0.85rem 1rem", marginBottom: "1rem" }}>
        <div className="filter-pills">
          <button type="button" className={`filter-pill ${subTab === "summary" ? "active" : ""}`} onClick={() => setSubTab("summary")}>
            With vs. Without Summary
          </button>
          <button type="button" className={`filter-pill ${subTab === "dataset_form" ? "active" : ""}`} onClick={() => setSubTab("dataset_form")}>
            Dataset Form (AI 5010)
          </button>
          <button type="button" className={`filter-pill ${subTab === "model_form" ? "active" : ""}`} onClick={() => setSubTab("model_form")}>
            Model Form (EU Measure 1.1)
          </button>
          <button type="button" className={`filter-pill ${subTab === "proof" ? "active" : ""}`} onClick={() => setSubTab("proof")}>
            2022 &amp; 2025 Flood Proof
          </button>
        </div>
      </div>

      {subTab === "summary" && (
        <GovernanceComparisonPanel
          governanceMode={governanceMode}
          onChangeGovernanceMode={onChangeGovernanceMode}
          snapshot={snapshot}
          liveData={liveData}
          onJumpToForms={(ft) => setSubTab(ft === "dataset" ? "dataset_form" : "model_form")}
          onJumpToTab={(t) => {
            if (t === "live" || t === "benchmarks") onGoToTab("flood");
            else if (t === "relief" || t === "alerts") onGoToTab("relief");
            else if (t === "safety") onGoToTab("trace");
            else setSubTab("dataset_form");
          }}
        />
      )}

      {subTab === "dataset_form" && <DocumentationFormsPanel key="ds" initialFormType="dataset" />}
      {subTab === "model_form" && <DocumentationFormsPanel key="md" initialFormType="model" />}
      {subTab === "proof" && <BenchmarksPanel data={snapshot} hitlKpis={hitlKpis} />}
    </>
  );
};
