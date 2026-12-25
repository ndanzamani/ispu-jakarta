import { useMemo, useRef, useState } from "react";
import type { DashboardData, PollutantKey, W3DailyRecord } from "../types/ispu";
import { formatIdNumber, formatPct } from "../utils/formatters";
import {
  computeW3ProfileSummary,
  getOfficialIspuStatus,
  W3_CATEGORIES,
  type W3PollutantRowData,
} from "../utils/w3ProfileChart";

interface Wawasan3PageProps {
  data: DashboardData;
  filteredDaily: W3DailyRecord[];
  isRecomputed: boolean;
}

const SVG_WIDTH = 840;
const SVG_HEIGHT = 340;
const MARGIN = { top: 32, right: 48, bottom: 32, left: 68 };
const PLOT_WIDTH = SVG_WIDTH - MARGIN.left - MARGIN.right; // 724
const PLOT_HEIGHT = SVG_HEIGHT - MARGIN.top - MARGIN.bottom; // 276
const ROW_HEIGHT = PLOT_HEIGHT / 6; // 46
const BAR_HEIGHT = 9;
const BAR_GAP = 3;

interface W3TooltipState {
  left: number;
  top: number;
  row: W3PollutantRowData;
}

function getIspuStatusBadgeClass(
  status: "Baik" | "Sedang" | "Tidak Sehat",
): string {
  if (status === "Baik") {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
  if (status === "Sedang") {
    return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
  }
  return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
}

export function Wawasan3Page({
  data,
  filteredDaily,
  isRecomputed,
}: Wawasan3PageProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [hoveredPollutant, setHoveredPollutant] = useState<PollutantKey | null>(
    null,
  );
  const [tooltip, setTooltip] = useState<W3TooltipState | null>(null);

  const summary = useMemo(
    () => computeW3ProfileSummary(data, filteredDaily, isRecomputed),
    [data, filteredDaily, isRecomputed],
  );

  const valueToX = (val: number) =>
    MARGIN.left + (Math.max(0, val) / summary.xAxisMax) * PLOT_WIDTH;

  const computePosition = (el: SVGElement): { left: number; top: number } => {
    const cardRect = cardRef.current?.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    if (!cardRect || (elRect.width === 0 && elRect.height === 0)) {
      return { left: 200, top: 120 };
    }
    const rawLeft = elRect.left - cardRect.left + elRect.width / 2;
    const clampedLeft = Math.max(155, Math.min(cardRect.width - 155, rawLeft));
    const top = Math.max(16, elRect.top - cardRect.top - 8);
    return { left: clampedLeft, top };
  };

  const inspectPollutantRow = (el: SVGElement, row: W3PollutantRowData) => {
    const pos = computePosition(el);
    setHoveredPollutant(row.pollutant);
    setTooltip({ ...pos, row });
  };

  const clearTooltip = () => {
    setHoveredPollutant(null);
    setTooltip(null);
  };

  const x50 = valueToX(50);
  const x100 = valueToX(100);

  return (
    <div ref={cardRef} className="celestial-card p-5 space-y-4 relative">
      {/* Header */}
      <div>
        <h3 className="text-[15px] font-semibold text-[#001737] dark:text-white">
          Profil Tingkat Keparahan &amp; Polutan Dominan Harian
        </h3>
        <p className="text-[11px] text-[#76838f] dark:text-slate-400 mt-0.5">
          Perbandingan rata-rata nilai ISPU asli (skala 0–100) pada 6 polutan berdasarkan 3 profil kondisi udara harian.
        </p>
      </div>

      {/* Empty Period Notice */}
      {summary.totalDays === 0 && (
        <div className="rounded-md border border-dashed border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-[#161826] py-3 px-3 text-center text-xs text-[#64748b] dark:text-slate-400">
          Tidak ada data harian pada periode ini
        </div>
      )}

      {/* Horizontal Grouped Bar Chart (Raw ISPU Scale) */}
      <div className="overflow-x-auto">
        <div className="min-w-[660px]">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Grafik batang horizontal rata-rata ISPU asli pada 6 polutan berdasarkan 3 profil hari"
          >
            {/* Vertical Gridlines & X-Axis Labels */}
            {summary.xAxisTicks.map((tick) => {
              const x = valueToX(tick);
              return (
                <g key={`grid-x-${tick}`}>
                  <line
                    x1={x}
                    y1={MARGIN.top}
                    x2={x}
                    y2={MARGIN.top + PLOT_HEIGHT}
                    strokeDasharray={tick === 0 ? undefined : "3 3"}
                    className={
                      tick === 0
                        ? "stroke-[#cbd5e1] dark:stroke-slate-600"
                        : "stroke-[#e2e8f0] dark:stroke-slate-700/70"
                    }
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={MARGIN.top + PLOT_HEIGHT + 18}
                    textAnchor="middle"
                    className="fill-[#64748b] dark:fill-slate-400 text-[10px] tabular-nums"
                  >
                    {formatIdNumber(tick, 0)}
                  </text>
                </g>
              );
            })}

            {/* Reference Line Labels (placed above plot top edge to avoid covering bars) */}
            <g aria-label="Batas Baik (50)">
              <line
                x1={x50}
                y1={MARGIN.top}
                x2={x50}
                y2={MARGIN.top + PLOT_HEIGHT}
                stroke="#10B981"
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
              <text
                x={x50}
                y={19}
                textAnchor="middle"
                className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-semibold"
              >
                Batas Baik (50)
              </text>
            </g>

            <g aria-label="Batas Tidak Sehat (100)">
              <line
                x1={x100}
                y1={MARGIN.top}
                x2={x100}
                y2={MARGIN.top + PLOT_HEIGHT}
                stroke="#EF4444"
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
              <text
                x={x100}
                y={19}
                textAnchor="end"
                className="fill-rose-600 dark:fill-rose-400 text-[10px] font-semibold"
              >
                Batas Tidak Sehat (100)
              </text>
            </g>

            {/* Pollutant Rows: 3 Horizontal Bars Each */}
            {summary.pollutantRows.map((row, rowIndex) => {
              const rowTop = MARGIN.top + rowIndex * ROW_HEIGHT;
              const groupHeight = BAR_HEIGHT * 3 + BAR_GAP * 2;
              const groupStartY = rowTop + (ROW_HEIGHT - groupHeight) / 2;
              const labelY = rowTop + ROW_HEIGHT / 2 + 4;
              const isRowHovered = hoveredPollutant === row.pollutant;

              const series: Array<{ key: "C2" | "C1" | "C3"; val: number; color: string }> = [
                { key: "C2", val: row.rawC2, color: "#EF4444" },
                { key: "C1", val: row.rawC1, color: "#F59E0B" },
                { key: "C3", val: row.rawC3, color: "#10B981" },
              ];

              return (
                <g key={row.pollutant}>
                  {isRowHovered && (
                    <rect
                      x={MARGIN.left}
                      y={rowTop}
                      width={PLOT_WIDTH}
                      height={ROW_HEIGHT}
                      className="fill-slate-900/[0.04] dark:fill-white/[0.05] pointer-events-none"
                    />
                  )}

                  <text
                    x={MARGIN.left - 10}
                    y={labelY}
                    textAnchor="end"
                    className="fill-[#001737] dark:fill-slate-100 text-[11px] font-bold"
                  >
                    {row.pollutant}
                  </text>

                  {series.map((bar, barIdx) => {
                    const y = groupStartY + barIdx * (BAR_HEIGHT + BAR_GAP);
                    const width =
                      bar.val > 0
                        ? Math.max(2, valueToX(bar.val) - MARGIN.left)
                        : 0;

                    return (
                      <g key={`${row.pollutant}-${bar.key}`}>
                        {width > 0 && (
                          <>
                            <rect
                              x={MARGIN.left}
                              y={y}
                              width={width}
                              height={BAR_HEIGHT}
                              rx={4}
                              fill={bar.color}
                            />
                            <text
                              x={MARGIN.left + width + 6}
                              y={y + BAR_HEIGHT - 1}
                              textAnchor="start"
                              className="fill-[#334155] dark:fill-slate-300 text-[9.5px] font-semibold tabular-nums"
                            >
                              {formatIdNumber(bar.val, 1)}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}

                  {/* Full-Row Interactive Hover Zone */}
                  <rect
                    x={MARGIN.left}
                    y={rowTop}
                    width={PLOT_WIDTH}
                    height={ROW_HEIGHT}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`Detail parameter ${row.pollutant}: Polusi Tinggi ${formatIdNumber(row.rawC2, 1)}, Polusi Sedang ${formatIdNumber(row.rawC1, 1)}, Relatif Baik ${formatIdNumber(row.rawC3, 1)}`}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={(e) => inspectPollutantRow(e.currentTarget, row)}
                    onFocus={(e) => inspectPollutantRow(e.currentTarget, row)}
                    onMouseLeave={clearTooltip}
                    onBlur={clearTooltip}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Simple 1-Row Color Strip Legend (Replaces 3 Summary Cards) */}
      <div className="border-t border-[#e8eff9] dark:border-[#2e3148] pt-3.5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#334155] dark:text-slate-200">
        {W3_CATEGORIES.map((cat) => (
          <span key={cat.key} className="inline-flex items-center gap-2">
            <span
              className={`w-5 h-1.5 rounded-full shrink-0 ${cat.stripClass}`}
              aria-hidden="true"
            />
            <span>{cat.name}</span>
          </span>
        ))}
      </div>

      {/* Interactive Pollutant Row Comparison Tooltip */}
      {tooltip && (
        <div
          role="tooltip"
          style={{
            left: `${tooltip.left}px`,
            top: `${tooltip.top}px`,
            transform: "translate(-50%, -100%)",
          }}
          className="pointer-events-none absolute z-30 w-80 rounded-lg bg-white dark:bg-[#1e2136] border border-[#e2e8f0] dark:border-[#333856] shadow-xl p-3 text-xs text-[#001737] dark:text-slate-100 space-y-2"
        >
          <div className="font-bold text-[12px] border-b border-[#f1f5f9] dark:border-slate-700/70 pb-1.5">
            Parameter Polutan: {tooltip.row.pollutant}
          </div>
          <div className="space-y-2">
            {W3_CATEGORIES.map((cat) => {
              const stats = summary.clusters[cat.key];
              const val =
                cat.key === "C2"
                  ? tooltip.row.rawC2
                  : cat.key === "C1"
                    ? tooltip.row.rawC1
                    : tooltip.row.rawC3;
              const status = getOfficialIspuStatus(val);
              return (
                <div key={cat.key} className="space-y-0.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#001737] dark:text-slate-100">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                  </div>
                  <div className="pl-3.5 flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300 tabular-nums">
                    <span>
                      {formatIdNumber(stats.count, 0)} hari ·{" "}
                      {formatPct(stats.pct, 1)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span>
                        ISPU:{" "}
                        <strong className="text-[#001737] dark:text-white">
                          {formatIdNumber(val, 1)}
                        </strong>
                      </span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${getIspuStatusBadgeClass(
                          status,
                        )}`}
                      >
                        {status}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-1 border-t border-[#f1f5f9] dark:border-slate-700/70 text-[10px] text-[#64748b] dark:text-slate-400">
            Baku mutu ISPU: Baik ≤50 · Sedang 51–100 · Tidak Sehat &gt;100
          </div>
        </div>
      )}
    </div>
  );
}
