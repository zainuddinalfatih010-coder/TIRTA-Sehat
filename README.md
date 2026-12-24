# TIRTA Sehat

Web untuk menghitung air hujan di halaman sekolah atau rumah, memilih solusinya, dan mengingat jadwal cek jentik. Tersedia dalam Bahasa Indonesia dan Inggris.

> **English:** TIRTA Sehat helps students measure the rain in a school or home yard, choose affordable solutions, and remember to check for mosquito larvae. Use the button in the menu to switch languages.

Karya untuk **IDN IT Fest 2026, Web Design and Development**, tema *Young Innovators, Global Explorers*.

![Beranda TIRTA Sehat: satu kalimat isian, jawabannya dalam liter, dan awan Mega Mendung](docs/gambar/beranda.png)

## Kenapa dibuat

Setelah hujan, orang tahu halamannya tergenang, tetapi jarang tahu **berapa liter** airnya. Tanpa angka itu, sulit memilih solusi yang cukup. Di TIRTA Sehat cukup pilih permukaan dan ketik luasnya, literannya langsung keluar, lalu menunjukkan solusi beserta perkiraan biayanya.

Awannya memakai pola batik **Mega Mendung** dari Cirebon. Setiap 10 mm hujan menambah satu lapis warna, jadi motifnya ikut menunjukkan data.

## Kaitan dengan tema

- **Technology (utama):** hitungan air, pilihan paket solusi, dan prakiraan hujan 7 hari yang diubah menjadi liter. Semuanya berjalan di browser.
- **Language (pendukung):** semua layar tersedia dalam dua bahasa, ditambah Kamus Air berisi 12 istilah dengan suara dan kuis.

## Fitur

| Halaman | Isinya |
| --- | --- |
| Beranda | Satu kalimat isian yang langsung menjawab dalam liter, contoh sekolah, dan daftar tempat yang tersimpan |
| Hitung | Isi area, lihat airnya, pilih paket Hemat, Seimbang, atau Paling kering, lalu cetak atau bagikan rencananya |
| Cek Jentik | Tanggal cek berikutnya, prakiraan hujan 7 hari untuk 26 kota, pencatatan hasil, dan langkah kalau ada masalah |
| Kamus | 12 istilah air Indonesia dan Inggris, suara, dan kuis |
| Tentang | Rumus, angka, sumber, batasan, dan privasi |

Data disimpan di perangkat pengguna, tanpa akun dan tanpa server. Setelah kunjungan pertama, web tetap bisa dibuka tanpa internet. Hanya prakiraan hujan yang butuh koneksi.

## Teknologi

JavaScript, React, dan CSS biasa, dibangun dengan Vite. Pustaka yang ikut ke pengguna hanya `react` dan `react-dom`. Pengujian memakai Vitest, Playwright, dan axe.

## Menjalankan di komputer

Butuh [Node.js](https://nodejs.org/) 22.12 atau lebih baru.

```bash
npm ci
npm run dev
```

Lalu buka <http://127.0.0.1:5173>.

## Susunan kode

```text
src/
  main.jsx       Titik awal
  App.jsx        Memilih halaman dan menyimpan data
  pages/         Satu file untuk setiap halaman
  components/    Bagian layar yang dipakai ulang, misalnya awan dan penggeser hujan
  logic/         Hitungan tanpa tampilan
  data/          Angka dan isi: permukaan, solusi, kota, istilah, sumber
  text/          Semua tulisan di layar, id.js dan en.js
  styles/        CSS
tests/           Tes hitungan (logic) dan tes di browser (browser)
docs/            Rancangan dan panduan belajar kode
```

Mau mengubah sesuatu? Mulai dari [docs/belajar-kode.md](docs/belajar-kode.md). Alasan di balik setiap pilihan ada di [docs/rancangan.md](docs/rancangan.md).

## Pengujian

```bash
npm run lint           # aturan penulisan kode
npm test               # tes hitungan dan kelengkapan dua bahasa
npm run build          # versi jadi di folder dist
npm run test:browser   # tes di Chrome, Edge, dan Firefox, setelah build
```

Tes browser butuh Chrome dan Edge terpasang, serta Firefox dari `npx playwright install firefox`. Yang diperiksa: alur dari Beranda sampai Cek Jentik, lebar layar 360 sampai 1920 px, aksesibilitas, keyboard, mode offline, cetak, tautan rusak, dan prakiraan yang gagal dimuat.

## Memasang di internet

Setiap perubahan di branch `main` dites lalu dipasang ke GitHub Pages oleh [.github/workflows/deploy.yml](.github/workflows/deploy.yml). Aktifkan sekali di **Settings > Pages > Source: GitHub Actions**.

Folder `dist` hasil `npm run build` juga bisa dipasang di Vercel atau Netlify tanpa pengaturan tambahan.

## Batasan

- Hasilnya perkiraan untuk rencana awal. Minta orang yang paham bangunan memeriksa sebelum menggali atau memasang sesuatu.
- Air yang meresap selama hujan, arah aliran, dan jenis tanah tidak dihitung.
- Harga solusi adalah perkiraan awal dan bisa diganti di halaman Hitung.
- Cek jentik bukan diagnosis penyakit.

## Sumber dan lisensi

Sumber hitungan dan kesehatan ditulis di halaman Tentang dan di [src/data/sources.js](src/data/sources.js). Data cuaca dari [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Huruf Plus Jakarta Sans memakai SIL Open Font License, salinannya ada di [src/fonts](src/fonts/LICENSE-Plus-Jakarta-Sans.txt).

## Penggunaan AI

Kode, gambar, tulisan, dan tes di proyek ini dibuat dengan bantuan Claude dari Anthropic, dengan arahan dan pemeriksaan tim. Aplikasinya sendiri tidak memakai AI: semua angka berasal dari rumus yang bisa dibaca di [src/logic](src/logic).
