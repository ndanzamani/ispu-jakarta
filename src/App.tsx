import { useEffect, useMemo, useState } from "react";
import { Sidebar, type SidebarImportFeedback } from "./components/Sidebar";
import { PageContentHeader, TopHeader } from "./components/TopHeader";
import rawDashboardData from "./data/ispu_dashboard.json";
import { Wawasan1Page } from "./pages/Wawasan1Page";
import { Wawasan2Page } from "./pages/Wawasan2Page";
import { Wawasan3Page } from "./pages/Wawasan3Page";
import type { DashboardData, W3DailyRecord } from "./types/ispu";
import {
  buildFilteredMonths,
  buildFilteredStations,
  filterDailyRecords,
  hasActiveGlobalFilter,
  type GlobalFilters,
} from "./utils/dashboardFilters";
import {
  computeDateRangeLabel,
  extractAvailableYears,
  mergeDailyRecords,
  parseImportedIspuFile,
} from "./utils/importIspuData";

const dashboardData = rawDashboardData as DashboardData;

export function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [baseCleared, setBaseCleared] = useState(false);
  const [importedRecords, setImportedRecords] = useState<W3DailyRecord[]>([]);
  const [importFeedback, setImportFeedback] =
    useState<SidebarImportFeedback | null>(null);
  const [filters, setFilters] = useState<GlobalFilters>({
    year: "all",
    month: "all",
    weekday: "all",
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("dss-ispu-theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      window.localStorage.setItem(
        "dss-ispu-theme",
        darkMode ? "dark" : "light",
      );
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const allRecords = useMemo(
    () =>
      mergeDailyRecords(
        baseCleared ? [] : dashboardData.wawasan3.daily_records,
        importedRecords,
      ),
    [baseCleared, importedRecords],
  );

  const availableYears = useMemo(
    () => extractAvailableYears(allRecords),
    [allRecords],
  );

  const dateRangeLabel = useMemo(
    () => computeDateRangeLabel(allRecords),
    [allRecords],
  );

  const hasImported = importedRecords.length > 0;
  const isRecomputed = hasActiveGlobalFilter(filters) || hasImported || baseCleared;

  const filteredDaily = useMemo(
    () => filterDailyRecords(allRecords, filters),
    [allRecords, filters],
  );

  const validCount = useMemo(() => {
    if (baseCleared) {
      return filteredDaily.length;
    }
    if (!hasActiveGlobalFilter(filters)) {
      return dashboardData.summary.valid_rows + importedRecords.length;
    }
    if (filters.weekday === "all") {
      const trendValid = dashboardData.monthly_trend
        .filter((pt) => {
          if (filters.year !== "all" && String(pt.year) !== filters.year) {
            return false;
          }
          if (filters.month !== "all" && pt.month !== filters.month) {
            return false;
          }
          return true;
        })
        .reduce((sum, pt) => sum + pt.n_valid_ispu, 0);
      const importedMatched = filterDailyRecords(
        importedRecords,
        filters,
      ).length;
      return trendValid + importedMatched;
    }
    return filteredDaily.length;
  }, [baseCleared, filters, filteredDaily.length, importedRecords]);

  const showDec2025Warning =
    !baseCleared &&
    filters.year === "2025" &&
    filters.month === 12 &&
    validCount === 0;

  // Preserve 12-month seasonal context in Wawasan 2 when a specific month is selected
  const seasonalMonthlyFilters = useMemo<GlobalFilters>(
    () => ({ year: filters.year, month: "all", weekday: filters.weekday }),
    [filters.year, filters.weekday],
  );
  const seasonalDaily = useMemo(
    () => filterDailyRecords(allRecords, seasonalMonthlyFilters),
    [allRecords, seasonalMonthlyFilters],
  );
  const isSeasonalRecomputed =
    hasActiveGlobalFilter(seasonalMonthlyFilters) || hasImported || baseCleared;

  const filteredStations = useMemo(
    () =>
      buildFilteredStations(
        dashboardData,
        filters,
        filteredDaily,
        isRecomputed,
      ),
    [filters, filteredDaily, isRecomputed],
  );

  const filteredMonths = useMemo(
    () =>
      buildFilteredMonths(
        dashboardData,
        seasonalMonthlyFilters,
        seasonalDaily,
        isSeasonalRecomputed,
      ),
    [seasonalMonthlyFilters, seasonalDaily, isSeasonalRecomputed],
  );

  const readFileText = (file: File): Promise<string> => {
    if (typeof file.text === "function") {
      return file.text();
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Gagal membaca isi file impor."));
      reader.readAsText(file);
    });
  };

  const readFileBuffer = (file: File): Promise<ArrayBuffer> => {
    if (typeof file.arrayBuffer === "function") {
      return file.arrayBuffer();
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) {
          resolve(reader.result);
        } else {
          reject(new Error("Gagal membaca file Excel sebagai data biner."));
        }
      };
      reader.onerror = () => reject(new Error("Gagal membaca isi file impor."));
      reader.readAsArrayBuffer(file);
    });
  };

  const handleImportFile = async (file: File) => {
    try {
      const lowerName = file.name.toLowerCase();
      const content =
        lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")
          ? await readFileBuffer(file)
          : await readFileText(file);
      const result = parseImportedIspuFile(
        file.name,
        content,
        dashboardData.wawasan3.clusters,
      );
      const nextImported = mergeDailyRecords(importedRecords, result.records);
      setImportedRecords(nextImported);

      const skippedInfo =
        result.skippedCount > 0 ? ` (${result.skippedCount} dilewati)` : "";
      const yearText = result.yearsAdded.join(", ");
      setImportFeedback({
        type: "success",
        message: `+${result.addedCount} observasi (${yearText}) dari ${result.fileName}${skippedInfo}`,
        importedCount: nextImported.length,
      });
    } catch (err) {
      setImportFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal membaca file impor.",
        importedCount: importedRecords.length,
      });
    }
  };

  const handleClearImport = () => {
    const baseRecords = baseCleared ? [] : dashboardData.wawasan3.daily_records;
    const baseYears = extractAvailableYears(baseRecords);
    if (filters.year !== "all" && !baseYears.includes(filters.year)) {
      setFilters((prev) => ({ ...prev, year: "all" }));
    }
    setImportedRecords([]);
    setImportFeedback(null);
  };

  const handleClearAllData = () => {
    setBaseCleared(true);
    setImportedRecords([]);
    setFilters({ year: "all", month: "all", weekday: "all" });
    setImportFeedback({
      type: "success",
      message: "Semua data telah dikosongkan. Silakan impor file baru.",
      importedCount: 0,
    });
  };

  const handleRestoreBaseData = () => {
    setBaseCleared(false);
    setFilters({ year: "all", month: "all", weekday: "all" });
    setImportFeedback(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#13141f]">
      <TopHeader
        onBrandClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        onToggleMobileMenu={() => setMobileMenuOpen((o) => !o)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      />

      <div className="flex flex-1 min-w-0">
        <Sidebar
          filters={filters}
          onChangeFilters={setFilters}
          availableYears={availableYears}
          validCount={validCount}
          completeCount={filteredDaily.length}
          hasAnyData={allRecords.length > 0}
          isBaseCleared={baseCleared}
          dateRangeLabel={dateRangeLabel}
          onImportFile={handleImportFile}
          onClearImport={handleClearImport}
          onClearAllData={handleClearAllData}
          onRestoreBaseData={handleRestoreBaseData}
          importFeedback={importFeedback}
          collapsed={sidebarCollapsed}
          onExpandSidebar={() => setSidebarCollapsed(false)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 p-5 lg:p-7 max-w-[1440px] w-full mx-auto space-y-8">
            <PageContentHeader dateRangeLabel={dateRangeLabel} />

            {showDec2025Warning && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3 flex-wrap"
              >
                <div>
                  <strong className="font-semibold">
                    Data Desember 2025 belum tersedia.
                  </strong>{" "}
                  Cakupan dataset resmi adalah Januari 2024 – November 2025
                  (observasi aktif = 0).
                </div>
              </div>
            )}

            {/* Section 1: Klasterisasi Wilayah Stasiun (Wawasan 1 - Non-Map) */}
            <section
              id="section-wawasan1"
              aria-label="Klasterisasi Wilayah Stasiun Pemantau"
              className="scroll-mt-[84px]"
            >
              <Wawasan1Page stations={filteredStations} />
            </section>

            {/* Section 2: Pola Musim Bulanan (Wawasan 2) */}
            <section
              id="section-wawasan2"
              aria-label="Pola Musim Udara Kotor Bulanan"
              className="scroll-mt-[84px]"
            >
              <Wawasan2Page
                months={filteredMonths}
                activeMonthFilter={filters.month}
                activeYearFilter={filters.year}
              />
            </section>

            {/* Section 3: Kondisi Udara Harian (Wawasan 3) */}
            <section
              id="section-wawasan3"
              aria-label="Klasterisasi Kondisi Udara Harian"
              className="scroll-mt-[84px] pb-6"
            >
              <Wawasan3Page
                data={dashboardData}
                filteredDaily={filteredDaily}
                isRecomputed={isRecomputed}
              />
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
