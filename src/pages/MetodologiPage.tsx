import { CheckCircle2, Database, FileCheck2, FileWarning, Filter, SlidersHorizontal } from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardData, ValidationPoint } from '../types/ispu';
import { formatIdNumber } from '../utils/formatters';

interface MetodologiPageProps {
  data: DashboardData;
}

function ValidationCurveCard({
  title,
  subtitle,
  points,
  optimalSse,
  optimalSil,
}: {
  title: string;
  subtitle: string;
  points: ValidationPoint[];
  optimalSse: string;
  optimalSil: string;
}) {
  return (
    <div className="celestial-card p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[#001737]">{title}</h3>
            <p className="text-[11px] text-[#76838f] mt-0.5">{subtitle}</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-[3px] text-[11px] font-bold bg-[#392ccd]/10 text-[#392ccd] border border-[#392ccd]/25 shrink-0">
            Optimal k = 3
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2.5 text-xs">
          <span className="px-2.5 py-1 rounded-[3px] bg-[#f8fafd] border border-[#e7eaed]">
            SSE (k=3): <strong className="text-[#392ccd]">{optimalSse}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-[3px] bg-[#e6faf0]/70 border border-[#17c964]/30">
            Silhouette: <strong className="text-[#0d8240]">{optimalSil}</strong>
          </span>
        </div>

        <div className="h-[200px] w-full mt-3">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={points} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8eff9" vertical={false} />
              <XAxis dataKey="k" tickFormatter={(k) => `k=${k}`} tick={{ fontSize: 11, fill: '#001737' }} />
              <YAxis yAxisId="sse" tick={{ fontSize: 10, fill: '#392ccd' }} />
              <YAxis
                yAxisId="sil"
                orientation="right"
                domain={[0, 0.6]}
                tick={{ fontSize: 10, fill: '#17c964' }}
              />
              <Tooltip
                formatter={(val: number, name: string) => [formatIdNumber(val, 3), name]}
                labelFormatter={(k) => `Jumlah Klaster k = ${k}`}
                contentStyle={{ borderRadius: '4px', borderColor: '#e7eaed', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <ReferenceLine yAxisId="sse" x={3} stroke="#f2125e" strokeDasharray="4 4" />
              <Line
                yAxisId="sse"
                type="monotone"
                dataKey="sse"
                name="SSE (Elbow)"
                stroke="#392ccd"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#392ccd' }}
                isAnimationActive={false}
              />
              <Line
                yAxisId="sil"
                type="monotone"
                dataKey="silhouette"
                name="Silhouette Score"
                stroke="#17c964"
                strokeWidth={2}
                dot={{ r: 3.5, fill: '#17c964' }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Compact Metric Table */}
      <table className="w-full text-[11px] text-left border-collapse mt-3">
        <thead>
          <tr className="border-b border-[#e8eff9] text-[#76838f]">
            <th className="py-1.5 font-semibold">k</th>
            <th className="py-1.5 text-right font-semibold">SSE</th>
            <th className="py-1.5 text-right font-semibold">Silhouette</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e8eff9]">
          {points.map((pt) => (
            <tr key={pt.k} className={pt.optimal ? 'bg-[#e8eff9]/80 font-bold text-[#392ccd]' : 'text-[#76838f]'}>
              <td className="py-1.5">
                k = {pt.k} {pt.optimal ? '★' : ''}
              </td>
              <td className="py-1.5 text-right">{formatIdNumber(pt.sse, 3)}</td>
              <td className="py-1.5 text-right">{formatIdNumber(pt.silhouette, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MetodologiPage({ data }: MetodologiPageProps) {
  const funnelSteps = [
    {
      step: '1. Data Mentah',
      val: formatIdNumber(data.summary.raw_rows, 0),
      desc: 'Baris harian ISPU Jan 2024 – Nov 2025 (8 variasi nama stasiun → 5 kode baku DKI1–DKI5).',
      icon: Database,
      iconBg: 'bg-[#e8eff9]',
      iconColor: 'text-[#392ccd]',
    },
    {
      step: '2. Validasi Kalender',
      val: formatIdNumber(data.summary.valid_rows, 0),
      desc: '1 baris tanggal tidak valid (DKI5, 31 Sep 2025) dibuang → tersisa 5 × 700 hari sah.',
      icon: FileCheck2,
      iconBg: 'bg-[#e6faf0]',
      iconColor: 'text-[#17c964]',
    },
    {
      step: '3. Seleksi Fitur & Skala',
      val: '6 Polutan [0–1]',
      desc: 'Hanya PM10, PM2.5, SO2, CO, O3, NO2 dinormalisasi Min-Max. Kolom max, kritis, kategori dikecualikan.',
      icon: SlidersHorizontal,
      iconBg: 'bg-[#fff4e5]',
      iconColor: 'text-[#ff8300]',
    },
    {
      step: '4. Matriks W3 Utuh',
      val: formatIdNumber(data.summary.complete_rows, 0),
      desc: 'W1 & W2 pakai seluruh sel non-kosong; W3 membuang 369 baris polutan kosong (termasuk 31 Sep).',
      icon: Filter,
      iconBg: 'bg-[#fde7ef]',
      iconColor: 'text-[#f2125e]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Data Preparation Funnel — 4 Beranda-style KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {funnelSteps.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="celestial-card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#76838f]">{item.step}</span>
                  <span
                    className={`w-8 h-8 rounded-[4px] ${item.iconBg} ${item.iconColor} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#001737] mt-2">{item.val}</div>
                <p className="text-xs text-[#76838f] mt-1 leading-snug">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3 Elbow & Silhouette Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ValidationCurveCard
          title="Klaster Wilayah Stasiun (n = 5)"
          subtitle="k = 2..4 (K-Means Min-Max, n_init = 20)"
          points={data.validation.w1}
          optimalSse="1,136"
          optimalSil="0,163"
        />
        <ValidationCurveCard
          title="Klaster Pola Musim Bulanan (n = 12)"
          subtitle="k = 2..5 (memisahkan fase peralihan Apr & Nov)"
          points={data.validation.w2}
          optimalSse="2,127"
          optimalSil="0,351"
        />
        <ValidationCurveCard
          title="Klaster Kondisi Udara Harian (n = 3.132)"
          subtitle="k = 2..8 (penurunan SSE melandai setelah k=3–4)"
          points={data.validation.w3}
          optimalSse="183,130"
          optimalSil="0,318"
        />
      </div>

      {/* Data Audit Notes */}
      <div className="celestial-card p-4 flex items-start gap-3">
        <FileWarning className="w-4 h-4 text-[#ff8300] shrink-0 mt-0.5" />
        <div className="text-xs text-[#76838f] space-y-1">
          <div className="font-bold text-[#001737] flex items-center gap-1.5">
            <span>Catatan Audit Integritas Data Mentah</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#17c964]" />
          </div>
          <p className="text-[11px] leading-relaxed">
            (1) Baris <code>max = 0</code> pada 13 observasi kosong tidak diikutkan dalam rata-rata tren ISPU
            Beranda. (2) Data Desember hanya tersedia untuk tahun 2024. (3) Pada file sumber mentah (yang juga
            menjadi acuan <code>Perhitungan-Manual.xlsx</code>), 31 baris Desember 2024 pada <code>DKI1</code>{' '}
            memiliki angka polutan identik dengan <code>DKI3</code> sementara label <code>kategori</code> aslinya
            tetap dipertahankan; baseline model tetap disinkronkan dengan <code>Perhitungan-Manual.xlsx</code>{' '}
            untuk keterlacakan laporan.
          </p>
        </div>
      </div>
    </div>
  );
}
