import type {
  CategoryStats,
  DashboardData,
  MonthlyTrendPoint,
  PollutantKey,
  PollutantVector,
  W1Station,
  W2Month,
  W3DailyRecord,
  W3StationComposition,
  W3WeekdayComposition,
  YearFilter,
} from "../types/ispu";

export interface GlobalFilters {
  year: YearFilter;
  month: number | "all";
  weekday: string | "all";
}

export const MONTH_OPTIONS: Array<{
  value: number;
  label: string;
  short: string;
}> = [
  { value: 1, label: "Januari", short: "Jan" },
  { value: 2, label: "Februari", short: "Feb" },
  { value: 3, label: "Maret", short: "Mar" },
  { value: 4, label: "April", short: "Apr" },
  { value: 5, label: "Mei", short: "Mei" },
  { value: 6, label: "Juni", short: "Jun" },
  { value: 7, label: "Juli", short: "Jul" },
  { value: 8, label: "Agustus", short: "Agu" },
  { value: 9, label: "September", short: "Sep" },
  { value: 10, label: "Oktober", short: "Okt" },
  { value: 11, label: "November", short: "Nov" },
  { value: 12, label: "Desember", short: "Des" },
];

export const WEEKDAY_ORDER = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

const POLLUTANT_ORDER: PollutantKey[] = [
  "PM10",
  "PM2.5",
  "SO2",
  "CO",
  "O3",
  "NO2",
];
const STATION_ORDER = ["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"];

export function hasActiveGlobalFilter(filters: GlobalFilters): boolean {
  return (
    filters.year !== "all" ||
    filters.month !== "all" ||
    filters.weekday !== "all"
  );
}

export function filterDailyRecords(
  records: W3DailyRecord[],
  filters: GlobalFilters,
): W3DailyRecord[] {
  return records.filter((rec) => {
    if (filters.year !== "all" && !rec.date.startsWith(filters.year))
      return false;
    if (filters.month !== "all") {
      const m = Number(rec.date.slice(5, 7));
      if (m !== filters.month) return false;
    }
    if (filters.weekday !== "all" && rec.hari !== filters.weekday) return false;
    return true;
  });
}

function computeCategoryStats(records: W3DailyRecord[]): CategoryStats {
  let baik = 0;
  let sedang = 0;
  let tidak_sehat = 0;
  let sangat_tidak_sehat = 0;

  for (const r of records) {
    if (r.cat === "BAIK") baik += 1;
    else if (r.cat === "SEDANG") sedang += 1;
    else if (r.cat === "TIDAK SEHAT") tidak_sehat += 1;
    else if (r.cat === "SANGAT TIDAK SEHAT") sangat_tidak_sehat += 1;
  }

  const total = baik + sedang + tidak_sehat + sangat_tidak_sehat;
  const pct = (n: number) =>
    total > 0 ? Number(((n / total) * 100).toFixed(2)) : 0;

  return {
    baik,
    sedang,
    tidak_sehat,
    sangat_tidak_sehat,
    total,
    pct_baik: pct(baik),
    pct_sedang: pct(sedang),
    pct_tidak_sehat_plus: pct(tidak_sehat + sangat_tidak_sehat),
  };
}

function computeMeansRaw(records: W3DailyRecord[]): PollutantVector {
  if (records.length === 0) {
    return { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 };
  }
  const sums = [0, 0, 0, 0, 0, 0];
  for (const r of records) {
    for (let i = 0; i < 6; i += 1) {
      sums[i] += r.v[i];
    }
  }
  return {
    PM10: Number((sums[0] / records.length).toFixed(2)),
    "PM2.5": Number((sums[1] / records.length).toFixed(2)),
    SO2: Number((sums[2] / records.length).toFixed(2)),
    CO: Number((sums[3] / records.length).toFixed(2)),
    O3: Number((sums[4] / records.length).toFixed(2)),
    NO2: Number((sums[5] / records.length).toFixed(2)),
  };
}

export function buildFilteredMonthlyTrend(
  data: DashboardData,
  filters: GlobalFilters,
  filteredDaily: W3DailyRecord[],
): MonthlyTrendPoint[] {
  // When only year is filtered (no month/weekday filter), use exact official monthly_trend
  if (filters.month === "all" && filters.weekday === "all") {
    return data.monthly_trend.filter(
      (pt) => filters.year === "all" || String(pt.year) === filters.year,
    );
  }

  const byPeriod = new Map<string, W3DailyRecord[]>();
  for (const rec of filteredDaily) {
    const periodKey = rec.date.slice(0, 7); // YYYY-MM
    const arr = byPeriod.get(periodKey);
    if (arr) arr.push(rec);
    else byPeriod.set(periodKey, [rec]);
  }

  const periods = Array.from(byPeriod.keys()).sort();
  return periods.map((ym) => {
    const recs = byPeriod.get(ym)!;
    const year = Number(ym.slice(0, 4));
    const month = Number(ym.slice(5, 7));
    const meta = MONTH_OPTIONS.find((m) => m.value === month)!;
    const meanIspu = Number(
      (recs.reduce((s, r) => s + r.max, 0) / recs.length).toFixed(2),
    );
    const meanPm25 = Number(
      (recs.reduce((s, r) => s + r.v[1], 0) / recs.length).toFixed(2),
    );
    const cat = computeCategoryStats(recs);
    return {
      periode: `${year}${String(month).padStart(2, "0")}`,
      year,
      month,
      label: `${meta.short} ${String(year).slice(2)}`,
      full_label: `${meta.label} ${year}`,
      mean_ispu: meanIspu,
      mean_pm25: meanPm25,
      pct_tidak_sehat_plus: cat.pct_tidak_sehat_plus,
      n_valid_ispu: recs.length,
    };
  });
}

export function buildFilteredStations(
  data: DashboardData,
  filters: GlobalFilters,
  filteredDaily: W3DailyRecord[],
  forceRecompute = false,
): W1Station[] {
  if (!forceRecompute && !hasActiveGlobalFilter(filters)) {
    return data.wawasan1.stations;
  }

  const rawByStation: Record<string, PollutantVector> = {};
  const catsByStation: Record<string, CategoryStats> = {};

  for (const kode of STATION_ORDER) {
    const recs = filteredDaily.filter((r) => r.kode === kode);
    rawByStation[kode] = computeMeansRaw(recs);
    catsByStation[kode] = computeCategoryStats(recs);
  }

  // Min-max normalize each pollutant across the 5 stations for heatmap intensity
  const normByStation: Record<string, PollutantVector> = {
    DKI1: { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 },
    DKI2: { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 },
    DKI3: { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 },
    DKI4: { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 },
    DKI5: { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 },
  };

  for (const p of POLLUTANT_ORDER) {
    const vals = STATION_ORDER.map((k) => rawByStation[k][p]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min;
    for (const k of STATION_ORDER) {
      normByStation[k][p] =
        span > 0 ? Number(((rawByStation[k][p] - min) / span).toFixed(4)) : 0;
    }
  }

  return data.wawasan1.stations.map((base) => ({
    ...base,
    means_raw: rawByStation[base.kode],
    means_norm: normByStation[base.kode],
    categories: catsByStation[base.kode],
  }));
}

export function buildFilteredMonths(
  data: DashboardData,
  filters: GlobalFilters,
  filteredDaily: W3DailyRecord[],
  forceRecompute = false,
): W2Month[] {
  if (!forceRecompute && !hasActiveGlobalFilter(filters)) {
    return data.wawasan2.months;
  }

  return data.wawasan2.months.map((base) => {
    const recs = filteredDaily.filter(
      (r) => Number(r.date.slice(5, 7)) === base.bulan,
    );
    if (recs.length === 0) {
      return {
        ...base,
        means_raw: { PM10: 0, "PM2.5": 0, SO2: 0, CO: 0, O3: 0, NO2: 0 },
        categories: computeCategoryStats([]),
      };
    }
    return {
      ...base,
      means_raw: computeMeansRaw(recs),
      categories: computeCategoryStats(recs),
    };
  });
}

export function buildFilteredWeekdays(
  data: DashboardData,
  filters: GlobalFilters,
  filteredDaily: W3DailyRecord[],
  forceRecompute = false,
): W3WeekdayComposition[] {
  if (!forceRecompute && !hasActiveGlobalFilter(filters)) {
    return data.wawasan3.by_weekday;
  }

  return data.wawasan3.by_weekday.map((base) => {
    const recs = filteredDaily.filter((r) => r.hari === base.hari);
    const total = recs.length;
    if (total === 0) {
      return {
        ...base,
        C2: 0,
        C1: 0,
        C3: 0,
        total: 0,
        pct_C2: 0,
        pct_C1: 0,
        pct_C3: 0,
        mean_pm25: 0,
        mean_ispu: 0,
        categories: computeCategoryStats([]),
      };
    }
    const C2 = recs.filter((r) => r.cluster === "C2").length;
    const C1 = recs.filter((r) => r.cluster === "C1").length;
    const C3 = recs.filter((r) => r.cluster === "C3").length;
    const meanPm25 = Number(
      (recs.reduce((s, r) => s + r.v[1], 0) / total).toFixed(2),
    );
    const meanIspu = Number(
      (recs.reduce((s, r) => s + r.max, 0) / total).toFixed(2),
    );
    return {
      ...base,
      C2,
      C1,
      C3,
      total,
      pct_C2: Number(((C2 / total) * 100).toFixed(1)),
      pct_C1: Number(((C1 / total) * 100).toFixed(1)),
      pct_C3: Number(((C3 / total) * 100).toFixed(1)),
      mean_pm25: meanPm25,
      mean_ispu: meanIspu,
      categories: computeCategoryStats(recs),
    };
  });
}

export function buildFilteredStationClusters(
  data: DashboardData,
  filters: GlobalFilters,
  filteredDaily: W3DailyRecord[],
  forceRecompute = false,
): W3StationComposition[] {
  if (!forceRecompute && !hasActiveGlobalFilter(filters)) {
    return data.wawasan3.by_station;
  }

  return data.wawasan3.by_station.map((base) => {
    const recs = filteredDaily.filter((r) => r.kode === base.kode);
    const total = recs.length;
    if (total === 0) {
      return {
        ...base,
        C1: 0,
        C2: 0,
        C3: 0,
        total: 0,
        pct_C1: 0,
        pct_C2: 0,
        pct_C3: 0,
      };
    }
    const C1 = recs.filter((r) => r.cluster === "C1").length;
    const C2 = recs.filter((r) => r.cluster === "C2").length;
    const C3 = recs.filter((r) => r.cluster === "C3").length;
    return {
      ...base,
      C1,
      C2,
      C3,
      total,
      pct_C1: Number(((C1 / total) * 100).toFixed(1)),
      pct_C2: Number(((C2 / total) * 100).toFixed(1)),
      pct_C3: Number(((C3 / total) * 100).toFixed(1)),
    };
  });
}

export interface FilteredKpiSummary {
  totalLabel: string;
  totalSub: string;
  dominantPollutant: string;
  dominantSub: string;
  criticalStation: string;
  criticalSub: string;
  peakLabel: string;
  peakSub: string;
}

export function buildFilteredKpis(
  data: DashboardData,
  filters: GlobalFilters,
  filteredDaily: W3DailyRecord[],
  filteredStations: W1Station[],
  filteredTrend: MonthlyTrendPoint[],
): FilteredKpiSummary {
  if (!hasActiveGlobalFilter(filters)) {
    return {
      totalLabel: "3.500",
      totalSub: "hari-stasiun (3.132 lengkap 6 polutan)",
      dominantPollutant: "PM2.5",
      dominantSub: "rata-rata 71,40 (kritis di 84,4% hari)",
      criticalStation: data.summary.critical_station,
      criticalSub: `${data.summary.critical_station_pct.toFixed(1).replace(".", ",")}% hari Tidak Sehat (114 hari)`,
      peakLabel: data.summary.dirty_season_label,
      peakSub: `puncak ${data.summary.peak_month}: ${data.summary.peak_month_pct.toFixed(1).replace(".", ",")}% hari Tidak Sehat`,
    };
  }

  const n = filteredDaily.length;
  if (n === 0) {
    return {
      totalLabel: "0",
      totalSub: "Tidak ada data untuk kombinasi filter ini",
      dominantPollutant: "—",
      dominantSub: "Silakan ubah atau reset filter",
      criticalStation: "—",
      criticalSub: "0 hari Tidak Sehat+",
      peakLabel: "—",
      peakSub: "0 bulan tersedia",
    };
  }

  // Dominant pollutant count
  const domCounts = new Map<PollutantKey, number>();
  let pm25Sum = 0;
  for (const r of filteredDaily) {
    pm25Sum += r.v[1];
    domCounts.set(r.dom, (domCounts.get(r.dom) ?? 0) + 1);
  }
  const topDom = Array.from(domCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const domPct = ((topDom[1] / n) * 100).toFixed(1).replace(".", ",");
  const pm25Mean = (pm25Sum / n).toFixed(2).replace(".", ",");

  // Critical station in filtered subset
  const sortedSt = [...filteredStations]
    .filter((s) => s.categories.total > 0)
    .sort(
      (a, b) =>
        b.categories.pct_tidak_sehat_plus - a.categories.pct_tidak_sehat_plus,
    );
  const topSt = sortedSt[0];
  const stBadCount = topSt
    ? topSt.categories.tidak_sehat + topSt.categories.sangat_tidak_sehat
    : 0;

  // Peak period in filtered trend
  const peakPt = [...filteredTrend].sort(
    (a, b) =>
      b.pct_tidak_sehat_plus - a.pct_tidak_sehat_plus ||
      b.mean_ispu - a.mean_ispu,
  )[0];

  return {
    totalLabel: n.toLocaleString("id-ID"),
    totalSub: `observasi harian utuh sesuai filter aktif`,
    dominantPollutant: topDom[0],
    dominantSub: `dominan di ${domPct}% hari · rata-rata PM2.5 ${pm25Mean}`,
    criticalStation: topSt ? topSt.nama : "—",
    criticalSub: topSt
      ? `${topSt.categories.pct_tidak_sehat_plus.toFixed(1).replace(".", ",")}% hari Tidak Sehat+ (${stBadCount} hari)`
      : "—",
    peakLabel: peakPt ? peakPt.label : "—",
    peakSub: peakPt
      ? `ISPU ${peakPt.mean_ispu.toFixed(2).replace(".", ",")} · ${peakPt.pct_tidak_sehat_plus.toFixed(1).replace(".", ",")}% Tidak Sehat+`
      : "—",
  };
}
