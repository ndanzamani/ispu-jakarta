import type {
  DashboardData,
  PollutantKey,
  W3DailyRecord,
} from '../types/ispu';
import { getOfficialIspuStatus } from './w1ClusteredHeatmap';

export type W3ClusterKey = 'C2' | 'C1' | 'C3';

export interface W3CategoryMeta {
  key: W3ClusterKey;
  name: string;
  color: string;
  stripClass: string;
}

export const W3_CATEGORIES: readonly W3CategoryMeta[] = [
  {
    key: 'C2',
    name: 'Hari Polusi Tinggi (Partikulat & Ozon)',
    color: '#EF4444',
    stripClass: 'bg-red-500',
  },
  {
    key: 'C1',
    name: 'Hari Polusi Sedang (Gas Pembakaran)',
    color: '#F59E0B',
    stripClass: 'bg-amber-500',
  },
  {
    key: 'C3',
    name: 'Hari Udara Relatif Baik',
    color: '#10B981',
    stripClass: 'bg-emerald-500',
  },
];

export const W3_POLLUTANT_ORDER: readonly PollutantKey[] = [
  'PM2.5',
  'PM10',
  'SO2',
  'NO2',
  'O3',
  'CO',
];

// Matches record.v array indexing: [PM10, PM2.5, SO2, CO, O3, NO2]
const RECORD_INDEX_BY_POLLUTANT: Record<PollutantKey, number> = {
  PM10: 0,
  'PM2.5': 1,
  SO2: 2,
  CO: 3,
  O3: 4,
  NO2: 5,
};

export interface W3ClusterSummary {
  key: W3ClusterKey;
  name: string;
  color: string;
  count: number;
  pct: number;
  pctTidakSehatPlus: number;
  pctBaik: number;
}

export interface W3PollutantRowData {
  pollutant: PollutantKey;
  rawC2: number;
  rawC1: number;
  rawC3: number;
}

export interface W3ProfileSummary {
  totalDays: number;
  clusters: Record<W3ClusterKey, W3ClusterSummary>;
  orderedClusters: W3ClusterSummary[];
  pollutantRows: W3PollutantRowData[];
  xAxisMax: number;
  xAxisTicks: number[];
}

export function computeW3XAxisMax(maxObservedIspu: number): number {
  const safe = Math.max(0, maxObservedIspu);
  return Math.max(100, Math.ceil(safe / 25) * 25);
}

export function buildW3XAxisTicks(xAxisMax: number): number[] {
  const ticks: number[] = [];
  for (let v = 0; v <= xAxisMax; v += 25) {
    ticks.push(v);
  }
  return ticks;
}

export function computeW3ProfileSummary(
  data: DashboardData,
  filteredDaily: W3DailyRecord[],
  isRecomputed: boolean,
): W3ProfileSummary {
  const baseByKey = {
    C2: data.wawasan3.clusters.find((c) => c.cluster === 'C2')!,
    C1: data.wawasan3.clusters.find((c) => c.cluster === 'C1')!,
    C3: data.wawasan3.clusters.find((c) => c.cluster === 'C3')!,
  };

  let totalDays: number;
  let clusters: Record<W3ClusterKey, W3ClusterSummary>;
  let pollutantRows: W3PollutantRowData[];

  if (!isRecomputed) {
    totalDays = data.wawasan3.clusters.reduce((s, c) => s + c.count, 0);
    clusters = {
      C2: {
        key: 'C2',
        name: W3_CATEGORIES[0].name,
        color: W3_CATEGORIES[0].color,
        count: baseByKey.C2.count,
        pct: baseByKey.C2.pct_total,
        pctTidakSehatPlus: baseByKey.C2.categories.pct_tidak_sehat_plus,
        pctBaik: baseByKey.C2.categories.pct_baik,
      },
      C1: {
        key: 'C1',
        name: W3_CATEGORIES[1].name,
        color: W3_CATEGORIES[1].color,
        count: baseByKey.C1.count,
        pct: baseByKey.C1.pct_total,
        pctTidakSehatPlus: baseByKey.C1.categories.pct_tidak_sehat_plus,
        pctBaik: baseByKey.C1.categories.pct_baik,
      },
      C3: {
        key: 'C3',
        name: W3_CATEGORIES[2].name,
        color: W3_CATEGORIES[2].color,
        count: baseByKey.C3.count,
        pct: baseByKey.C3.pct_total,
        pctTidakSehatPlus: baseByKey.C3.categories.pct_tidak_sehat_plus,
        pctBaik: baseByKey.C3.categories.pct_baik,
      },
    };

    pollutantRows = W3_POLLUTANT_ORDER.map((pollutant) => ({
      pollutant,
      rawC2: baseByKey.C2.centroid_raw[pollutant],
      rawC1: baseByKey.C1.centroid_raw[pollutant],
      rawC3: baseByKey.C3.centroid_raw[pollutant],
    }));
  } else {
    totalDays = filteredDaily.length;
    const grouped: Record<W3ClusterKey, W3DailyRecord[]> = {
      C2: [],
      C1: [],
      C3: [],
    };
    for (const rec of filteredDaily) {
      grouped[rec.cluster].push(rec);
    }

    const buildClusterStats = (meta: W3CategoryMeta): W3ClusterSummary => {
      const list = grouped[meta.key];
      const count = list.length;
      const pct = totalDays > 0 ? Number(((count / totalDays) * 100).toFixed(1)) : 0;
      const baik = list.filter((r) => r.cat === 'BAIK').length;
      const bad = list.filter(
        (r) => r.cat === 'TIDAK SEHAT' || r.cat === 'SANGAT TIDAK SEHAT',
      ).length;
      return {
        key: meta.key,
        name: meta.name,
        color: meta.color,
        count,
        pct,
        pctTidakSehatPlus: count > 0 ? Number(((bad / count) * 100).toFixed(1)) : 0,
        pctBaik: count > 0 ? Number(((baik / count) * 100).toFixed(1)) : 0,
      };
    };

    clusters = {
      C2: buildClusterStats(W3_CATEGORIES[0]),
      C1: buildClusterStats(W3_CATEGORIES[1]),
      C3: buildClusterStats(W3_CATEGORIES[2]),
    };

    const meanRaw = (cluster: W3ClusterKey, p: PollutantKey): number => {
      const list = grouped[cluster];
      if (list.length === 0) return 0;
      const idx = RECORD_INDEX_BY_POLLUTANT[p];
      const sum = list.reduce((acc, r) => acc + r.v[idx], 0);
      return Number((sum / list.length).toFixed(2));
    };

    pollutantRows = W3_POLLUTANT_ORDER.map((pollutant) => ({
      pollutant,
      rawC2: meanRaw('C2', pollutant),
      rawC1: meanRaw('C1', pollutant),
      rawC3: meanRaw('C3', pollutant),
    }));
  }

  const maxObserved = pollutantRows.reduce(
    (mx, row) => Math.max(mx, row.rawC2, row.rawC1, row.rawC3),
    0,
  );
  const xAxisMax = computeW3XAxisMax(maxObserved);
  const xAxisTicks = buildW3XAxisTicks(xAxisMax);

  return {
    totalDays,
    clusters,
    orderedClusters: [clusters.C2, clusters.C1, clusters.C3],
    pollutantRows,
    xAxisMax,
    xAxisTicks,
  };
}

export { getOfficialIspuStatus };
