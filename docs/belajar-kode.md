# Belajar kode TIRTA Sehat

Panduan ini untuk anggota tim. Tujuannya dua: kamu bisa mengubah aplikasi ini sendiri, dan kamu bisa menjelaskannya ke juri.

## Gambaran besar

Aplikasi ini hanya punya tiga lapisan:

```text
data/  (angka)  ──>  logic/  (hitungan)  ──>  pages/ dan components/  (tampilan)
```

- **data** berisi angka dan daftar. Tidak ada hitungan di sini.
- **logic** berisi fungsi biasa: masuk angka, keluar angka. Tidak tahu apa-apa soal layar.
- **pages dan components** menggambar hasilnya. Tidak ada rumus di sini.

Semua tulisan di layar ada di `text/id.js` dan `text/en.js`.

## Urutan membaca

Baca satu file per hari kalau masih baru. Semuanya pendek.

1. [src/data/surfaces.js](../src/data/surfaces.js) dan [src/data/solutions.js](../src/data/solutions.js): angka yang dipakai.
2. [src/logic/water.js](../src/logic/water.js): inti aplikasi, menghitung air dan sisanya.
3. [tests/logic/water.test.js](../tests/logic/water.test.js): contoh hitungan yang bisa dicek dengan kalkulator.
4. [src/App.jsx](../src/App.jsx): memilih halaman dan menyimpan data.
5. [src/pages/Calculator.jsx](../src/pages/Calculator.jsx): halaman Hitung.
6. [src/components/MegaMendung.jsx](../src/components/MegaMendung.jsx): awan Mega Mendung.
7. [src/logic/packages.js](../src/logic/packages.js): cara memilih tiga paket. Ini yang paling panjang pikirannya, jadi terakhir.

## Mau ubah apa, buka file mana

| Mau ubah | Buka |
| --- | --- |
| Harga atau ukuran solusi | `src/data/solutions.js` |
| Bagian air yang tidak meresap | `src/data/surfaces.js` |
| Tulisan di layar | `src/text/id.js` dan `src/text/en.js` (dua-duanya) |
| Nama anggota tim di halaman Tentang | `src/data/team.js` |
| Kota | `src/data/cities.js` |
| Istilah di Kamus | `src/data/terms.js` |
| Contoh sekolah di Beranda | `src/data/example.js` |
| Kalimat isian di Beranda | `src/components/QuickCount.jsx` |
| Warna dan huruf | bagian `:root` di `src/styles/base.css` |
| Bentuk awan | `SHAPES` di `src/components/MegaMendung.jsx` |
| Batas hujan yang memajukan jadwal cek | `CHECK_RAIN` di `src/logic/schedule.js` |

Setelah mengubah, jalankan `npm test`. Kalau kamu mengganti harga atau daya tampung, beberapa tes akan gagal karena angka contohnya ikut berubah. Itu wajar: cek angka barunya, lalu perbarui tesnya.

## Latihan

Lakukan di laptop masing-masing. Batalkan dengan `git checkout .` kalau selesai.

1. Ganti warna `--nila` di `base.css`, lalu lihat apa saja yang ikut berubah.
2. Tambah satu kota di `cities.js`.
3. Tambah satu istilah di `terms.js`, lalu cari di halaman Kamus.
4. Hitung sendiri air dari atap 80 m² saat hujan 40 mm, lalu cocokkan dengan aplikasi. Jawabannya 2.720 liter.

## Istilah React yang dipakai

| Istilah | Artinya di sini |
| --- | --- |
| Komponen | Fungsi yang mengembalikan bagian layar, misalnya `RainSlider` |
| Props | Data yang diberikan ke komponen, misalnya `rain={50}` |
| `useState` | Ingatan komponen. Kalau nilainya berubah, layarnya digambar ulang |
| `useEffect` | Menjalankan sesuatu di luar gambar, misalnya mengambil prakiraan hujan |
| `useMemo` | Menyimpan hasil hitungan supaya tidak diulang kalau datanya sama |

## Pertanyaan yang mungkin ditanyakan juri

**Dari mana angka 6.315 liter?**
Setiap area dihitung: luas × hujan × bagian yang tidak meresap. Atap 60 × 50 × 0,85 = 2.550. Beton 68 × 50 × 0,90 = 3.060. Tanah 30 × 50 × 0,20 = 300. Taman 30 × 50 × 0,15 = 225. Paving berpori 12 × 50 × 0,30 = 180. Jumlahnya 6.315.

**Apakah angkanya akurat?**
Ini perkiraan awal, bukan hasil ukur. Angka atap dan beton ada di rentang manual resmi yang kami kutip. Angka paving berpori, tanah, dan taman adalah asumsi kami, dan itu kami tulis di halaman Tentang.

**Bagaimana memilih paketnya?**
Program mencoba kombinasi jumlah tangki, sumur, taman hujan, dan biopori yang boleh dipasang. Hemat adalah yang termurah dengan minimal 50% air tertahan, Seimbang yang termurah dengan minimal 80%, dan Paling kering yang sisanya paling sedikit.

**Kenapa cek jentiknya 7 hari?**
Menurut CDC, telur nyamuk butuh 7 sampai 10 hari untuk menjadi dewasa, dan WHO menyarankan wadah air dibersihkan setiap minggu. Jadwalnya maju kalau ada hujan 20 mm atau lebih, karena genangan baru bisa muncul. Batas 20 mm itu pilihan kami.

**Kenapa memakai Mega Mendung?**
Motifnya memang awan dan berlapis. Kami memakai lapisannya sebagai data: 10 mm hujan sama dengan satu lapis.

**Kenapa tidak ada akun atau server?**
Datanya sedikit dan pribadi, jadi cukup disimpan di perangkat. Web juga jadi tetap jalan tanpa internet.

**Apa yang dilakukan AI, dan apa yang dilakukan tim?**
Jawab sesuai kenyataan. Tuliskan bagian tiap anggota di sini sebelum final, supaya jawabannya sama dengan proposal.

**Apa yang akan dikembangkan berikutnya?**
Isi dengan rencana tim, misalnya survei harga di toko bangunan atau uji coba di sekolah.

## Kalau internet mati saat final

```bash
npm ci          # sekali saja, saat masih ada internet
npm run build
npm run preview
```

Buka <http://127.0.0.1:4173>. Semua fitur jalan kecuali prakiraan hujan.
