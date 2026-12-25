import { useMemo, useRef, useState } from "react";
import type { PollutantKey, W2Month, YearFilter } from "../types/ispu";
import { formatIdNumber, formatPct } from "../utils/formatters";
import {
  buildConnectedLineSegments,
  buildDualAxisGridTicks,
  computeLeftAxisMax,
  computeRightAxisMax,
  orderMonthsJanToDec,
  SEASON_PHASE_META,
  W2_POLLUTANT_OPTIONS,
  W2_TOOLTIP_POLLUTANTS,
} from "../utils/w2SeasonalChart";

interface Wawasan2PageProps {
  months: W2Month[];
  activeMonthFilter: number | "all";
  activeYearFilter?: YearFilter;
}

const SVG_WIDTH = 880;
const SVG_HEIGHT = 360;
const MARGIN = { top: 44, right: 64, bottom: 52, left: 60 };
const PLOT_WIDTH = SVG_WIDTH - MARGIN.left - MARGIN.right; // 756
const PLOT_HEIGHT = SVG_HEIGHT - MARGIN.top - MARGIN.bottom; // 264
const COL_WIDTH = PLOT_WIDTH / 12; // 63
const BAR_WIDTH = 28;

interface HoveredMonthState {
  month: W2Month;
  left: number;
  top: number;
}

function topRoundedBarPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): string {
  const r = Math.min(radius, width / 2, Math.max(0, height));
  const bottomY = y + height;
  if (height <= 0) return "";
  return [
    `M ${x} ${bottomY}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${x + width - r} ${y}`,
    `Q ${x + width} ${y} ${x + width} ${y + r}`,
    `L ${x + width} ${bottomY}`,
    "Z",
  ].join(" ");
}

export function Wawasan2Page({
  months,
  activeMonthFilter,
  activeYearFilter = "all",
}: Wawasan2PageProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedPollutant, setSelectedPollutant] =
    useState<PollutantKey>("PM2.5");
  const [hovered, setHovered] = useState<HoveredMonthState | null>(null);

  const orderedMonths = useMemo(() => orderMonthsJanToDec(months), [months]);

  const { leftMax, rightMax, gridTicks } = useMemo(() => {
    const active = orderedMonths.filter((m) => m.categories.total > 0);
    const maxPoll = active.reduce(
      (mx, m) => Math.max(mx, m.means_raw[selectedPollutant]),
      0,
    );
    const maxPct = active.reduce(
      (mx, m) => Math.max(mx, m.categories.pct_tidak_sehat_plus),
      0,
    );
    const lMax = computeLeftAxisMax(selectedPollutant, maxPoll);
    const rMax = computeRightAxisMax(maxPct);
    return {
      leftMax: lMax,
      rightMax: rMax,
      gridTicks: buildDualAxisGridTicks(lMax, rMax),
    };
  }, [orderedMonths, selectedPollutant]);

  const valueToYLeft = (val: number) =>
    MARGIN.top + PLOT_HEIGHT - (Math.max(0, val) / leftMax) * PLOT_HEIGHT;

  const pctToYRight = (pct: number) =>
    MARGIN.top + PLOT_HEIGHT - (Math.max(0, pct) / rightMax) * PLOT_HEIGHT;

  const lineSegments = useMemo(() => {
    const points = orderedMonths.map((m, idx) => ({
      x: MARGIN.left + idx * COL_WIDTH + COL_WIDTH / 2,
      y: pctToYRight(m.categories.pct_tidak_sehat_plus),
      hasData: m.categories.total > 0,
    }));
    return buildConnectedLineSegments(points);
  }, [orderedMonths, rightMax]);

  const inspectMonth = (el: SVGElement, month: W2Month) => {
    const cardRect = cardRef.current?.getBoundingClientRect();
    const colRect = el.getBoundingClientRect();
    if (!cardRect || (colRect.width === 0 && colRect.height === 0)) {
      setHovered({ month, left: 200, top: 120 });
      return;
    }
    const rawLeft = colRect.left - cardRect.left + colRect.width / 2;
    const clampedLeft = Math.max(150, Math.min(cardRect.width - 150, rawLeft));
    const top = Math.max(56, colRect.top - cardRect.top + 16);
    setHovered({ month, left: clampedLeft, top });
  };

  const clearHover = () => setHovered(null);

  const showGoodRef = leftMax >= 50;
  const showUnhealthyRef = leftMax >= 100;
  const yGoodRef = valueToYLeft(50);
  const yUnhealthyRef = valueToYLeft(100);

  return (
    <div ref={cardRef} className="celestial-card p-5 space-y-4 relative">
      {/* Header & Pollutant Selector */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1 max-w-3xl">
          <h3 className="text-[15px] font-semibold text-[#001737] dark:text-white">
            Pola Musim Udara Bulanan
          </h3>
          <p className="text-[11px] text-[#76838f] dark:text-slate-400 leading-relaxed">
            Pengelompokan 3 fase musim dihitung dari seluruh 6 polutan
            sekaligus.{" "}
            <strong className="font-semibold text-[#001737] dark:text-slate-200">
              PM2.5
            </strong>{" "}
            ditampilkan sebagai bawaan karena menjadi penentu pada{" "}
            <strong className="font-semibold text-[#001737] dark:text-slate-200">
              86,0%
            </strong>{" "}
            hari dan{" "}
            <strong className="font-semibold text-[#001737] dark:text-slate-200">
              98,2%
            </strong>{" "}
            kejadian Tidak Sehat+.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="w2-pollutant-select"
            className="text-xs font-medium text-[#475569] dark:text-slate-300 whitespace-nowrap"
          >
            Pilih Polutan:
          </label>
          <select
            id="w2-pollutant-select"
            aria-label="Pilih Polutan"
            value={selectedPollutant}
            onChange={(e) =>
              setSelectedPollutant(e.target.value as PollutantKey)
            }
            className="rounded-md border border-[#cbd5e1] dark:border-[#333856] bg-white dark:bg-[#1e2136] px-2.5 py-1.5 text-xs font-medium text-[#001737] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            {W2_POLLUTANT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Responsive Horizontal Scroll Combo Chart (or empty notice if dataset is cleared) */}
      {orderedMonths.every((m) => m.categories.total === 0) ? (
        <div className="rounded-lg border border-dashed border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900/40 px-4 py-10 text-center space-y-1">
          <p className="text-sm font-semibold text-[#001737] dark:text-white">
            Tidak ada data bulanan untuk ditampilkan
          </p>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Impor file baru atau ubah filter untuk melihat tren bulanan.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Grafik pola musim udara bulanan untuk rata-rata ${selectedPollutant} dan persentase hari Tidak Sehat+`}
          >
            {/* Axis Titles Above Plot */}
            <text
              x={MARGIN.left}
              y={22}
              textAnchor="start"
              className="fill-[#475569] dark:fill-slate-300 text-[11px] font-semibold"
            >
              Rata-rata {selectedPollutant} (ISPU)
            </text>
            <text
              x={SVG_WIDTH - MARGIN.right}
              y={22}
              textAnchor="end"
              className="fill-[#312E81] dark:fill-[#A5B4FC] text-[11px] font-semibold"
            >
              % Hari Tidak Sehat+
            </text>

            {/* Horizontal Gridlines & Dual Axis Labels */}
            {gridTicks.map((tick) => {
              const y = MARGIN.top + PLOT_HEIGHT * (1 - tick.ratio);
              return (
                <g key={`grid-${tick.ratio}`}>
                  <line
                    x1={MARGIN.left}
                    y1={y}
                    x2={SVG_WIDTH - MARGIN.right}
                    y2={y}
                    strokeDasharray={tick.ratio === 0 ? undefined : "3 3"}
                    className={
                      tick.ratio === 0
                        ? "stroke-[#cbd5e1] dark:stroke-slate-600"
                        : "stroke-[#e2e8f0] dark:stroke-slate-700/70"
                    }
                    strokeWidth={1}
                  />
                  <text
                    x={MARGIN.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#475569] dark:fill-slate-300 text-[11px] tabular-nums"
                  >
                    {tick.leftLabel}
                  </text>
                  <text
                    x={SVG_WIDTH - MARGIN.right + 8}
                    y={y + 4}
                    textAnchor="start"
                    className="fill-[#312E81] dark:fill-[#A5B4FC] text-[11px] tabular-nums font-medium"
                  >
                    {tick.rightLabel}
                  </text>
                </g>
              );
            })}

            {/* Hover Column Highlight */}
            {hovered && (
              <rect
                x={
                  MARGIN.left +
                  orderedMonths.findIndex(
                    (m) => m.bulan === hovered.month.bulan,
                  ) *
                    COL_WIDTH
                }
                y={MARGIN.top}
                width={COL_WIDTH}
                height={PLOT_HEIGHT}
                className="fill-slate-900/[0.04] dark:fill-white/[0.05] pointer-events-none"
              />
            )}

            {/* Vertical Pollutant Bars & Empty Month N/A Box */}
            {orderedMonths.map((row, idx) => {
              const cx = MARGIN.left + idx * COL_WIDTH + COL_WIDTH / 2;
              const phaseColor = SEASON_PHASE_META[row.cluster].color;
              const isDimmed =
                activeMonthFilter !== "all" && activeMonthFilter !== row.bulan;
              const hasData = row.categories.total > 0;

              if (!hasData) {
                const boxWidth = 34;
                const boxHeight = 32;
                const boxX = cx - boxWidth / 2;
                const boxY = MARGIN.top + PLOT_HEIGHT - boxHeight - 4;
                return (
                  <g
                    key={`na-${row.bulan}`}
                    style={{ opacity: isDimmed ? 0.35 : 1 }}
                  >
                    <rect
                      x={boxX}
                      y={boxY}
                      width={boxWidth}
                      height={boxHeight}
                      rx={4}
                      strokeDasharray="3 3"
                      className="fill-slate-100/90 dark:fill-slate-800/80 stroke-slate-400 dark:stroke-slate-500"
                      strokeWidth={1.25}
                    />
                    <text
                      x={cx}
                      y={boxY + boxHeight / 2 + 4}
                      textAnchor="middle"
                      className="fill-[#475569] dark:fill-slate-300 text-[10px] font-bold"
                    >
                      N/A
                    </text>
                  </g>
                );
              }

              const value = row.means_raw[selectedPollutant];
              const clampedVal = Math.min(value, leftMax);
              const barHeight = Math.max(
                0,
                (clampedVal / leftMax) * PLOT_HEIGHT,
              );
              const barTop = MARGIN.top + PLOT_HEIGHT - barHeight;
              const barX = cx - BAR_WIDTH / 2;

              return (
                <g key={`bar-${row.bulan}`}>
                  <path
                    d={topRoundedBarPath(barX, barTop, BAR_WIDTH, barHeight, 4)}
                    fill={phaseColor}
                    fillOpacity={isDimmed ? 0.28 : 0.92}
                  />
                  {!isDimmed && (
                    <text
                      x={cx}
                      y={Math.max(MARGIN.top + 11, barTop - 6)}
                      textAnchor="middle"
                      className="fill-[#001737] dark:fill-slate-100 text-[10px] font-semibold tabular-nums"
                    >
                      {formatIdNumber(value, 1)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Threshold Reference Lines (rendered inside plot without inline text overlap) */}
            {showGoodRef && (
              <line
                aria-label="Batas Baik (50)"
                x1={MARGIN.left}
                y1={yGoodRef}
                x2={SVG_WIDTH - MARGIN.right}
                y2={yGoodRef}
                stroke="#10B981"
                strokeWidth={1.25}
                strokeDasharray="5 4"
              />
            )}

            {showUnhealthyRef && (
              <line
                aria-label="Batas Tidak Sehat (100)"
                x1={MARGIN.left}
                y1={yUnhealthyRef}
                x2={SVG_WIDTH - MARGIN.right}
                y2={yUnhealthyRef}
                stroke="#EF4444"
                strokeWidth={1.25}
                strokeDasharray="5 4"
              />
            )}

            {/* Disconnected-Safe Line & Round Markers for % Hari Tidak Sehat+ */}
            {lineSegments.map((d, segIdx) => (
              <path
                key={`line-seg-${segIdx}`}
                d={d}
                fill="none"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#312E81] dark:stroke-[#A5B4FC]"
              />
            ))}

            {orderedMonths.map((row, idx) => {
              if (row.categories.total === 0) return null;
              const cx = MARGIN.left + idx * COL_WIDTH + COL_WIDTH / 2;
              const cy = pctToYRight(row.categories.pct_tidak_sehat_plus);
              const isSelected = activeMonthFilter === row.bulan;
              const isDimmed = activeMonthFilter !== "all" && !isSelected;

              return (
                <circle
                  key={`dot-${row.bulan}`}
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6 : 4.5}
                  strokeWidth={2}
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  className="fill-[#312E81] dark:fill-[#A5B4FC] stroke-white dark:stroke-[#1b1b29]"
                />
              );
            })}

            {/* X-Axis Labels */}
            {orderedMonths.map((row, idx) => {
              const cx = MARGIN.left + idx * COL_WIDTH + COL_WIDTH / 2;
              const isSelected = activeMonthFilter === row.bulan;
              const isDimmed = activeMonthFilter !== "all" && !isSelected;

              return (
                <text
                  key={`x-${row.bulan}`}
                  x={cx}
                  y={MARGIN.top + PLOT_HEIGHT + 20}
                  textAnchor="middle"
                  style={{ opacity: isDimmed ? 0.45 : 1 }}
                  className={
                    isSelected
                      ? "fill-[#001737] dark:fill-white text-[11px] font-bold"
                      : "fill-[#475569] dark:fill-slate-300 text-[11px] font-medium"
                  }
                >
                  {row.short_bulan}
                </text>
              );
            })}

            {/* Full-Column Transparent Hover Zones */}
            {orderedMonths.map((row, idx) => {
              const colX = MARGIN.left + idx * COL_WIDTH;
              return (
                <rect
                  key={`hover-${row.bulan}`}
                  x={colX}
                  y={MARGIN.top}
                  width={COL_WIDTH}
                  height={PLOT_HEIGHT + 36}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={
                    row.categories.total > 0
                      ? `Detail ${row.nama_bulan}${activeYearFilter !== "all" ? ` ${activeYearFilter}` : ""}: rata-rata ${selectedPollutant} ${formatIdNumber(row.means_raw[selectedPollutant], 1)}, % Tidak Sehat+ ${formatPct(row.categories.pct_tidak_sehat_plus, 1)}`
                      : `${row.nama_bulan}${activeYearFilter !== "all" ? ` ${activeYearFilter}` : ""}: data belum tersedia`
                  }
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={(e) => inspectMonth(e.currentTarget, row)}
                  onFocus={(e) => inspectMonth(e.currentTarget, row)}
                  onMouseLeave={clearHover}
                  onBlur={clearHover}
                />
              );
            })}
          </svg>
          </div>
        </div>
      )}

      {/* Centered Bottom Legend */}
      <div className="border-t border-[#e8eff9] dark:border-[#2e3148] pt-3.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-[#475569] dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-[3px] shrink-0"
            style={{ backgroundColor: "#EF4444" }}
          />
          Musim Udara Kotor (Kemarau)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-[3px] shrink-0"
            style={{ backgroundColor: "#F59E0B" }}
          />
          Musim Peralihan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-[3px] shrink-0"
            style={{ backgroundColor: "#10B981" }}
          />
          Musim Udara Relatif Bersih (Hujan)
        </span>
        <span
          aria-hidden="true"
          className="hidden sm:inline text-[#cbd5e1] dark:text-slate-600"
        >
          |
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex items-center w-5 justify-center shrink-0">
            <span className="w-5 h-0.5 bg-[#312E81] dark:bg-[#A5B4FC] relative flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-[#312E81] dark:bg-[#A5B4FC] border border-white dark:border-[#1b1b29]" />
            </span>
          </span>
          Garis % Hari Tidak Sehat+ (Sumbu Kanan)
        </span>
        {showGoodRef && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-5 border-t-2 border-dashed border-[#10B981] shrink-0"
              aria-hidden="true"
            />
            Batas Baik (50)
          </span>
        )}
        {showUnhealthyRef && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-5 border-t-2 border-dashed border-[#EF4444] shrink-0"
              aria-hidden="true"
            />
            Batas Tidak Sehat (100)
          </span>
        )}
      </div>

      {/* Floating Month Tooltip */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            left: `${hovered.left}px`,
            top: `${hovered.top}px`,
            transform: "translateX(-50%)",
          }}
          className="pointer-events-none absolute z-30 w-72 rounded-lg bg-white dark:bg-[#1e2136] border border-[#e2e8f0] dark:border-[#333856] shadow-xl p-3 text-xs text-[#001737] dark:text-slate-100 space-y-2"
        >
          {hovered.month.categories.total === 0 ? (
            <div className="space-y-1">
              <div className="font-bold text-[12px] text-[#001737] dark:text-white">
                {hovered.month.bulan === 12 && activeYearFilter === "2025"
                  ? "Data Desember 2025 belum tersedia"
                  : `Data ${hovered.month.nama_bulan}${activeYearFilter !== "all" ? ` ${activeYearFilter}` : ""} belum tersedia`}
              </div>
              <p className="text-[11px] text-[#64748b] dark:text-slate-400 leading-snug">
                Cakupan dataset resmi: Januari 2024 – November 2025.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-[#f1f5f9] dark:border-slate-700/70 pb-1.5">
                <div className="font-bold text-[12px] text-[#001737] dark:text-white">
                  {hovered.month.nama_bulan}
                  {activeYearFilter !== "all" ? ` ${activeYearFilter}` : ""}
                </div>
                <div className="text-[11px] text-[#64748b] dark:text-slate-400 mt-0.5">
                  {SEASON_PHASE_META[hovered.month.cluster].label} · n ={" "}
                  {formatIdNumber(hovered.month.categories.total, 0)} observasi
                </div>
              </div>

              <div className="rounded-md bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800/60 px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#312E81] dark:text-indigo-200">
                  % Hari Tidak Sehat+
                </span>
                <span className="font-bold text-[13px] tabular-nums text-[#312E81] dark:text-indigo-200">
                  {formatPct(hovered.month.categories.pct_tidak_sehat_plus, 1)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {W2_TOOLTIP_POLLUTANTS.map((p) => {
                  const isActivePollutant = p === selectedPollutant;
                  return (
                    <div
                      key={p}
                      className={`flex items-center justify-between rounded px-2 py-1 tabular-nums ${
                        isActivePollutant
                          ? "bg-slate-100 dark:bg-slate-800 font-bold text-[#001737] dark:text-white"
                          : "text-[#475569] dark:text-slate-300"
                      }`}
                    >
                      <span>{p}</span>
                      <span>
                        {formatIdNumber(hovered.month.means_raw[p], 1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
