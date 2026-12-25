import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { W1Station } from '../types/ispu';
import { formatIdNumber, formatPct } from '../utils/formatters';

interface JakartaMapProps {
  stations: W1Station[];
  selectedStation: string;
  onSelectStation: (kode: string) => void;
}

const CLUSTER_COLORS: Record<'C1' | 'C2' | 'C3', string> = {
  C1: '#F59E0B',
  C2: '#10B981',
  C3: '#EF4444',
};

const CLUSTER_EXPLICIT_NAMES: Record<'C1' | 'C2' | 'C3', string> = {
  C1: 'C1 — PM10 & CO Tinggi',
  C2: 'C2 — Sedang / Dominan Gas (SO2 & NO2)',
  C3: 'C3 — PM2.5 & O3 Tinggi (Paling Kritis)',
};

export function JakartaMap({ stations, selectedStation, onSelectStation }: JakartaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.CircleMarker>>({});

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    }).setView([-6.235, 106.835], 11);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri, OpenStreetMap contributors',
        maxZoom: 16,
      },
    ).addTo(map);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
      },
    ).addTo(map);

    if (stations.length > 0) {
      const bounds = L.latLngBounds(stations.map((s) => [s.lat, s.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    }

    mapRef.current = map;

    stations.forEach((st) => {
      const color = CLUSTER_COLORS[st.cluster];
      const isSelected = st.kode === selectedStation;
      const marker = L.circleMarker([st.lat, st.lng], {
        radius: isSelected ? 13 : 10,
        color: isSelected ? '#392ccd' : '#FFFFFF',
        weight: isSelected ? 3.5 : 2,
        fillColor: color,
        fillOpacity: 0.92,
      }).addTo(map);

      const tooltipHtml = `
        <div style="font-size:12px;line-height:1.4;min-width:195px">
          <div style="font-weight:700;color:#001737">${st.nama}</div>
          <div style="font-weight:600;color:${color === '#F59E0B' ? '#92400E' : color === '#10B981' ? '#065F46' : '#991B1B'};margin:2px 0">
            ${CLUSTER_EXPLICIT_NAMES[st.cluster]}
          </div>
          <div style="color:#76838f;font-size:11px">
            PM2.5: <b>${formatIdNumber(st.means_raw['PM2.5'])}</b> · SO2: <b>${formatIdNumber(st.means_raw.SO2)}</b> · NO2: <b>${formatIdNumber(st.means_raw.NO2)}</b><br/>
            Sedang: <b>${formatPct(st.categories.pct_sedang)}</b> · Tidak Sehat+: <b>${formatPct(st.categories.pct_tidak_sehat_plus)}</b>
          </div>
        </div>
      `;

      marker.bindTooltip(tooltipHtml, {
        direction: 'top',
        className: 'dlh-tooltip',
        opacity: 1,
      });

      marker.on('click', () => {
        onSelectStation(st.kode);
      });

      markersRef.current[st.kode] = marker;
    });

    return () => {
      markersRef.current = {};
      map.remove();
      mapRef.current = null;
    };
  }, [stations]);

  useEffect(() => {
    stations.forEach((st) => {
      const marker = markersRef.current[st.kode];
      if (!marker) return;
      const isSelected = st.kode === selectedStation;
      marker.setStyle({
        radius: isSelected ? 13 : 10,
        color: isSelected ? '#392ccd' : '#FFFFFF',
        weight: isSelected ? 3.5 : 2,
        fillColor: CLUSTER_COLORS[st.cluster],
        fillOpacity: 0.95,
      });
    });
  }, [selectedStation, stations]);

  return (
    <div className="celestial-card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="text-[15px] font-semibold text-[#001737]">
            Peta Sebaran Klaster SPKU DKI Jakarta
          </h3>
          <p className="text-[11px] text-[#76838f] mt-0.5">
            Klik titik stasiun di peta atau tombol di bawah untuk melihat profil &amp; rekomendasi SOP
          </p>
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {stations.map((st) => {
            const active = st.kode === selectedStation;
            return (
              <button
                key={st.kode}
                type="button"
                onClick={() => onSelectStation(st.kode)}
                className={`px-2.5 py-1 rounded-[3px] text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#392ccd] text-white border-[#392ccd]'
                    : 'bg-[#f8fafd] text-[#001737] border-[#e7eaed] hover:bg-[#e8eff9]'
                }`}
              >
                {st.kode}
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[275px] rounded-[4px] border border-[#e7eaed] relative z-0"
        aria-label="Peta Interaktif 5 Stasiun Pemantau Kualitas Udara DKI Jakarta"
      />

      {/* Explicit Semantic Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50">
          <span className="w-3 h-3 rounded-full bg-[#F59E0B] shrink-0" />
          <span className="font-semibold text-amber-900 dark:text-amber-200">C1 — PM10 &amp; CO Tinggi (DKI1, DKI4)</span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50">
          <span className="w-3 h-3 rounded-full bg-[#10B981] shrink-0" />
          <span className="font-semibold text-emerald-900 dark:text-emerald-200">
            C2 — Sedang / Dominan Gas (SO2 &amp; NO2) (DKI2, DKI3)
          </span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] bg-red-50/70 dark:bg-red-950/40 border border-red-200 dark:border-red-700/50">
          <span className="w-3 h-3 rounded-full bg-[#EF4444] shrink-0" />
          <span className="font-semibold text-red-900 dark:text-red-200">C3 — PM2.5 &amp; O3 Tinggi / Kritis (DKI5)</span>
        </div>
      </div>
    </div>
  );
}
