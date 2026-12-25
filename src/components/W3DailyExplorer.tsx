import { useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import type { DashboardData, PollutantKey, W3DailyRecord } from "../types/ispu";
import { formatIdNumber, formatPct } from "../utils/formatters";

interface W3DailyExplorerProps {
  data: DashboardData;
  records: W3DailyRecord[];
  isFiltered: boolean;
}

type SortMode = "date_desc" | "date_asc" | "max_desc" | "max_asc";

const PAGE_SIZE = 15;
const STATIONS = ["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"];
const POLLUTANT_ORDER: PollutantKey[] = [
  "PM10",
  "PM2.5",
  "SO2",
  "CO",
  "O3",
  "NO2",
];

function clusterBadgeClass(cluster: "C1" | "C2" | "C3"): string {
  if (cluster === "C2")
    return "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-200 dark:border-red-700/50";
  if (cluster === "C1")
    return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-700/50";
  return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-700/50";
}

function clusterShortName(cluster: "C1" | "C2" | "C3"): string {
  if (cluster === "C2") return "C2 · Tinggi";
  if (cluster === "C1") return "C1 · Sedang";
  return "C3 · Rendah";
}

export function W3DailyExplorer({
  data,
  records,
  isFiltered,
}: W3DailyExplorerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [stationFilter, setStationFilter] = useState<string>("ALL");
  const [clusterFilter, setClusterFilter] = useState<string>("ALL");
  const [dominantFilter, setDominantFilter] = useState<string>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("date_desc");
  const [page, setPage] = useState(1);

  const stationNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of data.wawasan1.stations) map[s.kode] = s.nama;
    return map;
  }, [data.wawasan1.stations]);

  const extremes = useMemo(() => {
    if (!isFiltered) return data.wawasan3.extremes;
    const byWorst = [...records].sort(
      (a, b) =>
        b.max - a.max || b.v[1] - a.v[1] || a.date.localeCompare(b.date),
    );
    const byCleanest = [...records].sort((a, b) => {
      const sumA = a.v.reduce((acc, n) => acc + n, 0);
      const sumB = b.v.reduce((acc, n) => acc + n, 0);
      return a.max - b.max || sumA - sumB || a.date.localeCompare(b.date);
    });
    const toExtreme = (r: W3DailyRecord) => ({
      date: r.date,
      hari: r.hari,
      kode: r.kode,
      nama: stationNameMap[r.kode] ?? r.kode,
      cluster: r.cluster,
      short_label: clusterShortName(r.cluster),
      kategori: r.cat,
      max_ispu: r.max,
      dominant: r.dom,
      values: r.v,
    });
    return {
      worst_days: byWorst.slice(0, 5).map(toExtreme),
      cleanest_days: byCleanest.slice(0, 5).map(toExtreme),
    };
  }, [data.wawasan3.extremes, isFiltered, records, stationNameMap]);

  const dominantPollutants = useMemo(() => {
    if (!isFiltered) return data.wawasan3.dominant_pollutants;
    const n = records.length;
    const counts = new Map<PollutantKey, number>();
    for (const r of records) counts.set(r.dom, (counts.get(r.dom) ?? 0) + 1);
    return POLLUTANT_ORDER.map((p) => {
      const cnt = counts.get(p) ?? 0;
      return {
        pollutant: p,
        count: cnt,
        pct: n > 0 ? Number(((cnt / n) * 100).toFixed(1)) : 0,
      };
    });
  }, [data.wawasan3.dominant_pollutants, isFiltered, records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((rec) => {
      if (stationFilter !== "ALL" && rec.kode !== stationFilter) return false;
      if (clusterFilter !== "ALL" && rec.cluster !== clusterFilter)
        return false;
      if (dominantFilter !== "ALL" && rec.dom !== dominantFilter) return false;
      if (
        q &&
        !rec.date.includes(q) &&
        !rec.hari.toLowerCase().includes(q) &&
        !rec.kode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortMode === "date_asc")
        return a.date.localeCompare(b.date) || a.kode.localeCompare(b.kode);
      if (sortMode === "date_desc")
        return b.date.localeCompare(a.date) || a.kode.localeCompare(b.kode);
      if (sortMode === "max_desc")
        return b.max - a.max || b.v[1] - a.v[1] || b.date.localeCompare(a.date);
      const sumA = a.v.reduce((acc, n) => acc + n, 0);
      const sumB = b.v.reduce((acc, n) => acc + n, 0);
      return a.max - b.max || sumA - sumB || b.date.localeCompare(a.date);
    });
    return sorted;
  }, [
    records,
    searchQuery,
    stationFilter,
    clusterFilter,
    dominantFilter,
    sortMode,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredRecords.slice(startIdx, startIdx + PAGE_SIZE);

  const hasActiveLocalFilter =
    searchQuery.trim() !== "" ||
    stationFilter !== "ALL" ||
    clusterFilter !== "ALL" ||
    dominantFilter !== "ALL";

  const resetLocalFilters = () => {
    setSearchQuery("");
    setStationFilter("ALL");
    setClusterFilter("ALL");
    setDominantFilter("ALL");
    setSortMode("date_desc");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Extremes Cards: Top 5 Worst & Cleanest Days */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="celestial-card p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#001737]">
                5 Kejadian Harian Terparah
              </h3>
              <p className="text-xs text-[#76838f] mt-0.5">
                Berdasarkan ISPU Tertinggi
              </p>
            </div>
            <span className="w-8 h-8 rounded-[4px] bg-[#fde7ef] text-[#f2125e] flex items-center justify-center shrink-0">
              <TriangleAlert className="w-4 h-4" />
            </span>
          </div>
          <div className="space-y-2">
            {extremes.worst_days.length === 0 ? (
              <p className="text-xs text-[#76838f]">
                Tidak ada data pada filter ini.
              </p>
            ) : (
              extremes.worst_days.map((item, idx) => (
                <div
                  key={`${item.date}-${item.kode}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] bg-[#fde7ef]/45 dark:bg-red-950/30 border border-[#f2125e]/15 dark:border-red-800/40 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[#001737] mr-1.5">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-[#001737]">
                      {item.hari}, {item.date}
                    </span>
                    <span className="text-[#76838f]"> · {item.nama}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-[3px] bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-100 font-bold text-[11px]">
                      {item.dominant} = {item.max_ispu}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-[3px] border text-[10px] font-semibold ${clusterBadgeClass(item.cluster)}`}
                    >
                      {item.cluster}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="celestial-card p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#001737]">
                5 Kejadian Harian Terbersih
              </h3>
              <p className="text-xs text-[#76838f] mt-0.5">
                ISPU Maksimum Terendah
              </p>
            </div>
            <span className="w-8 h-8 rounded-[4px] bg-[#e6faf0] text-[#17c964] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div className="space-y-2">
            {extremes.cleanest_days.length === 0 ? (
              <p className="text-xs text-[#76838f]">
                Tidak ada data pada filter ini.
              </p>
            ) : (
              extremes.cleanest_days.map((item, idx) => (
                <div
                  key={`${item.date}-${item.kode}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] bg-[#e6faf0]/55 dark:bg-emerald-950/30 border border-[#17c964]/20 dark:border-emerald-800/40 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[#001737] mr-1.5">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-[#001737]">
                      {item.hari}, {item.date}
                    </span>
                    <span className="text-[#76838f]"> · {item.nama}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-[3px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-100 font-bold text-[11px]">
                      Max = {item.max_ispu} ({item.kategori})
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-[3px] border text-[10px] font-semibold ${clusterBadgeClass(item.cluster)}`}
                    >
                      {item.cluster}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Dominant Pollutant Distribution Filter Strip */}
      <div className="celestial-card p-4">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
          <div>
            <h3 className="text-xs font-bold text-[#001737] uppercase tracking-wider">
              Distribusi Polutan Dominan Harian (n ={" "}
              {formatIdNumber(records.length, 0)})
            </h3>
            <p className="text-[11px] text-[#76838f] mt-0.5">
              Klik salah satu polutan dominan untuk memfilter tabel harian di
              bawah.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDominantFilter("ALL");
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold border cursor-pointer transition-colors ${
              dominantFilter === "ALL"
                ? "bg-[#392ccd] text-white border-[#392ccd]"
                : "bg-[#f8fafd] text-[#001737] border-[#e7eaed] hover:bg-[#e8eff9]"
            }`}
          >
            Semua ({formatIdNumber(records.length, 0)})
          </button>
          {dominantPollutants.map((dp) => {
            const active = dominantFilter === dp.pollutant;
            return (
              <button
                key={dp.pollutant}
                type="button"
                onClick={() => {
                  setDominantFilter(dp.pollutant);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? "bg-[#392ccd] text-white border-[#392ccd]"
                    : "bg-[#f8fafd] text-[#001737] border-[#e7eaed] hover:bg-[#e8eff9]"
                }`}
              >
                {dp.pollutant}: {formatIdNumber(dp.count, 0)} (
                {formatPct(dp.pct, 1)})
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Bar + Daily Table */}
      <div className="celestial-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#76838f] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                id="w3-search-input"
                name="search"
                type="text"
                aria-label="Cari Tanggal atau Stasiun"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari tanggal / stasiun..."
                className="pl-8 pr-3 py-1.5 rounded-[3px] border border-[#e7eaed] text-xs text-[#001737] w-52 focus:outline-none focus:border-[#392ccd]"
              />
            </div>

            <select
              id="w3-station-filter"
              name="station"
              aria-label="Filter Stasiun"
              value={stationFilter}
              onChange={(e) => {
                setStationFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-[3px] border border-[#e7eaed] text-xs text-[#001737] bg-white"
            >
              <option value="ALL">Semua Stasiun</option>
              {STATIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              id="w3-cluster-filter"
              name="cluster"
              aria-label="Filter Klaster"
              value={clusterFilter}
              onChange={(e) => {
                setClusterFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-[3px] border border-[#e7eaed] text-xs text-[#001737] bg-white"
            >
              <option value="ALL">Semua Klaster</option>
              <option value="C2">C2 — Tinggi / Kritis</option>
              <option value="C1">C1 — Sedang (SO2 &amp; NO2)</option>
              <option value="C3">C3 — Rendah / Baik</option>
            </select>

            <div className="inline-flex items-center gap-1">
              <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[#76838f]" />
              <select
                id="w3-sort-select"
                name="sort"
                aria-label="Urutkan Data"
                value={sortMode}
                onChange={(e) => {
                  setSortMode(e.target.value as SortMode);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-[3px] border border-[#e7eaed] text-xs text-[#001737] bg-white"
              >
                <option value="date_desc">Tanggal Terbaru</option>
                <option value="date_asc">Tanggal Terlama</option>
                <option value="max_desc">ISPU Terparah Dulu</option>
                <option value="max_asc">ISPU Terbersih Dulu</option>
              </select>
            </div>

            {hasActiveLocalFilter && (
              <button
                type="button"
                onClick={resetLocalFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] text-xs font-semibold text-[#001737] bg-[#e8eff9] hover:bg-[#dce6f5] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Tabel
              </button>
            )}
          </div>

          <span className="text-xs text-[#76838f]">
            Menampilkan{" "}
            <strong className="text-[#001737]">
              {filteredRecords.length === 0 ? 0 : startIdx + 1}–
              {Math.min(startIdx + PAGE_SIZE, filteredRecords.length)}
            </strong>{" "}
            dari {formatIdNumber(filteredRecords.length, 0)} data
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e8eff9] text-[11px] text-[#76838f] uppercase">
                <th className="py-2.5 pr-2 font-semibold">Tanggal</th>
                <th className="py-2.5 px-2 font-semibold">Hari</th>
                <th className="py-2.5 px-2 font-semibold">Stasiun</th>
                <th className="py-2.5 px-2 text-right font-semibold">PM10</th>
                <th className="py-2.5 px-2 text-right font-semibold">PM2.5</th>
                <th className="py-2.5 px-2 text-right font-semibold">SO2</th>
                <th className="py-2.5 px-2 text-right font-semibold">CO</th>
                <th className="py-2.5 px-2 text-right font-semibold">O3</th>
                <th className="py-2.5 px-2 text-right font-semibold">NO2</th>
                <th className="py-2.5 px-2 text-right font-semibold">Max</th>
                <th className="py-2.5 px-2 font-semibold">Klaster</th>
                <th className="py-2.5 px-2 font-semibold">Kategori</th>
                <th className="py-2.5 pl-2 font-semibold">Dominan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8eff9]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-6 text-center text-[#76838f]">
                    Tidak ada data harian yang cocok dengan filter terpilih.
                  </td>
                </tr>
              ) : (
                pageRows.map((rec) => (
                  <tr
                    key={`${rec.date}-${rec.kode}`}
                    className="hover:bg-[#eaeaf1]/60"
                  >
                    <td className="py-2 pr-2 font-mono text-[11px] text-[#001737] whitespace-nowrap">
                      {rec.date}
                    </td>
                    <td className="py-2 px-2 font-medium text-[#001737]/80">
                      {rec.hari}
                    </td>
                    <td className="py-2 px-2 font-bold text-[#392ccd]">
                      {rec.kode}
                    </td>
                    {rec.v.map((val, idx) => (
                      <td
                        key={idx}
                        className="py-2 px-2 text-right tabular-nums text-[#001737]/80"
                      >
                        {val}
                      </td>
                    ))}
                    <td className="py-2 px-2 text-right font-bold text-[#001737] tabular-nums">
                      {rec.max}
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded-[3px] border text-[10px] font-semibold whitespace-nowrap ${clusterBadgeClass(rec.cluster)}`}
                      >
                        {clusterShortName(rec.cluster)}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-[11px] text-[#76838f] whitespace-nowrap">
                      {rec.cat}
                    </td>
                    <td className="py-2 pl-2 font-semibold text-[#001737]">
                      {rec.dom as PollutantKey}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-[#e8eff9] text-xs text-[#76838f]">
          <span>
            Halaman <strong className="text-[#001737]">{safePage}</strong> dari{" "}
            <strong className="text-[#001737]">{totalPages}</strong>
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] border border-[#e7eaed] bg-white text-[#001737] hover:bg-[#e8eff9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] border border-[#e7eaed] bg-white text-[#001737] hover:bg-[#e8eff9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Berikutnya
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
