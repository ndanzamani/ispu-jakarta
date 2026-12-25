import { useMemo, useRef, useState } from "react";
import type { CategoryStats, PollutantKey, W1Station } from "../types/ispu";
import { formatIdNumber, formatPct } from "../utils/formatters";
import {
  computeDynamicW1Analysis,
  getOfficialIspuStatus,
  HEATMAP_POLLUTANT_ORDER,
} from "../utils/w1ClusteredHeatmap";

interface Wawasan1PageProps {
  stations: W1Station[];
}

const PURPLE_RANK_CLASSES: readonly string[] = [
  "bg-[#F3F1FC] border border-[#E4E0F5] text-[#1E1B4B] dark:bg-[#EDE9FE] dark:border-[#DDD6FE] dark:text-[#1E1B4B]",
  "bg-[#DDD6FA] border border-[#C7BBF5] text-[#1E1B4B] dark:bg-[#C4B5FD] dark:border-[#A78BFA] dark:text-[#1E1B4B]",
  "bg-[#AEA0ED] border border-[#9683E4] text-[#1E1B4B] dark:bg-[#A78BFA] dark:border-[#8B5CF6] dark:text-[#1E1B4B]",
  "bg-[#6F58D6] border border-[#5C45C2] text-white dark:bg-[#6D28D9] dark:border-[#7C3AED] dark:text-white",
  "bg-[#361F94] border border-[#271570] text-white dark:bg-[#2E1065] dark:border-[#8B5CF6] dark:text-white",
];

const LEGEND_PURPLE_SWATCHES: readonly { className: string; label: string }[] = [
  {
    className:
      "bg-[#F3F1FC] border border-[#E4E0F5] dark:bg-[#EDE9FE] dark:border-[#DDD6FE]",
    label: "Peringkat 5 (Terendah)",
  },
  {
    className:
      "bg-[#DDD6FA] border border-[#C7BBF5] dark:bg-[#C4B5FD] dark:border-[#A78BFA]",
    label: "Peringkat 4",
  },
  {
    className:
      "bg-[#AEA0ED] border border-[#9683E4] dark:bg-[#A78BFA] dark:border-[#8B5CF6]",
    label: "Peringkat 3",
  },
  {
    className:
      "bg-[#6F58D6] border border-[#5C45C2] dark:bg-[#6D28D9] dark:border-[#7C3AED]",
    label: "Peringkat 2",
  },
  {
    className:
      "bg-[#361F94] border border-[#271570] dark:bg-[#2E1065] dark:border-[#8B5CF6]",
    label: "Peringkat 1 (Tertinggi)",
  },
];

type TooltipState =
  | {
      kind: "cell";
      left: number;
      top: number;
      stationName: string;
      groupName: string;
      pollutant: PollutantKey;
      rawValue: number;
      dkiMean: number;
      rank: number;
      activeCount: number;
    }
  | {
      kind: "pct";
      left: number;
      top: number;
      subject: string;
      categories: CategoryStats;
    };

function formatDeltaVsDki(value: number, dkiMean: number): string {
  const diff = Number((value - dkiMean).toFixed(1));
  const absText = formatIdNumber(Math.abs(diff), 1);
  if (diff > 0) return `+${absText} vs rata-rata DKI`;
  if (diff < 0) return `-${absText} vs rata-rata DKI`;
  return "0,0 vs rata-rata DKI";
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

function getUnhealthyPctColor(badPct: number): string {
  if (badPct >= 15) return "text-[#b80b46] dark:text-rose-400";
  if (badPct >= 10) return "text-[#b35c00] dark:text-amber-300";
  return "text-[#0d8240] dark:text-emerald-400";
}

function getGroupTitleColor(groupIdx: number, totalGroups: number): string {
  if (groupIdx === 0) return "text-[#b80b46] dark:text-rose-400";
  if (totalGroups >= 2 && groupIdx === totalGroups - 1) {
    return "text-[#0d8240] dark:text-emerald-400";
  }
  return "text-[#b35c00] dark:text-amber-300";
}

export function Wawasan1Page({ stations }: Wawasan1PageProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const analysis = useMemo(() => computeDynamicW1Analysis(stations), [stations]);

  const computeAnchorPosition = (
    el: HTMLElement,
  ): { left: number; top: number } => {
    const cardRect = cardRef.current?.getBoundingClientRect();
    const cellRect = el.getBoundingClientRect();
    if (!cardRect || (cellRect.width === 0 && cellRect.height === 0)) {
      return { left: 16, top: 16 };
    }
    const rawLeft = cellRect.left - cardRect.left + cellRect.width / 2;
    const clampedLeft = Math.max(145, Math.min(cardRect.width - 145, rawLeft));
    const top = Math.max(8, cellRect.top - cardRect.top - 8);
    return { left: clampedLeft, top };
  };

  const inspectCell = (
    el: HTMLElement,
    payload: Omit<
      Extract<TooltipState, { kind: "cell" }>,
      "kind" | "left" | "top"
    >,
  ) => {
    const pos = computeAnchorPosition(el);
    setTooltip({ kind: "cell", ...pos, ...payload });
  };

  const inspectPct = (
    el: HTMLElement,
    subject: string,
    categories: CategoryStats,
  ) => {
    const pos = computeAnchorPosition(el);
    setTooltip({ kind: "pct", ...pos, subject, categories });
  };

  const clearTooltip = () => setTooltip(null);

  return (
    <div ref={cardRef} className="celestial-card p-5 space-y-4 relative">
      {/* Header */}
      <div>
        <h3 className="text-[15px] font-semibold text-[#001737] dark:text-white">
          Heatmap Perbandingan Polutan Antar Stasiun (5 SPKU)
        </h3>
        <p className="text-[11px] text-[#76838f] dark:text-slate-400 mt-0.5">
          Pengelompokan stasiun dinamis berbasis kemiripan 6 polutan, diurutkan dari risiko tertinggi ke terendah
        </p>
      </div>

      {/* Empty Filter State */}
      {!analysis.hasAnyData ? (
        <div className="rounded-lg border border-dashed border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900/40 px-4 py-10 text-center space-y-1">
          <p className="text-sm font-semibold text-[#001737] dark:text-white">
            Tidak ada data untuk filter ini
          </p>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Coba ubah pilihan Tahun, Bulan, atau Hari pada sidebar untuk menampilkan pengelompokan stasiun.
          </p>
        </div>
      ) : (
        <>
          {/* Column Rank Legend */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569] dark:text-slate-300">
            <span className="font-medium text-[#001737] dark:text-slate-200">
              Peringkat Nilai per Kolom:
            </span>
            <span className="text-[#64748b] dark:text-slate-400">Terendah</span>
            <div
              className="inline-flex items-center gap-1"
              aria-label="Skala 5 tingkat ungu dari peringkat terendah ke tertinggi"
            >
              {LEGEND_PURPLE_SWATCHES.map((sw) => (
                <span
                  key={sw.label}
                  title={sw.label}
                  className={`w-3.5 h-3.5 rounded-[3px] ${sw.className}`}
                />
              ))}
            </div>
            <span className="text-[#64748b] dark:text-slate-400">Tertinggi</span>
          </div>

          {/* Clustered Heatmap Table */}
          <div className="overflow-x-auto rounded-lg border border-[#e2e8f0] dark:border-[#2e3148]">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e2e8f0] dark:border-[#2e3148] bg-[#f8fafc] dark:bg-[#161826] text-[11px] text-[#64748b] dark:text-slate-400 uppercase">
                  <th className="py-2.5 px-3 text-left font-semibold whitespace-nowrap">
                    Stasiun
                  </th>
                  {HEATMAP_POLLUTANT_ORDER.map((p) => (
                    <th
                      key={p}
                      className="py-2.5 px-1.5 text-center font-semibold"
                    >
                      {p}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                    % Tidak Sehat+
                  </th>
                </tr>
              </thead>

              {analysis.groups.map((group, groupIdx) => (
                <tbody
                  key={group.id}
                  className="divide-y divide-[#e8eff9] dark:divide-[#2e3148]"
                >
                  {/* Clean Neutral Group Header Row */}
                  <tr className="bg-slate-100/80 dark:bg-slate-800/70">
                    <td colSpan={8} className="py-2 px-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-bold text-xs ${getGroupTitleColor(groupIdx, analysis.groups.length)}`}
                        >
                          {group.name}
                        </span>
                        <span className="text-[11px] font-medium text-[#475569] dark:text-slate-300">
                          Anggota: {group.memberCodes.join(", ")}
                        </span>
                      </div>
                    </td>
                  </tr>

                  {/* Member Station Rows */}
                  {group.members.map((st) => {
                    const hasData = st.categories.total > 0;
                    const badPct = st.categories.pct_tidak_sehat_plus;
                    const dkiCatTotal = st.categories.total;
                    const badDays =
                      st.categories.tidak_sehat +
                      st.categories.sangat_tidak_sehat;

                    return (
                      <tr
                        key={st.kode}
                        className="bg-white dark:bg-[#1a1c2b] hover:bg-slate-50/70 dark:hover:bg-[#1f2235] transition-colors"
                      >
                        <td className="py-2.5 px-3 font-semibold text-[#001737] dark:text-white whitespace-nowrap">
                          {st.nama}
                        </td>

                        {HEATMAP_POLLUTANT_ORDER.map((p) => {
                          const raw = st.means_raw[p];
                          const rankInfo = analysis.columnRanks[st.kode]?.[
                            p
                          ] ?? {
                            rank: 1,
                            rankLevel: 2 as const,
                            activeCount: analysis.activeStationCount,
                          };
                          const dkiMean = analysis.dkiBenchmark.meansRaw[p];

                          return (
                            <td key={p} className="py-2 px-1.5">
                              <div
                                tabIndex={hasData ? 0 : -1}
                                role={hasData ? "button" : undefined}
                                aria-label={
                                  hasData
                                    ? `${st.nama}, kelompok ${group.name}, ${p} rata-rata ${formatIdNumber(raw, 1)} (${getOfficialIspuStatus(raw)}, peringkat #${rankInfo.rank} dari ${rankInfo.activeCount} stasiun, ${formatDeltaVsDki(raw, dkiMean)})`
                                    : `${st.nama} — ${p}: Tidak ada data`
                                }
                                onMouseEnter={
                                  hasData
                                    ? (e) =>
                                        inspectCell(e.currentTarget, {
                                          stationName: st.nama,
                                          groupName: group.name,
                                          pollutant: p,
                                          rawValue: raw,
                                          dkiMean,
                                          rank: rankInfo.rank,
                                          activeCount: rankInfo.activeCount,
                                        })
                                    : undefined
                                }
                                onFocus={
                                  hasData
                                    ? (e) =>
                                        inspectCell(e.currentTarget, {
                                          stationName: st.nama,
                                          groupName: group.name,
                                          pollutant: p,
                                          rawValue: raw,
                                          dkiMean,
                                          rank: rankInfo.rank,
                                          activeCount: rankInfo.activeCount,
                                        })
                                    : undefined
                                }
                                onMouseLeave={clearTooltip}
                                onBlur={clearTooltip}
                                className={`rounded-[5px] px-2 py-2 text-center tabular-nums font-bold cursor-help focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                  !hasData
                                    ? "text-[#76838f] bg-[#f8fafc] border border-[#e2e8f0] dark:bg-[#1a1c2b] dark:border-slate-700"
                                    : PURPLE_RANK_CLASSES[rankInfo.rankLevel]
                                }`}
                              >
                                {hasData ? formatIdNumber(raw, 1) : "—"}
                              </div>
                            </td>
                          );
                        })}

                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <span
                            tabIndex={hasData ? 0 : -1}
                            role={hasData ? "button" : undefined}
                            aria-label={
                              hasData
                                ? `% Tidak Sehat+ ${st.nama}: ${formatPct(badPct, 1)} (${badDays} dari ${dkiCatTotal} hari berlabel${st.categories.sangat_tidak_sehat > 0 ? `, termasuk ${st.categories.sangat_tidak_sehat} Sangat Tidak Sehat` : ""})`
                                : `${st.nama} — Tidak ada data`
                            }
                            onMouseEnter={
                              hasData
                                ? (e) =>
                                    inspectPct(
                                      e.currentTarget,
                                      st.nama,
                                      st.categories,
                                    )
                                : undefined
                            }
                            onFocus={
                              hasData
                                ? (e) =>
                                    inspectPct(
                                      e.currentTarget,
                                      st.nama,
                                      st.categories,
                                    )
                                : undefined
                            }
                            onMouseLeave={clearTooltip}
                            onBlur={clearTooltip}
                            className={`font-bold tabular-nums cursor-help focus:outline-none focus-visible:underline ${
                              !hasData
                                ? "text-[#76838f]"
                                : getUnhealthyPctColor(badPct)
                            }`}
                          >
                            {hasData ? formatPct(badPct, 1) : "—"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}

              {/* DKI Jakarta Benchmark Footer */}
              <tfoot>
                <tr className="border-t-2 border-[#cbd5e1] dark:border-slate-600 bg-[#f8fafc] dark:bg-[#161826]">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-bold text-[#001737] dark:text-white">
                      Rata-rata DKI Jakarta
                    </div>
                    <div className="text-[10px] text-[#64748b] dark:text-slate-400">
                      Patokan pembanding lintas 5 SPKU
                    </div>
                  </td>
                  {HEATMAP_POLLUTANT_ORDER.map((p) => (
                    <td
                      key={p}
                      className="py-2.5 px-1.5 text-center tabular-nums font-semibold text-[#334155] dark:text-slate-200"
                    >
                      {formatIdNumber(analysis.dkiBenchmark.meansRaw[p], 1)}
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <span
                      tabIndex={0}
                      role="button"
                      aria-label={`% Tidak Sehat+ Rata-rata DKI Jakarta: ${formatPct(
                        analysis.dkiBenchmark.categories.pct_tidak_sehat_plus,
                        1,
                      )}`}
                      onMouseEnter={(e) =>
                        inspectPct(
                          e.currentTarget,
                          "Rata-rata DKI Jakarta",
                          analysis.dkiBenchmark.categories,
                        )
                      }
                      onFocus={(e) =>
                        inspectPct(
                          e.currentTarget,
                          "Rata-rata DKI Jakarta",
                          analysis.dkiBenchmark.categories,
                        )
                      }
                      onMouseLeave={clearTooltip}
                      onBlur={clearTooltip}
                      className={`font-bold tabular-nums cursor-help focus:outline-none focus-visible:underline ${getUnhealthyPctColor(
                        analysis.dkiBenchmark.categories.pct_tidak_sehat_plus,
                      )}`}
                    >
                      {formatPct(
                        analysis.dkiBenchmark.categories.pct_tidak_sehat_plus,
                        1,
                      )}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {/* Rich Interactive Tooltip Overlay */}
      {tooltip && (
        <div
          role="tooltip"
          style={{
            left: `${tooltip.left}px`,
            top: `${tooltip.top}px`,
            transform: "translate(-50%, -100%)",
          }}
          className="pointer-events-none absolute z-30 w-72 rounded-lg bg-white dark:bg-[#1e2136] border border-[#e2e8f0] dark:border-[#333856] shadow-xl p-3 text-xs text-[#001737] dark:text-slate-100 space-y-1.5"
        >
          {tooltip.kind === "cell" ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[#f1f5f9] dark:border-slate-700/70 pb-1.5">
                <div>
                  <div className="font-bold text-[12px] text-[#001737] dark:text-white">
                    {tooltip.stationName}
                  </div>
                  <div className="text-[10px] text-[#64748b] dark:text-slate-400">
                    Kelompok: {tooltip.groupName}
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${getIspuStatusBadgeClass(
                    getOfficialIspuStatus(tooltip.rawValue),
                  )}`}
                >
                  {getOfficialIspuStatus(tooltip.rawValue)}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#475569] dark:text-slate-300">
                  Rata-rata <strong>{tooltip.pollutant}</strong>:
                </span>
                <span className="font-bold tabular-nums text-[13px]">
                  {formatIdNumber(tooltip.rawValue, 1)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-slate-300">
                <span>Peringkat kolom:</span>
                <span className="font-semibold tabular-nums">
                  #{tooltip.rank} dari {tooltip.activeCount} stasiun
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-slate-300">
                <span>Selisih vs DKI:</span>
                <span className="font-semibold tabular-nums">
                  {formatDeltaVsDki(tooltip.rawValue, tooltip.dkiMean)}
                </span>
              </div>

              <div className="text-[10px] text-[#64748b] dark:text-slate-400">
                Baku mutu ISPU: Baik ≤50 · Sedang 51–100 · Tidak Sehat &gt;100
              </div>
            </>
          ) : (
            <>
              <div className="font-bold text-[12px] border-b border-[#f1f5f9] dark:border-slate-700/70 pb-1.5">
                Rincian Kategori ISPU · {tooltip.subject}
              </div>
              <div className="space-y-1 text-[11px] tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[#475569] dark:text-slate-300">Baik</span>
                  <span className="font-semibold">
                    {formatIdNumber(tooltip.categories.baik, 0)} hari (
                    {formatPct(tooltip.categories.pct_baik, 1)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569] dark:text-slate-300">
                    Sedang
                  </span>
                  <span className="font-semibold">
                    {formatIdNumber(tooltip.categories.sedang, 0)} hari (
                    {formatPct(tooltip.categories.pct_sedang, 1)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569] dark:text-slate-300">
                    Tidak Sehat+
                  </span>
                  <span className="font-semibold text-rose-700 dark:text-rose-300">
                    {formatIdNumber(
                      tooltip.categories.tidak_sehat +
                        tooltip.categories.sangat_tidak_sehat,
                      0,
                    )}{" "}
                    hari (
                    {formatPct(tooltip.categories.pct_tidak_sehat_plus, 1)})
                  </span>
                </div>
              </div>
              <div className="pt-1 border-t border-[#f1f5f9] dark:border-slate-700/70 text-[10px] text-[#64748b] dark:text-slate-400 tabular-nums space-y-0.5">
                <div>
                  Total hari berlabel:{" "}
                  {formatIdNumber(tooltip.categories.total, 0)} hari
                </div>
                {tooltip.categories.sangat_tidak_sehat > 0 && (
                  <div className="font-semibold text-rose-700 dark:text-rose-300">
                    Catatan: termasuk{" "}
                    {formatIdNumber(tooltip.categories.sangat_tidak_sehat, 0)}{" "}
                    Sangat Tidak Sehat
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
