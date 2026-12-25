import { useRef } from "react";
import {
  Calendar,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  hasActiveGlobalFilter,
  MONTH_OPTIONS,
  WEEKDAY_ORDER,
  type GlobalFilters,
} from "../utils/dashboardFilters";
import { formatIdNumber } from "../utils/formatters";

export interface SidebarImportFeedback {
  type: "success" | "error";
  message: string;
  importedCount: number;
}

interface SidebarProps {
  filters: GlobalFilters;
  onChangeFilters: (next: GlobalFilters) => void;
  availableYears: string[];
  validCount: number;
  completeCount: number;
  hasAnyData: boolean;
  isBaseCleared: boolean;
  dateRangeLabel: string;
  onImportFile: (file: File) => void;
  onClearImport?: () => void;
  onClearAllData?: () => void;
  onRestoreBaseData?: () => void;
  importFeedback?: SidebarImportFeedback | null;
  collapsed?: boolean;
  onExpandSidebar?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  filters,
  onChangeFilters,
  availableYears,
  validCount,
  completeCount,
  hasAnyData,
  isBaseCleared,
  dateRangeLabel,
  onImportFile,
  onClearImport,
  onClearAllData,
  onRestoreBaseData,
  importFeedback = null,
  collapsed = false,
  onExpandSidebar,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const isFiltered = hasActiveGlobalFilter(filters);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    // Allow re-selecting the same filename cleanly
    e.target.value = "";
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#001737]/45 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,application/json"
        aria-label="Pilih File Import Data ISPU"
        onChange={handleFileChange}
        className="hidden"
      />

      <aside
        aria-label="Filter Sidebar"
        className={`fixed lg:sticky lg:top-[64px] lg:self-start lg:h-[calc(100vh-64px)] inset-y-0 left-0 z-40 lg:z-20 bg-white dark:bg-[#1b1b29] text-[#001737] dark:text-slate-200 border-r border-[#e7eaed] dark:border-[#2e3148] flex flex-col justify-between shrink-0 select-none transition-all duration-200 shadow-[6px_16px_31px_-18px_#b7bcd1] dark:shadow-none ${
          collapsed ? "lg:w-[74px]" : "lg:w-[255px]"
        } ${mobileOpen ? "translate-x-0 w-[255px]" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex-1 overflow-y-auto">
          {/* Mobile close row */}
          <div className="flex items-center justify-between px-5 pt-4 lg:hidden">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#76838f]">
              Filter Data
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup Filter"
              className="p-1 text-[#76838f] hover:text-[#001737] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {collapsed ? (
            <div className="py-5 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={onExpandSidebar}
                aria-label="Buka Panel Filter"
                title="Buka Filter Data"
                className="relative p-2.5 rounded-[4px] bg-[#f8fafd] dark:bg-[#25273a] border border-[#e7eaed] dark:border-[#2e3148] text-[#392ccd] dark:text-indigo-400 hover:bg-[#e8eff9] dark:hover:bg-[#2e3148] cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {isFiltered && (
                  <span className="w-2 h-2 rounded-full bg-[#f2125e] absolute -top-0.5 -right-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Import Data Cepat"
                title="Import Data (CSV / JSON)"
                className="p-2.5 rounded-[4px] bg-[#392ccd] text-white hover:bg-[#2f24aa] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="p-5 space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#e8eff9] dark:border-[#2e3148]">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#392ccd]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#001737] dark:text-white">
                    Filter Data
                  </span>
                </div>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeFilters({
                        year: "all",
                        month: "all",
                        weekday: "all",
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[11px] font-semibold text-[#001737] bg-[#e8eff9] hover:bg-[#dce6f5] dark:bg-[#2a2d42] dark:text-white dark:hover:bg-[#343852] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Filter
                  </button>
                )}
              </div>

              {/* Filter Tahun */}
              <div className="space-y-2">
                <label
                  htmlFor="sidebar-year-filter"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#76838f]"
                >
                  Tahun
                </label>
                <select
                  id="sidebar-year-filter"
                  aria-label="Filter Tahun"
                  value={filters.year}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, year: e.target.value })
                  }
                  className="w-full px-2.5 py-2 rounded-[3px] border border-[#e7eaed] dark:border-[#2e3148] text-xs text-[#001737] dark:text-slate-200 bg-white dark:bg-[#222436] cursor-pointer focus:outline-none focus:border-[#392ccd]"
                >
                  <option value="all">Semua Tahun</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Bulan */}
              <div className="space-y-2">
                <label
                  htmlFor="sidebar-month-filter"
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#76838f]"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Bulan</span>
                </label>
                <select
                  id="sidebar-month-filter"
                  aria-label="Filter Bulan"
                  value={
                    filters.month === "all" ? "ALL" : String(filters.month)
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeFilters({
                      ...filters,
                      month: val === "ALL" ? "all" : Number(val),
                    });
                  }}
                  className="w-full px-2.5 py-2 rounded-[3px] border border-[#e7eaed] dark:border-[#2e3148] text-xs text-[#001737] dark:text-slate-200 bg-white dark:bg-[#222436] cursor-pointer focus:outline-none focus:border-[#392ccd]"
                >
                  <option value="ALL">Semua Bulan (Jan–Des)</option>
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={String(m.value)}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Hari */}
              <div className="space-y-2">
                <label
                  htmlFor="sidebar-weekday-filter"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#76838f]"
                >
                  Hari
                </label>
                <select
                  id="sidebar-weekday-filter"
                  aria-label="Filter Hari"
                  value={filters.weekday === "all" ? "ALL" : filters.weekday}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeFilters({
                      ...filters,
                      weekday: val === "ALL" ? "all" : val,
                    });
                  }}
                  className="w-full px-2.5 py-2 rounded-[3px] border border-[#e7eaed] dark:border-[#2e3148] text-xs text-[#001737] dark:text-slate-200 bg-white dark:bg-[#222436] cursor-pointer focus:outline-none focus:border-[#392ccd]"
                >
                  <option value="ALL">Semua Hari (Sen–Min)</option>
                  {WEEKDAY_ORDER.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              {/* Active Data Summary */}
              <div className="p-3 rounded-[4px] bg-[#f8fafd] dark:bg-[#161724] border border-[#e7eaed] dark:border-[#2e3148]">
                <div className="text-[11px] text-[#76838f]">Cakupan Aktif</div>
                <div className="text-sm font-bold text-[#001737] dark:text-white mt-0.5 tabular-nums">
                  {formatIdNumber(validCount, 0)} observasi sah
                </div>
                <div className="text-[11px] text-[#76838f] mt-0.5 tabular-nums">
                  {formatIdNumber(completeCount, 0)} data harian lengkap 6
                  polutan
                </div>
                <div className="mt-2 pt-2 border-t border-[#e7eaed] dark:border-[#2e3148] text-[10px] font-medium text-[#475569] dark:text-slate-400">
                  Periode:{" "}
                  {!isFiltered
                    ? dateRangeLabel
                    : [
                        filters.year === "all" ? "Semua Tahun" : filters.year,
                        filters.month === "all"
                          ? null
                          : MONTH_OPTIONS.find((m) => m.value === filters.month)
                              ?.label,
                        filters.weekday === "all" ? null : filters.weekday,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                </div>
                {validCount === 0 && (
                  <p className="text-[10px] text-amber-700 dark:text-amber-300 mt-1.5 leading-snug">
                    Belum ada observasi untuk filter ini. Gunakan Import Data di
                    bawah jika ingin menambahkan data baru.
                  </p>
                )}
              </div>

              {/* Import & Reset Data Actions */}
              <div className="pt-4 border-t border-[#e8eff9] dark:border-[#2e3148] space-y-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[4px] bg-[#392ccd] hover:bg-[#2f24aa] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import Data</span>
                </button>
                <p className="text-[10px] text-[#76838f] dark:text-slate-400 leading-snug">
                  Format: Excel (.xlsx/.xls), CSV, atau JSON (kolom tanggal,
                  stasiun, 6 polutan)
                </p>

                {hasAnyData && onClearAllData && (
                  <button
                    type="button"
                    onClick={onClearAllData}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-[4px] border border-[#e2e8f0] dark:border-[#333856] bg-white dark:bg-[#222436] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 dark:hover:border-rose-800/60 text-[#475569] dark:text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Kosongkan Data</span>
                  </button>
                )}

                {isBaseCleared && onRestoreBaseData && (
                  <button
                    type="button"
                    onClick={onRestoreBaseData}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-[4px] border border-[#cbd5e1] dark:border-[#333856] bg-[#f8fafc] dark:bg-[#161724] hover:bg-[#e8eff9] dark:hover:bg-[#2a2d42] text-[#001737] dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Pulihkan Data Bawaan</span>
                  </button>
                )}

                {importFeedback && (
                  <div
                    role="status"
                    className={`p-2.5 rounded-[4px] border text-[11px] space-y-1.5 ${
                      importFeedback.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800/50 dark:text-emerald-200"
                        : "bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-800/50 dark:text-red-200"
                    }`}
                  >
                    <p className="leading-snug font-medium">
                      {importFeedback.message}
                    </p>
                    {importFeedback.importedCount > 0 && onClearImport && (
                      <button
                        type="button"
                        onClick={onClearImport}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold underline hover:opacity-80 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Hapus Data Impor
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Dataset Info */}
      </aside>
    </>
  );
}
