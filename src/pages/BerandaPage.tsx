import {
  Activity,
  CalendarRange,
  Database,
  MapPin,
  TrendingUp,
  Wind,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyTrendPoint } from "../types/ispu";
import type { FilteredKpiSummary } from "../utils/dashboardFilters";
import { formatIdNumber, summarizeTrendPeriod } from "../utils/formatters";

interface BerandaPageProps {
  kpis: FilteredKpiSummary;
  filteredTrend: MonthlyTrendPoint[];
}

export function BerandaPage({ kpis, filteredTrend }: BerandaPageProps) {
  const periodStats = summarizeTrendPeriod(filteredTrend);

  return (
    <div className="space-y-5">
      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="celestial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#76838f]">
              Total Observasi Sah
            </span>
            <span className="w-8 h-8 rounded-[4px] bg-[#e8eff9] text-[#392ccd] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-[#001737] mt-2">
            {kpis.totalLabel}
          </div>
          <p className="text-xs text-[#76838f] mt-1">{kpis.totalSub}</p>
        </div>

        <div className="celestial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#76838f]">
              Polutan Dominan
            </span>
            <span className="w-8 h-8 rounded-[4px] bg-[#fff4e5] text-[#ff8300] flex items-center justify-center">
              <Wind className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-[#001737] mt-2">
            {kpis.dominantPollutant}
          </div>
          <p className="text-xs text-[#76838f] mt-1">{kpis.dominantSub}</p>
        </div>

        <div className="celestial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#76838f]">
              Stasiun Paling Kritis
            </span>
            <span className="w-8 h-8 rounded-[4px] bg-[#fde7ef] text-[#f2125e] flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-[#001737] mt-2 truncate">
            {kpis.criticalStation}
          </div>
          <p className="text-xs text-[#76838f] mt-1">{kpis.criticalSub}</p>
        </div>

        <div className="celestial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#76838f]">
              Puncak Musim Kotor
            </span>
            <span className="w-8 h-8 rounded-[4px] bg-[#e6faf0] text-[#17c964] flex items-center justify-center">
              <CalendarRange className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-[#001737] mt-2">
            {kpis.peakLabel}
          </div>
          <p className="text-xs text-[#76838f] mt-1">{kpis.peakSub}</p>
        </div>
      </div>

      {/* Full-Width Trend Card */}
      <div className="celestial-card p-5 lg:p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#001737]">
              Tren Rata-Rata ISPU &amp; PM2.5 Bulanan
            </h3>
            <p className="text-xs text-[#76838f] mt-1">
              Menampilkan {filteredTrend.length} bulan · Evaluasi fluktuasi
              kualitas udara ambien lintas 5 SPKU
            </p>
          </div>
        </div>

        {/* Large Metric Strip above LineChart */}
        <div className="flex flex-wrap items-center gap-8 mb-5 pb-4 border-b border-[#e8eff9]">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#76838f] font-medium">
              <Activity className="w-3.5 h-3.5 text-[#392ccd]" />
              <span>Rata-rata ISPU</span>
            </div>
            <div className="text-2xl font-bold text-[#392ccd] mt-0.5 tabular-nums">
              {formatIdNumber(periodStats.avgIspu, 2)}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#76838f] font-medium">
              <Wind className="w-3.5 h-3.5 text-[#ff8300]" />
              <span>Rata-rata PM2.5</span>
            </div>
            <div className="text-2xl font-bold text-[#ff8300] mt-0.5 tabular-nums">
              {formatIdNumber(periodStats.avgPm25, 2)}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#76838f] font-medium">
              <TrendingUp className="w-3.5 h-3.5 text-[#f2125e]" />
              <span>Puncak Periode</span>
            </div>
            <div className="text-2xl font-bold text-[#f2125e] mt-0.5">
              {periodStats.peakLabel}
            </div>
          </div>
        </div>

        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={filteredTrend}
              margin={{ top: 10, right: 18, left: -8, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e8eff9"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#76838f" }}
                axisLine={{ stroke: "#e7eaed" }}
              />
              <YAxis
                domain={[0, 110]}
                tick={{ fontSize: 11, fill: "#76838f" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number, name: string) => [
                  formatIdNumber(value, 2),
                  name,
                ]}
                labelFormatter={(lbl) => `Periode: ${lbl}`}
                contentStyle={{
                  borderRadius: "4px",
                  borderColor: "#e7eaed",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(0, 23, 55, 0.08)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <ReferenceLine
                y={50}
                stroke="#17c964"
                strokeDasharray="4 4"
                label={{
                  value: "Batas Baik (50)",
                  position: "insideBottomRight",
                  fill: "#0d8240",
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={100}
                stroke="#f2125e"
                strokeDasharray="4 4"
                label={{
                  value: "Batas Tidak Sehat (100)",
                  position: "insideTopRight",
                  fill: "#b80b46",
                  fontSize: 10,
                }}
              />
              <Line
                type="monotone"
                dataKey="mean_ispu"
                name="Rata-rata ISPU (Max Bersih)"
                stroke="#392ccd"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#392ccd" }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="mean_pm25"
                name="Rata-rata PM2.5"
                stroke="#f2125e"
                strokeWidth={2.5}
                strokeDasharray="5 3"
                dot={{ r: 3, fill: "#f2125e" }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <p className="text-[11px] text-[#9a9ea2] mt-3">
          *Rata-rata ISPU mengecualikan 13 observasi kosong bernilai placeholder
          0; Desember hanya tersedia pada 2024.
        </p>
      </div>
    </div>
  );
}
