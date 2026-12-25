import type { PollutantKey, W2Month } from '../types/ispu';

export interface SeasonPhaseMeta {
  label: string;
  color: string;
  bandLight: string;
  bandDark: string;
}

export const SEASON_PHASE_META: Record<'C1' | 'C2' | 'C3', SeasonPhaseMeta> = {
  C1: {
    label: 'Musim Udara Kotor (Kemarau)',
    color: '#EF4444',
    bandLight: 'rgba(239, 68, 68, 0.07)',
    bandDark: 'rgba(239, 68, 68, 0.14)',
  },
  C2: {
    label: 'Musim Peralihan',
    color: '#F59E0B',
    bandLight: 'rgba(245, 158, 11, 0.08)',
    bandDark: 'rgba(245, 158, 11, 0.14)',
  },
  C3: {
    label: 'Musim Udara Relatif Bersih (Hujan)',
    color: '#10B981',
    bandLight: 'rgba(16, 185, 129, 0.07)',
    bandDark: 'rgba(16, 185, 129, 0.13)',
  },
};

export const W2_POLLUTANT_OPTIONS: ReadonlyArray<{
  value: PollutantKey;
  label: string;
}> = [
  { value: 'PM2.5', label: 'PM2.5 (Penentu 98,2% hari Tidak Sehat+)' },
  { value: 'PM10', label: 'PM10' },
  { value: 'SO2', label: 'SO2' },
  { value: 'NO2', label: 'NO2' },
  { value: 'O3', label: 'O3' },
  { value: 'CO', label: 'CO' },
];

export const W2_TOOLTIP_POLLUTANTS: readonly PollutantKey[] = [
  'PM2.5',
  'PM10',
  'SO2',
  'NO2',
  'O3',
  'CO',
];

export interface PhaseShadeBlock {
  startIndex: number;
  count: number;
  cluster: 'C1' | 'C2' | 'C3';
}

// Contiguous monthly phase blocks preserving Jan-Dec calendar layout:
// Jan-Mar (C3), Apr (C2), Mei-Okt (C1), Nov (C2), Des (C3)
export const PHASE_SHADE_BLOCKS: readonly PhaseShadeBlock[] = [
  { startIndex: 0, count: 3, cluster: 'C3' },
  { startIndex: 3, count: 1, cluster: 'C2' },
  { startIndex: 4, count: 6, cluster: 'C1' },
  { startIndex: 10, count: 1, cluster: 'C2' },
  { startIndex: 11, count: 1, cluster: 'C3' },
];

export function computeLeftAxisMax(
  pollutant: PollutantKey,
  maxObserved: number,
): number {
  const safeMax = Math.max(0, maxObserved);
  if (pollutant === 'PM2.5') {
    return Math.max(100, Math.ceil(safeMax / 25) * 25);
  }
  if (safeMax <= 25) return 40;
  if (safeMax <= 48) return 60;
  if (safeMax <= 75) return 80;
  return Math.max(100, Math.ceil(safeMax / 25) * 25);
}

export function computeRightAxisMax(maxPctObserved: number): number {
  const safeMax = Math.max(0, maxPctObserved);
  return Math.max(40, Math.ceil(safeMax / 10) * 10);
}

export interface GridLineTick {
  ratio: number; // 0 (bottom) to 1 (top)
  leftLabel: string;
  rightLabel: string;
}

export function buildDualAxisGridTicks(
  leftMax: number,
  rightMax: number,
): GridLineTick[] {
  const steps = Math.max(4, Math.round(rightMax / 10));
  const ticks: GridLineTick[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const ratio = i / steps;
    const leftVal = Math.round(leftMax * ratio);
    const rightVal = Math.round(rightMax * ratio);
    ticks.push({
      ratio,
      leftLabel: String(leftVal),
      rightLabel: `${rightVal}%`,
    });
  }
  return ticks;
}

/**
 * Build contiguous SVG path segments for `% Hari Tidak Sehat+`,
 * breaking cleanly across empty months (e.g. December 2025) instead of dropping to 0%.
 */
export function buildConnectedLineSegments(
  points: Array<{ x: number; y: number; hasData: boolean }>,
): string[] {
  const segments: string[] = [];
  let current: Array<{ x: number; y: number }> = [];

  for (const pt of points) {
    if (pt.hasData) {
      current.push({ x: pt.x, y: pt.y });
    } else if (current.length > 0) {
      segments.push(
        current
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
          .join(' '),
      );
      current = [];
    }
  }

  if (current.length > 0) {
    segments.push(
      current
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
        .join(' '),
    );
  }

  return segments;
}

export function orderMonthsJanToDec(months: W2Month[]): W2Month[] {
  return [...months].sort((a, b) => a.bulan - b.bulan);
}
