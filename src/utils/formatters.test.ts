import { describe, expect, it } from 'vitest';
import type { MonthlyTrendPoint } from '../types/ispu';
import { filterMonthlyTrend, formatIdNumber, formatPct, summarizeTrendPeriod } from './formatters';

const sampleTrend: MonthlyTrendPoint[] = [
  {
    periode: '202401',
    year: 2024,
    month: 1,
    label: 'Jan 24',
    full_label: 'Januari 2024',
    mean_ispu: 61.92,
    mean_pm25: 58.39,
    pct_tidak_sehat_plus: 2.58,
    n_valid_ispu: 155,
  },
  {
    periode: '202412',
    year: 2024,
    month: 12,
    label: 'Des 24',
    full_label: 'Desember 2024',
    mean_ispu: 56.48,
    mean_pm25: 42.34,
    pct_tidak_sehat_plus: 1.29,
    n_valid_ispu: 155,
  },
  {
    periode: '202506',
    year: 2025,
    month: 6,
    label: 'Jun 25',
    full_label: 'Juni 2025',
    mean_ispu: 95.46,
    mean_pm25: 94.95,
    pct_tidak_sehat_plus: 38.0,
    n_valid_ispu: 149,
  },
];

describe('formatters & monthly trend helpers', () => {
  it('formats numbers using Indonesian locale decimal comma', () => {
    expect(formatIdNumber(71.4, 2)).toBe('71,40');
    expect(formatIdNumber(3500, 0)).toBe('3.500');
    expect(formatPct(16.3, 1)).toBe('16,3%');
  });

  it('filters monthly trend correctly by Semua / 2024 / 2025', () => {
    expect(filterMonthlyTrend(sampleTrend, 'all')).toHaveLength(3);
    expect(filterMonthlyTrend(sampleTrend, '2024').map((m) => m.periode)).toEqual(['202401', '202412']);
    expect(filterMonthlyTrend(sampleTrend, '2025').map((m) => m.periode)).toEqual(['202506']);
  });

  it('summarizes filtered period safely including empty array edge case', () => {
    const sum2024 = summarizeTrendPeriod(filterMonthlyTrend(sampleTrend, '2024'));
    expect(sum2024.avgIspu).toBeCloseTo(59.2, 1);
    expect(sum2024.avgPm25).toBeCloseTo(50.37, 1);
    expect(sum2024.peakLabel).toBe('Januari 2024');

    const empty = summarizeTrendPeriod([]);
    expect(empty.avgIspu).toBe(0);
    expect(empty.peakLabel).toBe('-');
  });
});
