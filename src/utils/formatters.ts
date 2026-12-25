import type { MonthlyTrendPoint, YearFilter } from '../types/ispu';

export function formatIdNumber(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '-';
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatPct(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '-';
  return `${formatIdNumber(val, decimals)}%`;
}

export function filterMonthlyTrend(
  items: MonthlyTrendPoint[],
  year: YearFilter,
): MonthlyTrendPoint[] {
  if (year === 'all') return items;
  const targetYear = Number(year);
  return items.filter((item) => item.year === targetYear);
}

export function summarizeTrendPeriod(items: MonthlyTrendPoint[]): {
  avgIspu: number;
  avgPm25: number;
  peakLabel: string;
  peakIspu: number;
} {
  if (items.length === 0) {
    return { avgIspu: 0, avgPm25: 0, peakLabel: '-', peakIspu: 0 };
  }
  const sumIspu = items.reduce((acc, item) => acc + item.mean_ispu, 0);
  const sumPm25 = items.reduce((acc, item) => acc + item.mean_pm25, 0);
  const peak = items.reduce((best, cur) => (cur.mean_ispu > best.mean_ispu ? cur : best), items[0]);
  return {
    avgIspu: Number((sumIspu / items.length).toFixed(2)),
    avgPm25: Number((sumPm25 / items.length).toFixed(2)),
    peakLabel: peak.full_label,
    peakIspu: peak.mean_ispu,
  };
}
