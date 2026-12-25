export type PageId =
  | 'beranda'
  | 'wawasan1'
  | 'wawasan2'
  | 'wawasan3'
  | 'metodologi';

export type YearFilter = 'all' | string;

export type PollutantKey = 'PM10' | 'PM2.5' | 'SO2' | 'CO' | 'O3' | 'NO2';

export type PollutantVector = Record<PollutantKey, number>;

export interface CategoryStats {
  baik: number;
  sedang: number;
  tidak_sehat: number;
  sangat_tidak_sehat: number;
  total: number;
  pct_baik: number;
  pct_sedang: number;
  pct_tidak_sehat_plus: number;
}

export interface MonthlyTrendPoint {
  periode: string;
  year: number;
  month: number;
  label: string;
  full_label: string;
  mean_ispu: number;
  mean_pm25: number;
  pct_tidak_sehat_plus: number;
  n_valid_ispu: number;
}

export interface W1Station {
  kode: string;
  nama: string;
  lat: number;
  lng: number;
  cluster: 'C1' | 'C2' | 'C3';
  means_raw: PollutantVector;
  means_norm: PollutantVector;
  categories: CategoryStats;
}

export interface W1Cluster {
  cluster: 'C1' | 'C2' | 'C3';
  label: string;
  short_label: string;
  severity: string;
  color: string;
  members: string[];
  station_count: number;
  centroid_raw: PollutantVector;
  centroid_norm: PollutantVector;
  categories: CategoryStats;
}

export interface W2Month {
  bulan: number;
  nama_bulan: string;
  short_bulan: string;
  cluster: 'C1' | 'C2' | 'C3';
  means_raw: PollutantVector;
  means_norm: PollutantVector;
  categories: CategoryStats;
}

export interface W2Cluster {
  cluster: 'C1' | 'C2' | 'C3';
  label: string;
  short_label: string;
  color: string;
  months: number[];
  month_names: string[];
  month_count: number;
  centroid_raw: PollutantVector;
  centroid_norm: PollutantVector;
  categories: CategoryStats;
}

export interface W3Cluster {
  cluster: 'C1' | 'C2' | 'C3';
  label: string;
  short_label: string;
  color: string;
  count: number;
  pct_total: number;
  centroid_raw: PollutantVector;
  centroid_norm: PollutantVector;
  categories: CategoryStats;
  station_counts: Record<string, number>;
}

export interface W3StationComposition {
  kode: string;
  nama: string;
  C1: number;
  C2: number;
  C3: number;
  total: number;
  pct_C1: number;
  pct_C2: number;
  pct_C3: number;
}

export interface W3WeekdayComposition {
  hari: string;
  short_hari: string;
  C2: number;
  C1: number;
  C3: number;
  total: number;
  pct_C2: number;
  pct_C1: number;
  pct_C3: number;
  mean_pm25: number;
  mean_ispu: number;
  categories: CategoryStats;
}

export interface W3WeekdayStats {
  chi2: number;
  p_value: number;
  worst_c2_day: string;
  worst_pm25_day: string;
  worst_ispu_day: string;
  cleanest_day: string;
  lowest_c2_day: string;
}

export interface W3DominantPollutant {
  pollutant: PollutantKey;
  count: number;
  pct: number;
}

export interface W3ExtremeDay {
  date: string;
  hari: string;
  kode: string;
  nama: string;
  cluster: 'C1' | 'C2' | 'C3';
  short_label: string;
  kategori: string;
  max_ispu: number;
  dominant: PollutantKey;
  values: number[];
}

export interface W3DailyRecord {
  date: string;
  hari: string;
  kode: string;
  v: number[];
  max: number;
  cluster: 'C1' | 'C2' | 'C3';
  dom: PollutantKey;
  cat: string;
}

export interface ValidationPoint {
  k: number;
  sse: number;
  silhouette: number;
  optimal: boolean;
}

export interface DashboardData {
  summary: {
    raw_rows: number;
    valid_rows: number;
    invalid_date_rows: number;
    incomplete_rows_removed: number;
    complete_rows: number;
    pm25_mean: number;
    ispu_mean: number;
    date_range: string;
    critical_station: string;
    critical_station_pct: number;
    dirty_season_label: string;
    peak_month: string;
    peak_month_pct: number;
  };
  monthly_trend: MonthlyTrendPoint[];
  wawasan1: {
    n_stations: number;
    k: number;
    n_iter: number;
    sse: number;
    stations: W1Station[];
    clusters: W1Cluster[];
  };
  wawasan2: {
    n_months: number;
    k: number;
    n_iter: number;
    sse: number;
    months: W2Month[];
    clusters: W2Cluster[];
  };
  wawasan3: {
    n_rows: number;
    k: number;
    n_iter: number;
    sse: number;
    clusters: W3Cluster[];
    by_station: W3StationComposition[];
    by_weekday: W3WeekdayComposition[];
    weekday_stats: W3WeekdayStats;
    dominant_pollutants: W3DominantPollutant[];
    extremes: {
      worst_days: W3ExtremeDay[];
      cleanest_days: W3ExtremeDay[];
    };
    daily_records: W3DailyRecord[];
  };
  validation: {
    w1: ValidationPoint[];
    w2: ValidationPoint[];
    w3: ValidationPoint[];
  };
}
