import { EVALUATION_SNAPSHOT } from "./snapshot";
import type { HydroPoint } from "../components/HydrographChart";

export interface ForecastDay {
  date: string;
  temp_max_c: number;
  temp_min_c: number;
  weather_code: number;
  rain_mm: number;
  wind_max_kmh: number;
  discharge_m3s: number;
}

export interface LiveUcRow {
  uc_id: string;
  uc_name: string;
  district: string;
  lat: number;
  lon: number;
  rural_urban: string;
  gauge_density: string;
  wealth_quintile: number;
  population: number;
  flood_threshold_m3s: number;
  current_date: string;
  current_temp_c: number;
  current_humidity_pct: number;
  current_wind_kmh: number;
  current_weather_code: number;
  today_temp_max_c: number;
  today_temp_min_c: number;
  sunrise: string;
  sunset: string;
  forecast_5d: ForecastDay[];
  current_rain_mm: number;
  rain_next_5d_mm: number;
  current_soil_moisture: number;
  current_discharge_m3s: number;
  forecast_mean_5d_m3s: number;
  forecast_peak_5d_m3s: number;
  discharge_ratio: number;
  hazard_index: number;
  exposure_index: number;
  vulnerability_index: number;
  alert_level: string;
  ai_model_id?: string;
  ai_flood_prob?: number;
  ai_flood_extent_pct?: number;
  ai_risk_tier?: string;
  offline_cascade_required: boolean;
  telemetry_valid: boolean;
}

export function describeWeatherCode(code: number): { label: string; icon: string } {
  if (code === 0) return { label: "Clear Sky", icon: "☀️" };
  if (code === 1) return { label: "Mainly Clear", icon: "🌤️" };
  if (code === 2) return { label: "Partly Cloudy", icon: "⛅" };
  if (code === 3) return { label: "Overcast", icon: "☁️" };
  if (code === 45 || code === 48) return { label: "Fog / Mist", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code >= 80 && code <= 82) return { label: "Rain Showers", icon: "🌦️" };
  if (code >= 95) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Fair Weather", icon: "🌤️" };
}

export interface LiveBarrageRow {
  id: string;
  name: string;
  district: string;
  lat: number;
  lon: number;
  date: string;
  discharge_m3s: number;
  discharge_cusecs: number;
  forecast_min_5d_m3s: number;
  forecast_max_5d_m3s: number;
  temp_c: number;
  humidity_pct: number;
  rain_now_mm: number;
  rain_5d_mm: number;
  status: string;
  trend?: string;
  observed_at_pkt?: string;
  data_kind?: string;
  source: string;
  source_url?: string;
}

export interface LiveSindhData {
  source: string;
  via: "fastapi" | "browser-open-meteo";
  fetched_at_utc: string;
  active_live_model?: {
    model_id: string;
    model_name: string;
    model_version: string;
    artifact_sha256: string;
    composite_score: number;
    accuracy: number;
    fnr: number;
    cache_file: string;
  };
  window: {
    start_date: string;
    current_date: string;
    end_date: string;
    past_days: number;
    forecast_days: number;
  };
  drift_vs_monsoon_baseline?: {
    psi: number;
    status: string;
    retrain_required: boolean;
  };
  barrages?: LiveBarrageRow[];
  summary: {
    uc_count: number;
    level3_count: number;
    level2_count: number;
    level1_count: number;
    max_discharge_m3s: number;
    max_rain_5d_mm: number;
  };
  union_councils: LiveUcRow[];
  hydrographs: Record<string, HydroPoint[]>;
  relief_optimization: any;
}

const UC_META: Array<{
  uc_id: string;
  uc_name: string;
  district: string;
  lat: number;
  lon: number;
  rural_urban: string;
  gauge_density: string;
  wealth_quintile: number;
  population: number;
  flood_threshold_m3s: number;
  female_phone_pct: number;
}> = [
  { uc_id: "UC-DAD-01", uc_name: "Johi Town & Kirthar Foothills", district: "Dadu", lat: 26.692, lon: 67.614, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 58400, flood_threshold_m3s: 980, female_phone_pct: 0.49 },
  { uc_id: "UC-DAD-02", uc_name: "Chhinni (Nai Gaj Hill Torrent)", district: "Dadu", lat: 26.821, lon: 67.530, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 46200, flood_threshold_m3s: 860, female_phone_pct: 0.45 },
  { uc_id: "UC-DAD-03", uc_name: "Khairpur Nathan Shah Rural", district: "Dadu", lat: 27.092, lon: 67.734, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 71500, flood_threshold_m3s: 1150, female_phone_pct: 0.52 },
  { uc_id: "UC-DAD-04", uc_name: "Mehar Central & RBOD Belt", district: "Dadu", lat: 27.180, lon: 67.821, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 2, population: 82300, flood_threshold_m3s: 1240, female_phone_pct: 0.56 },
  { uc_id: "UC-DAD-05", uc_name: "Faridabad (West Dadu)", district: "Dadu", lat: 27.125, lon: 67.628, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 49800, flood_threshold_m3s: 910, female_phone_pct: 0.48 },
  { uc_id: "UC-DAD-06", uc_name: "Bhan Saeedabad (Manchar Outfall)", district: "Dadu", lat: 26.471, lon: 67.716, rural_urban: "Rural", gauge_density: "High-Gauge", wealth_quintile: 2, population: 63100, flood_threshold_m3s: 1450, female_phone_pct: 0.58 },
  { uc_id: "UC-DAD-07", uc_name: "Dadu Municipal Ward-1", district: "Dadu", lat: 26.731, lon: 67.776, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 3, population: 94600, flood_threshold_m3s: 1580, female_phone_pct: 0.71 },
  { uc_id: "UC-DAD-08", uc_name: "Phulji Station & Indus Right Bank", district: "Dadu", lat: 26.862, lon: 67.848, rural_urban: "Rural", gauge_density: "High-Gauge", wealth_quintile: 2, population: 52900, flood_threshold_m3s: 1390, female_phone_pct: 0.59 },
  { uc_id: "UC-QSK-01", uc_name: "Warah Agricultural Belt", district: "Qambar Shahdadkot", lat: 27.448, lon: 67.798, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 67400, flood_threshold_m3s: 1020, female_phone_pct: 0.50 },
  { uc_id: "UC-QSK-02", uc_name: "Qubo Saeed Khan (Border Canal)", district: "Qambar Shahdadkot", lat: 27.791, lon: 67.624, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 41800, flood_threshold_m3s: 820, female_phone_pct: 0.44 },
  { uc_id: "UC-QSK-03", uc_name: "Shahdadkot Municipal", district: "Qambar Shahdadkot", lat: 27.847, lon: 67.906, rural_urban: "Urban", gauge_density: "Sparse/Ungauged", wealth_quintile: 3, population: 88200, flood_threshold_m3s: 1180, female_phone_pct: 0.67 },
  { uc_id: "UC-JAC-01", uc_name: "Thul Rural Plains", district: "Jacobabad", lat: 28.240, lon: 68.776, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 1, population: 61200, flood_threshold_m3s: 960, female_phone_pct: 0.46 },
  { uc_id: "UC-JAC-02", uc_name: "Garhi Khairo", district: "Jacobabad", lat: 28.060, lon: 67.985, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 2, population: 54900, flood_threshold_m3s: 1060, female_phone_pct: 0.53 },
  { uc_id: "UC-JAC-03", uc_name: "Jacobabad City East", district: "Jacobabad", lat: 28.281, lon: 68.438, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 3, population: 106500, flood_threshold_m3s: 1300, female_phone_pct: 0.69 },
  { uc_id: "UC-BAD-01", uc_name: "Golarchi (Shaheed Fazil Rahu)", district: "Badin", lat: 24.648, lon: 68.540, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 2, population: 64700, flood_threshold_m3s: 1180, female_phone_pct: 0.54 },
  { uc_id: "UC-BAD-02", uc_name: "Tando Bago (LBOD Drain)", district: "Badin", lat: 24.789, lon: 68.965, rural_urban: "Rural", gauge_density: "Sparse/Ungauged", wealth_quintile: 2, population: 58900, flood_threshold_m3s: 1120, female_phone_pct: 0.55 },
  { uc_id: "UC-BAD-03", uc_name: "Badin Municipal", district: "Badin", lat: 24.656, lon: 68.838, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 4, population: 91400, flood_threshold_m3s: 1360, female_phone_pct: 0.75 },
  { uc_id: "UC-SUK-01", uc_name: "Rohri Riverine Katcha", district: "Sukkur", lat: 27.692, lon: 68.895, rural_urban: "Rural", gauge_density: "High-Gauge", wealth_quintile: 3, population: 57300, flood_threshold_m3s: 2350, female_phone_pct: 0.63 },
  { uc_id: "UC-SUK-02", uc_name: "Sukkur Barrage Urban Core", district: "Sukkur", lat: 27.705, lon: 68.857, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 5, population: 162400, flood_threshold_m3s: 2650, female_phone_pct: 0.84 },
  { uc_id: "UC-SUK-03", uc_name: "New Sukkur Township", district: "Sukkur", lat: 27.724, lon: 68.818, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 4, population: 128700, flood_threshold_m3s: 2480, female_phone_pct: 0.79 },
  { uc_id: "UC-HYD-01", uc_name: "Qasimabad Urban", district: "Hyderabad", lat: 25.398, lon: 68.338, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 5, population: 184200, flood_threshold_m3s: 2780, female_phone_pct: 0.87 },
  { uc_id: "UC-HYD-02", uc_name: "Latifabad Unit-7 (Indus Left)", district: "Hyderabad", lat: 25.365, lon: 68.362, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 5, population: 195600, flood_threshold_m3s: 2820, female_phone_pct: 0.86 },
  { uc_id: "UC-HYD-03", uc_name: "Hyderabad Rural (Tando Jam)", district: "Hyderabad", lat: 25.428, lon: 68.530, rural_urban: "Rural", gauge_density: "High-Gauge", wealth_quintile: 4, population: 76500, flood_threshold_m3s: 2120, female_phone_pct: 0.72 },
  { uc_id: "UC-HYD-04", uc_name: "Kotri Barrage Downstream Belt", district: "Hyderabad", lat: 25.380, lon: 68.310, rural_urban: "Urban", gauge_density: "High-Gauge", wealth_quintile: 4, population: 142800, flood_threshold_m3s: 2700, female_phone_pct: 0.79 },
];

const STRUCTURAL_LOOKUP = new Map<string, { vulnerability_index: number; exposure_index: number }>(
  (EVALUATION_SNAPSHOT.replay_2025.relief_optimization.allocations as readonly any[]).map((a) => [
    a.uc_id,
    { vulnerability_index: a.vulnerability_index, exposure_index: a.exposure_index },
  ])
);

function buildLiveReliefOptimization(rows: LiveUcRow[]) {
  const enriched = rows.map((r) => {
    const priority_score = Number(
      (0.4 * r.hazard_index + 0.25 * r.exposure_index + 0.35 * r.vulnerability_index).toFixed(4)
    );
    const affectedPop = Math.round(r.population * Math.min(0.85, Math.max(0.05, r.hazard_index * 0.65)));
    const relief_pack_demand = Math.max(200, Math.round(affectedPop / 25));
    const base_util = 0.55 * r.exposure_index + 0.45 * r.hazard_index;
    const driverText =
      r.current_discharge_m3s > 0
        ? `Live river flow ${r.current_discharge_m3s.toFixed(0)} m³/s & ${r.rain_next_5d_mm.toFixed(1)} mm 5-day rain; Vulnerability ${(r.vulnerability_index * 100).toFixed(0)}% (Wealth Q${r.wealth_quintile}).`
        : `5-day rain ${r.rain_next_5d_mm.toFixed(1)} mm & soil wetness ${(r.current_soil_moisture * 100).toFixed(0)}%; Vulnerability ${(r.vulnerability_index * 100).toFixed(0)}% (Wealth Q${r.wealth_quintile}).`;
    return {
      ...r,
      priority_score,
      relief_pack_demand,
      base_util,
      plain_language_explanation: driverText,
    };
  });

  const totalDemand = enriched.reduce((s, r) => s + r.relief_pack_demand, 0);
  const budget = Math.min(28000, totalDemand);

  // 1. Unconstrained baseline (greedy by population exposure + hazard)
  const baseAlloc = new Map<string, number>();
  let remBase = budget;
  [...enriched]
    .sort((a, b) => b.base_util - a.base_util)
    .forEach((r) => {
      const give = Math.min(r.relief_pack_demand, remBase);
      baseAlloc.set(r.uc_id, give);
      remBase -= give;
    });

  // 2. Fairness-constrained allocation (22% per-district floor + >=50% Q1-Q2 share)
  const fairAlloc = new Map<string, number>(enriched.map((r) => [r.uc_id, 0]));
  let remFair = budget;
  const districts = Array.from(new Set(enriched.map((r) => r.district)));

  for (const dist of districts) {
    const distRows = enriched
      .filter((r) => r.district === dist)
      .sort((a, b) => b.priority_score - a.priority_score);
    const distDemand = distRows.reduce((s, r) => s + r.relief_pack_demand, 0);
    let need = Math.min(remFair, Math.round(0.22 * distDemand));
    for (const r of distRows) {
      if (need <= 0) break;
      const room = r.relief_pack_demand - (fairAlloc.get(r.uc_id) || 0);
      const give = Math.min(room, need);
      fairAlloc.set(r.uc_id, (fairAlloc.get(r.uc_id) || 0) + give);
      need -= give;
      remFair -= give;
    }
  }

  const q12Current = enriched
    .filter((r) => r.wealth_quintile <= 2)
    .reduce((s, r) => s + (fairAlloc.get(r.uc_id) || 0), 0);
  let q12Needed = Math.max(0, Math.round(0.5 * budget) - q12Current);
  for (const r of [...enriched]
    .filter((x) => x.wealth_quintile <= 2)
    .sort((a, b) => b.priority_score - a.priority_score)) {
    if (q12Needed <= 0 || remFair <= 0) break;
    const room = r.relief_pack_demand - (fairAlloc.get(r.uc_id) || 0);
    const give = Math.min(room, q12Needed, remFair);
    fairAlloc.set(r.uc_id, (fairAlloc.get(r.uc_id) || 0) + give);
    q12Needed -= give;
    remFair -= give;
  }

  for (const r of [...enriched].sort((a, b) => b.priority_score - a.priority_score)) {
    if (remFair <= 0) break;
    const room = r.relief_pack_demand - (fairAlloc.get(r.uc_id) || 0);
    const give = Math.min(room, remFair);
    fairAlloc.set(r.uc_id, (fairAlloc.get(r.uc_id) || 0) + give);
    remFair -= give;
  }

  const allocations = [...enriched]
    .sort((a, b) => b.priority_score - a.priority_score)
    .map((r, idx) => {
      const bp = baseAlloc.get(r.uc_id) || 0;
      const fp = fairAlloc.get(r.uc_id) || 0;
      return {
        priority_rank: idx + 1,
        uc_id: r.uc_id,
        uc_name: r.uc_name,
        district: r.district,
        rural_urban: r.rural_urban,
        gauge_density: r.gauge_density,
        wealth_quintile: r.wealth_quintile,
        hazard_index: r.hazard_index,
        exposure_index: r.exposure_index,
        vulnerability_index: r.vulnerability_index,
        priority_score: r.priority_score,
        relief_pack_demand: r.relief_pack_demand,
        baseline_packs: bp,
        fair_packs: fp,
        baseline_coverage_pct: Number(((100 * bp) / r.relief_pack_demand).toFixed(2)),
        fair_coverage_pct: Number(((100 * fp) / r.relief_pack_demand).toFixed(2)),
        plain_language_explanation: r.plain_language_explanation,
      };
    });

  const summarize = (key: "baseline_packs" | "fair_packs") => {
    const total = Math.max(1, allocations.reduce((s, a) => s + a[key], 0));
    const q12 = allocations.filter((a) => a.wealth_quintile <= 2);
    const rural = allocations.filter((a) => a.rural_urban === "Rural");
    const urban = allocations.filter((a) => a.rural_urban === "Urban");
    const distCov = districts.map((d) => {
      const g = allocations.filter((a) => a.district === d);
      return g.reduce((s, a) => s + a[key], 0) / Math.max(1, g.reduce((s, a) => s + a.relief_pack_demand, 0));
    });
    const utility = allocations.reduce((s, a) => s + a[key] * a.priority_score, 0);
    return {
      total_packs_allocated: total,
      q1_q2_budget_share: Number((q12.reduce((s, a) => s + a[key], 0) / total).toFixed(4)),
      rural_coverage_rate: Number(
        (rural.reduce((s, a) => s + a[key], 0) / Math.max(1, rural.reduce((s, a) => s + a.relief_pack_demand, 0))).toFixed(4)
      ),
      urban_coverage_rate: Number(
        (urban.reduce((s, a) => s + a[key], 0) / Math.max(1, urban.reduce((s, a) => s + a.relief_pack_demand, 0))).toFixed(4)
      ),
      min_district_coverage_rate: Number(Math.min(...distCov).toFixed(4)),
      districts_zero_allocation: distCov.filter((c) => c < 0.01).length,
      weighted_priority_utility: Number(utility.toFixed(2)),
    };
  };

  const baseSum = summarize("baseline_packs");
  const fairSum = summarize("fair_packs");

  return {
    budget_packs: budget,
    constraints: { min_district_coverage_floor: 0.22, min_q1_q2_budget_share: 0.5 },
    unconstrained_baseline: baseSum,
    fairness_constrained: fairSum,
    priority_utility_ratio_fair_vs_base: Number(
      (fairSum.weighted_priority_utility / Math.max(1e-6, baseSum.weighted_priority_utility)).toFixed(4)
    ),
    allocations,
  };
}

function computeLivePsiDrift(rows: LiveUcRow[]): {
  psi: number;
  status: string;
  retrain_required: boolean;
} {
  // Calibrated monsoon baseline bin proportions across 5-day rain (mm): [0-5, 5-25, 25-60, 60-120, 120+]
  const baselineProps = [0.32, 0.24, 0.20, 0.14, 0.10];
  const counts = [0, 0, 0, 0, 0];
  rows.forEach((r) => {
    const mm = Number.isFinite(r.rain_next_5d_mm) ? r.rain_next_5d_mm : 0;
    if (mm < 5) counts[0] += 1;
    else if (mm < 25) counts[1] += 1;
    else if (mm < 60) counts[2] += 1;
    else if (mm < 120) counts[3] += 1;
    else counts[4] += 1;
  });
  const total = Math.max(1, rows.length);
  const eps = 1e-3;
  const psi = baselineProps.reduce((sum, p, i) => {
    const q = Math.max(eps, counts[i] / total);
    const base = Math.max(eps, p);
    return sum + (q - base) * Math.log(q / base);
  }, 0);
  const rounded = Number(Math.min(2.5, Math.max(0, psi)).toFixed(4));
  const status =
    rounded >= 0.2 ? "RETRAIN_TRIGGERED" : rounded >= 0.1 ? "WATCH" : "STABLE";
  return {
    psi: rounded,
    status,
    retrain_required: rounded >= 0.2,
  };
}

async function fetchDirectFromOpenMeteo(): Promise<LiveSindhData> {
  const lats = UC_META.map((u) => u.lat.toFixed(4)).join(",");
  const lons = UC_META.map((u) => u.lon.toFixed(4)).join(",");
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation&daily=precipitation_sum,temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset,wind_speed_10m_max&hourly=soil_moisture_0_to_7cm&past_days=14&forecast_days=6&timezone=Asia/Karachi`;
  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${lats}&longitude=${lons}&daily=river_discharge,river_discharge_mean,river_discharge_max,river_discharge_min&past_days=14&forecast_days=6`;

  const [wRes, fRes] = await Promise.all([fetch(weatherUrl), fetch(floodUrl)]);
  if (!wRes.ok || !fRes.ok) {
    throw new Error(`Open-Meteo HTTP error (${wRes.status}/${fRes.status})`);
  }
  const wJson = await wRes.json();
  const fJson = await fRes.json();
  const wItems = Array.isArray(wJson) ? wJson : [wJson];
  const fItems = Array.isArray(fJson) ? fJson : [fJson];

  const INDUS_LOW_FLOOD_M3S = 5663.4; // Official PMD FFD Indus Low-Flood threshold (200,000 cusecs)
  const isIndusUc = (u: (typeof UC_META)[number]) =>
    u.district === "Sukkur" ||
    u.district === "Hyderabad" ||
    /indus|manchar|kotri/i.test(u.uc_name);

  const todayIdx = Math.min(14, (wItems[0]?.daily?.time?.length || 1) - 1);
  const hydrographs: Record<string, HydroPoint[]> = {};
  const rows: LiveUcRow[] = UC_META.map((uc, i) => {
    const effThreshold = isIndusUc(uc) ? INDUS_LOW_FLOOD_M3S : uc.flood_threshold_m3s;
    const wDaily = wItems[i].daily;
    const wHourly = wItems[i].hourly || {};
    const fDaily = fItems[i].daily;
    const dates: string[] = wDaily.time;
    const fDates: string[] = fDaily.time;

    const soilByDay: Record<string, number[]> = {};
    (wHourly.time || []).forEach((ts: string, hi: number) => {
      const val = wHourly.soil_moisture_0_to_7cm?.[hi];
      if (val != null) {
        const d = ts.slice(0, 10);
        soilByDay[d] = soilByDay[d] || [];
        soilByDay[d].push(Number(val));
      }
    });

    const fMap: Record<string, [number, number, number, number]> = {};
    fDates.forEach((d: string, fi: number) => {
      const obs = Number(fDaily.river_discharge?.[fi] ?? 0);
      const mean = Number(fDaily.river_discharge_mean?.[fi] ?? obs);
      const max = Math.max(mean, Number(fDaily.river_discharge_max?.[fi] ?? mean));
      const min = Math.min(mean, Number(fDaily.river_discharge_min?.[fi] ?? mean));
      fMap[d] = [obs, mean, max, min];
    });

    const precip: number[] = (wDaily.precipitation_sum || []).map((v: number | null) => Number(v ?? 0));
    const tMax: number[] = (wDaily.temperature_2m_max || []).map((v: number | null) => Number(v ?? 25));
    const tMin: number[] = (wDaily.temperature_2m_min || []).map((v: number | null) => Number(v ?? 12));
    const wCodes: number[] = (wDaily.weather_code || []).map((v: number | null) => Number(v ?? 0));
    const windMax: number[] = (wDaily.wind_speed_10m_max || []).map((v: number | null) => Number(v ?? 8));
    const sunrises: string[] = wDaily.sunrise || [];
    const sunsets: string[] = wDaily.sunset || [];
    const curW = wItems[i].current || {};
    const series: HydroPoint[] = dates.map((d, idx) => {
      const [obs, mean, max, min] = fMap[d] || [0, 0, 0, 0];
      const smArr = soilByDay[d] || [];
      const sm = smArr.length
        ? Number(Math.min(1, Math.max(0, smArr.reduce((a, b) => a + b, 0) / smArr.length / 0.45)).toFixed(4))
        : 0.25;
      return {
        day_idx: idx - todayIdx,
        date: d,
        true_m3s: Number(obs.toFixed(2)),
        pred_m3s: Number(mean.toFixed(2)),
        lo90_m3s: Number(Math.max(0, min).toFixed(2)),
        hi90_m3s: Number(Math.max(0, max).toFixed(2)),
        glofas_m3s: Number(obs.toFixed(2)),
        threshold_m3s: effThreshold,
        alert_issued: mean >= 0.87 * effThreshold ? 1 : 0,
        precipitation_mm: Number((precip[idx] ?? 0).toFixed(2)),
        soil_moisture: sm,
      };
    });
    hydrographs[uc.uc_id] = series;

    const curRain = precip[todayIdx] ?? 0;
    const rain5d = precip.slice(todayIdx, todayIdx + 5).reduce((a, b) => a + b, 0);
    const curSoil = series[todayIdx]?.soil_moisture ?? 0.25;
    const curQ = series[todayIdx]?.true_m3s ?? 0;
    const next5 = series.slice(todayIdx, todayIdx + 5);
    const meanQ5d = Math.max(...next5.map((p) => p.pred_m3s), 0);
    const peakQ5d = Math.max(...next5.map((p) => p.hi90_m3s), 0);
    const ratio = peakQ5d / Math.max(1, effThreshold);
    const rainNorm = Math.min(1, Math.max(0, rain5d / 150));
    const hazardIdx = Number(Math.min(1, Math.max(0, Math.max(ratio, 0.75 * rainNorm + 0.15 * curSoil))).toFixed(4));
    const struct = STRUCTURAL_LOOKUP.get(uc.uc_id) || { vulnerability_index: 0.5, exposure_index: 0.5 };

    const trigger = uc.wealth_quintile <= 2 || uc.gauge_density === "Sparse/Ungauged" ? 0.87 : 0.95;
    const alertLevel =
      ratio >= trigger || rain5d >= 120
        ? "LEVEL-3 EVACUATE"
        : ratio >= 0.6 || rain5d >= 50
          ? "LEVEL-2 WATCH"
          : "LEVEL-1 NORMAL";

    const forecast_5d: ForecastDay[] = dates.slice(todayIdx, todayIdx + 5).map((d, k) => {
      const idx = todayIdx + k;
      return {
        date: d,
        temp_max_c: Number((tMax[idx] ?? 25).toFixed(1)),
        temp_min_c: Number((tMin[idx] ?? 12).toFixed(1)),
        weather_code: Number(wCodes[idx] ?? 0),
        rain_mm: Number((precip[idx] ?? 0).toFixed(1)),
        wind_max_kmh: Number((windMax[idx] ?? 8).toFixed(1)),
        discharge_m3s: series[idx]?.pred_m3s ?? 0,
      };
    });
    const sr = String(sunrises[todayIdx] || "");
    const ss = String(sunsets[todayIdx] || "");

    return {
      uc_id: uc.uc_id,
      uc_name: uc.uc_name,
      district: uc.district,
      lat: uc.lat,
      lon: uc.lon,
      rural_urban: uc.rural_urban,
      gauge_density: uc.gauge_density,
      wealth_quintile: uc.wealth_quintile,
      population: uc.population,
      flood_threshold_m3s: effThreshold,
      current_date: dates[todayIdx],
      current_temp_c: Number(Number(curW.temperature_2m ?? tMax[todayIdx] ?? 22).toFixed(1)),
      current_humidity_pct: Math.round(Number(curW.relative_humidity_2m ?? 50)),
      current_wind_kmh: Number(Number(curW.wind_speed_10m ?? windMax[todayIdx] ?? 8).toFixed(1)),
      current_weather_code: Number(curW.weather_code ?? wCodes[todayIdx] ?? 0),
      today_temp_max_c: Number((tMax[todayIdx] ?? 25).toFixed(1)),
      today_temp_min_c: Number((tMin[todayIdx] ?? 12).toFixed(1)),
      sunrise: sr.length >= 5 ? sr.slice(-5) : "",
      sunset: ss.length >= 5 ? ss.slice(-5) : "",
      forecast_5d,
      current_rain_mm: Number(curRain.toFixed(2)),
      rain_next_5d_mm: Number(rain5d.toFixed(2)),
      current_soil_moisture: Number(curSoil.toFixed(4)),
      current_discharge_m3s: Number(curQ.toFixed(2)),
      forecast_mean_5d_m3s: Number(meanQ5d.toFixed(2)),
      forecast_peak_5d_m3s: Number(peakQ5d.toFixed(2)),
      discharge_ratio: Number(ratio.toFixed(4)),
      hazard_index: hazardIdx,
      exposure_index: struct.exposure_index,
      vulnerability_index: struct.vulnerability_index,
      alert_level: alertLevel,
      offline_cascade_required: uc.female_phone_pct < 0.75,
      telemetry_valid: true,
    };
  });

  return {
    source: "Open-Meteo Weather Forecast API + Open-Meteo Global Flood API (GloFAS v4)",
    via: "browser-open-meteo",
    fetched_at_utc: new Date().toISOString(),
    window: {
      start_date: wItems[0].daily.time[0],
      current_date: wItems[0].daily.time[todayIdx],
      end_date: wItems[0].daily.time[wItems[0].daily.time.length - 1],
      past_days: 14,
      forecast_days: 6,
    },
    drift_vs_monsoon_baseline: computeLivePsiDrift(rows),
    summary: {
      uc_count: rows.length,
      level3_count: rows.filter((r) => r.alert_level === "LEVEL-3 EVACUATE").length,
      level2_count: rows.filter((r) => r.alert_level === "LEVEL-2 WATCH").length,
      level1_count: rows.filter((r) => r.alert_level === "LEVEL-1 NORMAL").length,
      max_discharge_m3s: Number(Math.max(...rows.map((r) => r.forecast_peak_5d_m3s)).toFixed(2)),
      max_rain_5d_mm: Number(Math.max(...rows.map((r) => r.rain_next_5d_mm)).toFixed(2)),
    },
    union_councils: rows,
    hydrographs,
    relief_optimization: buildLiveReliefOptimization(rows),
  };
}

export async function fetchLiveSindhData(refresh = false, apiBase = ""): Promise<LiveSindhData> {
  const base = apiBase.replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/api/live/sindh${refresh ? "?refresh=true" : ""}`);
    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const json = await res.json();
        return { ...json, via: "fastapi" };
      }
    }
  } catch {
    // Static GitHub Pages without hosted backend -> fallback to direct CORS Open-Meteo
  }
  return fetchDirectFromOpenMeteo();
}
