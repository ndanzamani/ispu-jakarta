import { describe, expect, it } from 'vitest';
import rawDashboardData from '../data/ispu_dashboard.json';
import type { DashboardData } from '../types/ispu';
import { filterDailyRecords } from './dashboardFilters';
import {
  buildW3XAxisTicks,
  computeW3ProfileSummary,
  computeW3XAxisMax,
  W3_POLLUTANT_ORDER,
} from './w3ProfileChart';

const dashboardData = rawDashboardData as DashboardData;

describe('w3ProfileChart helpers', () => {
  it('computes baseline 3.132 summary on raw ISPU scale with 0-100 axis', () => {
    const res = computeW3ProfileSummary(
      dashboardData,
      dashboardData.wawasan3.daily_records,
      false,
    );
    expect(res.totalDays).toBe(3132);
    expect(res.xAxisMax).toBe(100);
    expect(res.xAxisTicks).toEqual([0, 25, 50, 75, 100]);
    expect(res.pollutantRows.map((r) => r.pollutant)).toEqual(W3_POLLUTANT_ORDER);
    expect(res.clusters.C2.count).toBe(1224);
    expect(res.clusters.C1.count).toBe(1061);
    expect(res.clusters.C3.count).toBe(847);
    expect(res.pollutantRows[0].rawC2).toBeCloseTo(88.76, 1);
  });

  it('recomputes 1.452 daily records for Tahun = 2025 without changing global labels', () => {
    const recs2025 = filterDailyRecords(dashboardData.wawasan3.daily_records, {
      year: '2025',
      month: 'all',
      weekday: 'all',
    });
    const res = computeW3ProfileSummary(dashboardData, recs2025, true);
    expect(res.totalDays).toBe(1452);
    expect(res.clusters.C2.count + res.clusters.C1.count + res.clusters.C3.count).toBe(1452);
  });

  it('scales X-axis up cleanly in multiples of 25 when raw ISPU > 100', () => {
    expect(computeW3XAxisMax(88.8)).toBe(100);
    expect(computeW3XAxisMax(112)).toBe(125);
    expect(buildW3XAxisTicks(125)).toEqual([0, 25, 50, 75, 100, 125]);
  });
});
