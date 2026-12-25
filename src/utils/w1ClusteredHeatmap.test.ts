import { describe, expect, it } from 'vitest';
import rawDashboardData from '../data/ispu_dashboard.json';
import type { DashboardData } from '../types/ispu';
import {
  buildFilteredStations,
  filterDailyRecords,
  type GlobalFilters,
} from './dashboardFilters';
import {
  computeColumnRankLevel,
  computeDynamicW1Analysis,
  getOfficialIspuStatus,
} from './w1ClusteredHeatmap';

const dashboardData = rawDashboardData as DashboardData;

describe('w1ClusteredHeatmap', () => {
  it('reproduces baseline 2024-2025 clusters with unique 1-pollutant names and column rank ties', () => {
    const res = computeDynamicW1Analysis(dashboardData.wawasan1.stations);
    expect(res.hasAnyData).toBe(true);
    expect(res.hasShifted).toBe(false);
    expect(res.shiftSummary).toBeNull();
    expect(res.groups).toHaveLength(3);

    expect(res.groups[0].name).toBe('PM2.5 Tinggi');
    expect(res.groups[0].memberCodes).toEqual(['DKI5']);

    expect(res.groups[1].name).toBe('CO Tinggi');
    expect(res.groups[1].memberCodes).toEqual(['DKI4', 'DKI1']);

    expect(res.groups[2].name).toBe('SO2 Tinggi');
    expect(res.groups[2].memberCodes).toEqual(['DKI2', 'DKI3']);

    // Unique names across all 3 clusters
    expect(new Set(res.groups.map((g) => g.name)).size).toBe(3);

    // Column rank checks: DKI5 highest (rank 1, level 4); DKI1 & DKI2 tied at 72.4 (rank 2, level 3)
    expect(res.columnRanks.DKI5['PM2.5']).toEqual({
      rank: 1,
      rankLevel: 4,
      activeCount: 5,
    });
    expect(res.columnRanks.DKI1['PM2.5']).toEqual({
      rank: 2,
      rankLevel: 3,
      activeCount: 5,
    });
    expect(res.columnRanks.DKI2['PM2.5']).toEqual({
      rank: 2,
      rankLevel: 3,
      activeCount: 5,
    });
    expect(res.columnRanks.DKI4['PM2.5']).toEqual({
      rank: 5,
      rankLevel: 0,
      activeCount: 5,
    });

    expect(res.dkiBenchmark.categories.total).toBe(3480);
  });

  it('assigns rankLevel 2 when all values in a column are equal', () => {
    expect(computeColumnRankLevel(50.0, [50.01, 50.02, 50.0, 50.04, 50.0])).toEqual({
      rank: 1,
      rankLevel: 2,
      activeCount: 5,
    });
  });

  it('preserves cluster membership on Tahun = 2024 without shift notice', () => {
    const filters: GlobalFilters = { year: '2024', month: 'all', weekday: 'all' };
    const filteredDaily = filterDailyRecords(
      dashboardData.wawasan3.daily_records,
      filters,
    );
    const stations2024 = buildFilteredStations(
      dashboardData,
      filters,
      filteredDaily,
      true,
    );
    const res = computeDynamicW1Analysis(stations2024);
    expect(res.hasAnyData).toBe(true);
    expect(res.hasShifted).toBe(false);
    expect(res.groups.map((g) => g.name)).toEqual([
      'PM2.5 Tinggi',
      'SO2 Tinggi',
      'CO Tinggi',
    ]);
  });

  it('detects dynamic cluster shift on Tahun = 2025 with unique 1-pollutant names', () => {
    const filters: GlobalFilters = { year: '2025', month: 'all', weekday: 'all' };
    const filteredDaily = filterDailyRecords(
      dashboardData.wawasan3.daily_records,
      filters,
    );
    const stations2025 = buildFilteredStations(
      dashboardData,
      filters,
      filteredDaily,
      true,
    );
    const res = computeDynamicW1Analysis(stations2025);
    expect(res.hasAnyData).toBe(true);
    expect(res.hasShifted).toBe(true);
    expect(res.shiftSummary).toContain('bergeser');
    expect(res.groups).toHaveLength(3);
    expect(new Set(res.groups.map((g) => g.name)).size).toBe(3);
    expect(res.groups.map((g) => g.memberCodes)).toEqual([
      ['DKI5'],
      ['DKI4', 'DKI2'],
      ['DKI1', 'DKI3'],
    ]);
  });

  it('returns empty analysis cleanly for December 2025 without crashing', () => {
    const filters: GlobalFilters = { year: '2025', month: 12, weekday: 'all' };
    const filteredDaily = filterDailyRecords(
      dashboardData.wawasan3.daily_records,
      filters,
    );
    const stations = buildFilteredStations(
      dashboardData,
      filters,
      filteredDaily,
      true,
    );
    const res = computeDynamicW1Analysis(stations);
    expect(res.hasAnyData).toBe(false);
    expect(res.groups).toHaveLength(0);
    expect(res.hasShifted).toBe(false);
  });

  it('maps ISPU official thresholds accurately', () => {
    expect(getOfficialIspuStatus(50)).toBe('Baik');
    expect(getOfficialIspuStatus(51)).toBe('Sedang');
    expect(getOfficialIspuStatus(100)).toBe('Sedang');
    expect(getOfficialIspuStatus(101)).toBe('Tidak Sehat');
  });
});
