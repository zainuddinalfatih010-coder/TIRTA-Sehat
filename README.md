# TIRTA Sehat

Aplikasi pra-perencanaan pengelolaan air hujan skala rumah/persil dan pemantauan kesehatan lingkungan (pencegahan genangan, leptospirosis, serta pengendalian jentik *Aedes aegypti* 7 hari / PSN 3M Plus).

## Fitur Utama

- **Perhitungan Limpasan Persil & Hujan Uji**: Mengukur volume air hujan dan limpasan awal dari luas persil, rincian permukaan (atap, beton, tanah, taman, paving berpori), serta skenario curah hujan.
- **Simulasi Solusi & Batas Rencana**: Mengatur tangki tampung air hujan, sumur resapan, taman serap (*rain garden*), dan biopori beserta kapasitas, biaya, dan batasan lahan yang tersedia.
- **Perbandingan Paket Pareto**: Menyajikan alternatif paket yang layak secara transparan (dampak air tertangani, sisa limpasan, biaya, dan kebutuhan lahan) tanpa skor hitam-putih otomatis.
- **Skrining Kesehatan Lingkungan & Pantau 7 Hari**: Menilai risiko kontak genangan serta potensi sarang jentik nyamuk DBD, lengkap dengan log pemantauan mingguan dan pengingat notifikasi lokal Android.
- **Ekspor Laporan PDF, HTML & Cadangan Proyek**: Menghasilkan laporan PDF/HTML siap cetak, fitur bagikan ringkasan, serta ekspor/impor berkas cadangan `.tirta.json`.
- **Aplikasi Android (Capacitor)**: Mendukung penyimpanan lokal PDF/berkas ke folder Download, share sheet native Android, dan notifikasi pengingat 7 hari.

## Struktur Proyek

```text
src/
  domain/       # Model proyek, engine neraca air hujan, optimasi Pareto, dan skrining kesehatan
  app/mobile/   # Antarmuka utama TIRTA Sehat (Beranda, Lahan, Solusi, Paket, Laporan, Pantau, Panduan)
  report/       # Pembentuk laporan PDF (pdfmake), HTML, dan diagram SVG
  persistence/  # Penyimpanan proyek lokal dan ekspor/impor cadangan JSON
android/        # Proyek Android Capacitor beserta plugin native Download, Share, dan Notifikasi
```

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Pengujian dan build produksi:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Build Aplikasi Android

Pastikan Android SDK tersedia di lingkungan lokal, lalu jalankan:

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```
