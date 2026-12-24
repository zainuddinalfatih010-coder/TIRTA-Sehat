# Rancangan TIRTA Sehat

Dokumen ini menjelaskan apa yang dibangun dan alasannya. Dibuat 24 Desember 2026 untuk IDN IT Fest 2026, Web Design and Development.

## 1. Tujuan

TIRTA Sehat membantu pelajar menjawab tiga pertanyaan tentang halaman sekolah atau rumahnya:

1. Kalau hujan sekian, berapa liter air yang tidak meresap?
2. Solusi apa yang cukup, dan kira-kira berapa biayanya?
3. Kapan harus mengecek jentik?

**Pengguna utama:** pelajar SMA/SMK/MA yang ikut mengurus halaman sekolah. Hasilnya bisa ditunjukkan ke teman, guru, atau kepala sekolah. Halaman rumah juga bisa dihitung dengan cara yang sama.

**Sub-tema:** Technology (utama), Language (pendukung).

**Berhasil kalau:**

- Orang baru melihat angka pertamanya kurang dari satu menit setelah membuka Hitung.
- Juri paham gunanya dari Beranda tanpa penjelasan.
- Setiap anggota tim bisa menunjuk file yang mengatur suatu fitur dan menjelaskannya.

**Bukan tujuan:** akun, server, basis data, aplikasi Android, misi, stempel, peringkat tim, denah persil, diagnosis penyakit, dan rancangan konstruksi.

**Gagal kalau:** tampilannya terasa seperti templat, pengguna harus mengisi banyak data sebelum melihat hasil, gambar dikira denah asli, atau tim tidak bisa menjelaskan kodenya.

## 2. Ketentuan lomba yang diikuti

Sumber: guidebook resmi. Studi kasus di brief hanya contoh menurut konfirmasi panitia, jadi tidak dipakai sebagai daftar fitur.

| Ketentuan | Keputusan |
| --- | --- |
| Dibuat dengan HTML, CSS, JavaScript, dan boleh memakai React, Vue, Next.js, Tailwind, atau Bootstrap | JavaScript, React, dan CSS biasa |
| Tanpa no-code | Semua ditulis sebagai kode |
| Repo publik dengan README | Repo GitHub yang sudah ada |
| Hosting gratis seperti GitHub Pages, Vercel, atau Netlify | GitHub Pages, karena tidak butuh akun baru |
| Nyaman di desktop dan HP, jalan di Chrome, Edge, dan Firefox | Diuji di ketiganya, lebar 360 sampai 1920 px |
| Bahasa Indonesia atau Inggris | Dua-duanya, bisa diganti kapan saja |
| Bantuan AI disebutkan | Ditulis jujur di README dan proposal |
| UI 30%, UX 30%, orisinalitas 30%, kode rapi 10% | Bagian 4, 5, dan 6 |
| Finalis menyiapkan kode sumber dan cadangan offline | Kode pendek, panduan belajar, dan bisa dijalankan lokal |

## 3. Pilihan yang dipertimbangkan

| Cara | Kelebihan | Kekurangan |
| --- | --- | --- |
| Merapikan kode lama | Semua fitur utuh | Sekitar 32 ribu baris, sulit dipelajari dan dijelaskan |
| HTML, CSS, JavaScript polos | Tanpa alat tambahan | Layar yang saling memengaruhi jadi ruwet |
| **Tulis ulang kecil dengan JavaScript dan React (dipilih)** | Sesuai guidebook, file pendek, logika terpisah dari tampilan | Beberapa pilihan teknis lama dilepas |

Pemilik proyek menyerahkan pilihan ini kepada perancang. TypeScript tidak dilarang, tetapi JavaScript dipilih karena disebut langsung di guidebook dan lebih mudah dipelajari.

## 4. Halaman dan alur

```text
Beranda ──> Hitung (Area > Solusi > Rencana) ──> Cek Jentik
   │                                                 │
   └── Kamus Air          Tentang (footer) <─────────┘
```

Menu sama di semua perangkat: logo (Beranda), Hitung, Cek Jentik, Kamus, dan ID/EN. Tentang ada di footer.

### Beranda

- Layar pertama adalah satu kalimat yang bisa diisi: "**Atap** seluas **60** m² kena **hujan lebat**". Jawabannya langsung keluar di bawahnya dalam liter, dengan pembanding galon air minum.
- Tombol "Cari solusinya" menyimpan area itu sebagai tempat baru dan membuka halaman Hitung. Jadi satu area saja sudah cukup untuk mulai.
- Di bawahnya ada contoh sekolah yang siap dibuka. Kalau sudah ada tempat tersimpan, daftarnya muncul di sana, lengkap dengan buka dan hapus. Hapus selalu minta konfirmasi.

### Hitung

Satu halaman, tiga bagian, tanpa langkah yang terkunci. Hasil muncul sejak area pertama.

```text
DESKTOP                                         HP
┌ TIRTA   Hitung  Cek Jentik  Kamus  ID/EN ┐    ┌ TIRTA Hitung Cek Kamus EN ┐
│ 1.173 liter tersisa  │ SMA Negeri 1      │    │ 1.173 liter tersisa       │
│ ████████░░ ditahan   │ Area              │    │ ████████░░ ditahan        │
│                      │   Atap      60 m² │    │ hujan ──●────── 50 mm     │
│ hujan ──●──── 50 mm  │   + Tambah area   │    ├───────────────────────────┤
│                      │ Solusi            │    │ Area                      │
│ awan mengikuti hujan │ Rencana           │    │ Solusi                    │
└──────────────────────┴───────────────────┘    │ Rencana                   │
                                                └───────────────────────────┘
```

1. **Area.** Pilih permukaan (Atap, Beton atau aspal, Paving berpori, Tanah, Taman atau rumput), lalu isi luas. Yang belum tahu luasnya bisa membuka isian panjang dan lebar. Nama terisi otomatis dan boleh diganti saat mengubah area.
2. **Solusi.** Ada tiga paket siap pakai:
   - **Hemat:** paket termurah yang menahan paling sedikit 50% air.
   - **Seimbang:** paket termurah yang menahan paling sedikit 80%.
   - **Paling kering:** paket yang menyisakan air paling sedikit. Kalau sama, dipilih yang termurah.

   Paket yang isinya sama, atau yang lebih mahal tanpa menahan lebih banyak air, tidak ditampilkan. Kalau target tidak tercapai, aplikasi menulis persentase terbaik yang bisa dicapai. Pada hujan 0 mm, bagian ini meminta pengguna menggeser hujan dulu. Pengguna boleh mengubah jumlah dan harga, atau menyusun sendiri dari nol.
3. **Rencana.** Ringkasan solusi, biaya, sisa air, dan syarat aman tiap solusi. Tombolnya "Cetak atau simpan PDF" dan "Salin tautan".

**Tanpa gambar halaman.** Hitungan hanya memakai luas, jenis permukaan, dan hujan. Bentuk halaman pengguna tidak diketahui, jadi menggambarnya malah bisa dikira denah asli.

**Tautan bersama:** nama tempat, area, solusi, harga yang diubah, dan hujan disimpan di bagian alamat setelah tanda #, jadi tidak dikirim ke server. Penerima melihat rencana itu dulu, lalu memilih "Simpan ke perangkatku". Datanya sendiri tidak ditimpa. Tautan rusak menampilkan pesan dan tombol ke Beranda.

### Cek Jentik

- Halaman ini memakai tempat yang terakhir dibuka. Kalau ada beberapa tempat, pengguna bisa menggantinya. Kota dan riwayat cek disimpan per tempat.
- Pilih kota, lalu tampil prakiraan hujan 7 hari dari Open-Meteo. Tiap hari digambar sebagai awan kecil dengan milimeternya. Satu hari yang dipilih, awalnya yang paling basah, menampilkan liter tanpa solusi dan liter kalau solusinya terpasang.
- Daya tampung solusi baru dianggap kosong lagi setelah satu hari hujan di bawah 1 mm. Jadi pada hujan beberapa hari berturut-turut, sisa airnya bertambah.
- Tanggal cek berikutnya adalah yang paling awal dari: 7 hari setelah cek terakhir, atau sehari setelah rangkaian hujan minimal 20 mm per hari yang berakhir pada atau setelah tanggal cek terakhir. Data hujan 7 hari ke belakang ikut diambil supaya hujan yang baru lewat tetap terhitung. Belum pernah cek berarti hari ini, dan jadwal yang terlewat ditulis "hari ini, terlambat".
- Pertanyaan cek: ada jentik, ada genangan lebih dari sehari, serta tutup dan kasa tangki rapat (hanya kalau memakai tangki). Kalau ada masalah, langkahnya langsung muncul berdasarkan PSN 3M Plus.
- Riwayat cek terakhir dan tombol "Tambah ke kalender" (berkas .ics).
- Tanpa internet, prakiraan diganti pesan yang jelas. Bagian cek tetap bisa dipakai.
- Tanpa tempat tersimpan, halaman ini mengajak pengguna menghitung dulu, dan prakiraan tetap bisa dilihat dalam mm.

### Kamus Air

12 istilah Indonesia-Inggris dengan arti, suara dari browser, dan kuis. Tombol suara hanya muncul kalau browser mendukung.

### Tentang

Rumus, sumber, batasan, privasi, dan tim. Nama anggota diisi oleh tim.

## 5. Tampilan: Mega Mendung

- **Rasa yang dicari:** bersih, sederhana, elegan, dan modern. Satu hal besar di tiap layar, sisanya tenang.
- **Ide utama:** satu awan batik Cirebon. Setiap 10 mm hujan menambah satu lapis warna, dibulatkan ke atas. Hanya hujan 0 mm yang tanpa awan.
- **Warna:** putih `#ffffff`, tinta `#111c3d`, biru nila `#2a48ad` untuk semua yang bisa ditekan, dan biru pucat `#f3f7fd` untuk bidang hasil. Merah dan hijau hanya untuk salah, benar, dan hapus.
- **Huruf:** Plus Jakarta Sans, buatan perancang Indonesia (lisensi OFL), disimpan di proyek. Angka besar memakai ketebalan sedang, bukan tebal.
- **Bentuk:** sudut melengkung kecil pada tombol dan isian, garis tipis sebagai pemisah. Tanpa gradasi, bayangan, kaca, atau label hiasan.
- **Gerak:** hanya sebagai jawaban atas tindakan pengguna. Semua gerak berhenti kalau perangkat meminta gerak dikurangi.
- **Akses:** kontras teks minimal 4,5:1, target sentuh minimal 44 px, fokus terlihat, dan semuanya bisa dipakai dengan keyboard.
- **Satuan:** liter, bukan m³. Tidak ada istilah persil, koefisien, atau limpasan di layar kerja. Istilah itu hanya ada di Kamus dan Tentang.

## 6. Perhitungan

Satu milimeter hujan di satu meter persegi sama dengan satu liter.

```text
air tidak meresap (liter) = luas (m²) × hujan (mm) × angka limpasan permukaan
```

| Permukaan | Angka limpasan |
| --- | --- |
| Atap | 0,85 |
| Beton atau aspal | 0,90 |
| Paving berpori | 0,30 |
| Tanah | 0,20 |
| Taman atau rumput | 0,15 |

Daya tampung memakai **volume kosong** saja. Air yang meresap selama hujan tidak dihitung, jadi angkanya sengaja hati-hati.

| Solusi | Satuan | Daya tampung | Harga awal | Lahan |
| --- | --- | --- | --- | --- |
| Tangki | 1 tangki | 1.000 liter | Rp1.500.000 | 0 m² |
| Sumur resapan | 1 sumur, diameter 1 m, dalam 2 m | 1.571 liter | Rp2.500.000 | 1 m² |
| Taman hujan | 1 m², cekungan 15 cm | 150 liter | Rp500.000 | 1 m² |
| Biopori | 1 lubang, diameter 10 cm, dalam 1 m | 8 liter | Rp75.000 | 0 m² |

Harga adalah perkiraan awal, bukan hasil survei. Aplikasi menulisnya begitu, dan pengguna bisa mengubahnya. Tim sebaiknya mengecek harga di toko bangunan terdekat lalu memperbarui satu file data.

**Aturan air:**

- Tangki hanya menampung air atap dan dihitung lebih dulu.
- Solusi lain menampung sisa air dari area mana pun, dengan anggapan air dialirkan ke sana. Rencana menulis syarat ini supaya pengguna mengecek salurannya.
- Air yang ditampung tidak pernah melebihi daya tampung atau air yang ada.
- Sumur dan biopori tidak bisa dipasang di atap. Sumur paling banyak satu per 20 m² area selain atap. Taman hujan tidak melebihi luas Tanah ditambah Taman. Biopori paling banyak satu per m² area selain atap. Aturan ini juga berlaku saat pengguna menyusun sendiri.
- Paket otomatis mencoba paling banyak 20 tangki, 50 sumur, 50 m² taman hujan, dan 20 biopori, lalu memilih menurut harga yang berlaku, termasuk harga yang sudah diubah pengguna.
- Paket dihitung untuk hujan yang sedang dipilih. Paket yang sudah dipakai tidak berubah sendiri saat hujan digeser.

**Batas isian:** 1 sampai 8 area, total maksimal 1.000 m², hujan 0 sampai 150 mm. Untuk sekolah yang lebih luas, aplikasi menyarankan menghitung per bagian. Angka yang salah dijelaskan di samping isiannya, dan nilai terakhir yang benar tetap dipakai.

**Contoh sekolah pada hujan 50 mm:** atap 60 m², beton 68 m², tanah 30 m², taman 30 m², dan paving berpori 12 m² menghasilkan 6.315 liter.

| Paket | Isi | Biaya | Air tertahan | Sisa |
| --- | --- | --- | --- | --- |
| Hemat | 2 sumur, 5 biopori | Rp5.375.000 | 50% | 3.133 liter |
| Seimbang | 2 tangki, 2 sumur | Rp8.000.000 | 81% | 1.173 liter |
| Paling kering | 4 sumur, 5 biopori | Rp10.375.000 | 100% | 0 liter |

## 7. Kode

```text
src/
  main.jsx            Titik awal
  App.jsx             Menu dan pemilihan halaman
  pages/              Satu file per halaman: Home, Calculator, MosquitoCheck, Glossary, About
  components/         Bagian yang dipakai ulang: kalimat isian, awan, penggeser hujan, dialog
  logic/              Fungsi murni tanpa tampilan: water, packages, forecast, schedule, shareLink, storage
  data/               Angka dan isi: surfaces, solutions, cities, terms, example, sources
  text/               id.js dan en.js
  styles/             base.css dan satu file per halaman atau komponen besar
tests/                Tes logika dan tes browser
docs/                 Rancangan ini dan panduan belajar kode
```

**Aturan penulisan:**

- Satu file satu tugas, dan sebisa mungkin di bawah 200 baris.
- Nama file dan fungsi memakai Bahasa Inggris sederhana. Komentar memakai Bahasa Indonesia dan menjelaskan alasan.
- Hitungan hanya ada di `logic/`. Angka hanya ada di `data/`. Tulisan di layar hanya ada di `text/`.
- Pustaka yang ikut ke pengguna hanya `react` dan `react-dom`.
- Data disimpan di `localStorage` lewat satu file. Kalau penyimpanan gagal, aplikasi tetap jalan dan memberi tahu pengguna.
- Alamat halaman memakai tanda # (`#/hitung`), jadi bisa dimuat ulang di GitHub Pages.
- Mode offline memakai service worker pendek yang selalu mencoba versi terbaru dulu.

**Dokumen untuk tim:** `docs/belajar-kode.md` berisi urutan membaca, tabel "mau ubah apa, buka file mana", dan latihan menjawab pertanyaan juri.

**Yang dihapus dari versi baru:** kode TypeScript lama, folder Android, panduan langkah lama, gambar 3D persil, pembuat PDF lama, dan gambar serta font yang tidak dipakai. Semuanya tetap ada di riwayat Git, dan ikut tersimpan di GitHub saat branch ini diunggah. Rilis Android di GitHub tidak disentuh. Data dari versi lama tidak dipindahkan.

## 8. Pengujian

- **Logika:** rumus air, batas daya tampung, tiga paket, tanggal cek, tautan bersama, dan kelengkapan dua bahasa. Hitungan air dibandingkan dengan mesin lama: dengan angka yang sama, contoh lama harus tetap menghasilkan 6.270 liter tanpa solusi dan 3.720 liter dengan satu tangki 3.500 liter.
- **Browser:** alur dari Beranda sampai Cek Jentik di Chrome, Edge, dan Firefox, pada lebar 360, 390, 768, 1366, dan 1920 px.
- **Lainnya:** aksesibilitas dengan axe, keyboard, offline, prakiraan gagal, cetak, penyimpanan diblokir, dan konfirmasi hapus.
- Hasil dan perbaikannya dicatat supaya bisa dipakai di proposal.

## 9. Urutan pengerjaan

Batas kumpul adalah 30 Desember 2026, 23.59 WIB. Setiap tahap menghasilkan aplikasi yang bisa dibuka.

1. Logika dan data, lengkap dengan tesnya.
2. Kerangka, Beranda, dan Hitung di desktop dan HP.
3. Cek Jentik dan prakiraan hujan.
4. Kamus, Tentang, cetak, dan tautan bersama.
5. Offline, kalender, tes lengkap, README, dan panduan belajar.

Kalau waktunya mepet, yang dilepas lebih dulu adalah kalender, lalu mode offline. Hitung, Cek Jentik, dan dua bahasa tidak boleh dilepas.

## 10. Diserahkan ke pembuat

Ukuran huruf dan jarak yang tepat, bentuk detail awan, susunan komponen kecil, kalimat di layar selama artinya sama, dan alat uji.
