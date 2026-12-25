# Dashboard DSS Pencemaran Udara DKI Jakarta (2024–2025)

Aplikasi web **Sistem Pendukung Keputusan (DSS)** untuk Kepala Dinas Lingkungan Hidup (DLH) Provinsi DKI Jakarta berbasis **Unsupervised K-Means Clustering (`k = 3`)** pada data ISPU periode Januari 2024 – November 2025.

## Arsitektur Singkat

* `scripts/prepare_data.py` — Skrip Python untuk membersihkan dataset Excel mentah, menjalankan K-Means (`W1`, `W2`, `W3`) & kurva validasi (`SSE` / `Silhouette`), melakukan verifikasi `assert`, lalu menghasilkan `src/data/ispu_dashboard.json`.
* `src/` — Aplikasi frontend **React + TypeScript + Vite + Tailwind CSS + Recharts + Leaflet** dengan navigasi sidebar berbasis React state (aman dari error `404` saat refresh).

## Menjalankan Secara Lokal

1. **(Opsional) Regenerasi data dari Excel & jalankan uji Python:**
   ```bash
   python scripts/prepare_data.py
   python -m unittest discover -s scripts -v
   ```
2. **Pasang dependensi & jalankan server pengembangan:**
   ```bash
   npm install
   npm run dev
   ```
3. **Jalankan uji unit & build produksi:**
   ```bash
   npx vitest run
   npm run build
   ```

## Panduan Singkat Deploy ke Vercel

Karena `src/data/ispu_dashboard.json` sudah dihasilkan lebih dulu dan disertakan di repositori, **Vercel tidak perlu menjalankan Python saat deploy**.

1. Push folder proyek (termasuk `dashboard/src/data/ispu_dashboard.json` dan `dashboard/vercel.json`) ke GitHub.
2. Buka [Vercel](https://vercel.com), klik **Add New → Project**, lalu pilih repositori Anda.
3. Pada pengaturan **Configure Project**:
   * **Root Directory:** `./` (kosongkan/biarkan default bila isi repo langsung dari folder `dashboard`)
   * **Framework Preset:** `Vite`
   * **Build Command:** `npm run build`
   * **Output Directory:** `dist`
4. Klik **Deploy**. Setelah selesai, navigasi antar 5 menu menggunakan React state dan `vercel.json` menjamin tidak terjadi `404` ketika halaman di-refresh.
