import type { CategoryStats, PollutantKey, PollutantVector, W1Station } from '../types/ispu';

export const HEATMAP_POLLUTANT_ORDER: PollutantKey[] = [
  'PM2.5',
  'PM10',
  'SO2',
  'NO2',
  'O3',
  'CO',
];

const KMEANS_FEATURE_ORDER: PollutantKey[] = [
  'PM10',
  'PM2.5',
  'SO2',
  'CO',
  'O3',
  'NO2',
];

// Canonical baseline 2024-2025 grouping signature: {DKI1,DKI4} | {DKI2,DKI3} | {DKI5}
const BASELINE_PARTITION_SIGNATURE = 'DKI1,DKI4|DKI2,DKI3|DKI5';

export interface ColumnRankCell {
  rank: number;
  rankLevel: 0 | 1 | 2 | 3 | 4;
  activeCount: number;
}

export interface W1DynamicClusterGroup {
  id: string;
  name: string;
  unifyingPollutant: PollutantKey;
  riskScore: number;
  members: W1Station[];
  memberCodes: string[];
  avgPctTidakSehatPlus: number;
  avgPm25: number;
  sse: number;
}

export interface W1ClusteredAnalysis {
  groups: W1DynamicClusterGroup[];
  columnRanks: Record<string, Record<PollutantKey, ColumnRankCell>>;
  dkiBenchmark: {
    meansRaw: PollutantVector;
    categories: CategoryStats;
  };
  hasShifted: boolean;
  shiftSummary: string | null;
  hasAnyData: boolean;
  activeStationCount: number;
}

interface CohesionCandidate {
  pollutant: PollutantKey;
  score: number;
  spread: number;
  avgRaw: number;
}

function enumerateSeedCombinations(n: number, k: number): number[][] {
  if (k <= 1) return Array.from({ length: n }, (_, i) => [i]);
  if (k === 2) {
    const pairs: number[][] = [];
    for (let a = 0; a < n; a += 1) {
      for (let b = a + 1; b < n; b += 1) pairs.push([a, b]);
    }
    return pairs;
  }
  const triples: number[][] = [];
  for (let a = 0; a < n; a += 1) {
    for (let b = a + 1; b < n; b += 1) {
      for (let c = b + 1; c < n; c += 1) triples.push([a, b, c]);
    }
  }
  return triples;
}

function vectorDistanceSq(a: PollutantVector, b: PollutantVector): number {
  let sum = 0;
  for (const p of KMEANS_FEATURE_ORDER) {
    const d = a[p] - b[p];
    sum += d * d;
  }
  return sum;
}

function meanPollutantVectors(items: PollutantVector[]): PollutantVector {
  const out: PollutantVector = {
    PM10: 0,
    'PM2.5': 0,
    SO2: 0,
    CO: 0,
    O3: 0,
    NO2: 0,
  };
  if (items.length === 0) return out;
  for (const p of KMEANS_FEATURE_ORDER) {
    out[p] = items.reduce((s, v) => s + v[p], 0) / items.length;
  }
  return out;
}

function minMaxNormalizeActiveStations(activeStations: W1Station[]): PollutantVector[] {
  const normalized = activeStations.map((st) => ({ ...st.means_raw }));
  for (const p of KMEANS_FEATURE_ORDER) {
    const vals = activeStations.map((st) => st.means_raw[p]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min;
    for (let i = 0; i < activeStations.length; i += 1) {
      normalized[i][p] = span > 0 ? (vals[i] - min) / span : 0;
    }
  }
  return normalized;
}

function rankGroupCohesionPollutants(
  members: Array<{ station: W1Station; norm: PollutantVector }>,
): CohesionCandidate[] {
  return HEATMAP_POLLUTANT_ORDER.map((pollutant) => {
    const norms = members.map((m) => m.norm[pollutant]);
    const avgNorm = norms.reduce((a, b) => a + b, 0) / norms.length;
    const spread = Math.max(...norms) - Math.min(...norms);
    const score = avgNorm - 0.5 * spread;
    const avgRaw =
      members.reduce((a, m) => a + m.station.means_raw[pollutant], 0) / members.length;
    return { pollutant, score, spread, avgRaw };
  }).sort(
    (a, b) =>
      b.score - a.score ||
      a.spread - b.spread ||
      b.avgRaw - a.avgRaw,
  );
}

/**
 * Compute 5-level purple rank coloring per column from 1-decimal rounded values.
 */
export function computeColumnRankLevel(
  stationValue: number,
  allActiveColumnValues: number[],
): ColumnRankCell {
  const activeCount = allActiveColumnValues.length;
  if (activeCount === 0) {
    return { rank: 1, rankLevel: 2, activeCount: 0 };
  }
  const round1 = (v: number) => Number(v.toFixed(1));
  const roundedSelf = round1(stationValue);
  const roundedAll = allActiveColumnValues.map(round1);
  const allEqual = roundedAll.every((v) => v === roundedSelf);
  if (allEqual) {
    return { rank: 1, rankLevel: 2, activeCount };
  }
  const higherCount = roundedAll.filter((v) => v > roundedSelf).length;
  const rankLevel = Math.max(0, 4 - higherCount) as 0 | 1 | 2 | 3 | 4;
  return {
    rank: higherCount + 1,
    rankLevel,
    activeCount,
  };
}

/**
 * Min-max normalize active stations per pollutant column, run deterministic
 * K-Means (k=3) testing all C(n, 3) initial centroid combinations for minimum SSE,
 * and assign unique 1-pollutant cohesion names ordered by cluster risk.
 */
export function computeDynamicW1Analysis(stations: W1Station[]): W1ClusteredAnalysis {
  const activeStations = stations.filter((s) => s.categories.total > 0);
  const totalObs = activeStations.reduce((s, st) => s + st.categories.total, 0);

  const dkiMeans: PollutantVector = {
    PM10: 0,
    'PM2.5': 0,
    SO2: 0,
    CO: 0,
    O3: 0,
    NO2: 0,
  };

  if (totalObs > 0) {
    for (const p of KMEANS_FEATURE_ORDER) {
      const weightedSum = activeStations.reduce(
        (acc, st) => acc + st.means_raw[p] * st.categories.total,
        0,
      );
      dkiMeans[p] = Number((weightedSum / totalObs).toFixed(2));
    }
  }

  let baik = 0;
  let sedang = 0;
  let tidak_sehat = 0;
  let sangat_tidak_sehat = 0;
  for (const st of activeStations) {
    baik += st.categories.baik;
    sedang += st.categories.sedang;
    tidak_sehat += st.categories.tidak_sehat;
    sangat_tidak_sehat += st.categories.sangat_tidak_sehat;
  }
  const catTotal = baik + sedang + tidak_sehat + sangat_tidak_sehat;
  const pct = (n: number) =>
    catTotal > 0 ? Number(((n / catTotal) * 100).toFixed(2)) : 0;

  const dkiCategories: CategoryStats = {
    baik,
    sedang,
    tidak_sehat,
    sangat_tidak_sehat,
    total: catTotal,
    pct_baik: pct(baik),
    pct_sedang: pct(sedang),
    pct_tidak_sehat_plus: pct(tidak_sehat + sangat_tidak_sehat),
  };

  if (activeStations.length === 0) {
    return {
      groups: [],
      columnRanks: {},
      dkiBenchmark: { meansRaw: dkiMeans, categories: dkiCategories },
      hasShifted: false,
      shiftSummary: null,
      hasAnyData: false,
      activeStationCount: 0,
    };
  }

  const normalized = minMaxNormalizeActiveStations(activeStations);
  const n = activeStations.length;
  const targetK = Math.min(3, n);

  let bestAssignment: number[] = Array.from({ length: n }, (_, i) => i % targetK);
  let bestSse = Number.POSITIVE_INFINITY;

  for (const seedIndices of enumerateSeedCombinations(n, targetK)) {
    let centroids = seedIndices.map((idx) => ({ ...normalized[idx] }));
    let labels = new Array<number>(n).fill(0);

    for (let iter = 0; iter < 50; iter += 1) {
      const nextLabels = normalized.map((vec) => {
        let minIdx = 0;
        let minDist = Number.POSITIVE_INFINITY;
        for (let k = 0; k < targetK; k += 1) {
          const d = vectorDistanceSq(vec, centroids[k]);
          if (d < minDist) {
            minDist = d;
            minIdx = k;
          }
        }
        return minIdx;
      });

      const changed = nextLabels.some((lbl, idx) => lbl !== labels[idx]);
      labels = nextLabels;

      for (let k = 0; k < targetK; k += 1) {
        const members = normalized.filter((_, idx) => labels[idx] === k);
        if (members.length > 0) {
          centroids[k] = meanPollutantVectors(members);
        }
      }
      if (!changed) break;
    }

    if (new Set(labels).size < targetK) continue;

    const sse = normalized.reduce(
      (acc, vec, idx) => acc + vectorDistanceSq(vec, centroids[labels[idx]]),
      0,
    );
    if (sse < bestSse - 1e-12) {
      bestSse = sse;
      bestAssignment = labels;
    }
  }

  const preGroups = Array.from({ length: targetK }, (_, k) => {
    const memberPairs = activeStations
      .map((station, idx) => ({ station, norm: normalized[idx], label: bestAssignment[idx] }))
      .filter((entry) => entry.label === k)
      .sort(
        (a, b) =>
          b.station.categories.pct_tidak_sehat_plus -
            a.station.categories.pct_tidak_sehat_plus ||
          b.station.means_raw['PM2.5'] - a.station.means_raw['PM2.5'],
      );

    const avgPctTidakSehatPlus =
      memberPairs.reduce((s, m) => s + m.station.categories.pct_tidak_sehat_plus, 0) /
      memberPairs.length;
    const avgPm25 =
      memberPairs.reduce((s, m) => s + m.station.means_raw['PM2.5'], 0) /
      memberPairs.length;
    const riskScore = avgPctTidakSehatPlus * 10 + avgPm25;

    return {
      members: memberPairs.map((m) => m.station),
      memberCodes: memberPairs.map((m) => m.station.kode),
      cohesionRanking: rankGroupCohesionPollutants(memberPairs),
      avgPctTidakSehatPlus: Number(avgPctTidakSehatPlus.toFixed(2)),
      avgPm25: Number(avgPm25.toFixed(2)),
      riskScore,
    };
  }).sort((a, b) => b.riskScore - a.riskScore);

  const usedPollutants = new Set<PollutantKey>();
  const groups: W1DynamicClusterGroup[] = preGroups.map((g) => {
    const pick =
      g.cohesionRanking.find((cand) => !usedPollutants.has(cand.pollutant)) ??
      g.cohesionRanking[0];
    usedPollutants.add(pick.pollutant);

    return {
      id: g.memberCodes.join('-'),
      name: `${pick.pollutant} Tinggi`,
      unifyingPollutant: pick.pollutant,
      riskScore: g.riskScore,
      members: g.members,
      memberCodes: g.memberCodes,
      avgPctTidakSehatPlus: g.avgPctTidakSehatPlus,
      avgPm25: g.avgPm25,
      sse: Number(bestSse.toFixed(3)),
    };
  });

  // Compute rank and 5-tier rankLevel per pollutant column across active stations
  const columnRanks: Record<string, Record<PollutantKey, ColumnRankCell>> = {};
  for (const st of activeStations) {
    columnRanks[st.kode] = {} as Record<PollutantKey, ColumnRankCell>;
  }
  for (const p of HEATMAP_POLLUTANT_ORDER) {
    const allVals = activeStations.map((s) => s.means_raw[p]);
    for (const st of activeStations) {
      columnRanks[st.kode][p] = computeColumnRankLevel(st.means_raw[p], allVals);
    }
  }

  const currentSignature = groups
    .map((g) => [...g.memberCodes].sort().join(','))
    .sort()
    .join('|');

  const hasShifted =
    activeStations.length === 5 &&
    currentSignature !== BASELINE_PARTITION_SIGNATURE;

  const shiftSummary = hasShifted
    ? `Komposisi kelompok bergeser dari pola gabungan 2024–2025: ${groups
        .map((g) => `${g.name} (${g.memberCodes.join(', ')})`)
        .join(' · ')}.`
    : null;

  return {
    groups,
    columnRanks,
    dkiBenchmark: { meansRaw: dkiMeans, categories: dkiCategories },
    hasShifted,
    shiftSummary,
    hasAnyData: true,
    activeStationCount: activeStations.length,
  };
}

/**
 * Official KLHK ISPU category classification for a single pollutant index.
 */
export function getOfficialIspuStatus(value: number): 'Baik' | 'Sedang' | 'Tidak Sehat' {
  if (value <= 50) return 'Baik';
  if (value <= 100) return 'Sedang';
  return 'Tidak Sehat';
}
