# TIRTA

**[Buka TIRTA](https://zainuddinalfatih010-coder.github.io/TIRTA-Sehat/)**

Web untuk menghitung limpasan air hujan di lahan sekolah atau rumah, membandingkan solusinya, dan memantau jentik setiap minggu. Tersedia dalam Bahasa Indonesia dan Inggris.

> **English:** TIRTA helps students estimate rain runoff on a school or home yard, compare ways to hold or absorb it, and check for mosquito larvae every week. Use the ID/EN button in the menu to switch languages.

Karya untuk **IDN IT Fest 2026, Web Design and Development**, tema *Young Innovators, Global Explorers*.

![Beranda TIRTA: planet dari enam bahan permukaan dan limpasan 10.100 liter](docs/gambar/beranda.png)

## Kenapa dibuat

Setelah hujan, orang tahu halamannya tergenang, tetapi jarang tahu **berapa liter** airnya. Tanpa angka itu, sulit memilih solusi yang cukup. Solusi yang sudah dipasang pun bisa jadi tempat jentik kalau tidak dicek. TIRTA menyambung keduanya: hitung, pilih, lalu pantau.

## Halaman

| Halaman | Isinya |
| --- | --- |
| Beranda | Planet dari bahan lahanmu, penggeser hujan 0 sampai 100 mm, "Hitung lahanku", dan lahan contoh. Saat kembali: proyek terakhir, kapan diubah, dan yang perlu dipantau |
| Lahan | Zona menurut permukaannya, luas dan koefisien C, limpasan tiap zona |
| Solusi | Tangki, sumur resapan, rain garden, dan biopori, dengan batas biaya dan lahan |
| Paket | Semua gabungan solusi dibandingkan menurut biaya, lahan, dan sisa air |
| Laporan | Daftar kerja yang menurunkan angka limpasan tiap kali satu solusi terpasang, usulan untuk dikirim lewat WhatsApp, bukti menit genangan sebelum dan sesudah, pemeriksaan, sumber, dan unduhan PDF |
| Pantau Bebas Jentik | Tempat dari rencana menunggu sampai dipasang, lalu dicek seminggu sekali sampai empat minggu aman. Tiap minggu punya rentang tanggal. Ada status, pengingat yang muncul saat TIRTA dibuka, dan laporan PDF |
| Panduan Siaga | Empat langkah setelah hujan, tiap langkah dijawab Aman atau Ada masalah, dengan hasil yang bisa dicetak, serta syarat aman tiap solusi |

Data disimpan di perangkat pengguna, tanpa akun dan tanpa server. Usulan baru terkirim kalau pengguna sendiri mengirimnya di WhatsApp. Setelah kunjungan pertama, semua halaman bisa dibuka tanpa internet.

## Teknologi

JavaScript, React, dan CSS biasa, dibangun dengan Vite. Pustaka yang ikut ke pengguna hanya `react` dan `react-dom`. Planet, tiang bahan, dan siklus hari digambar di canvas 2D dari gambar yang sudah dirender, tanpa pustaka 3D. Pengujian memakai Vitest, Playwright, dan axe.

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
  App.jsx        Memilih halaman dan membagikan data
  pages/         Satu file untuk setiap halaman
  components/    Bagian layar yang dipakai ulang
  logic/         Hitungan tanpa tampilan
  data/          Angka dan daftar: permukaan, solusi, contoh, sumber
  state/         Ingatan aplikasi: proyek, alamat halaman, mode offline
  gambar/        Mesin gambar untuk canvas
  text/          Semua tulisan di layar, dua bahasa dalam satu file teks.json
  styles/        CSS, dengan warna dan ukuran di tokens.css
public/          Gambar, huruf, dan service worker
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

Tes browser butuh Chrome dan Edge terpasang, serta Firefox dari `npx playwright install firefox`. Yang diperiksa: alur dari Beranda sampai Pantau, daftar kerja, usulan, bukti, tujuh ukuran layar dari 320 sampai 1440 px dalam dua bahasa, aksesibilitas dengan axe, papan ketik, penyimpanan, unduhan, dan mode offline.

## Memasang di internet

Setiap perubahan di branch `main` dites lalu dipasang ke GitHub Pages oleh [.github/workflows/deploy.yml](.github/workflows/deploy.yml). Aktifkan sekali di **Settings > Pages > Source: GitHub Actions**. Folder `dist` hasil `npm run build` juga bisa dipasang di Vercel atau Netlify.

## Batasan

- Hasilnya perkiraan untuk rencana awal. Minta orang yang paham bangunan memeriksa sebelum menggali atau memasang sesuatu.
- Arah aliran, kemiringan, dan genangan antarzona tidak dihitung.
- Harga dan ukuran di proyek contoh adalah angka contoh, bukan hasil survei.
- Uji biopori di halaman Laporan diukur di satu titik dan tidak ikut masuk ke hitungan liter.
- Catatan menit genangan adalah pengamatan pengguna, bukan bukti sebab-akibat, dan tidak masuk hitungan liter.
- Status aman tidak menjamin bebas jentik, dan pantauan ini bukan diagnosis penyakit.

## Sumber dan lisensi

Sumber hitungan dan kesehatan ditulis di halaman Laporan, bagian Sumber, dan di [src/data/sources.js](src/data/sources.js). Huruf Outfit memakai SIL Open Font License, salinannya ada di [public/font/OFL-Outfit.txt](public/font/OFL-Outfit.txt).

## Penggunaan AI

Rancangan tampilan, gambar, kode, tulisan, dan tes di proyek ini dibuat dengan bantuan Claude dari Anthropic, dengan arahan tim. Aplikasinya sendiri tidak memakai AI: semua angka berasal dari rumus yang bisa dibaca di [src/logic](src/logic).
