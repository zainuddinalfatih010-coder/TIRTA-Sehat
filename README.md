# TIRTA Sehat

Aplikasi web untuk menghitung air hujan di rumah atau sekolah, membandingkan solusi genangan, dan mengecek jentik setiap 7 hari. Tersedia dalam Bahasa Indonesia dan Inggris.

> **English:** TIRTA Sehat helps households and schools estimate rainwater runoff, compare affordable ways to handle it, and check for mosquito larvae every 7 days. Use the ID/EN switch to change the language.

Karya untuk **IDN IT Fest 2026, Web Design and Development**, tema *Young Innovators, Global Explorers*.

## Kaitan dengan tema

- **Technology (utama):** halaman 3D yang ikut berubah saat hujan digeser, prakiraan cuaca yang diubah menjadi perkiraan luapan, perbandingan paket, dan laporan PDF. Semua perhitungan berjalan di browser.
- **Language (pendukung):** seluruh antarmuka tersedia dalam dua bahasa, dan Kamus Air mengajarkan 12 istilah Indonesia-Inggris lengkap dengan pelafalan dan kuis.

## Fitur

| Halaman | Kegunaan |
| --- | --- |
| Beranda | Membuat, membuka, mengimpor, dan menghapus proyek (dengan konfirmasi), serta mencoba halaman 3D dengan hujan 0 sampai 150 mm |
| Lahan | Mencatat luas dan jenis permukaan, memilih hujan uji, dan melihat genangannya di halaman 3D |
| Solusi | Mengatur tangki, sumur resapan, taman hujan, dan biopori beserta kapasitas, biaya, dan luasnya |
| Paket | Membandingkan kombinasi solusi berdasarkan sisa air, biaya, dan lahan, termasuk grafik biaya dan sisa air |
| Laporan | Melihat rekomendasi, daftar cek, dan sumber, lalu mengunduh PDF atau membagikan ringkasan |
| Pantau | Mencatat cek jentik dan genangan setiap 7 hari, dan melihat prakiraan hujan 7 hari untuk 26 kota |
| Panduan | Langkah setelah hujan, aturan aman tiap solusi, dan Kamus Air dua bahasa |

Selain itu:

- Tampilan menyesuaikan HP, tablet, dan desktop.
- Data proyek tersimpan di perangkat pengguna, tanpa akun dan tanpa server.
- Tetap bisa dibuka tanpa internet setelah kunjungan pertama. Hanya prakiraan cuaca yang butuh koneksi.
- Prakiraan baru diminta setelah kota dipilih. Yang dikirim ke Open-Meteo adalah koordinat pusat kota, bukan lokasi pengguna atau data proyek.

## Teknologi

React 19, TypeScript, Vite, Zod, Motion, pdfmake, dan IndexedDB. Pengujian memakai Vitest, Playwright, dan axe. Versi Android dibungkus dengan Capacitor.

## Menjalankan di komputer

Butuh Node.js 22.12 atau lebih baru.

```bash
npm ci
npm run dev
```

Buka <http://127.0.0.1:5173>.

## Pengujian

```bash
npm run typecheck   # tipe TypeScript
npm run lint        # aturan kode
npm test            # tes perhitungan, data, dan terjemahan
npm run build       # hasil akhir di folder dist
npm run test:e2e    # tes di Chrome dan Edge, jalankan setelah build
```

Tes browser memeriksa ukuran layar HP sampai desktop, pergantian bahasa, konfirmasi hapus, halaman 3D, prakiraan cuaca (termasuk saat gagal), kuis, mode offline, dan aksesibilitas (WCAG 2 A/AA, masalah serius dan kritis). Untuk menambahkan Firefox, jalankan `npx playwright install firefox`, lalu setel variabel `E2E_FIREFOX=1`.

## Struktur proyek

```text
src/
  domain/        Perhitungan air, perbandingan paket, dan skrining kesehatan (tanpa kode tampilan)
  app/
    mobile/      Kerangka aplikasi dan tujuh halaman utama
    yard/        Halaman 3D (SVG isometrik) dan penggeser hujan
    forecast/    Prakiraan hujan 7 hari dari Open-Meteo
    glossary/    Kamus Air dan kuisnya
    navigator/   Panduan langkah demi langkah
    shared/      Penghubung antara perhitungan dan tampilan
    styles/      Gaya; 19-layering.css untuk HP, 20-desktop.css untuk layar lebar
  i18n/          Pilihan bahasa dan kamus Inggris
  report/        Pembuat laporan PDF dan HTML
  persistence/   Penyimpanan proyek dan berkas cadangan
e2e/             Tes browser
public/          Ikon, font, dan header keamanan
android/         Proyek Android
```

Teks Indonesia di kode sekaligus menjadi kunci terjemahan: `t("Simpan Proyek")`. Terjemahannya ada di `src/i18n/en.ts`, dan tes akan gagal jika ada teks yang belum diterjemahkan.

## Memasang di hosting

Aplikasi ini berupa berkas statis dan harus dipasang di alamat utama domain, bukan subfolder.

- **Vercel:** impor repository ini. Pengaturannya sudah ada di `vercel.json`.
- **Netlify:** perintah build `npm run build`, folder publikasi `dist`. Header dibaca dari `public/_headers`.

## Aplikasi Android

Dengan Android SDK terpasang:

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

## Batasan

- Hasilnya adalah perkiraan untuk tahap perencanaan, untuk lahan sampai 200 m². Uji tanah dan pemeriksaan tenaga ahli tetap diperlukan sebelum membangun.
- Skrining kesehatan melihat kondisi lingkungan. Ini bukan diagnosis medis atau uji kualitas air minum.
- Bentuk dan letak benda di halaman 3D adalah ilustrasi dari luas yang dicatat, bukan hasil ukur.
- Saat hujan digeser atau diambil dari prakiraan, kapasitas solusi dianggap tetap dan hujan sehari dihitung seolah turun sekaligus.
- Data contoh "Contoh TIRTA" adalah data simulasi.
- Berkas laporan PDF dan HTML ditulis dalam Bahasa Indonesia.
- Pengingat 7 hari otomatis hanya tersedia di aplikasi Android.

## Rujukan

Kementerian Kesehatan RI (PSN 3M Plus dan pencegahan leptospirosis), WHO (kebersihan pemanenan air hujan), dan SNI 03-2415 (koefisien limpasan). Rinciannya ada di halaman Panduan dan Laporan. Data cuaca dari [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).

## Penggunaan AI

Pengembangan aplikasi ini dibantu alat AI, termasuk Claude Code, untuk menulis dan merapikan kode, menerjemahkan antarmuka, serta membuat tes. Aplikasinya sendiri tidak memakai AI: semua angka berasal dari rumus yang bisa diperiksa di `src/domain`.
