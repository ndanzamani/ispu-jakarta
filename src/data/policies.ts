export interface PolicySection {
  heading: string;
  detail: string;
}

export interface ClusterPolicy {
  title: string;
  badgeLabel: string;
  color: string;
  summary: string;
  sections: PolicySection[];
}

export const W1_CLUSTER_POLICIES: Record<'C1' | 'C2' | 'C3', ClusterPolicy> = {
  C1: {
    title: 'Klaster C1 — PM10 & CO Tinggi (DKI1 & DKI4)',
    badgeLabel: 'Amber · PM10 & CO Dominan',
    color: '#F59E0B',
    summary:
      'Menyatukan pusat kepadatan lalu lintas (DKI1 Bundaran HI) dan koridor aktivitas/partikulat kasar (DKI4 Lubang Buaya) dengan karakter rata-rata PM10 (52,95) dan CO (17,40) tertinggi antar-klaster.',
    sections: [
      {
        heading: 'Penyamakan SOP Penanganan',
        detail:
          'Terapkan SOP pengendalian debu jalanan dan emisi kendaraan bermotor secara seragam di kedua wilayah, termasuk penyapuan basah jalan arteri dan penertiban kendaraan berat.',
      },
      {
        heading: 'Penyeimbangan Penempatan Patroli',
        detail:
          'Seimbangkan personel uji emisi terpadu dan patroli pengawasan pembakaran/konstruksi pada jam sibuk antara koridor pusat kota (DKI1) dan Jakarta Timur (DKI4).',
      },
      {
        heading: 'Standardisasi Pengadaan Sensor Tambahan',
        detail:
          'Prioritaskan pengadaan serta kalibrasi sensor partikulat PM10 (termasuk cadangan unit agar menekan missing PM10) dan sensor gas karbon monoksida (CO) berpresisi tinggi.',
      },
    ],
  },
  C2: {
    title: 'Klaster C2 — Sedang / Dominan Gas (SO2 & NO2) (DKI2 & DKI3)',
    badgeLabel: 'Hijau · Dominan Gas (84,4% Sedang)',
    color: '#10B981',
    summary:
      'Meskipun persentase hari Tidak Sehat+ paling rendah antar-klaster stasiun (7,4%), wilayah ini didominasi kategori Sedang (84,4%) dan mencatat konsentrasi rata-rata gas SO2 (47,24) dan NO2 (32,29) tertinggi.',
    sections: [
      {
        heading: 'Penyamakan SOP Penanganan',
        detail:
          'Berlakukan SOP pengawasan sumber emisi gas pembakaran stasioner dan koridor lalu lintas padat (industri/utilitas di utara dan kepadatan komuter di selatan), jangan menganggap wilayah ini bebas risiko.',
      },
      {
        heading: 'Penyeimbangan Penempatan Patroli',
        detail:
          'Arahkan tim pengawas penaatan baku mutu cerobong dan inspeksi gas buang secara berimbang di DKI2 Kelapa Gading dan DKI3 Jagakarsa saat indikator SO2/NO2 meningkat.',
      },
      {
        heading: 'Standardisasi Pengadaan Sensor Tambahan',
        detail:
          'Standarisasi pengadaan modul sensor gas SO2 dan NO2 serta perangkat stabilisasi data (DKI2 tercatat memiliki tingkat kekosongan sensor PM10 paling tinggi dan DKI3 pernah mencatat lonjakan NO2 = 202).',
      },
    ],
  },
  C3: {
    title: 'Klaster C3 — PM2.5 & O3 Tinggi / Paling Kritis (DKI5)',
    badgeLabel: 'Merah · Paling Kritis (16,3% Tidak Sehat)',
    color: '#EF4444',
    summary:
      'DKI5 Kebon Jeruk membentuk klaster tersendiri dengan beban partikulat halus PM2.5 (76,38) dan Ozon permukaan O3 (39,49) paling tinggi, menyumbang 114 hari Tidak Sehat (16,3%).',
    sections: [
      {
        heading: 'Penyamakan SOP Penanganan Prioritas Tinggi',
        detail:
          'Tetapkan SOP intervensi cepat khusus polutan halus PM2.5 dan prekursor ozon fotokimia (NOx/VOC) melalui pembatasan pembakaran terbuka dan kesiagaan water mist saat siang-sore hari.',
      },
      {
        heading: 'Penyeimbangan Penempatan Patroli',
        detail:
          'Tingkatkan porsi patroli gabungan DLH dan Dinas Perhubungan pada koridor Jakarta Barat dan perbatasan lintas wilayah pada puncak paparan siang hingga malam.',
      },
      {
        heading: 'Standardisasi Pengadaan Sensor Tambahan',
        detail:
          'Fokuskan pengadaan unit sensor PM2.5 dan analyzer Ozon (O3) sekunder sebagai titik pembanding serta kalibrasi berkala guna memastikan akurasi peringatan dini warga.',
      },
    ],
  },
};

export const W1_STATION_HIGHLIGHTS: Record<string, { focus: string; metricNote: string }> = {
  DKI1: {
    focus: 'Koridor Bundaran HI (Pusat Lalu Lintas)',
    metricNote: 'Mencatat rata-rata CO tertinggi di DKI Jakarta (18,41) dan 45 hari Tidak Sehat.',
  },
  DKI2: {
    focus: 'Koridor Kelapa Gading (Jakarta Utara)',
    metricNote: 'Memiliki rata-rata SO2 tinggi (46,52), 69 hari Tidak Sehat, dan 118 hari kekosongan sensor PM10.',
  },
  DKI3: {
    focus: 'Koridor Jagakarsa (Jakarta Selatan)',
    metricNote: 'Mencatat rata-rata NO2 tertinggi (43,06), SO2 tertinggi (47,97), dan 1 hari Sangat Tidak Sehat (NO2 = 202 pada 14 Feb 2024).',
  },
  DKI4: {
    focus: 'Koridor Lubang Buaya (Jakarta Timur)',
    metricNote: 'Mencatat rata-rata PM10 tertinggi (57,64, puncak 187) dan 80 hari Tidak Sehat.',
  },
  DKI5: {
    focus: 'Koridor Kebon Jeruk (Jakarta Barat)',
    metricNote: 'Stasiun paling kritis secara keseluruhan: 114 hari Tidak Sehat (16,3%), PM2.5 rata-rata 76,38, dan O3 rata-rata 39,49.',
  },
};

export const W2_SEASON_POLICIES: Record<'C1' | 'C2' | 'C3', ClusterPolicy> = {
  C1: {
    title: 'Fase C1 — Musim Kemarau / Udara Kotor (Mei–Oktober)',
    badgeLabel: 'Merah · Status Siaga Penuh (16,2% Tidak Sehat+)',
    color: '#EF4444',
    summary:
      'Enam bulan berturut-turut dengan akumulasi PM2.5 sangat tinggi (rata-rata 83,72) dan 296 kejadian Tidak Sehat+ (puncak Juni: 28,0%).',
    sections: [
      {
        heading: 'Kalender Siaga Polusi Tahunan',
        detail:
          'Aktifkan Status Siaga Udara Kotor mulai Mei hingga Oktober dengan pelaporan intensif mingguan dan protokol darurat khusus pada puncak Juni–Agustus.',
      },
      {
        heading: 'Pemusatan Anggaran & Armada Water Mist',
        detail:
          'Konsentrasikan alokasi anggaran operasional serta pengerahan penuh armada water mist generator gedung bertingkat dan penyemprotan jalan pada periode Mei–Oktober.',
      },
      {
        heading: 'Pengendalian Sumber Emisi Musim Kering',
        detail:
          'Terapkan larangan tegas pembakaran sampah terbuka dan intensifkan razia uji emisi selama periode minim pencucian atmosfer oleh hujan.',
      },
    ],
  },
  C2: {
    title: 'Fase C2 — Masa Peralihan Musim (April & November)',
    badgeLabel: 'Amber · Status Waspada / Transisi (4,5% Tidak Sehat+)',
    color: '#F59E0B',
    summary:
      'Bulan transisi (April menuju kemarau; November menuju hujan) dengan rata-rata PM2.5 sebesar 64,61 dan 4,5% hari Tidak Sehat+.',
    sections: [
      {
        heading: 'Kesiagaan Awal Mulai April',
        detail:
          'Jadikan April sebagai bulan pemanasan kalender siaga: selesaikan pemeliharaan seluruh pompa water mist generator, kendaraan patroli, dan kontrak anggaran sebelum Mei.',
      },
      {
        heading: 'Kalibrasi & Pemeliharaan SPKU',
        detail:
          'Lakukan kalibrasi menyeluruh sensor SPKU pada April dan audit pasca-musim kemarau pada November untuk menjamin keandalan data.',
      },
    ],
  },
  C3: {
    title: 'Fase C3 — Musim Hujan / Relatif Bersih (Jan, Feb, Mar, Des)',
    badgeLabel: 'Hijau · Pemeliharaan & Evaluasi (30,7% Baik)',
    color: '#10B981',
    summary:
      'Kualitas udara relatif lebih baik dengan 30,7% hari Baik dan PM2.5 rata-rata 52,52, meski tetap perlu mewaspadai lonjakan gas sesaat (1 hari Sangat Tidak Sehat pada Feb).',
    sections: [
      {
        heading: 'Efisiensi Anggaran Mitigasi Lapangan',
        detail:
          'Kurangi operasi penyemprotan water mist rutin untuk menghemat anggaran tahunan dan alihkan fokus ke pemeliharaan alat serta perencanaan strategis.',
      },
      {
        heading: 'Pengawasan Anomali Gas Non-Partikulat',
        detail:
          'Meski curah hujan menekan PM2.5, tetap pantau lonjakan sesaat gas NO2 dan SO2 di stasiun rawan seperti DKI3 pada jam lalu lintas padat.',
      },
    ],
  },
};

export const W3_DAILY_POLICIES: Record<'C2' | 'C1' | 'C3', ClusterPolicy> = {
  C2: {
    title: 'Profil Harian C2 — Kondisi Tinggi / Kritis (1.224 Hari · 39,1%)',
    badgeLabel: 'Merah · Waspada Partikulat & Ozon',
    color: '#EF4444',
    summary:
      'Lonjakan serentak PM2.5 (88,76), PM10 (56,79), CO (18,60), dan O3 (28,83), menyumbang 247 hari Tidak Sehat (20,2%). Proporsi C2 merata di semua hari (37,1%–40,8%), paling sering di Rabu (40,8%), Kamis (40,6%), dan Sabtu (40,0%, ISPU Tidak Sehat+ tertinggi 13,4%).',
    sections: [
      {
        heading: 'Peringatan Dini Berbasis Ambang PM2.5 (Senin–Minggu)',
        detail:
          'Karena risiko C2 merata sepanjang pekan (p = 0,976), protokol peringatan masker respirator (N95/KF94) tidak boleh menunggu hari kerja saja — aktifkan otomatis saat PM2.5 melewati ambang waspada, termasuk pada hari Sabtu.',
      },
      {
        heading: 'Intervensi Cepat di Titik Dominan (DKI1 & DKI5)',
        detail:
          'Operasikan water mist generator di koridor Jakarta Pusat (408 hari C2) dan Jakarta Barat (401 hari C2) serta dorong pengalihan mobilitas ke transportasi publik terutama pada puncak tengah pekan & akhir pekan.',
      },
    ],
  },
  C1: {
    title: 'Profil Harian C1 — Kondisi Sedang Dominan Gas SO2 & NO2 (1.061 Hari · 33,9%)',
    badgeLabel: 'Amber · Dominan Gas Pembakaran',
    color: '#F59E0B',
    summary:
      'Memiliki SO2 tertinggi (55,72) dan NO2 tertinggi (35,06) dengan PM2.5 menengah (70,58); 90,3% berlabel Sedang dan stabil 33,0%–34,7% sepanjang Senin–Minggu. Dominan di DKI3 (499) dan DKI2 (352).',
    sections: [
      {
        heading: 'Pengawasan Intensif Sumber Emisi Pembakaran',
        detail:
          'Kerahkan tim pengawasan pada sumber pembakaran industri/utilitas dan kemacetan kendaraan berbahan bakar solar/bensin yang memicu gas SO2 dan NO2 (termasuk puncak NO2 = 202 pada Rabu, 14 Feb 2024 di DKI3).',
      },
      {
        heading: 'Imbauan Kelompok Rentan Saluran Napas',
        detail:
          'Sampaikan imbauan bagi penderita asma dan ISPA untuk menghindari paparan langsung di dekat koridor jalan raya padat saat profil C1 terdeteksi.',
      },
    ],
  },
  C3: {
    title: 'Profil Harian C3 — Kondisi Rendah / Relatif Baik (847 Hari · 27,0%)',
    badgeLabel: 'Hijau · Kondisi Kondusif (0% Tidak Sehat)',
    color: '#10B981',
    summary:
      'Seluruh 6 parameter polutan berada pada level terendah (PM2.5 rata-rata 49,40) dengan 39,0% hari Baik dan 0% Tidak Sehat. Relatif paling sering muncul di awal pekan: Senin (29,4% · 14,0% Baik) dan Selasa (29,0%).',
    sections: [
      {
        heading: 'Publikasi Aktivitas Aman & Baseline Pemantauan',
        detail:
          'Informasikan status kualitas udara kondusif kepada masyarakat (khususnya periode awal pekan & musim hujan seperti Maret 2025) melalui kanal resmi DLH sebagai tolok ukur baseline kebijakan.',
      },
      {
        heading: 'Pemeliharaan Rutin Tanpa Intervensi Darurat',
        detail:
          'Tidak diperlukan pengerahan water mist darurat; fokuskan sumber daya ke patroli preventif rutin dan verifikasi data SPKU.',
      },
    ],
  },
};
