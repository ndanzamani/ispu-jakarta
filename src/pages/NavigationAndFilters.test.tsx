import * as XLSX from "xlsx";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../App";

describe("ISPU Udara Jakarta Unified Single-Page App", () => {
  it("renders filter-only sidebar and updates all visualizations reactively on Tahun, Bulan, Hari filters", () => {
    render(<App />);

    // 1. Only Wawasan 1, 2, 3 rendered, with strictly 1 visualization per Wawasan
    expect(
      screen.queryByText(/Tren Rata-Rata ISPU & PM2\.5 Bulanan/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("3.500")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Komposisi Kategori ISPU per Stasiun/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Kalender Pola Musim 12 Bulan/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Peringkat Hari Tidak Sehat\+/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/5 Kejadian Harian Terparah/i),
    ).not.toBeInTheDocument();

    expect(screen.getAllByText("DKI5 Kebon Jeruk").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /Heatmap Perbandingan Polutan Antar Stasiun \(5 SPKU\)/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        /Pengelompokan Dinamis \(K-Means k=3 · Mengikuti Filter Aktif\)/i,
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/^PM2\.5 Tinggi$/i)).toBeInTheDocument();
    expect(screen.getByText(/^CO Tinggi$/i)).toBeInTheDocument();
    expect(screen.getByText(/^SO2 Tinggi$/i)).toBeInTheDocument();
    expect(screen.getByText(/Rata-rata DKI Jakarta/i)).toBeInTheDocument();
    expect(screen.queryByText(/\bZona\b/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\bC[123]\s*·/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/stasiun serumpun/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Menonjol periode ini/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Pergeseran kelompok terdeteksi/i),
    ).not.toBeInTheDocument();

    expect(screen.getByText(/^Pola Musim Udara Bulanan$/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /^Profil Tingkat Keparahan & Polutan Dominan Harian$/i,
      ),
    ).toBeInTheDocument();

    // 2. Sidebar contains ONLY filters (no section/menu navigation items)
    const sidebar = screen.getByLabelText(/Filter Sidebar/i);
    expect(within(sidebar).getAllByText(/Filter Data/i).length).toBeGreaterThan(
      0,
    );
    expect(within(sidebar).queryByRole("navigation")).not.toBeInTheDocument();
    expect(
      within(sidebar).getByText(/3\.500 observasi sah/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/3\.132 data harian lengkap 6 polutan/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/Periode:\s*Jan 2024/i),
    ).toBeInTheDocument();

    // 3. Sidebar Filter Controls: Tahun (dropdown) -> Bulan -> Hari -> Reset
    const yearSelect = within(sidebar).getByLabelText(/Filter Tahun/i);
    expect(
      within(yearSelect).getByRole("option", { name: /^Semua Tahun$/i }),
    ).toBeInTheDocument();
    fireEvent.change(yearSelect, { target: { value: "2024" } });
    expect(
      within(sidebar).getByText(/1\.824 observasi sah/i),
    ).toBeInTheDocument();

    fireEvent.change(within(sidebar).getByLabelText(/Filter Bulan/i), {
      target: { value: "6" },
    });

    fireEvent.change(within(sidebar).getByLabelText(/Filter Hari/i), {
      target: { value: "Rabu" },
    });
    expect(
      within(sidebar).getByRole("button", { name: /Reset Filter/i }),
    ).toBeInTheDocument();

    // Reset filters restores full dataset
    fireEvent.click(
      within(sidebar).getByRole("button", { name: /Reset Filter/i }),
    );
    expect(
      within(sidebar).getByText(/3\.500 observasi sah/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/3\.132 data harian lengkap 6 polutan/i),
    ).toBeInTheDocument();

    // 4. Dark mode toggle
    fireEvent.click(
      screen.getByRole("button", { name: /Aktifkan Mode Gelap/i }),
    );
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    fireEvent.click(
      screen.getByRole("button", { name: /Aktifkan Mode Terang/i }),
    );
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("imports new ISPU data from sidebar and dynamically grows dropdown year options", async () => {
    render(<App />);

    const sidebar = screen.getByLabelText(/Filter Sidebar/i);
    const yearSelect = within(sidebar).getByLabelText(/Filter Tahun/i);
    const futureYear = String(new Date().getFullYear() + 2);

    const csvContent = [
      "tanggal,stasiun,pm10,pm2.5,so2,co,o3,no2,kategori",
      `${futureYear}-03-10,DKI5 Kebon Jeruk,65,92,40,18,45,30,TIDAK SEHAT`,
      `${futureYear}-03-11,DKI1 Bundaran HI,32,48,25,10,22,18,BAIK`,
    ].join("\n");

    const file = new File([csvContent], `ispu_${futureYear}.csv`, {
      type: "text/csv",
    });
    const fileInput = screen.getByLabelText(/Pilih File Import Data ISPU/i);
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(
      await within(sidebar).findByText(
        new RegExp(
          `\\+2 observasi \\(${futureYear}\\) dari ispu_${futureYear}\\.csv`,
          "i",
        ),
      ),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/3\.502 observasi sah/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/3\.134 data harian lengkap 6 polutan/i),
    ).toBeInTheDocument();

    fireEvent.change(yearSelect, { target: { value: futureYear } });
    expect(
      within(sidebar).getByText(/^2 observasi sah$/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/^2 data harian lengkap 6 polutan$/i),
    ).toBeInTheDocument();

    fireEvent.click(
      within(sidebar).getByRole("button", { name: /Hapus Data Impor/i }),
    );
    expect(
      within(yearSelect).queryByRole("option", { name: futureYear }),
    ).not.toBeInTheDocument();
  });

  it("renders Wawasan 3 raw ISPU horizontal bars, bottom strip legend, 2025 shift, and Dec 2025 alert", () => {
    render(<App />);

    const w3 = screen.getByLabelText(/Klasterisasi Kondisi Udara Harian/i);
    const sidebar = screen.getByLabelText(/Filter Sidebar/i);
    const yearSelect = within(sidebar).getByLabelText(/Filter Tahun/i);
    const monthSelect = within(sidebar).getByLabelText(/Filter Bulan/i);

    // 1. Default: raw ISPU 0-100 axis, ref lines 50 & 100, NO stacked bar box, 1-row legend strips, no C1/C2/C3
    expect(
      within(w3).getByText(/^Profil Tingkat Keparahan & Polutan Dominan Harian$/i),
    ).toBeInTheDocument();
    expect(
      within(w3).queryByText(/Komposisi Proporsi Hari Aktif/i),
    ).not.toBeInTheDocument();
    expect(within(w3).getByText(/^Batas Baik \(50\)$/i)).toBeInTheDocument();
    expect(
      within(w3).getByText(/^Batas Tidak Sehat \(100\)$/i),
    ).toBeInTheDocument();
    expect(
      within(w3).getByText(/^Hari Polusi Tinggi \(Partikulat & Ozon\)$/i),
    ).toBeInTheDocument();
    expect(
      within(w3).getByText(/^Hari Polusi Sedang \(Gas Pembakaran\)$/i),
    ).toBeInTheDocument();
    expect(
      within(w3).getByText(/^Hari Udara Relatif Baik$/i),
    ).toBeInTheDocument();
    expect(within(w3).queryByText(/\bC[123]\b/)).not.toBeInTheDocument();
    expect(
      within(w3).queryByText(/Indeks Ternormalisasi/i),
    ).not.toBeInTheDocument();

    // 2. Hover pollutant row
    const pm25Row = within(w3).getByRole("button", {
      name: /Detail parameter PM2\.5:/i,
    });
    fireEvent.mouseEnter(pm25Row);
    const rowTooltip = within(w3).getByRole("tooltip");
    expect(rowTooltip).toHaveTextContent(/Parameter Polutan: PM2\.5/i);
    expect(rowTooltip).toHaveTextContent(/88,8/);
    expect(rowTooltip).toHaveTextContent(/70,6/);
    expect(rowTooltip).toHaveTextContent(/49,4/);
    expect(rowTooltip).not.toHaveTextContent(/Indeks Ternormalisasi/i);
    fireEvent.mouseLeave(pm25Row);

    // 3. Filter Tahun = 2025 -> sidebar shows 1.656 valid / 1.452 complete
    fireEvent.change(yearSelect, { target: { value: "2025" } });
    expect(
      within(sidebar).getByText(/1\.656 observasi sah/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/1\.452 data harian lengkap 6 polutan/i),
    ).toBeInTheDocument();

    // 4. Filter Tahun = 2025 & Bulan = Desember -> alert banner, 0 observations, empty notice, legend stays visible
    fireEvent.change(monthSelect, { target: { value: "12" } });
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Data Desember 2025 belum tersedia/i,
    );
    expect(
      within(sidebar).getByText(/^0 observasi sah$/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/^0 data harian lengkap 6 polutan$/i),
    ).toBeInTheDocument();
    expect(
      within(w3).getByText(/Tidak ada data harian pada periode ini/i),
    ).toBeInTheDocument();
    expect(
      within(w3).getByText(/^Hari Udara Relatif Baik$/i),
    ).toBeInTheDocument();
  });

  it("updates Wawasan 1 clustered heatmap across Semua Tahun, 2024, 2025 shift, December 2025 empty state, and tooltips", () => {
    render(<App />);

    const sidebar = screen.getByLabelText(/Filter Sidebar/i);
    const yearSelect = within(sidebar).getByLabelText(/Filter Tahun/i);
    const monthSelect = within(sidebar).getByLabelText(/Filter Bulan/i);

    // 1. Default (Semua Tahun): legend, 3 default groups, DKI benchmark, no shift chip
    expect(
      screen.getByText(/Peringkat Nilai per Kolom:/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Terendah$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Tertinggi$/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Polutan penciri kelompok/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI5$/i)).toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI4, DKI1$/i)).toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI2, DKI3$/i)).toBeInTheDocument();
    expect(
      screen.getByText(/^Patokan pembanding lintas 5 SPKU$/i),
    ).toBeInTheDocument();

    // Hover pollutant cell (DKI5 PM2.5) and % Tidak Sehat+ (DKI3 includes 1 STS)
    const dki5Pm25Button = screen.getByRole("button", {
      name: /DKI5 Kebon Jeruk, kelompok PM2\.5 Tinggi, PM2\.5/i,
    });
    fireEvent.mouseEnter(dki5Pm25Button);
    const cellTooltip = screen.getByRole("tooltip");
    expect(cellTooltip).toHaveTextContent(/DKI5 Kebon Jeruk/i);
    expect(cellTooltip).toHaveTextContent(/Kelompok: PM2\.5 Tinggi/i);
    expect(cellTooltip).toHaveTextContent(/#1 dari 5 stasiun/i);
    expect(cellTooltip).toHaveTextContent(/vs rata-rata DKI/i);
    fireEvent.mouseLeave(dki5Pm25Button);

    const dki3PctButton = screen.getByRole("button", {
      name: /% Tidak Sehat\+ DKI3 Jagakarsa:/i,
    });
    fireEvent.mouseEnter(dki3PctButton);
    const ispuTooltip = screen.getByRole("tooltip");
    expect(ispuTooltip).toHaveTextContent(
      /Rincian Kategori ISPU · DKI3 Jagakarsa/i,
    );
    expect(ispuTooltip).toHaveTextContent(/Total hari berlabel:/i);
    expect(ispuTooltip).toHaveTextContent(/termasuk 1 Sangat Tidak Sehat/i);
    fireEvent.mouseLeave(dki3PctButton);

    // 2. Filter Tahun = 2024: baseline grouping preserved
    fireEvent.change(yearSelect, { target: { value: "2024" } });
    expect(screen.getByText(/Anggota: DKI5$/i)).toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI4, DKI1$/i)).toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI2, DKI3$/i)).toBeInTheDocument();

    // 3. Filter Tahun = 2025: groups shift dynamically without status/shift chips
    fireEvent.change(yearSelect, { target: { value: "2025" } });
    expect(
      screen.queryByText(/Pergeseran kelompok terdeteksi:/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI5$/i)).toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI4, DKI2$/i)).toBeInTheDocument();
    expect(screen.getByText(/Anggota: DKI1, DKI3$/i)).toBeInTheDocument();
    expect(screen.queryByText(/\bZona\b/i)).not.toBeInTheDocument();

    // 4. Filter Tahun = 2025 & Bulan = Desember -> empty state without crash
    fireEvent.change(monthSelect, { target: { value: "12" } });
    expect(
      screen.getByText(/Tidak ada data untuk filter ini/i),
    ).toBeInTheDocument();
  });

  it("renders Wawasan 2 seasonal combo chart, handles pollutant switch, 2025 N/A December, and month highlight", () => {
    render(<App />);

    const w2 = screen.getByLabelText(/Pola Musim Udara Kotor Bulanan/i);
    const sidebar = screen.getByLabelText(/Filter Sidebar/i);
    const yearSelect = within(sidebar).getByLabelText(/Filter Tahun/i);
    const monthSelect = within(sidebar).getByLabelText(/Filter Bulan/i);

    // 1. Default: title, no C1/C2/C3 codes, both ref lines, 0%-40% right axis, bottom legend
    expect(
      within(w2).getByText(/^Pola Musim Udara Bulanan$/i),
    ).toBeInTheDocument();
    expect(
      within(w2).getByText(/Rata-rata PM2\.5 \(ISPU\)/i),
    ).toBeInTheDocument();
    expect(within(w2).getByText(/^Batas Baik \(50\)$/i)).toBeInTheDocument();
    expect(
      within(w2).getByText(/^Batas Tidak Sehat \(100\)$/i),
    ).toBeInTheDocument();
    expect(within(w2).getByText(/^40%$/)).toBeInTheDocument();
    expect(within(w2).getByText(/^0%$/)).toBeInTheDocument();
    expect(
      within(w2).getByText(/Musim Udara Kotor \(Kemarau\)/i),
    ).toBeInTheDocument();
    expect(
      within(w2).getByText(/Garis % Hari Tidak Sehat\+ \(Sumbu Kanan\)/i),
    ).toBeInTheDocument();
    expect(within(w2).queryByText(/\bC[123]\b/)).not.toBeInTheDocument();

    // 2. Switch pollutant dropdown to SO2 -> adaptive scale (0-60), ref 50 kept, ref 100 hidden, tooltip bolds SO2
    const pollutantSelect = within(w2).getByLabelText(/Pilih Polutan/i);
    fireEvent.change(pollutantSelect, { target: { value: "SO2" } });
    expect(
      within(w2).getByText(/Rata-rata SO2 \(ISPU\)/i),
    ).toBeInTheDocument();
    expect(within(w2).getByText(/^60$/)).toBeInTheDocument();
    expect(within(w2).getByText(/^Batas Baik \(50\)$/i)).toBeInTheDocument();
    expect(
      within(w2).queryByText(/^Batas Tidak Sehat \(100\)$/i),
    ).not.toBeInTheDocument();

    const junZone = within(w2).getByRole("button", { name: /Detail Juni/i });
    fireEvent.mouseEnter(junZone);
    const junTooltip = within(w2).getByRole("tooltip");
    expect(junTooltip).toHaveTextContent(/Musim Udara Kotor \(Kemarau\)/i);
    expect(junTooltip).toHaveTextContent(/n = 300 observasi/i);
    const so2Row = within(junTooltip).getByText("SO2").closest("div");
    expect(so2Row?.className).toContain("font-bold");
    fireEvent.mouseLeave(junZone);

    // 3. Filter Tahun = 2025 -> December shows N/A box and missing-data tooltip
    fireEvent.change(yearSelect, { target: { value: "2025" } });
    expect(within(w2).getByText(/^N\/A$/)).toBeInTheDocument();
    const desZone = within(w2).getByRole("button", {
      name: /Desember 2025: data belum tersedia/i,
    });
    fireEvent.mouseEnter(desZone);
    const desTooltip = within(w2).getByRole("tooltip");
    expect(desTooltip).toHaveTextContent(/Data Desember 2025 belum tersedia/i);
    expect(desTooltip).toHaveTextContent(
      /Cakupan dataset resmi: Januari 2024 – November 2025\./i,
    );
    fireEvent.mouseLeave(desZone);

    // 4. Reset Tahun = Semua, Filter Bulan = Juni -> all 12 months rendered, Juni highlighted, others dimmed
    fireEvent.change(yearSelect, { target: { value: "all" } });
    fireEvent.change(pollutantSelect, { target: { value: "PM2.5" } });
    fireEvent.change(monthSelect, { target: { value: "6" } });
    expect(within(w2).getByText(/^Jan$/)).toBeInTheDocument();
    expect(within(w2).getByText(/^Des$/)).toBeInTheDocument();
    expect(within(w2).getByText("89,8")).toBeInTheDocument();
    expect(within(w2).queryByText("51,7")).not.toBeInTheDocument();
  });

  it("supports Kosongkan Data, importing Excel (.xlsx) on an empty board, and restoring baseline data", async () => {
    render(<App />);

    const sidebar = screen.getByLabelText(/Filter Sidebar/i);

    // 1. Click Kosongkan Data
    fireEvent.click(
      within(sidebar).getByRole("button", { name: /Kosongkan Data/i }),
    );
    expect(
      within(sidebar).getByText(/^0 observasi sah$/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/^0 data harian lengkap 6 polutan$/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tidak ada data untuk filter ini/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tidak ada data bulanan untuk ditampilkan/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tidak ada data harian pada periode ini/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("button", { name: /Pulihkan Data Bawaan/i }),
    ).toBeInTheDocument();

    // 2. Import an Excel (.xlsx) file while cleared -> shows ONLY imported data
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      {
        tanggal: "2026-05-12",
        stasiun: "DKI5 Kebon Jeruk",
        pm10: 60,
        "pm2.5": 95,
        so2: 32,
        co: 16,
        o3: 44,
        no2: 28,
      },
      {
        tanggal: "2026-05-13",
        stasiun: "DKI1 Bundaran HI",
        pm10: 36,
        "pm2.5": 48,
        so2: 22,
        co: 11,
        o3: 20,
        no2: 19,
      },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "DataISPU");
    const xlsxBytes = XLSX.write(wb, {
      type: "array",
      bookType: "xlsx",
    }) as ArrayBuffer;
    const xlsxFile = new File([xlsxBytes], "ispu_2026.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const fileInput = screen.getByLabelText(/Pilih File Import Data ISPU/i);
    fireEvent.change(fileInput, { target: { files: [xlsxFile] } });

    expect(
      await within(sidebar).findByText(/\+2 observasi \(2026\) dari ispu_2026\.xlsx/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/^2 observasi sah$/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/^2 data harian lengkap 6 polutan$/i),
    ).toBeInTheDocument();

    // 3. Restore baseline data -> merges 2024-2025 baseline back with imported rows (3.502 valid & 3.134 complete)
    fireEvent.click(
      within(sidebar).getByRole("button", { name: /Pulihkan Data Bawaan/i }),
    );
    expect(
      within(sidebar).getByText(/3\.502 observasi sah/i),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText(/3\.134 data harian lengkap 6 polutan/i),
    ).toBeInTheDocument();
  });
});
