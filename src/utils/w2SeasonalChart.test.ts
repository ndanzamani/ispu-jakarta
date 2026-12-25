import { describe, expect, it } from 'vitest';
import {
  buildConnectedLineSegments,
  buildDualAxisGridTicks,
  computeLeftAxisMax,
  computeRightAxisMax,
} from './w2SeasonalChart';

describe('w2SeasonalChart helpers', () => {
  it('computes adaptive left Y-axis bounds across pollutants', () => {
    expect(computeLeftAxisMax('PM2.5', 89.76)).toBe(100);
    expect(computeLeftAxisMax('PM2.5', 112)).toBe(125);
    expect(computeLeftAxisMax('CO', 17.16)).toBe(40);
    expect(computeLeftAxisMax('SO2', 42.23)).toBe(60);
    expect(computeLeftAxisMax('PM10', 58.64)).toBe(80);
    expect(computeLeftAxisMax('PM10', 82)).toBe(100);
  });

  it('computes right Y-axis bounds in multiples of 10% with minimum 40%', () => {
    expect(computeRightAxisMax(28)).toBe(40);
    expect(computeRightAxisMax(39.31)).toBe(40);
    expect(computeRightAxisMax(41)).toBe(50);
  });

  it('builds aligned dual-axis horizontal grid ticks for 4 intervals', () => {
    const ticks = buildDualAxisGridTicks(60, 40);
    expect(ticks).toEqual([
      { ratio: 0, leftLabel: '0', rightLabel: '0%' },
      { ratio: 0.25, leftLabel: '15', rightLabel: '10%' },
      { ratio: 0.5, leftLabel: '30', rightLabel: '20%' },
      { ratio: 0.75, leftLabel: '45', rightLabel: '30%' },
      { ratio: 1, leftLabel: '60', rightLabel: '40%' },
    ]);
  });

  it('disconnects line path at empty December 2025 instead of dropping to 0%', () => {
    const pts = Array.from({ length: 12 }, (_, idx) => ({
      x: 100 + idx * 50,
      y: 200 - idx * 5,
      hasData: idx !== 11,
    }));
    const segments = buildConnectedLineSegments(pts);
    expect(segments).toHaveLength(1);
    expect(segments[0].startsWith('M 100 200')).toBe(true);
    expect(segments[0]).not.toContain('650');
  });
});
