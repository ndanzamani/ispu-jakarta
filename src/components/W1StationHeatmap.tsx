import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PollutantKey, W1Station } from "../types/ispu";
import { formatIdNumber, formatPct } from "../utils/formatters";

interface W1StationHeatmapProps {
  stations: W1Station[];
  selectedStation: string;
  onSelectStation: (kode: string) => void;
}

const POLLUTANTS: PollutantKey[] = ["PM10", "PM2.5", "SO2", "CO", "O3", "NO2"];

const CLUSTER_BADGE: Record<
  "C1" | "C2" | "C3",
  { label: string; cls: string }
> = {
  C1: {
    label: "C1 (PM10 & CO)",
    cls: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700/50",
  },
  C2: {
    label: "C2 (Gas SO2/NO2)",
    cls: "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-700/50",
  },
  C3: {
    label: "C3 (PM2.5 & O3)",
    cls: "bg-red-50 text-red-900 border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-700/50",
  },
};

function heatCellStyle(norm: number): { bg: string; isStrong: boolean } {
  // Scale indigo/crimson intensity cleanly from 0..1
  const clamped = Math.max(0, Math.min(1, norm));
  const alpha = 0.08 + clamped * 0.62;
  return {
    bg: `rgba(57, 44, 205, ${alpha.toFixed(2)})`,
    isStrong: clamped >= 0.65,
  };
}

export function W1StationHeatmap({
  stations,
  selectedStation,
  onSelectStation,
}: W1StationHeatmapProps) {
  const [viewMode, setViewMode] = useState<"heatmap" | "stacked">("heatmap");

  const stackedData = [...stations]
    .sort(
      (a, b) =>
        b.categories.pct_tidak_sehat_plus - a.categories.pct_tidak_sehat_plus,
    )
    .map((st) => ({
      kode: st.kode,
      nama: st.nama,
      Baik: st.categories.pct_baik,
      Sedang: st.categories.pct_sedang,
      "Tidak Sehat+": st.categories.pct_tidak_sehat_plus,
    }));

  return (
    <div className="celestial-card p-5 flex flex-col gap-3.5 h-full">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-[15px] font-semibold text-[#001737]">
            {viewMode === "heatmap"
              ? "Heatmap Profil 6 Polutan per Stasiun SPKU"
              : "Proporsi Kategori ISPU per Stasiun (100%)"}
          </h3>
          <p className="text-[11px] text-[#76838f] mt-0.5">
            {viewMode === "heatmap"
              ? ""
              : "Diurutkan dari persentase hari Tidak Sehat+ tertinggi ke terendah"}
          </p>
        </div>

        <div className="inline-flex rounded-[3px] bg-[#f2f7f8] p-0.5 border border-[#e7eaed] shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("heatmap")}
            className={`px-2.5 py-1 rounded-[2px] text-[11px] font-semibold cursor-pointer ${
              viewMode === "heatmap"
                ? "bg-[#392ccd] text-white"
                : "text-[#76838f]"
            }`}
          >
            Heatmap 6 Polutan
          </button>
          <button
            type="button"
            onClick={() => setViewMode("stacked")}
            className={`px-2.5 py-1 rounded-[2px] text-[11px] font-semibold cursor-pointer ${
              viewMode === "stacked"
                ? "bg-[#392ccd] text-white"
                : "text-[#76838f]"
            }`}
          >
            Proporsi Kategori
          </button>
        </div>
      </div>

      {viewMode === "heatmap" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#e8eff9] text-[11px] text-[#76838f] uppercase">
                <th className="py-2 pr-2 text-left font-semibold">Stasiun</th>
                <th className="py-2 px-2 text-left font-semibold">Klaster</th>
                {POLLUTANTS.map((p) => (
                  <th key={p} className="py-2 px-1.5 text-center font-semibold">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8eff9]">
              {stations.map((st) => {
                const selected = st.kode === selectedStation;
                const badge = CLUSTER_BADGE[st.cluster];
                return (
                  <tr
                    key={st.kode}
                    onClick={() => onSelectStation(st.kode)}
                    className={`cursor-pointer transition-colors ${
                      selected ? "bg-[#e8eff9]/80" : "hover:bg-[#eaeaf1]/60"
                    }`}
                  >
                    <td className="py-2.5 pr-2 font-semibold text-[#001737] whitespace-nowrap">
                      {st.nama}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-[3px] text-[10px] font-semibold border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    {POLLUTANTS.map((p) => {
                      const raw = st.means_raw[p];
                      const norm = st.means_norm[p];
                      const cell = heatCellStyle(norm);
                      return (
                        <td key={p} className="py-1.5 px-1">
                          <div
                            title={`${st.nama} — ${p}: rata-rata ${formatIdNumber(raw)} (indeks ${formatIdNumber(norm, 2)})`}
                            className={`rounded-[3px] px-2 py-1.5 text-center tabular-nums font-semibold ${
                              cell.isStrong
                                ? "text-white"
                                : "text-[#001737] dark:text-slate-100"
                            }`}
                            style={{ backgroundColor: cell.bg }}
                          >
                            {st.categories.total > 0
                              ? formatIdNumber(raw)
                              : "—"}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-[245px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={stackedData}
              margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e8eff9"
                horizontal={false}
              />
              <XAxis
                type="number"
                domain={[0, 100]}
                unit="%"
                tick={{ fontSize: 10, fill: "#76838f" }}
              />
              <YAxis
                type="category"
                dataKey="kode"
                width={46}
                tick={{ fontSize: 11, fill: "#001737", fontWeight: 700 }}
              />
              <Tooltip
                formatter={(v: number, name: string) => [formatPct(v, 1), name]}
                contentStyle={{
                  borderRadius: "4px",
                  borderColor: "#e7eaed",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <Bar
                dataKey="Baik"
                stackId="cat"
                fill="#17c964"
                isAnimationActive={false}
              />
              <Bar
                dataKey="Sedang"
                stackId="cat"
                fill="#392ccd"
                isAnimationActive={false}
              />
              <Bar
                dataKey="Tidak Sehat+"
                stackId="cat"
                fill="#f2125e"
                radius={[0, 3, 3, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Explicit Semantic Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50">
          <span className="w-3 h-3 rounded-full bg-[#F59E0B] shrink-0" />
          <span className="font-semibold text-amber-900 dark:text-amber-200">
            C1 — PM10 &amp; CO Tinggi (DKI1, DKI4)
          </span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50">
          <span className="w-3 h-3 rounded-full bg-[#10B981] shrink-0" />
          <span className="font-semibold text-emerald-900 dark:text-emerald-200">
            C2 — Sedang / Dominan Gas (SO2 &amp; NO2) (DKI2, DKI3)
          </span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] bg-red-50/70 dark:bg-red-950/40 border border-red-200 dark:border-red-700/50">
          <span className="w-3 h-3 rounded-full bg-[#EF4444] shrink-0" />
          <span className="font-semibold text-red-900 dark:text-red-200">
            C3 — PM2.5 &amp; O3 Tinggi / Kritis (DKI5)
          </span>
        </div>
      </div>
    </div>
  );
}
