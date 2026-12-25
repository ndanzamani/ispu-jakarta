import * as XLSX from 'xlsx';
import type { PollutantKey, W3Cluster, W3DailyRecord } from '../types/ispu';
import { MONTH_OPTIONS } from './dashboardFilters';

export interface ImportSummary {
  records: W3DailyRecord[];
  addedCount: number;
  skippedCount: number;
  yearsAdded: string[];
  fileName: string;
}

const POLLUTANT_ORDER: PollutantKey[] = ['PM10', 'PM2.5', 'SO2', 'CO', 'O3', 'NO2'];
// JS Date.getDay(): 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
const JS_WEEKDAY_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[\s.-]+/g, '_');
}

function detectDelimiter(headerLine: string): string {
  const candidates = [',', ';', '\t'];
  let best = ',';
  let bestCount = -1;
  for (const delim of candidates) {
    const count = headerLine.split(delim).length;
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function normalizeStationCode(raw: unknown): string | null {
  if (raw == null) return null;
  const text = String(raw).trim().toUpperCase();
  const match = text.match(/DKI\s*([1-5])/);
  if (match) return `DKI${match[1]}`;
  if (/^[1-5]$/.test(text)) return `DKI${text}`;
  return null;
}

function parseNumber(raw: unknown, allowCommaDecimal: boolean): number | null {
  if (raw == null) return null;
  let text = String(raw).trim();
  if (!text || text === '-' || text === '---' || text.toLowerCase() === 'null' || text.toLowerCase() === 'nan') {
    return null;
  }
  if (allowCommaDecimal && text.includes(',') && !text.includes('.')) {
    text = text.replace(',', '.');
  }
  const num = Number(text);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function formatIsoDate(year: number, month: number, day: number): string | null {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseExcelSerialDate(raw: unknown): string | null {
  let serial: number | null = null;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    serial = raw;
  } else if (typeof raw === 'string' && /^\d{5}(\.\d+)?$/.test(raw.trim())) {
    serial = Number(raw.trim());
  }
  if (serial === null || serial < 20000 || serial > 100000) return null;
  const parsed = XLSX.SSF.parse_date_code(serial);
  if (!parsed || !parsed.y || !parsed.m || !parsed.d) return null;
  return formatIsoDate(parsed.y, parsed.m, parsed.d);
}

function parseDateFromRow(row: Record<string, unknown>): string | null {
  const directRaw = row.date ?? row.tanggal ?? row.tgl;
  if (directRaw instanceof Date && !Number.isNaN(directRaw.getTime())) {
    return formatIsoDate(
      directRaw.getFullYear(),
      directRaw.getMonth() + 1,
      directRaw.getDate(),
    );
  }
  if (directRaw != null) {
    const serialIso = parseExcelSerialDate(directRaw);
    if (serialIso) return serialIso;

    const text = String(directRaw).trim();
    // YYYY-MM-DD or YYYY/MM/DD
    const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      return formatIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    }
    // DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmyMatch) {
      return formatIsoDate(Number(dmyMatch[3]), Number(dmyMatch[2]), Number(dmyMatch[1]));
    }
  }

  // Split fields: periode_data (YYYYMM) or tahun + bulan + tanggal
  const periodeNum = Number(row.periode_data);
  const yearVal =
    Number.isFinite(periodeNum) && periodeNum >= 199001
      ? Math.floor(periodeNum / 100)
      : Number(row.tahun ?? row.year);
  const monthVal =
    row.bulan != null
      ? Number(row.bulan)
      : row.month != null
        ? Number(row.month)
        : Number.isFinite(periodeNum) && periodeNum >= 199001
          ? periodeNum % 100
          : NaN;
  const dayVal = Number(row.tanggal ?? row.day ?? row.tanggal_int);

  if (Number.isFinite(yearVal) && Number.isFinite(monthVal) && Number.isFinite(dayVal)) {
    return formatIsoDate(Math.trunc(yearVal), Math.trunc(monthVal), Math.trunc(dayVal));
  }
  return null;
}

function deriveCategory(rawCat: unknown, maxIspu: number): string {
  if (rawCat != null) {
    const upper = String(rawCat).trim().toUpperCase();
    if (upper === 'BAIK' || upper === 'SEDANG' || upper === 'TIDAK SEHAT' || upper === 'SANGAT TIDAK SEHAT') {
      return upper;
    }
    if (upper === 'BERBAHAYA') return 'SANGAT TIDAK SEHAT';
  }
  if (maxIspu <= 50) return 'BAIK';
  if (maxIspu <= 100) return 'SEDANG';
  if (maxIspu <= 200) return 'TIDAK SEHAT';
  return 'SANGAT TIDAK SEHAT';
}

function deriveDominant(rawDom: unknown, values: number[]): PollutantKey {
  if (rawDom != null) {
    const norm = normalizeHeader(String(rawDom));
    if (norm === 'pm10' || norm === 'pm_sepuluh') return 'PM10';
    if (norm === 'pm25' || norm === 'pm2_5' || norm === 'pm_duakomalima') return 'PM2.5';
    if (norm === 'so2' || norm === 'sulfur_dioksida') return 'SO2';
    if (norm === 'co' || norm === 'karbon_monoksida') return 'CO';
    if (norm === 'o3' || norm === 'ozon') return 'O3';
    if (norm === 'no2' || norm === 'nitrogen_dioksida') return 'NO2';
  }
  let maxIdx = 0;
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] > values[maxIdx]) maxIdx = i;
  }
  return POLLUTANT_ORDER[maxIdx];
}

function classifyNearestCluster(values: number[], clusters: W3Cluster[]): 'C1' | 'C2' | 'C3' {
  // Use relative pollutant ratios to baseline C2/C1/C3 centroids for consistent cluster assignment
  let bestCluster: 'C1' | 'C2' | 'C3' = 'C1';
  let bestDist = Number.POSITIVE_INFINITY;

  for (const cl of clusters) {
    let dist = 0;
    for (let i = 0; i < POLLUTANT_ORDER.length; i += 1) {
      const key = POLLUTANT_ORDER[i];
      const scale = Math.max(1, cl.centroid_raw[key]);
      const diff = (values[i] - cl.centroid_raw[key]) / scale;
      dist += diff * diff;
    }
    if (dist < bestDist) {
      bestDist = dist;
      bestCluster = cl.cluster;
    }
  }
  return bestCluster;
}

function extractPollutantVector(
  row: Record<string, unknown>,
  allowCommaDecimal: boolean,
): number[] | null {
  // Supports pre-encoded array v: [PM10, PM2.5, SO2, CO, O3, NO2]
  if (Array.isArray(row.v) && row.v.length === 6) {
    const nums = row.v.map((val) => parseNumber(val, allowCommaDecimal));
    return nums.every((n) => n !== null) ? (nums as number[]) : null;
  }

  const aliasGroups: string[][] = [
    ['pm10', 'pm_10', 'pm_sepuluh'],
    ['pm25', 'pm2_5', 'pm_25', 'pm_2_5', 'pm_duakomalima'],
    ['so2', 'sulfur_dioksida'],
    ['co', 'karbon_monoksida'],
    ['o3', 'ozon'],
    ['no2', 'nitrogen_dioksida'],
  ];

  const values: number[] = [];
  for (const aliases of aliasGroups) {
    let found: number | null = null;
    for (const key of aliases) {
      if (key in row) {
        found = parseNumber(row[key], allowCommaDecimal);
        break;
      }
    }
    if (found === null) return null;
    values.push(Math.round(found));
  }
  return values;
}

function convertRowToRecord(
  rawRow: Record<string, unknown>,
  clusters: W3Cluster[],
  allowCommaDecimal: boolean,
): W3DailyRecord | null {
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    row[normalizeHeader(k)] = v;
  }

  const isoDate = parseDateFromRow(row);
  const kode = normalizeStationCode(row.kode ?? row.stasiun ?? row.station);
  const values = extractPollutantVector(row, allowCommaDecimal);

  if (!isoDate || !kode || !values) return null;

  const parsedMax = parseNumber(row.max ?? row.max_ispu, allowCommaDecimal);
  const maxVal = parsedMax && parsedMax > 0 ? Math.round(parsedMax) : Math.max(...values);
  const rawHari = row.hari != null ? String(row.hari).trim() : '';
  const dt = new Date(`${isoDate}T00:00:00Z`);
  const hari = JS_WEEKDAY_ID.includes(rawHari) ? rawHari : JS_WEEKDAY_ID[dt.getUTCDay()];

  const rawCluster = row.cluster != null ? String(row.cluster).trim().toUpperCase() : '';
  const cluster: 'C1' | 'C2' | 'C3' =
    rawCluster === 'C1' || rawCluster === 'C2' || rawCluster === 'C3'
      ? rawCluster
      : classifyNearestCluster(values, clusters);

  return {
    date: isoDate,
    hari,
    kode,
    v: values,
    max: maxVal,
    cluster,
    dom: deriveDominant(row.dom ?? row.critical ?? row.parameter_pencemar_kritis, values),
    cat: deriveCategory(row.cat ?? row.kategori ?? row.categori, maxVal),
  };
}

/**
 * Parse uploaded Excel (.xlsx/.xls), CSV, or JSON ISPU data into normalized daily records.
 */
export function parseImportedIspuFile(
  fileName: string,
  content: string | ArrayBuffer,
  clusters: W3Cluster[],
): ImportSummary {
  const lower = fileName.toLowerCase();
  let rawObjects: Array<Record<string, unknown>> = [];
  let allowCommaDecimal = false;

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    if (typeof content === 'string') {
      throw new Error('File Excel harus dibaca sebagai data biner (ArrayBuffer).');
    }
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(content, { type: 'array', cellDates: false });
    } catch {
      throw new Error('File Excel tidak valid atau tidak dapat dibaca.');
    }
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('File Excel tidak memiliki worksheet.');
    }
    const worksheet = workbook.Sheets[firstSheetName];
    rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: '',
    });
    if (rawObjects.length === 0) {
      throw new Error('Worksheet pertama pada file Excel kosong atau tidak memiliki baris data.');
    }
    allowCommaDecimal = true;
  } else {
    const textContent =
      typeof content === 'string'
        ? content
        : new TextDecoder('utf-8').decode(content);

    if (
      lower.endsWith('.json') ||
      textContent.trim().startsWith('{') ||
      textContent.trim().startsWith('[')
    ) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(textContent);
      } catch {
        throw new Error('File JSON tidak valid atau rusak.');
      }

      if (Array.isArray(parsed)) {
        rawObjects = parsed as Array<Record<string, unknown>>;
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        'daily_records' in parsed &&
        Array.isArray((parsed as { daily_records: unknown }).daily_records)
      ) {
        rawObjects = (parsed as { daily_records: Array<Record<string, unknown>> })
          .daily_records;
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        'wawasan3' in parsed &&
        typeof (
          parsed as { wawasan3?: { daily_records?: unknown } }
        ).wawasan3?.daily_records === 'object'
      ) {
        const inner = (
          parsed as { wawasan3: { daily_records: Array<Record<string, unknown>> } }
        ).wawasan3;
        rawObjects = inner.daily_records;
      } else {
        throw new Error(
          'Struktur JSON harus berupa array data harian atau objek dengan properti daily_records.',
        );
      }
    } else {
      const lines = textContent
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length < 2) {
        throw new Error('File CSV kosong atau tidak memiliki baris data.');
      }

      const delimiter = detectDelimiter(lines[0]);
      allowCommaDecimal = delimiter !== ',';
      const headers = parseCsvLine(lines[0], delimiter);

      for (let i = 1; i < lines.length; i += 1) {
        const cells = parseCsvLine(lines[i], delimiter);
        const obj: Record<string, unknown> = {};
        for (let c = 0; c < headers.length; c += 1) {
          obj[headers[c]] = cells[c] ?? '';
        }
        rawObjects.push(obj);
      }
    }
  }

  const records: W3DailyRecord[] = [];
  let skippedCount = 0;

  for (const obj of rawObjects) {
    const rec = convertRowToRecord(obj, clusters, allowCommaDecimal);
    if (rec) records.push(rec);
    else skippedCount += 1;
  }

  if (records.length === 0) {
    throw new Error(
      'Tidak ada baris valid yang dapat diimpor. Pastikan kolom tanggal, stasiun (DKI1–DKI5), dan 6 polutan (PM10, PM2.5, SO2, CO, O3, NO2) lengkap.',
    );
  }

  const yearsAdded = Array.from(new Set(records.map((r) => r.date.slice(0, 4)))).sort();
  return {
    records,
    addedCount: records.length,
    skippedCount,
    yearsAdded,
    fileName,
  };
}

/**
 * Merge imported records with baseline records, deduplicating by (date + station code).
 */
export function mergeDailyRecords(
  base: W3DailyRecord[],
  imported: W3DailyRecord[],
): W3DailyRecord[] {
  if (imported.length === 0) return base;
  const byKey = new Map<string, W3DailyRecord>();
  for (const rec of base) {
    byKey.set(`${rec.date}_${rec.kode}`, rec);
  }
  for (const rec of imported) {
    byKey.set(`${rec.date}_${rec.kode}`, rec);
  }
  return Array.from(byKey.values()).sort((a, b) =>
    a.date === b.date ? a.kode.localeCompare(b.kode) : a.date.localeCompare(b.date),
  );
}

export function extractAvailableYears(
  records: W3DailyRecord[],
  currentYear: number = new Date().getFullYear(),
): string[] {
  const yearSet = new Set<number>();
  for (const rec of records) {
    const yr = Number(rec.date.slice(0, 4));
    if (Number.isInteger(yr) && yr >= 1990 && yr <= 2100) yearSet.add(yr);
  }
  const minYear = yearSet.size > 0 ? Math.min(...yearSet) : currentYear;
  const maxYear = Math.max(
    currentYear,
    yearSet.size > 0 ? Math.max(...yearSet) : currentYear,
  );
  for (let y = minYear; y <= maxYear; y += 1) {
    yearSet.add(y);
  }
  return Array.from(yearSet)
    .sort((a, b) => a - b)
    .map(String);
}

export function computeDateRangeLabel(records: W3DailyRecord[]): string {
  if (records.length === 0) return 'Tidak ada data';
  let minDate = records[0].date;
  let maxDate = records[0].date;
  for (const rec of records) {
    if (rec.date < minDate) minDate = rec.date;
    if (rec.date > maxDate) maxDate = rec.date;
  }
  const formatMonthYear = (iso: string) => {
    const year = iso.slice(0, 4);
    const monthNum = Number(iso.slice(5, 7));
    const meta = MONTH_OPTIONS.find((m) => m.value === monthNum);
    return `${meta ? meta.short : iso.slice(5, 7)} ${year}`;
  };
  const start = formatMonthYear(minDate);
  const end = formatMonthYear(maxDate);
  return start === end ? start : `${start} – ${end}`;
}
