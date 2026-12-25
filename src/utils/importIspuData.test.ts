import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import rawDashboardData from '../data/ispu_dashboard.json';
import type { DashboardData } from '../types/ispu';
import {
  computeDateRangeLabel,
  extractAvailableYears,
  mergeDailyRecords,
  parseImportedIspuFile,
} from './importIspuData';

const dashboardData = rawDashboardData as DashboardData;
const clusters = dashboardData.wawasan3.clusters;

describe('importIspuData', () => {
  it('parses semicolon-delimited CSV with Indonesian split date columns beyond 2025', () => {
    const csv = [
      'periode_data;bulan;tanggal;stasiun;pm_sepuluh;pm_duakomalima;sulfur_dioksida;karbon_monoksida;ozon;nitrogen_dioksida;kategori',
      '202607;7;15;DKI5 (Kebon Jeruk);68;105;42;19;48;31;TIDAK SEHAT',
      '202701;1;02;DKI1;28;42;20;9;20;15;',
      '202701;1;02;DKI2;---;40;20;9;20;15;BAIK',
    ].join('\n');

    const res = parseImportedIspuFile('ispu_baru.csv', csv, clusters);
    expect(res.addedCount).toBe(2);
    expect(res.skippedCount).toBe(1);
    expect(res.yearsAdded).toEqual(['2026', '2027']);
    expect(res.records[0].date).toBe('2026-07-15');
    expect(res.records[0].kode).toBe('DKI5');
    expect(res.records[0].dom).toBe('PM2.5');
    expect(res.records[0].max).toBe(105);
    expect(res.records[1].cat).toBe('BAIK');
  });

  it('merges records, extracts sorted years, and updates date range label', () => {
    const json = JSON.stringify([
      {
        date: '2026-08-20',
        stasiun: 'DKI4',
        pm10: 55,
        pm25: 80,
        so2: 35,
        co: 15,
        o3: 30,
        no2: 25,
      },
    ]);
    const parsed = parseImportedIspuFile('ext_2026.json', json, clusters);
    const merged = mergeDailyRecords(dashboardData.wawasan3.daily_records, parsed.records);

    expect(merged.length).toBe(dashboardData.wawasan3.daily_records.length + 1);
    expect(extractAvailableYears(merged, 2026)).toEqual([
      '2024',
      '2025',
      '2026',
    ]);
    expect(computeDateRangeLabel(merged)).toBe('Jan 2024 – Agu 2026');
  });

  it('grows dynamically as calendar year advances and when newer data is imported', () => {
    expect(extractAvailableYears(dashboardData.wawasan3.daily_records, 2026)).toEqual([
      '2024',
      '2025',
      '2026',
    ]);
    expect(extractAvailableYears(dashboardData.wawasan3.daily_records, 2028)).toEqual([
      '2024',
      '2025',
      '2026',
      '2027',
      '2028',
    ]);
    const extra2030 = [
      ...dashboardData.wawasan3.daily_records,
      {
        date: '2030-01-15',
        hari: 'Selasa',
        kode: 'DKI1',
        v: [40, 60, 30, 12, 25, 20],
        max: 60,
        cluster: 'C1' as const,
        dom: 'PM2.5' as const,
        cat: 'SEDANG',
      },
    ];
    expect(extractAvailableYears(extra2030, 2026)).toEqual([
      '2024',
      '2025',
      '2026',
      '2027',
      '2028',
      '2029',
      '2030',
    ]);
  });

  it('parses real .xlsx Excel workbooks with string dates and Excel serial dates', () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      {
        tanggal: 46023, // Excel serial date -> 2026-01-01
        stasiun: 'DKI1 Bundaran HI',
        pm10: 44,
        'pm2.5': 62,
        so2: 28,
        co: 14,
        o3: 24,
        no2: 19,
        kategori: 'SEDANG',
      },
      {
        tanggal: '2026-04-10',
        stasiun: 'DKI5 Kebon Jeruk',
        pm10: 66,
        'pm2.5': 102,
        so2: 35,
        co: 18,
        o3: 41,
        no2: 29,
      },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'ISPU');
    const arrayBuffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const res = parseImportedIspuFile('ispu_2026.xlsx', arrayBuffer, clusters);
    expect(res.addedCount).toBe(2);
    expect(res.skippedCount).toBe(0);
    expect(res.yearsAdded).toEqual(['2026']);
    expect(res.records[0].date).toBe('2026-01-01');
    expect(res.records[0].kode).toBe('DKI1');
    expect(res.records[1].date).toBe('2026-04-10');
    expect(res.records[1].cat).toBe('TIDAK SEHAT');
  });

  it('rejects malformed binary .xlsx payload with a clear Indonesian message', () => {
    const badBuffer = new TextEncoder().encode('not-a-valid-zip-excel').buffer;
    expect(() =>
      parseImportedIspuFile('rusak.xlsx', badBuffer, clusters),
    ).toThrow(/File Excel/i);
  });
});
