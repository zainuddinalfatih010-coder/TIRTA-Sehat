# Belajar kode TIRTA

Panduan ini untuk anggota tim. Tujuannya dua: kamu bisa mengubah aplikasi ini sendiri, dan kamu bisa menjelaskannya ke juri.

## Gambaran besar

```text
data/  (angka)  ──>  logic/  (hitungan)  ──>  pages/ dan components/  (tampilan)
                                                     │
                              gambar/ (canvas)  <────┘
```

- **data** berisi angka dan daftar. Tidak ada hitungan di sini.
- **logic** berisi fungsi biasa: masuk angka, keluar angka. Tidak tahu apa-apa soal layar.
- **pages dan components** menampilkan hasilnya. Tidak ada rumus di sini.
- **state** mengingat proyek yang terbuka dan halaman yang dipilih.
- **gambar** menggambar planet, tiang, dan siklus di canvas.

Semua tulisan di layar ada di `text/teks.json`. Isinya selalu sepasang: `["Indonesia", "Inggris"]`.

## Urutan membaca

1. [src/data/surfaces.js](../src/data/surfaces.js) dan [src/data/sample.js](../src/data/sample.js): angka yang dipakai.
2. [src/logic/formulas.js](../src/logic/formulas.js): rumus limpasan dan daya tampung.
3. [tests/logic/land.test.js](../tests/logic/land.test.js): contoh hitungan yang bisa dicek dengan kalkulator.
4. [src/logic/balance.js](../src/logic/balance.js): sisa air setelah solusi dipasang.
5. [src/App.jsx](../src/App.jsx): memilih halaman.
6. [src/pages/Land.jsx](../src/pages/Land.jsx): halaman Lahan.
7. [src/logic/compare.js](../src/logic/compare.js): cara membandingkan paket.
8. [src/logic/monitor.js](../src/logic/monitor.js) dan [src/logic/rounds.js](../src/logic/rounds.js): status Pantau, hitungan empat minggu aman, dan kapan selesai.
9. [src/logic/planSites.js](../src/logic/planSites.js): menyambungkan rencana ke Pantau.
10. [src/logic/jobs.js](../src/logic/jobs.js): daftar kerja dan sisa air dari yang sudah terpasang.
11. [src/logic/letter.js](../src/logic/letter.js): menyusun usulan.
12. [src/logic/proof.js](../src/logic/proof.js): menit genangan sebelum dan sesudah.

## Mau ubah apa, buka file mana

| Mau ubah | Buka |
| --- | --- |
| Tulisan di layar | `src/text/teks.json`, dua bahasanya sekaligus |
| C awal tiap permukaan | `src/data/surfaces.js` |
| Harga dan ukuran awal solusi | `src/data/projectDefaults.js` |
| Lahan contoh | `src/data/sample.js` |
| Sumber yang dikutip | `src/data/sources.js` |
| Langkah di Siaga Hujan | `src/data/guide.js`, tulisannya di `teks.json` |
| Langkah memasang dan isi usulan | `src/text/teks.json`, bagian `kerja` dan `usulan` |
| Tempat awal di Pantau | `src/data/sites.js` |
| Warna, huruf, dan ukuran | `src/styles/tokens.css` |
| Dok di HP (tombol utama dan menu) | `src/components/Dock.jsx`, `DockAction.jsx`, dan `src/styles/dock.css` |
| Tampilan di HP pendek | `src/styles/short-phone.css` |
| Gambar | `public/gambar/` |

Jangan ubah urutan permukaan di `surfaces.js`: mesin gambar memakai urutan yang sama.

Setelah mengubah, jalankan `npm test`. Kalau kamu mengganti angka contoh, beberapa tes gagal karena jawabannya ikut berubah. Hitung angka barunya dulu, lalu perbarui tesnya.

## Latihan

Simpan pekerjaanmu dengan commit dulu, supaya bisa kembali.

1. Ganti warna aksi di `tokens.css`, lalu lihat apa saja yang ikut berubah.
2. Ganti satu kalimat di `teks.json`, lalu cek di dua bahasa.
3. Hitung sendiri limpasan atap 80 m² dengan C 0,85 saat hujan 40 mm, lalu cocokkan dengan aplikasi. Jawabannya 2.720 liter.

## Istilah React yang dipakai

| Istilah | Artinya di sini |
| --- | --- |
| Komponen | Fungsi yang mengembalikan bagian layar, misalnya `ZoneCard` |
| Props | Data yang diberikan ke komponen, misalnya `rain={50}` |
| `useState` | Ingatan komponen. Kalau nilainya berubah, layarnya digambar ulang |
| `useEffect` | Menjalankan sesuatu di luar gambar, misalnya menggeser gelembung ke tengah |
| `useRef` | Pegangan ke elemen di layar, misalnya canvas |

## Pertanyaan yang mungkin ditanyakan juri

**Dari mana angka 10.100 liter?**
Tiap zona dihitung: luas × hujan × C. Atap 120 × 50 × 0,90 = 5.400. Beton 60 × 50 × 0,90 = 2.700. Tanah 40 × 50 × 0,40 = 800. Vegetasi 50 × 50 × 0,20 = 500. Paving 10 × 50 × 0,80 = 400. Berpori 20 × 50 × 0,30 = 300. Jumlahnya 10.100.

**Apakah angkanya akurat?**
Ini perkiraan awal, bukan hasil ukur. Harga dan ukuran di lahan contoh adalah angka contoh. Laju resapan 20 mm/jam dan lama hujan 1 jam adalah asumsi, jadi sebaiknya diganti dengan hasil ukur.

**Bagaimana memilih paketnya?**
Program mencoba semua gabungan solusi yang dipilih, lalu menandai paket yang tidak kalah di biaya, lahan, dan sisa air sekaligus.

**Kenapa hasil uji biopori tidak dipakai menghitung?**
Uji itu mengukur lama genangan surut di satu titik. Mengubahnya menjadi laju resapan untuk seluruh lahan butuh pengukuran lain.

**Kenapa ceknya setiap 7 hari?**
Menurut CDC, telur nyamuk butuh 7 sampai 10 hari untuk menjadi dewasa, dan WHO menyarankan wadah air dibersihkan setiap minggu.

**Apakah planetnya 3D?**
Bukan 3D langsung. Gambar bolanya sudah dirender lebih dulu, lalu dipotong dan digabung di canvas menurut luas tiap zona. Karena itu ringan dan tidak butuh pustaka 3D.

**Kenapa tidak ada akun atau server?**
Datanya sedikit dan pribadi, jadi cukup disimpan di perangkat. Web juga tetap jalan tanpa internet.

**Apa yang dilakukan AI, dan apa yang dilakukan tim?**
Jawab sesuai kenyataan, sama dengan pembagian kerja di proposal. Bagian AI ditulis di [README](../README.md#penggunaan-ai).

## Kalau internet mati saat final

```bash
npm ci          # sekali saja, saat masih ada internet
npm run build
npm run preview
```

Buka <http://127.0.0.1:4173>. Semua halaman jalan tanpa internet.
