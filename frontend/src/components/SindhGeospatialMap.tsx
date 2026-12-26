import React, { useEffect, useRef } from "react";
import L from "leaflet";

export interface DistrictFeature {
  type: "Feature";
  id: string;
  properties: {
    district_id: string;
    name: string;
    division: string;
    lat: number;
    lon: number;
    population_2023: number;
    calamity_hit_2022: boolean;
    estimated_affected_current: number;
    poverty_vulnerability_index: number;
    road_accessibility_index: number;
    health_facility_km: number;
    inundation_pct: number;
    flood_severity_score: number;
    risk_category: string;
    is_pilot_benchmark: boolean;
  };
  geometry: any;
}

export interface HydroFeature {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lon: number;
  note: string;
}

interface Props {
  geojson: { type: "FeatureCollection"; features: DistrictFeature[] };
  hydrology?: {
    river_indus?: any;
    key_features?: HydroFeature[];
  };
  pilotUcs?: Array<{
    uc_id: string;
    uc_name: string;
    district: string;
    lat: number;
    lon: number;
    alert_level?: string;
    vulnerability_index?: number;
  }>;
  layerMode?: "risk" | "inundation" | "vulnerability";
  selectedDistrict?: string;
  height?: number;
  showDistrictPolygons?: boolean;
  showUcs?: boolean;
  showHubs?: boolean;
  onSelectDistrict?: (districtName: string) => void;
  onSelectUc?: (ucId: string) => void;
}

function getDistrictColor(p: DistrictFeature["properties"], mode: "risk" | "inundation" | "vulnerability"): string {
  if (mode === "vulnerability") {
    const v = p.poverty_vulnerability_index;
    if (v >= 0.78) return "#7c2d12";
    if (v >= 0.65) return "#c2410c";
    if (v >= 0.45) return "#eab308";
    return "#15803d";
  }
  if (mode === "inundation") {
    const pct = p.inundation_pct;
    if (pct >= 40) return "#1e3a8a";
    if (pct >= 25) return "#1d4ed8";
    if (pct >= 12) return "#60a5fa";
    return "#dbeafe";
  }
  if (p.risk_category === "Critical Risk") return "#b42318";
  if (p.risk_category === "High Risk") return "#d97706";
  if (p.risk_category === "Moderate Risk") return "#2563eb";
  return "#0b6b46";
}

export const SindhGeospatialMap: React.FC<Props> = ({
  geojson,
  hydrology,
  pilotUcs = [],
  layerMode = "risk",
  selectedDistrict = "",
  height = 420,
  showDistrictPolygons = true,
  showUcs = true,
  showHubs = true,
  onSelectDistrict,
  onSelectUc,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [26.35, 68.45],
      zoom: 7,
      minZoom: 6,
      maxZoom: 12,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. 30 Sindh District Polygons (optional historical overlay)
    if (showDistrictPolygons) {
      L.geoJSON(geojson as any, {
        style: (feat: any) => {
          const props = feat.properties as DistrictFeature["properties"];
          const isSel = selectedDistrict && props.name.toLowerCase() === selectedDistrict.toLowerCase();
          return {
            fillColor: getDistrictColor(props, layerMode),
            fillOpacity: isSel ? 0.62 : 0.36,
            color: isSel ? "#0f293d" : "#ffffff",
            weight: isSel ? 2.8 : 1.2,
          };
        },
        onEachFeature: (feat: any, layer: L.Layer) => {
          const p = feat.properties as DistrictFeature["properties"];
          layer.bindTooltip(
            `<div style="font-size:12px;line-height:1.35">
              <strong>${p.name}</strong> (${p.division})<br/>
              2022 Risk: <b>${p.risk_category}</b> · Score: ${(p.flood_severity_score * 100).toFixed(0)}/100<br/>
              2022 Inundation est.: ${p.inundation_pct}% · Affected: ${p.estimated_affected_current.toLocaleString()}<br/>
              Poverty Vuln: ${(p.poverty_vulnerability_index * 100).toFixed(0)}% · Pop 2023: ${(p.population_2023 / 1e6).toFixed(2)}M
              ${p.calamity_hit_2022 ? "<br/><span style='color:#b42318'>● Declared Calamity-Hit (2022)</span>" : ""}
            </div>`,
            { sticky: true }
          );
          layer.on("click", () => onSelectDistrict?.(p.name));
        },
      }).addTo(group);
    }

    // 2. River Indus LineString
    if (hydrology?.river_indus) {
      L.geoJSON(hydrology.river_indus, {
        style: {
          color: "#0284c7",
          weight: 4,
          opacity: 0.85,
        },
      })
        .bindTooltip("River Indus (Sindh Corridor)")
        .addTo(group);
    }

    // 3. Barrages, Manchar Lake, Relief Hubs
    if (showHubs && hydrology?.key_features) {
      hydrology.key_features.forEach((kf) => {
        const color =
          kf.kind === "barrage" ? "#0369a1" : kf.kind === "waterbody" ? "#0891b2" : "#0b6b46";
        const marker = L.circleMarker([kf.lat, kf.lon], {
          radius: kf.kind === "barrage" ? 7 : 6,
          fillColor: color,
          color: "#ffffff",
          weight: 2,
          fillOpacity: 0.95,
        });
        marker.bindTooltip(
          `<div style="font-size:12px"><strong>${kf.name}</strong><br/>${kf.note}</div>`
        );
        marker.addTo(group);
      });
    }

    // 4. 24 Pilot Union Council Markers
    if (showUcs && pilotUcs.length > 0) {
      pilotUcs.forEach((u) => {
        const ucColor =
          u.alert_level?.includes("LEVEL-3") || u.alert_level === "EVACUATE"
            ? "#b42318"
            : u.alert_level?.includes("LEVEL-2") || u.alert_level === "WATCH"
              ? "#d97706"
              : "#0b6b46";
        const m = L.circleMarker([u.lat, u.lon], {
          radius: 6,
          fillColor: ucColor,
          color: "#ffffff",
          weight: 2,
          fillOpacity: 0.95,
        });
        m.bindTooltip(
          `<div style="font-size:11.5px"><strong>${u.uc_name}</strong><br/>${u.district} (${u.uc_id})${u.alert_level ? `<br/>Status: ${u.alert_level}` : ""}</div>`
        );
        m.on("click", () => {
          onSelectUc?.(u.uc_id);
          onSelectDistrict?.(u.district);
        });
        m.addTo(group);
      });
    }
  }, [geojson, hydrology, pilotUcs, layerMode, selectedDistrict, showDistrictPolygons, showUcs, showHubs, onSelectDistrict, onSelectUc]);

  return (
    <div style={{ position: "relative", borderRadius: "12px", overflow: "hidden", border: "1px solid #cbd5e1", background: "#e8f1f5" }}>
      <div ref={containerRef} style={{ width: "100%", height: `${height}px` }} />
      <div className="map-legend">
        {!showDistrictPolygons ? (
          <>
            <span><i style={{ background: "#0b6b46", borderRadius: "50%" }} /> Normal</span>
            <span><i style={{ background: "#d97706", borderRadius: "50%" }} /> Watch</span>
            <span><i style={{ background: "#b42318", borderRadius: "50%" }} /> Evacuate</span>
            <span><i style={{ background: "#0369a1", borderRadius: "50%" }} /> Barrage</span>
          </>
        ) : (
          <>
            {layerMode === "risk" && (
              <>
                <span><i style={{ background: "#b42318" }} /> Critical</span>
                <span><i style={{ background: "#d97706" }} /> High</span>
                <span><i style={{ background: "#2563eb" }} /> Moderate</span>
                <span><i style={{ background: "#0b6b46" }} /> Low</span>
              </>
            )}
            {layerMode === "inundation" && (
              <>
                <span><i style={{ background: "#1e3a8a" }} /> ≥40%</span>
                <span><i style={{ background: "#1d4ed8" }} /> 25–39%</span>
                <span><i style={{ background: "#60a5fa" }} /> 12–24%</span>
                <span><i style={{ background: "#dbeafe" }} /> &lt;12%</span>
              </>
            )}
            {layerMode === "vulnerability" && (
              <>
                <span><i style={{ background: "#7c2d12" }} /> Very High (≥78%)</span>
                <span><i style={{ background: "#c2410c" }} /> High (65–77%)</span>
                <span><i style={{ background: "#eab308" }} /> Moderate</span>
                <span><i style={{ background: "#15803d" }} /> Lower</span>
              </>
            )}
          </>
        )}
        <span><i style={{ background: "#0284c7", height: "3px", borderRadius: 0 }} /> Indus</span>
      </div>
    </div>
  );
};
