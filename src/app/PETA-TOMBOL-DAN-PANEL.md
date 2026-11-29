# PETA TOMBOL & PANEL TIRTA

Untuk menjawab "tombol/panel ini diproses kode yang mana?": cari nama yang terlihat di layar (Ctrl+F),
lalu buka file pada baris yang tertera. Di kode, label yang sama tertulis di dalam tag elemennya, contoh:
`<button /* BTN Simpan intervensi */ onClick={...}>`. Apa yang terjadi saat diklik ada di `onClick` pada baris itu;
kalau `onClick` memanggil fungsi (misalnya `go(...)` atau `loadDemo(...)`), fungsinya ditandai `// FUNGSI ...` di main.tsx.

Kode label:

| Kode | Artinya |
|---|---|
| BTN | Tombol |
| PNL | Panel / bagian halaman |
| NAV | Menu navigasi |
| FRM | Formulir |
| DLG | Jendela dialog |
| LIPAT | Bagian yang bisa dibuka-tutup |
| PILIH | Daftar pilihan (dropdown) |
| ISI | Kolom isian |
| CENTANG | Kotak centang |
| FUNGSI | Fungsi yang dijalankan tombol (di main.tsx) |

Total: 600 label.

## Aplikasi utama (main.tsx)

| Label | File | Baris |
|---|---|---|
| FUNGSI Tampilkan pemberitahuan di atas halaman | `LIVE/src/app/main.tsx` | 179 |
| FUNGSI Pemberitahuan "data belum lengkap" | `LIVE/src/app/main.tsx` | 181 |
| FUNGSI Bawa pengguna ke isian yang belum lengkap | `LIVE/src/app/main.tsx` | 299 |
| FUNGSI Buka daftar hal yang belum lengkap | `LIVE/src/app/main.tsx` | 307 |
| FUNGSI Simpan perubahan proyek (otomatis ke database) | `LIVE/src/app/main.tsx` | 376 |
| FUNGSI Pindah halaman (Persil/Hujan/Intervensi/Bandingkan/Rencana), dicek dulu kelengkapannya | `LIVE/src/app/main.tsx` | 380 |
| FUNGSI BTN Buka Contoh: membuat proyek contoh | `LIVE/src/app/main.tsx` | 425 |
| FUNGSI BTN Buat proyek baru | `LIVE/src/app/main.tsx` | 436 |
| FUNGSI Tambah intervensi baru | `LIVE/src/app/main.tsx` | 444 |
| FUNGSI Aktifkan / nonaktifkan intervensi | `LIVE/src/app/main.tsx` | 455 |
| FUNGSI Buka intervensi untuk diubah | `LIVE/src/app/main.tsx` | 468 |
| FUNGSI Mulai menaruh intervensi di peta | `LIVE/src/app/main.tsx` | 504 |
| FUNGSI Taruh intervensi di titik peta yang diklik | `LIVE/src/app/main.tsx` | 508 |
| FUNGSI Simpan data zona (nama, luas, koefisien) | `LIVE/src/app/main.tsx` | 522 |
| FUNGSI Simpan data hujan (skenario aktif) | `LIVE/src/app/main.tsx` | 632 |
| FUNGSI Hapus skenario hujan | `LIVE/src/app/main.tsx` | 687 |
| FUNGSI BTN Pilih rencana ini: simpan paket sebagai rencana pilihan | `LIVE/src/app/main.tsx` | 701 |
| FUNGSI BTN Simpan proyek ke database | `LIVE/src/app/main.tsx` | 713 |
| FUNGSI Muat ulang daftar proyek dari database | `LIVE/src/app/main.tsx` | 718 |
| FUNGSI Buka proyek tersimpan | `LIVE/src/app/main.tsx` | 720 |
| BTN Pilih skenario hujan (halaman Hujan) | `LIVE/src/app/main.tsx` | 748 |
| BTN Tunjukkan | `LIVE/src/app/main.tsx` | 804 |
| BTN Tutup pemberitahuan | `LIVE/src/app/main.tsx` | 805 |
| PILIH Ruang kerja | `LIVE/src/app/main.tsx` | 815 |
| BTN Simpan perubahan sebagai salinan | `LIVE/src/app/main.tsx` | 828 |
| BTN current result | `LIVE/src/app/main.tsx` | 860 |
| BTN Kembali ke Navigator | `LIVE/src/app/main.tsx` | 863 |
| NAV Alur perencanaan | `LIVE/src/app/main.tsx` | 865 |
| BTN Langkah alur (rail) | `LIVE/src/app/main.tsx` | 873 |
| BTN Lanjutkan dari sini | `LIVE/src/app/main.tsx` | 877 |
| FRM new project form | `LIVE/src/app/main.tsx` | 878 |
| ISI Nama proyek | `LIVE/src/app/main.tsx` | 879 |
| BTN Buat proyek baru | `LIVE/src/app/main.tsx` | 880 |
| BTN Buka Contoh | `LIVE/src/app/main.tsx` | 880 |
| BTN Unduh cadangan proyek | `LIVE/src/app/main.tsx` | 886 |
| ISI Buka berkas cadangan | `LIVE/src/app/main.tsx` | 887 |
| BTN Contoh: data lapangan belum lengkap | `LIVE/src/app/main.tsx` | 889 |
| PNL Properti zona terpilih | `LIVE/src/app/main.tsx` | 898 |
| FRM zone name editor | `LIVE/src/app/main.tsx` | 914 |
| ISI Nama zona | `LIVE/src/app/main.tsx` | 920 |
| BTN Simpan nama zona | `LIVE/src/app/main.tsx` | 929 |
| BTN Batal ubah nama zona | `LIVE/src/app/main.tsx` | 930 |
| BTN zone name edit | `LIVE/src/app/main.tsx` | 933 |
| PILIH Jenis permukaan | `LIVE/src/app/main.tsx` | 940 |
| PNL Properti zona | `LIVE/src/app/main.tsx` | 969 |
| BTN Permukaan | `LIVE/src/app/main.tsx` | 996 |
| BTN Kontribusi hujan | `LIVE/src/app/main.tsx` | 1003 |
| BTN Lihat yang belum lengkap | `LIVE/src/app/main.tsx` | 1011 |
| BTN Uji hujan pada persil ini | `LIVE/src/app/main.tsx` | 1011 |
| BTN Tunjukkan yang belum lengkap | `LIVE/src/app/main.tsx` | 1037 |
| PNL Belum ada skenario hujan | `LIVE/src/app/main.tsx` | 1048 |
| BTN Hapus | `LIVE/src/app/main.tsx` | 1051 |
| LIPAT Tambah satu skenario kosong | `LIVE/src/app/main.tsx` | 1052 |
| FRM Buat skenario hujan baru | `LIVE/src/app/main.tsx` | 1052 |
| ISI Nama skenario | `LIVE/src/app/main.tsx` | 1056 |
| BTN Buat skenario | `LIVE/src/app/main.tsx` | 1056 |
| BTN Coba intervensi | `LIVE/src/app/main.tsx` | 1072 |
| DLG Tangani air dari zona | `LIVE/src/app/main.tsx` | 1074 |
| BTN Pilih jenis intervensi untuk zona | `LIVE/src/app/main.tsx` | 1074 |
| BTN Batal memilih | `LIVE/src/app/main.tsx` | 1077 |
| BTN Letakkan di tengah persil | `LIVE/src/app/main.tsx` | 1079 |
| BTN Batal | `LIVE/src/app/main.tsx` | 1079 |
| BTN Pilih jenis intervensi untuk zona | `LIVE/src/app/main.tsx` | 1081 |
| BTN Lihat paket | `LIVE/src/app/main.tsx` | 1094 |
| PNL field decision readiness | `LIVE/src/app/main.tsx` | 1097 |
| BTN Lengkapi | `LIVE/src/app/main.tsx` | 1097 |
| BTN Lihat alasan | `LIVE/src/app/main.tsx` | 1098 |
| BTN Tambah intervensi | `LIVE/src/app/main.tsx` | 1100 |
| BTN Cara paket dipilih | `LIVE/src/app/main.tsx` | 1102 |
| BTN Ubah batas | `LIVE/src/app/main.tsx` | 1102 |
| DLG Cara paket dipilih | `LIVE/src/app/main.tsx` | 1107 |
| PNL Isi hujan aktif | `LIVE/src/app/main.tsx` | 1114 |
| BTN Atur skenario hujan | `LIVE/src/app/main.tsx` | 1114 |
| BTN Bandingkan paket | `LIVE/src/app/main.tsx` | 1133 |
| PNL plan mast cell | `LIVE/src/app/main.tsx` | 1138 |
| PNL Hujan uji | `LIVE/src/app/main.tsx` | 1142 |
| PNL Limpasan | `LIVE/src/app/main.tsx` | 1146 |
| PNL Status rencana | `LIVE/src/app/main.tsx` | 1150 |
| PNL Hasil perhitungan | `LIVE/src/app/main.tsx` | 1160 |
| PNL Isi kapasitas pada setiap skenario hujan untuk m | `LIVE/src/app/main.tsx` | 1180 |
| BTN Pilih hujan aktif (atas halaman) | `LIVE/src/app/main.tsx` | 1191 |
| LIPAT Data perhitungan | `LIVE/src/app/main.tsx` | 1210 |
| LIPAT Masih perlu diverifikasi | `LIVE/src/app/main.tsx` | 1229 |
| BTN Tutup Navigator | `LIVE/src/app/main.tsx` | 1264 |
| ISI Kedalaman hujan | `LIVE/src/app/main.tsx` | 1307 |
| CENTANG rainBasis | `LIVE/src/app/main.tsx` | 1329 |
| ISI Sumber hujan | `LIVE/src/app/main.tsx` | 1337 |
| BTN + Tambah catatan | `LIVE/src/app/main.tsx` | 1352 |
| BTN Terapkan hujan & hitung ulang | `LIVE/src/app/main.tsx` | 1355 |

## Bingkai dan menu (semua halaman)

| Label | File | Baris |
|---|---|---|
| DLG Kerangka jendela dialog (dipakai semua dialog) | `LIVE/src/app/shell/ContextDialog.tsx` | 22 |
| BTN Tutup | `LIVE/src/app/shell/ContextDialog.tsx` | 23 |
| PNL Jejak metode TIRTA | `LIVE/src/app/shell/MethodGuide.tsx` | 17 |
| PILIH Langkah yang ingin dipahami | `LIVE/src/app/shell/MethodGuide.tsx` | 18 |
| LIPAT Batas penerapan & sumber | `LIVE/src/app/shell/MethodGuide.tsx` | 25 |
| ISI Belum diketahui | `LIVE/src/app/shell/ProductionControls.tsx` | 31 |
| LIPAT number source | `LIVE/src/app/shell/ProductionControls.tsx` | 32 |
| PILIH Jenis resapan | `LIVE/src/app/shell/ProductionControls.tsx` | 39 |
| BTN fact edit | `LIVE/src/app/shell/ProductionControls.tsx` | 61 |
| BTN fact edit | `LIVE/src/app/shell/ProductionControls.tsx` | 62 |
| BTN fact edit | `LIVE/src/app/shell/ProductionControls.tsx` | 63 |
| BTN Atur intervensi | `LIVE/src/app/shell/ProductionControls.tsx` | 66 |
| BTN Tinjau angka | `LIVE/src/app/shell/ProductionControls.tsx` | 68 |
| DLG intervention save actions | `LIVE/src/app/shell/ProductionControls.tsx` | 70 |
| BTN Terapkan intervensi | `LIVE/src/app/shell/ProductionControls.tsx` | 70 |
| BTN Simpan untuk nanti | `LIVE/src/app/shell/ProductionControls.tsx` | 70 |
| LIPAT Bagaimana air digunakan? | `LIVE/src/app/shell/ProductionControls.tsx` | 114 |
| PILIH Air tampungan setelah hujan | `LIVE/src/app/shell/ProductionControls.tsx` | 114 |
| PILIH Ruang untuk hujan berikutnya | `LIVE/src/app/shell/ProductionControls.tsx` | 114 |
| PILIH Rencana vegetasi | `LIVE/src/app/shell/ProductionControls.tsx` | 115 |
| ISI connection | `LIVE/src/app/shell/ProductionControls.tsx` | 116 |
| LIPAT space details | `LIVE/src/app/shell/ProductionControls.tsx` | 118 |
| LIPAT Pemakaian kembali selama kejadian | `LIVE/src/app/shell/ProductionControls.tsx` | 122 |
| CENTANG reuseOn | `LIVE/src/app/shell/ProductionControls.tsx` | 122 |
| LIPAT source note | `LIVE/src/app/shell/ProductionControls.tsx` | 123 |
| ISI planningNotes | `LIVE/src/app/shell/ProductionControls.tsx` | 123 |
| LIPAT Kondisi pemasangan · boleh belum diketahui | `LIVE/src/app/shell/ProductionControls.tsx` | 124 |
| PILIH Kondisi lokasi | `LIVE/src/app/shell/ProductionControls.tsx` | 129 |
| ISI Dasar kondisi lokasi | `LIVE/src/app/shell/ProductionControls.tsx` | 129 |
| LIPAT Dasar penelitian jenis intervensi | `LIVE/src/app/shell/ProductionControls.tsx` | 130 |
| LIPAT Periksa perubahan angka | `LIVE/src/app/shell/ProductionControls.tsx` | 132 |
| LIPAT Periksa perubahan angka | `LIVE/src/app/shell/ProductionControls.tsx` | 154 |
| BTN Terapkan batas rencana | `LIVE/src/app/shell/ProductionControls.tsx` | 155 |
| LIPAT Sumber & asumsi proyek | `LIVE/src/app/shell/ProductionControls.tsx` | 159 |
| PNL Kelengkapan untuk melanjutkan | `LIVE/src/app/shell/ReadinessGuide.tsx` | 101 |
| BTN Tutup panduan isian | `LIVE/src/app/shell/ReadinessGuide.tsx` | 102 |
| BTN readiness primary action | `LIVE/src/app/shell/ReadinessGuide.tsx` | 103 |
| LIPAT readiness more | `LIVE/src/app/shell/ReadinessGuide.tsx` | 103 |
| BTN Item yang belum lengkap | `LIVE/src/app/shell/ReadinessGuide.tsx` | 103 |
| BTN Terapkan | `LIVE/src/app/shell/ReadinessGuide.tsx` | 103 |
| BTN help entry | `LIVE/src/app/shell/TirtaHelp.tsx` | 67 |
| BTN Baca lengkap | `LIVE/src/app/shell/TirtaHelp.tsx` | 70 |
| DLG Dasar TIRTA | `LIVE/src/app/shell/TirtaHelp.tsx` | 82 |
| BTN Kembali ke pekerjaan saya | `LIVE/src/app/shell/TirtaHelp.tsx` | 82 |
| NAV Topik Dasar TIRTA | `LIVE/src/app/shell/TirtaHelp.tsx` | 84 |
| BTN Topik Dasar TIRTA | `LIVE/src/app/shell/TirtaHelp.tsx` | 84 |
| PNL Bukti & batas penggunaan | `LIVE/src/app/shell/TirtaHelp.tsx` | 119 |
| LIPAT Menu tarik-turun | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 20 |
| BTN Menu langkah (Persil/Hujan/Intervensi/Rencana) | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 56 |
| PNL Navigasi proyek | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 58 |
| BTN TIRTA, buka proyek | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 59 |
| NAV Ruang kerja TIRTA | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 60 |
| BTN Proyek | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 61 |
| BTN Bandingkan | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 65 |
| BTN Buka simpanan lokal | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 73 |
| BTN Simpan | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 74 |
| BTN Laporan proyek | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 75 |
| BTN Tanya TIRTA | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 78 |
| BTN Tampilkan/sembunyikan petunjuk | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 79 |
| BTN Navigator TIRTA | `LIVE/src/app/shell/WorkbenchNavigation.tsx` | 84 |

## Halaman awal

| Label | File | Baris |
|---|---|---|
| LIPAT local projects | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 49 |
| ISI Cari proyek tersimpan | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 51 |
| BTN open project | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 54 |
| BTN Hapus | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 55 |
| DLG Hapus proyek tersimpan? | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 61 |
| BTN Batal | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 65 |
| BTN Menghapus… | `LIVE/src/app/1-landing/LocalProjectList.tsx` | 65 |
| BTN Hujan 50/100 mm (contoh) | `LIVE/src/app/1-landing/ProjectLanding.tsx` | 22 |
| BTN Tanpa intervensi | `LIVE/src/app/1-landing/ProjectLanding.tsx` | 42 |
| BTN Dengan 3 intervensi | `LIVE/src/app/1-landing/ProjectLanding.tsx` | 43 |
| PNL landing hero | `LIVE/src/app/1-landing/ProjectLanding.tsx` | 59 |
| NAV Jelajahi alur TIRTA | `LIVE/src/app/1-landing/ProjectLanding.tsx` | 74 |
| BTN Langkah alur (halaman awal) | `LIVE/src/app/1-landing/ProjectLanding.tsx` | 80 |

## Studio Persil

| Label | File | Baris |
|---|---|---|
| CENTANG pilihan | `LIVE/src/app/2-studio/DrawingSettings.tsx` | 22 |
| BTN Ubah dimensi awal | `LIVE/src/app/2-studio/DrawingSettings.tsx` | 24 |
| PNL Pengamatan area | `LIVE/src/app/2-studio/FieldObservationControl.tsx` | 18 |
| PILIH Kondisi yang pernah Anda lihat | `LIVE/src/app/2-studio/FieldObservationControl.tsx` | 20 |
| BTN Tambahkan catatan | `LIVE/src/app/2-studio/FieldObservationControl.tsx` | 26 |
| ISI Catatan pengamatan area | `LIVE/src/app/2-studio/FieldObservationControl.tsx` | 27 |
| BTN Persegi panjang | `LIVE/src/app/2-studio/Parcel.tsx` | 296 |
| BTN Bentuk bebas | `LIVE/src/app/2-studio/Parcel.tsx` | 297 |
| BTN Seluruh persil | `LIVE/src/app/2-studio/Parcel.tsx` | 298 |
| BTN Urungkan titik terakhir | `LIVE/src/app/2-studio/Parcel.tsx` | 299 |
| BTN Selesai | `LIVE/src/app/2-studio/Parcel.tsx` | 299 |
| BTN Batalkan menggambar | `LIVE/src/app/2-studio/Parcel.tsx` | 300 |
| BTN Edit batas | `LIVE/src/app/2-studio/Parcel.tsx` | 305 |
| BTN Ubah data | `LIVE/src/app/2-studio/Parcel.tsx` | 310 |
| BTN Pilih dan geser | `LIVE/src/app/2-studio/Parcel.tsx` | 313 |
| BTN Tambah zona | `LIVE/src/app/2-studio/Parcel.tsx` | 314 |
| BTN Edit titik zona | `LIVE/src/app/2-studio/Parcel.tsx` | 315 |
| BTN Hapus | `LIVE/src/app/2-studio/Parcel.tsx` | 316 |
| BTN Urungkan | `LIVE/src/app/2-studio/Parcel.tsx` | 317 |
| BTN Ulangi | `LIVE/src/app/2-studio/Parcel.tsx` | 318 |
| BTN Bantuan gambar | `LIVE/src/app/2-studio/Parcel.tsx` | 319 |
| BTN Pilih dan geser | `LIVE/src/app/2-studio/Parcel.tsx` | 328 |
| BTN Tambah zona | `LIVE/src/app/2-studio/Parcel.tsx` | 337 |
| BTN Titik | `LIVE/src/app/2-studio/Parcel.tsx` | 338 |
| BTN Hapus objek terpilih (Delete) | `LIVE/src/app/2-studio/Parcel.tsx` | 349 |
| BTN Urungkan sketsa | `LIVE/src/app/2-studio/Parcel.tsx` | 350 |
| BTN Ulangi sketsa | `LIVE/src/app/2-studio/Parcel.tsx` | 351 |
| LIPAT tool group | `LIVE/src/app/2-studio/Parcel.tsx` | 353 |
| FRM Ukuran persil (panjang x lebar) | `LIVE/src/app/2-studio/Parcel.tsx` | 358 |
| ISI Panjang persil | `LIVE/src/app/2-studio/Parcel.tsx` | 361 |
| ISI Lebar persil | `LIVE/src/app/2-studio/Parcel.tsx` | 361 |
| BTN Terapkan ukuran | `LIVE/src/app/2-studio/Parcel.tsx` | 364 |
| BTN Batal | `LIVE/src/app/2-studio/Parcel.tsx` | 364 |
| BTN Geser kiri | `LIVE/src/app/2-studio/Parcel.tsx` | 558 |
| BTN Geser atas | `LIVE/src/app/2-studio/Parcel.tsx` | 561 |
| BTN Geser bawah | `LIVE/src/app/2-studio/Parcel.tsx` | 564 |
| BTN Geser kanan | `LIVE/src/app/2-studio/Parcel.tsx` | 567 |
| BTN Data zona | `LIVE/src/app/2-studio/Parcel.tsx` | 576 |
| BTN Perkecil sketsa | `LIVE/src/app/2-studio/Parcel.tsx` | 580 |
| BTN Pas ke layar | `LIVE/src/app/2-studio/Parcel.tsx` | 586 |
| BTN Perbesar sketsa | `LIVE/src/app/2-studio/Parcel.tsx` | 589 |
| DLG Konfirmasi hapus zona/persil | `LIVE/src/app/2-studio/Parcel.tsx` | 599 |
| BTN Batal | `LIVE/src/app/2-studio/Parcel.tsx` | 603 |
| BTN Ya, hapus | `LIVE/src/app/2-studio/Parcel.tsx` | 603 |
| PNL Aliran air atap | `LIVE/src/app/2-studio/RoofDrainage.tsx` | 38 |
| PILIH Bentuk atap | `LIVE/src/app/2-studio/RoofDrainage.tsx` | 41 |
| PILIH Air keluar lewat | `LIVE/src/app/2-studio/RoofDrainage.tsx` | 46 |
| PILIH Air mengalir ke | `LIVE/src/app/2-studio/RoofDrainage.tsx` | 51 |
| BTN Tambah area sederhana / Isi luas saja | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 16 |
| DLG simple area dialog | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 17 |
| BTN Terapkan ukuran | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 17 |
| FRM parcelArea | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 18 |
| ISI Luas seluruh persil (m²) | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 19 |
| ISI Nama area | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 20 |
| PILIH Jenis permukaan | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 21 |
| BTN Luas | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 22 |
| BTN Panjang × lebar | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 22 |
| ISI Luas area (m²) | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 23 |
| ISI Panjang area (m) | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 23 |
| ISI Lebar area (m) | `LIVE/src/app/2-studio/SimpleAreaEntry.tsx` | 23 |
| DLG Data zona | `LIVE/src/app/2-studio/StudioInspector.tsx` | 65 |
| BTN Kembali ke sketsa | `LIVE/src/app/2-studio/StudioInspector.tsx` | 70 |
| BTN Kembali ke sketsa | `LIVE/src/app/2-studio/StudioInspector.tsx` | 72 |
| BTN roof | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 23 |
| DLG surface context dialog | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 25 |
| BTN Simpan konteks | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 25 |
| FRM roof | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 28 |
| ISI Tanggal pemasangan | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 49 |
| PILIH Tujuan air saat ini (deklarasi, bukan arah simul | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 51 |
| BTN Durasi & konteks hujan | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 65 |
| FRM Durasi dan intensitas hujan | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 66 |
| FRM Durasi dan intensitas hujan | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 66 |
| FRM Durasi dan intensitas hujan | `LIVE/src/app/2-studio/SurfaceScience.tsx` | 67 |
| BTN Pilih dari patokan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 39 |
| FRM Pilih koefisien limpasan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 45 |
| BTN Terapkan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 45 |
| FRM Pilih koefisien limpasan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 46 |
| BTN Patokan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 57 |
| BTN Isi custom | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 58 |
| PNL Patokan koefisien | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 60 |
| BTN coefficient range select | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 62 |
| BTN Pilihan patokan koefisien | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 65 |
| BTN Isi custom | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 67 |
| ISI Koefisien untuk perhitungan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 71 |
| ISI Sumber koefisien | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 74 |
| LIPAT coefficient source detail | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 76 |
| LIPAT Data zona lainnya | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 77 |
| ISI Nama zona | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 77 |
| PILIH Asal pori / celah permukaan | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 78 |
| ISI Bahan / kondisi | `LIVE/src/app/2-studio/ZoneDataFields.tsx` | 78 |
| PNL Daftar zona persil | `LIVE/src/app/2-studio/ZoneNavigator.tsx` | 24 |
| ISI Cari zona | `LIVE/src/app/2-studio/ZoneNavigator.tsx` | 26 |
| BTN Pilih zona (daftar Susunan lahan) | `LIVE/src/app/2-studio/ZoneNavigator.tsx` | 31 |

## Hujan & kondisi awal

| Label | File | Baris |
|---|---|---|
| BTN 50 mm | `LIVE/src/app/3-rain/RainTemplates.tsx` | 21 |
| BTN 100 mm | `LIVE/src/app/3-rain/RainTemplates.tsx` | 21 |
| BTN text button | `LIVE/src/app/3-rain/RainTemplates.tsx` | 22 |
| DLG Template hujan Anda | `LIVE/src/app/3-rain/RainTemplates.tsx` | 36 |
| FRM rain template form | `LIVE/src/app/3-rain/RainTemplates.tsx` | 36 |
| BTN Isi contoh 50 / 100 mm | `LIVE/src/app/3-rain/RainTemplates.tsx` | 53 |
| ISI Jumlah template baru | `LIVE/src/app/3-rain/RainTemplates.tsx` | 54 |
| ISI Nama template | `LIVE/src/app/3-rain/RainTemplates.tsx` | 56 |
| ISI Hujan | `LIVE/src/app/3-rain/RainTemplates.tsx` | 57 |
| PILIH Dasar hujan | `LIVE/src/app/3-rain/RainTemplates.tsx` | 59 |
| ISI Sumber data hujan | `LIVE/src/app/3-rain/RainTemplates.tsx` | 60 |
| BTN Buat | `LIVE/src/app/3-rain/RainTemplates.tsx` | 63 |
| BTN Limpasan awal | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 38 |
| BTN Bagian non-limpasan | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 39 |
| PNL Pengaturan hujan | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 74 |
| PNL rain parcel context | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 77 |
| PNL Hasil hujan | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 78 |
| PNL Air hujan di persil | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 79 |
| PNL Kontribusi zona | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 83 |
| ISI Cari zona | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 85 |
| BTN Pilih zona (kontribusi limpasan) | `LIVE/src/app/3-rain/RainWorkspace.tsx` | 88 |

## Intervensi

| Label | File | Baris |
|---|---|---|
| PILIH Jawaban pertanyaan intervensi | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 29 |
| BTN Lepas sumber air | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 52 |
| BTN Tambah sumber | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 52 |
| BTN Pilih lokasi penerapan | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 53 |
| BTN Lokasi belum diketahui | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 53 |
| CENTANG catchmentReviewed | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 56 |
| PILIH Penggunaan sumber | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 57 |
| PILIH Dasar kinerja | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 61 |
| ISI Tanggal pengukuran | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 62 |
| ISI soilChoicePresent | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 64 |
| CENTANG useZoneSoil | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 64 |
| ISI Resapan tanah (mm/jam) | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 64 |
| PILIH Dasar angka | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 65 |
| ISI Tanggal pengukuran tanah | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 66 |
| PILIH Kesesuaian terhadap kondisi air tanah | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 67 |
| ISI Kapasitas nominal tangki (m³) | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 75 |
| ISI Jumlah lubang | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 78 |
| ISI Diameter lubang (cm) | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 79 |
| ISI Kedalaman lubang (cm) | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 79 |
| ISI Nama intervensi | `LIVE/src/app/4-interventions/GuidedTreatmentFields.tsx` | 82 |
| BTN Tinjau dasar | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 35 |
| DLG intervention review | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 36 |
| BTN Simpan tinjauan | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 36 |
| LIPAT review issues | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 38 |
| BTN Tab bukti ilmiah | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 39 |
| FRM Bukti ilmiah intervensi | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 40 |
| LIPAT review details | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 80 |
| ISI Metode pengukuran | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 82 |
| ISI Tanggal pengukuran | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 82 |
| LIPAT Ukuran tangki | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 85 |
| LIPAT Media dan tanaman | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 87 |
| CENTANG pilihan | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 92 |
| LIPAT review details | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 93 |
| LIPAT Rincian pelaksanaan | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 99 |
| ISI connected | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 106 |
| CENTANG connected | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 106 |
| LIPAT Catatan sebelum pemasangan | `LIVE/src/app/4-interventions/InterventionScience.tsx` | 112 |
| PILIH Sumber air / zona yang diganti | `LIVE/src/app/4-interventions/InterventionTarget.tsx` | 13 |
| ISI target | `LIVE/src/app/4-interventions/InterventionTarget.tsx` | 14 |
| LIPAT Pilih beberapa zona | `LIVE/src/app/4-interventions/InterventionTarget.tsx` | 15 |
| CENTANG pilihan | `LIVE/src/app/4-interventions/InterventionTarget.tsx` | 15 |
| ISI target | `LIVE/src/app/4-interventions/InterventionTarget.tsx` | 16 |
| PNL Tambah intervensi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 34 |
| BTN Paket & kondisi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 34 |
| PNL Persil dan intervensi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 35 |
| PNL Intervensi terpilih | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 37 |
| PNL Dampak komposisi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 39 |
| BTN Periksa data | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 41 |
| BTN Ubah batas | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 43 |
| BTN Periksa kesiapan | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 43 |
| DLG Batas rencana Anda | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 45 |
| BTN Pilihan Paket & kondisi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 46 |
| BTN Bagian neraca air (ditampung/diresapkan/sisa) | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 62 |
| ISI Cari intervensi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 74 |
| BTN instance select | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 82 |
| BTN instance menu trigger | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 83 |
| LIPAT deferred treatments | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 85 |
| BTN Lanjutkan isian intervensi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 85 |
| DLG instance action dialog | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 86 |
| BTN Atur intervensi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 87 |
| BTN Pindahkan simbol | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 88 |
| BTN Buat salinan | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 89 |
| BTN Simpan untuk nanti | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 90 |
| BTN Hapus intervensi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 91 |
| BTN Pilihan Paket & kondisi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 107 |
| BTN Pilihan Paket & kondisi | `LIVE/src/app/4-interventions/InterventionWorkspace.tsx` | 110 |
| FRM Pembungkus formulir angka | `LIVE/src/app/4-interventions/PlanningNumberForm.tsx` | 17 |
| PNL → | `LIVE/src/app/4-interventions/PlanningNumberForm.tsx` | 27 |
| PILIH Dasar angka | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 20 |
| ISI (tersembunyi) sumber data | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 24 |
| ISI (tersembunyi) jenis bukti | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 25 |
| LIPAT Catatan sumber | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 26 |
| ISI Catatan | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 26 |
| CENTANG pilihan | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 34 |
| LIPAT Catatan sumber | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 35 |
| LIPAT Catatan sumber | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 36 |
| ISI Catatan | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 36 |
| PILIH Rencana sambungan air | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 43 |
| LIPAT Catatan sumber | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 43 |
| LIPAT Catatan sumber | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 43 |
| ISI Catatan sambungan air | `LIVE/src/app/4-interventions/SourceChoice.tsx` | 43 |
| DLG zone role dialog | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 37 |
| ISI Cari zona | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 38 |
| BTN Pilih zona (lokasi/sumber) | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 40 |
| BTN Pilih pada persil | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 42 |
| BTN Lokasi belum diketahui | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 43 |
| PNL Pratinjau biaya dan ruang | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 60 |
| PNL treatment composer | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 362 |
| NAV Ringkasan kebutuhan | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 364 |
| BTN Kelompok kebutuhan (Hubungan air, Kapasitas, ...) | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 364 |
| BTN Kembali ke pertanyaan | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 365 |
| ISI siteContext | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 368 |
| ISI capacityReviewed | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 368 |
| ISI soilChanged | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 368 |
| BTN Sudah | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| BTN Sebagian | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| BTN Belum tahu | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| BTN Tinjau data | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| BTN Langsung mulai | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| BTN Lanjutkan pengisian | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| ISI Nama intervensi | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 372 |
| LIPAT Mengapa TIRTA menanyakan ini? | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 374 |
| BTN Tinjau batas proyek | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 375 |
| BTN Sebelumnya | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 382 |
| BTN Belum tahu · lanjut | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 383 |
| BTN Selanjutnya | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 385 |
| BTN Tambahkan ke rencana | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 385 |
| LIPAT composer more | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 388 |
| BTN Simpan untuk nanti | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 388 |
| BTN Semua kebutuhan | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 388 |
| BTN Batal | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 388 |
| PNL Alur intervensi yang sedang dirancang | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 390 |
| PNL Kebutuhan dan hasil intervensi | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 404 |
| BTN Kesiapan intervensi (panel kanan) | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 411 |
| BTN Lihat semua kebutuhan | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 411 |
| DLG Semua kebutuhan intervensi | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 416 |
| PNL needs group | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 416 |
| BTN Kesiapan intervensi (panel kanan) | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 416 |
| BTN Lompat ke pertanyaan | `LIVE/src/app/4-interventions/TreatmentComposer.tsx` | 416 |

## Bandingkan

| Label | File | Baris |
|---|---|---|
| BTN Pilih paket | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 72 |
| BTN Grafik hujan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 72 |
| BTN Angka & pilihan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 72 |
| PNL Paket untuk dibandingkan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 74 |
| ISI Cari paket perbandingan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 75 |
| CENTANG pilihan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 83 |
| BTN text button | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 85 |
| BTN Kosongkan perbandingan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 91 |
| BTN Lihat angka & pilih rencana | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 92 |
| PNL Perbandingan paket terpilih | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 98 |
| BTN + Tambah paket | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 99 |
| BTN Pilih paket (tampilan HP) | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 100 |
| BTN Lihat data per hujan | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 114 |
| BTN Pilih rencana ini | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 122 |
| DLG compare rain detail dialog | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 130 |
| PNL Hasil belum tersedia | `LIVE/src/app/5-compare/ComparisonWorkbench.tsx` | 135 |
| BTN Pilih paket setara | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 112 |
| BTN Pilih paket setara | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 115 |
| BTN Pilih paket setara | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 116 |
| BTN Tinjau & terapkan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 123 |
| BTN Bandingkan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 123 |
| BTN Lengkapi intervensi | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 125 |
| BTN Batalkan pilihan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 127 |
| PNL Panduan TIRTA | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 130 |
| BTN Panduan lokasi | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 133 |
| BTN Konteks | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 133 |
| PNL Panduan kondisi lokasi | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 137 |
| PILIH Sumber air | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 139 |
| PILIH Lokasi pemasangan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 139 |
| LIPAT Kondisi yang perlu ditinjau | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 142 |
| BTN text button | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 142 |
| BTN Pilih prioritas & bandingkan paket | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 144 |
| BTN Pertanyaan cepat | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 147 |
| BTN text button | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 151 |
| LIPAT assistant sources | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 151 |
| FRM assistant composer | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 154 |
| ISI Pertanyaan Anda | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 154 |
| BTN Kirim pertanyaan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 154 |
| DLG Tinjau sebelum menerapkan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 158 |
| BTN Kembali | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 158 |
| BTN Terapkan sebagai rencana pilihan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 158 |
| CENTANG pilihan | `LIVE/src/app/5-compare/PlanningAssistant.tsx` | 158 |
| BTN Bagian grafik | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 55 |
| PNL Grafik biaya dan sisa limpasan | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 78 |
| BTN Pilih paket (grafik biaya) | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 105 |
| BTN Lihat isi & alasan paket → | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 107 |
| PNL Grafik lintas skenario hujan | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 144 |
| BTN single scenario row | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 156 |
| PNL Grafik lintas skenario hujan | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 164 |
| BTN Pilih paket (grafik hujan) | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 167 |
| BTN Label garis paket | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 186 |
| LIPAT Angka tiap hujan | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 195 |
| BTN Pilih skenario hujan (tabel angka) | `LIVE/src/app/5-compare/ScientificCharts.tsx` | 196 |

## Rencana & Dampak

| Label | File | Baris |
|---|---|---|
| PNL Konteks proyek dan paket | `LIVE/src/app/6-plan/AssistantContext.tsx` | 48 |
| PNL assistant context sheet | `LIVE/src/app/6-plan/AssistantContext.tsx` | 49 |
| PILIH Zona yang ditinjau | `LIVE/src/app/6-plan/AssistantContext.tsx` | 69 |
| PILIH Intervensi yang ditinjau | `LIVE/src/app/6-plan/AssistantContext.tsx` | 76 |
| BTN Tinjau paket dari pilihan ini | `LIVE/src/app/6-plan/AssistantContext.tsx` | 80 |
| BTN assistant context open | `LIVE/src/app/6-plan/AssistantContext.tsx` | 94 |
| BTN Kembali ke konteks langkah | `LIVE/src/app/6-plan/AssistantContext.tsx` | 95 |
| LIPAT Saran intervensi per zona | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 14 |
| BTN text button | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 18 |
| BTN Coba | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 22 |
| LIPAT Referensi saran | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 25 |
| LIPAT source note | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 38 |
| ISI Cari paket atau alasan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 42 |
| PILIH Paket tersisih | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 43 |
| PNL Alasan paket tersisih | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 45 |
| LIPAT Kelebihan & konsekuensi | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 53 |
| LIPAT Dasar & batas rekomendasi | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 63 |
| LIPAT Tujuan rencana & hujan yang wajib diperiksa | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 76 |
| FRM Target keberhasilan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 77 |
| FRM Target keberhasilan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 78 |
| PILIH Ukuran keberhasilan pada model | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 85 |
| ISI Belum ditentukan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 85 |
| BTN Terapkan target rencana | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 85 |
| CENTANG pilihan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 87 |
| PNL Kesimpulan belum tersedia | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 94 |
| PNL Kesimpulan rencana Anda | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 95 |
| LIPAT Mengapa memilih ini dibanding pilihan lain? | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 105 |
| LIPAT Hasil & kendala pada setiap hujan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 109 |
| LIPAT Penggunaan air, jenis intervensi & langkah lapan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 110 |
| LIPAT Catat alasan Anda memilih rencana ini | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 111 |
| ISI Alasan pilihan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 111 |
| LIPAT Penelitian pendukung & kecocokan studi kasus | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 112 |
| LIPAT Batas pembuktian aplikasi | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 113 |
| LIPAT source note | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 119 |
| FRM Simpan varian paket | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 121 |
| FRM Simpan varian paket | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 122 |
| BTN Simpan konfigurasi sebagai varian | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 123 |
| BTN Hapus varian | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 126 |
| LIPAT source note | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 142 |
| LIPAT source note | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 145 |
| BTN Bandingkan paket pengganti | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 156 |
| BTN Perbaiki opsi / target rencana | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 156 |
| PNL Paket untuk seluruh persil | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 166 |
| BTN Alasan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 172 |
| BTN Siapkan | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 172 |
| BTN Bandingkan paket | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 178 |
| DLG Detail paket | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 180 |
| DLG Detail paket | `LIVE/src/app/6-plan/DecisionSupport.tsx` | 180 |
| PNL Kesiapan rencana | `LIVE/src/app/6-plan/FieldDecisionReadiness.tsx` | 25 |
| BTN Langkah berikutnya | `LIVE/src/app/6-plan/FieldDecisionReadiness.tsx` | 35 |
| LIPAT Hal lain perlu ditinjau | `LIVE/src/app/6-plan/FieldDecisionReadiness.tsx` | 37 |
| BTN Tindak lanjut | `LIVE/src/app/6-plan/FieldDecisionReadiness.tsx` | 41 |
| PNL Evaluasi setelah pemasangan | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 28 |
| BTN Catat sebelum & sesudah | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 30 |
| BTN Tanggal belum diisi | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 31 |
| BTN text button | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 31 |
| BTN Hapus catatan | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 31 |
| DLG Pengamatan lapangan | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 33 |
| BTN Simpan catatan | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 33 |
| BTN Tab evaluasi lapangan | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 34 |
| FRM eventDate | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 36 |
| ISI Tanggal kejadian | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 42 |
| ISI Foto (maksimal 2 MB) | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 47 |
| BTN Lepas foto | `LIVE/src/app/6-plan/FieldEvaluationPanel.tsx` | 48 |
| BTN Kelayakan perlu ditinjau | `LIVE/src/app/6-plan/PlanScreening.tsx` | 38 |
| DLG Urutan neraca & sumber air | `LIVE/src/app/6-plan/PlanScreening.tsx` | 39 |
| LIPAT Urutan neraca & sumber air | `LIVE/src/app/6-plan/PlanScreening.tsx` | 40 |
| PNL Sumber yang dinyatakan | `LIVE/src/app/6-plan/PlanScreening.tsx` | 51 |
| PNL Sumber air & isi paket | `LIVE/src/app/6-plan/PlanSummary.tsx` | 17 |
| PNL Hasil rencana per skenario | `LIVE/src/app/6-plan/PlanSummary.tsx` | 26 |
| BTN Pilih skenario hujan (rencana) | `LIVE/src/app/6-plan/PlanSummary.tsx` | 27 |
| PNL REKOMENDASI DITAHAN | `LIVE/src/app/6-plan/PlanSummary.tsx` | 37 |
| PNL REKOMENDASI BERDASARKAN RENCANA PILIHAN | `LIVE/src/app/6-plan/PlanSummary.tsx` | 40 |
| PNL Kenapa pilihan ini masuk akal | `LIVE/src/app/6-plan/PlanSummary.tsx` | 48 |
| PNL Prioritas sebelum diterapkan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 49 |
| BTN Tampilkan 6 prioritas | `LIVE/src/app/6-plan/PlanSummary.tsx` | 49 |
| PNL Ketahanan pada skenario hujan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 52 |
| PNL Jika ingin meningkatkan hasil | `LIVE/src/app/6-plan/PlanSummary.tsx` | 53 |
| PNL Komposisi rencana pilihan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 85 |
| BTN Lihat isi paket | `LIVE/src/app/6-plan/PlanSummary.tsx` | 86 |
| BTN plan option | `LIVE/src/app/6-plan/PlanSummary.tsx` | 92 |
| PNL Biaya & lahan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 96 |
| PNL Makna untuk rencana ini | `LIVE/src/app/6-plan/PlanSummary.tsx` | 97 |
| BTN Ubah alasan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 97 |
| PNL Sebelum pemasangan dan tindakan rencana | `LIVE/src/app/6-plan/PlanSummary.tsx` | 100 |
| BTN Periksa sebelum pemasangan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 102 |
| BTN Ganti pilihan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 103 |
| BTN Unduh / ekspor | `LIVE/src/app/6-plan/PlanSummary.tsx` | 104 |
| BTN Ringkasan pra-perencanaan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 105 |
| DLG Detail intervensi dalam rencana | `LIVE/src/app/6-plan/PlanSummary.tsx` | 107 |
| BTN Lihat alasan, sumber & syarat penerapan | `LIVE/src/app/6-plan/PlanSummary.tsx` | 110 |
| PNL Pembagian volume limpasan | `LIVE/src/app/6-plan/PlanWaterFlow.tsx` | 29 |
| BTN Bagian diagram aliran air | `LIVE/src/app/6-plan/PlanWaterFlow.tsx` | 40 |
| PNL Rencana pilihan Anda | `LIVE/src/app/6-plan/PlanWorkbench.tsx` | 13 |
| BTN Tab Ringkasan / Penjelasan / Rekomendasi | `LIVE/src/app/6-plan/PlanWorkbench.tsx` | 14 |
| BTN Topik panel kanan | `LIVE/src/app/6-plan/PlanWorkbench.tsx` | 20 |
| DLG project report dialog | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 43 |
| BTN Menyiapkan… | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 44 |
| BTN Cadangan proyek | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 45 |
| BTN Laporan HTML | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 46 |
| BTN Ringkasan | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 51 |
| BTN Laporan rinci | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 52 |
| PILIH Paket dalam laporan | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 55 |
| CENTANG Sumber laporan | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 60 |
| PILIH Paket pembanding | `LIVE/src/app/6-plan/ProjectReportDialog.tsx` | 62 |

## Navigator pemandu

| Label | File | Baris |
|---|---|---|
| BTN Bandingkan pilihan yang siap | `LIVE/src/app/navigator/NavigatorDataPlan.tsx` | 17 |
| BTN Buka rencana pilihan | `LIVE/src/app/navigator/NavigatorDataPlan.tsx` | 18 |
| LIPAT navigator gap group | `LIVE/src/app/navigator/NavigatorDataPlan.tsx` | 19 |
| BTN Lanjutkan isian | `LIVE/src/app/navigator/NavigatorDataPlan.tsx` | 19 |
| BTN Gunakan mode Lapangan | `LIVE/src/app/navigator/NavigatorDataPlan.tsx` | 20 |
| BTN Jelajahi intervensi | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN Belum tahu | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN Atur aliran atap | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN Belum tahu | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| FRM Jawaban Navigator | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| ISI Belum diketahui | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| PILIH Dasar angka | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| ISI Sumber | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN Terapkan angka | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN Belum tahu | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN studio | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| BTN Belum tahu | `LIVE/src/app/navigator/NavigatorTaskRenderer.tsx` | 24 |
| PNL navigator task surface | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 44 |
| BTN Pilih tujuan (Navigator) | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 48 |
| CENTANG pilihan | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 49 |
| BTN Lanjutkan | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 49 |
| BTN Belum punya data | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 49 |
| BTN Pilih jenis intervensi (Navigator) | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 50 |
| BTN Pilih prioritas (Navigator) | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 51 |
| LIPAT Mengapa TIRTA menanyakan ini? | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 52 |
| BTN Ubah kebutuhan | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 54 |
| BTN Kembali ke tugas | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 54 |
| PNL navigator context | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 55 |
| BTN Buka ruang kerja langsung | `LIVE/src/app/navigator/TirtaNavigator.tsx` | 55 |

## Bagian yang dipakai bersama

| Label | File | Baris |
|---|---|---|
| LIPAT calculation source | `LIVE/src/app/shared/CalculationSource.tsx` | 11 |
| LIPAT Detail ilmiah & referensi | `LIVE/src/app/shared/CalculationSource.tsx` | 22 |
| LIPAT Detail ilmiah & referensi | `LIVE/src/app/shared/CalculationSource.tsx` | 37 |
| LIPAT Urutan intervensi & batas model | `LIVE/src/app/shared/CalculationSource.tsx` | 49 |
| ISI Angka rupiah | `LIVE/src/app/shared/RupiahInput.tsx` | 12 |
| PILIH Pilihan data ilmiah | `LIVE/src/app/shared/ScientificInputs.tsx` | 8 |
| PILIH Dasar angka | `LIVE/src/app/shared/ScientificInputs.tsx` | 9 |
| ISI Sumber / alasan | `LIVE/src/app/shared/ScientificInputs.tsx` | 10 |
| ISI Metode pengukuran | `LIVE/src/app/shared/ScientificInputs.tsx` | 11 |
| ISI Tanggal pengukuran | `LIVE/src/app/shared/ScientificInputs.tsx` | 11 |
| ISI Belum diketahui | `LIVE/src/app/shared/ScientificInputs.tsx` | 20 |
| PILIH Pilihan data ilmiah | `LIVE/src/app/shared/ScientificInputs.tsx` | 23 |
| BTN text button | `LIVE/src/app/shared/ScientificReference.tsx` | 10 |
| DLG Dasar ilmiah | `LIVE/src/app/shared/ScientificReference.tsx` | 11 |
| ISI Cari referensi | `LIVE/src/app/shared/ScientificReference.tsx` | 13 |
| LIPAT Konteks studi | `LIVE/src/app/shared/ScientificReference.tsx` | 16 |
| PNL Pembagian volume limpasan | `LIVE/src/app/shared/Visuals.tsx` | 46 |
| BTN text button | `LIVE/src/app/shared/Visuals.tsx` | 251 |
