# Rancangan TIRTA

Dokumen ini menjelaskan apa yang dibangun dan alasannya. Diperbarui 27 Desember 2026 untuk IDN IT Fest 2026, Web Design and Development.

## 1. Tujuan

TIRTA membantu pelajar menjawab tiga pertanyaan tentang lahan sekolah atau rumahnya:

1. Kalau hujan sekian, berapa liter air yang tidak meresap?
2. Solusi mana yang cukup, dengan biaya dan lahan yang ada?
3. Kapan tempat berair harus dicek jentiknya?

**Berhasil kalau** orang baru paham gunanya dari Beranda tanpa penjelasan, dan setiap anggota tim bisa menunjuk file yang mengatur suatu fitur.

**Bukan tujuan:** akun, server, denah lahan, diagnosis penyakit, dan rancangan konstruksi.

## 2. Alur

```text
Beranda ──> 1 Lahan ──> 2 Solusi ──> 3 Paket ──> 4 Laporan ──> 5 Pantau Bebas Jentik
   └── Panduan Siaga (Siaga Hujan, Solusi dan Dasar)
```

Satu tombol jingga di tiap layar menunjukkan langkah berikutnya, dan satu kalimat pendek menjelaskan apa yang dikerjakan di sana. Langkah yang beres bertanda centang. Yang masih menunggu bergaris putus dan menyebut apa yang kurang, tetapi tidak dikunci. Aturannya ada di `src/logic/steps.js`.

- **Lahan sendiri** adalah jalan utama. "Hitung lahanku" membuka lahan kosong yang langsung menanyakan permukaan dan luasnya.
- **Pengguna yang kembali** langsung ditawari proyek yang terakhir diubah: namanya, kapan diubah, langkah yang belum beres, dan tempat yang perlu dipantau. Lahan baru tetap ada di bawahnya.
- **Lahan contoh** adalah pilihan kedua lewat "Coba contoh dulu". Contoh ini baru tersimpan setelah diubah, dan selama terbuka ada tombol "Pakai lahanku" di atas.
- **Batas biaya dan lahan** tidak menghalangi pilihan. Yang lewat batas diberi tahu, lengkap dengan selisihnya. Keduanya tombol dengan tanda pensil, dan masing-masing membuka isiannya sendiri.
- **Paket yang layak dipilih** adalah paket yang tidak kalah di biaya, lahan, dan sisa air sekaligus. Paket lain tetap ada di Daftar.
- **Laporan** adalah tempat mulai bekerja, bukan akhir. Isinya daftar kerja, usulan, dan bukti (bagian 5).
- **Pantau** dimulai dengan empat tempat yang belum dicek, bukan hasil palsu.
- **Hapus** selalu bisa diurungkan, jadi tidak perlu pertanyaan konfirmasi.

## 3. Tampilan

- **Ide utama:** lahan menjadi satu planet kecil. Luas tiap bahan di planet mengikuti luas zonanya, dan cincin air mengikuti limpasannya. Gambarnya menunjukkan data, bukan hiasan.
- **Warna:** panel teal, tulisan putih, dan satu warna aksi jingga. Semua namanya ada di `src/styles/tokens.css`.
- **HP:** tombol utama dan menu menyatu dalam satu dok di bawah layar. Gambar menyesuaikan tinggi layar supaya bagian terpenting tidak terpotong, dan akhir setiap halaman selalu bisa digulir sampai lepas dari dok.
- **Huruf:** Outfit, disimpan di proyek supaya jalan tanpa internet.
- **Status** tidak hanya memakai warna, tetapi juga bentuk ikon dan kata.
- **Gerak** berhenti kalau perangkat meminta gerak dikurangi.
- **Tulisan dan tombol** selalu HTML biasa. Canvas hanya untuk gambar, dan isinya juga ditulis sebagai teks.

## 4. Perhitungan

```text
Limpasan (m³) = hujan (mm) / 1.000 × jumlah (C × luas)
Sisa = limpasan − ditampung − meresap − dipakai, paling kecil 0
```

| Permukaan | C awal |
| --- | --- |
| Atap | 0,85 |
| Beton atau aspal | 0,90 |
| Paving | 0,80 |
| Permukaan berpori | 0,30 |
| Tanah terbuka | 0,20 |
| Vegetasi | 0,15 |

C bisa diubah di tiap zona, dari 0 sampai 1.

| Solusi | Ruang tampung | Bidang resapan |
| --- | --- | --- |
| Tangki | isi tangki | tidak ada |
| Sumur resapan | π r² H | dinding, 2 π r H |
| Rain garden | luas × dalam × porositas | luas |
| Biopori | π r² L | dinding, π D L |

Air yang meresap = laju resapan × bidang resapan × lama hujan. Nilai awalnya 20 mm/jam selama 1 jam, dan keduanya asumsi yang bisa diubah.

**Aturan:**

- Tangki hanya mendapat air atap dan dihitung lebih dulu.
- Solusi lain mendapat sisa airnya, dengan anggapan air dialirkan ke sana.
- Air yang ditampung tidak pernah melebihi air yang ada.
- Permukaan berpori tidak dihitung sebagai solusi lagi, karena C-nya yang kecil sudah memuat air yang meresap.
- Uji biopori tim (110 menit jadi 2 menit) hanya ditampilkan, tidak masuk hitungan.

**Lahan contoh 300 m² pada hujan 50 mm:**

| Zona | Luas | C | Limpasan |
| --- | --- | --- | --- |
| Atap | 120 m² | 0,90 | 5.400 liter |
| Beton | 60 m² | 0,90 | 2.700 liter |
| Tanah | 40 m² | 0,40 | 800 liter |
| Vegetasi | 50 m² | 0,20 | 500 liter |
| Paving | 10 m² | 0,80 | 400 liter |
| Berpori | 20 m² | 0,30 | 300 liter |
| **Jumlah** | **300 m²** | | **10.100 liter** |

Satu tangki 2 m³ menahan 2.000 liter, satu sumur 1.696 liter, dan rain garden 6 m² 1.170 liter. Sisanya 5.234 liter, turun 48%, dengan Rp8,5 juta dan lahan 12 m².

## 5. Laporan sebagai tempat bekerja

- **Daftar kerja** memuat satu pekerjaan untuk tiap solusi di rencana. Langkahnya diambil dari syarat aman di Panduan, tanpa standar teknis tambahan. Tombol utama menandai solusi yang sedang dibuka, lalu pindah ke pekerjaan berikutnya.
- **Angka besar dan cincin planet** memakai `waterBalance` dengan solusi yang sudah terpasang saja. Pada contoh: 10.100 liter, lalu 8.100, 6.404, dan 5.234 kalau dipasang berurutan. Angka ini tetap perkiraan.
- **Tanda terpasang gugur** kalau jumlah solusinya diubah, karena yang terpasang tidak lagi sama dengan rencana.
- **Usulan** disusun dari angka pengguna dan bisa diubah. TIRTA hanya membuka WhatsApp dengan teksnya: tidak mengirim sendiri dan tidak meminta nomor. Harga contoh dan lahan contoh selalu disebut.
- **Bukti** adalah menit genangan surut, sebelum dan sesudah dipasang. Hujan dan dalamnya bisa berbeda, jadi ini pengamatan, bukan bukti sebab-akibat, dan tidak masuk hitungan.

## 6. Pantau

Status dihitung dari hasil cek, bukan dipilih pengguna:

| Status | Artinya |
| --- | --- |
| Rawan | Cek terakhir menemukan jentik, genangan, atau tutup tangki yang tidak rapat |
| Perlu Cek | Belum pernah dicek, atau sudah 7 hari |
| Membaik | Cek terakhir aman, tetapi ada masalah dalam empat minggu ini |
| Aman | Aman selama empat minggu ini |
| Selesai | Empat minggu aman sudah tercapai, atau pengguna sudah berhenti memantau |

Hasil cek dicatat dengan menjawab Ya atau Tidak: masih ada genangan, ada jentik, dan untuk tangki juga tutupnya rapat. Yang ditemukan ditulis di bawah status dan di laporan. Catatan lama yang hanya berisi jentik tetap berlaku.

"Jadikan rencana" ikut mengisi Pantau: tiap solusi menjadi tempat pantauan kalau jenisnya belum ada, dan tempat yang sudah ada ditandai "Dari rencana". Yang belum terpasang berstatus Belum dipasang dan belum diminta dicek. Tempat yang ditambah, dinamai, atau pernah dicek pengguna dianggap sudah ada. Kalau rencananya diganti, yang dibuang hanya tempat buatan rencana yang belum pernah dicek.

Pantauan punya akhir, dihitung di `logic/rounds.js`:

- **Selesai setelah empat minggu aman.** Beberapa cek di minggu yang sama dihitung sekali. Cek boleh sehari lebih awal, jadi hari ke-6 sampai ke-12 masuk minggu berikutnya.
- **Temuan baru** membuat hitungan aman kembali ke 0, tetapi nomor minggunya tetap berjalan. **Minggu yang tidak dicek** tidak dihitung aman, tetapi tidak menghapus minggu aman sebelumnya.
- **Sudah kering di minggu ke-2 atau ke-3** tetap dicek, karena telur menjadi nyamuk dewasa dalam sekitar 7 sampai 10 hari (CDC).
- Setelah selesai, pengguna memilih berhenti atau lanjut. Tempat yang berhenti tetap ada di daftar dan laporan, dan bisa dipantau lagi dari 0.

Tiap minggu ditulis dengan rentang tanggalnya, persis seperti hitungannya: Minggu 1 mulai di hari cek pertama, aman atau rawan, dan cek berikutnya boleh sehari lebih awal dari 7 hari. Minggu berikutnya baru menyala saat rentangnya mulai. Cek lagi di minggu yang sama hanya mengubah hasil, jadi minggunya tidak bisa maju dengan mengetuk berkali-kali. Kalau ada temuan di Minggu 1, cek berikutnya tetap Minggu 2. Kalau perlu lebih dari empat minggu, lingkarannya bergeser dengan nomor aslinya, misalnya Minggu 2 sampai 5. Judul, keterangan, lingkaran, Beranda, pengingat, dan PDF memakai tanggal cek yang sama.

Status "Perlu Cek" berarti belum diketahui aman atau tidak. Kalimat di bawahnya menyebut alasannya: telur menjadi nyamuk dalam sekitar 7 sampai 10 hari.

Tiap langkah **Siaga Hujan** dijawab Aman atau Ada masalah. Setelah keempatnya dijawab, layarnya menulis yang harus dikerjakan, hasilnya disimpan sebagai catatan bertanggal, lalu mengarah ke Pantau. Catatannya masuk laporan Pantau, bersama hasil tiap minggu. Laporannya diunduh sebagai PDF lewat jendela cetak browser.

Pengingat dipasang untuk tiap tempat (`logic/reminders.js`). Web tanpa server tidak bisa mengirim notifikasi saat ditutup, jadi pengingatnya muncul saat TIRTA dibuka: pesan di Beranda dan tanda di menu Pantau. Setelah dicek, pengingatnya pindah ke jadwal berikutnya.

## 7. Kode

- Satu file satu tugas, di bawah 200 baris kecuali data tulisan.
- Nama file dan fungsi memakai Bahasa Inggris sederhana. Komentar memakai Bahasa Indonesia dan menjelaskan alasan.
- Hitungan hanya ada di `logic/`, angka di `data/`, dan tulisan di `text/teks.json`.
- Pustaka yang ikut ke pengguna hanya `react` dan `react-dom`.
- Proyek disimpan di IndexedDB lewat `logic/projectStore.js` setiap kali diubah, hanya di browser itu. Kalau gagal, peringatannya tetap tampil sampai proyek itu berhasil disimpan, dengan tombol unduh cadangan.
- Waktu ubah (`editedAt`) hanya maju kalau isi proyek berubah, bukan saat dibuka, dipulihkan, atau diimpor. Proyek dari versi lama tidak diberi waktu karangan. Aturannya di `logic/recent.js`.
- Data yang rusak dilaporkan, tidak dihapus. Tempat dari versi lama dipindahkan sekali, dan simpanan lamanya dibiarkan.
- Service worker menyimpan semua file versi itu. Versi baru baru dipakai setelah pengguna menekan "Muat ulang".

## 8. Ketentuan lomba

| Ketentuan | Keputusan |
| --- | --- |
| HTML, CSS, JavaScript, boleh React | JavaScript, React, dan CSS biasa |
| Tanpa no-code | Semua ditulis sebagai kode |
| Repo publik dengan README | Repo GitHub |
| Hosting gratis | GitHub Pages |
| Nyaman di desktop dan HP | Diuji pada tujuh ukuran, 320 sampai 1440 px |
| Bantuan AI disebutkan | Ditulis di README |
