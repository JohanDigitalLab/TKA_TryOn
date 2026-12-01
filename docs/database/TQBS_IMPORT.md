# Impor langsung Excel standar TQBS

## Alur pengguna

1. Buka halaman Admin → Import Soal.
2. Unggah Excel XLSX atau XLS maksimal 10 MB.
3. Sistem mengenali sheet PETUNJUK, MATA_PELAJARAN, STIMULUS, SOAL, dan RESPON_KUNCI. Identitas akademik dibaca dari workbook, tanpa input metadata ulang atau AI.
4. Periksa jumlah soal, pratinjau, dan rincian validasi. Kesalahan memblokir seluruh batch; warning seperti pembahasan kosong tidak memblokir.
5. Pilih **Draft / telaah akademik** (default), atau **Langsung terbitkan seluruh batch**. Jalur kedua hanya tersedia untuk akun dengan seluruh izin workflow. Ketik **TERBITKAN SEMUA**, lalu konfirmasi bahwa isi, kunci, dan hak penggunaan siap diterbitkan tanpa telaah individual.
6. Hasil menampilkan jumlah soal, kode batch, serta status aktual DRAFT atau PUBLISHED. Satu kesalahan membatalkan seluruh batch, termasuk publikasi dan auditnya.

## Penyimpanan dan keamanan

- Endpoint unggah memeriksa sesi dan izin impor sebelum membaca file. Menggunakan identitas pengguna, bukan service role.
- Parser dan validator yang sama digunakan di browser dan server; server membaca ulang Excel asli dan tidak mempercayai hitungan validasi dari browser.
- Memakai satu RPC transaksi baru, yang membungkus mesin impor existing dan workflow publikasi existing. Migrasi baru wajib diterapkan sebelum merilis aplikasi ini. Tidak ada loop publikasi dari browser/API dan tidak ada fallback impor draft jika publikasi gagal.
- Database harus sudah memiliki mesin impor TQBS dan migrasi stage 7 agar operator dengan izin impor dapat menyimpan.
- ID soal atau stimulus yang sudah ada menyebabkan seluruh transaksi ditolak; tidak menimpa data lama dan tidak ada mode upsert pada jalur TQBS standar.
- Mode draft menyimpan soal DRAFT, versi PENDING_REVIEW/nonaktif, stimulus DRAFT. Mode publikasi menjalankan REVIEW → APPROVE → PUBLISH dalam transaksi database yang sama, menghasilkan soal/versi PUBLISHED dan versi aktif. Status stimulus tidak diubah karena workflow live tidak mengharuskannya; jangan mengubah kontrak stimulus secara implisit.
- Publikasi massal memerlukan izin impor, lihat, telaah, moderasi, dan publikasi pada akun aktif/terverifikasi. Server memeriksa izin tambahan melalui RPC izin, kemudian database memeriksa ulang seluruh izin. Izin browser hanya mengendalikan tampilan.
- Tidak melewati validasi: pemeriksaan workbook server tetap wajib; workflow database existing memeriksa pertanyaan, opsi/kunci/kategori, versi terbaru, hak penggunaan, dan rekonstruksi. Hitungan browser tidak menjadi dasar otorisasi atau jumlah publikasi. Metadata/master materi-topik untuk kelayakan ujian tetap merupakan kontrak terpisah; PUBLISHED bukan jaminan otomatis masuk semua ujian.
- Kedua audit existing (workflow dan review) tetap ditulis oleh workflow, dengan catatan eksplisit bahwa tindakan merupakan konfirmasi massal tanpa telaah individual. Catatan batch juga merekam jalur yang dipilih. Tidak mengklaim adanya review individual.
- Hasil AI, dokumen, CSV, dan workbook v8.1 tidak mendapat jalur publikasi baru. RPC baru menolak format selain standar TQBS; jalur AI existing tetap hanya draft. Tidak mungkin memastikan asal-usul teks dalam Excel buatan pengguna; pembatasan ini mencegah publikasi otomatis dari pipeline AI, bukan menjamin isi workbook tidak pernah disusun menggunakan alat eksternal.
- Setelah sukses tombol batch dinonaktifkan. Bila koneksi putus tanpa konfirmasi, periksa Bank Soal sebelum mengulang; penjagaan duplikat database tetap berlaku.

## Ketentuan data

Nama kolom memakai header standar TQBS huruf kecil. Sheet stimulus tetap wajib meskipun tidak ada stimulus. Hak penggunaan soal dan stimulus wajib eksplisit: ORISINAL, BERLISENSI, IZIN_TERTULIS, atau DOMAIN_PUBLIK. Kelas harus angka sesuai jenjang. Alias MI, MTs, MA dan gabungan SD/MI, SMP/MTs, SMA/MA dinormalisasi ke jenjang database. Soal mendukung PG_TUNGGAL, PGK_MA, dan PGK_KATEGORI.

Workbook khusus v8.1 tetap menggunakan jalur impornya sendiri; CSV/PDF/Word/gambar tetap melalui konversi dokumen.

## Audit kontrak dan penerapan dengan persetujuan

Audit baca-saja database pada 1 Desember 2026 mengonfirmasi mesin impor menyimpan soal DRAFT dan versi PENDING_REVIEW/nonaktif. Workflow publikasi memerlukan izin lihat serta izin setiap tindakan; kedua tabel audit ditulis oleh workflow existing. Tidak ada perubahan data live pada pekerjaan ini, termasuk batch draft yang sebelumnya dihapus, stimulus, atau riwayat impornya.

Ditemukan perbedaan existing: UI produksi menggunakan penanda TRYOUT_V8_1, sedangkan fungsi impor live memiliki dispatch TRYON_V8_1. Jalur v8.1 tidak diubah dalam fitur ini dan perlu verifikasi terpisah, bukan diganti secara implisit.

### Persetujuan pengecualian staging untuk rilis 1 Desember 2026

Pemilik secara eksplisit menyetujui pengecualian staging setelah diberi tahu bahwa konfigurasi pengujian lokal dan Vercel Preview menunjuk database produksi, bukan staging terisolasi. Risiko integrasi workflow lengkap yang belum diuji diterima untuk rilis ini. Pengecualian ini hanya berlaku untuk rilis ini, tidak menghapus kewajiban staging pada perubahan berikutnya.

Pengamanan rilis: audit fungsi live baca-saja, pencocokan project aplikasi/database, TLS terverifikasi, backup definisi dan hak akses sebelum migrasi, transaksi migrasi dengan pemeriksaan fungsi existing tidak berubah dan hak eksekusi RPC baru sebelum commit. Verifikasi produksi hanya memakai katalog database dan smoke check tanpa impor atau publikasi soal uji. Backup dan receipt disimpan lokal di direktori yang diabaikan Git, bukan dalam commit.

Verifikasi pra-rilis: 44 pengujian terarah lulus, lint lulus, build produksi dengan konfigurasi aplikasi lulus. Full suite: 334 lulus, 2 gagal pada MapAdventure/VirtualPet di luar lingkup fitur ini, 6 dilewati. Tes PostgreSQL tertanam tetap memakai dependency doubles; hasilnya bukan bukti integrasi workflow live penuh.

Urutan penerapan standar (staging dikecualikan hanya untuk rilis yang disetujui di atas):

1. Dapatkan persetujuan eksplisit pemilik untuk target staging dan, secara terpisah, untuk migrasi/deploy produksi. Jangan menjalankan skrip publikasi kandidat atau penghapusan draft.
2. Verifikasi project reference aplikasi cocok dengan host/user database, koneksi TLS terverifikasi, backup tersedia, dan definisi mesin impor, workflow, serta permission masih sesuai hasil audit. Jangan tampilkan kredensial.
3. Tinjau [migrasi transaksi TQBS](migration-tqbs-import-modes.sql), kemudian terapkan hanya pada target yang disetujui. Migrasi menambahkan satu fungsi dan hak eksekusinya, tanpa backfill atau perubahan fungsi workflow existing. Tidak mengubah status pertanyaan lama.
4. Pada staging, uji kedua jalur memakai akun terverifikasi: import-only, setiap izin publikasi yang hilang, akun tidak aktif, anonymous, mode/konfirmasi salah, duplikat, kunci kategori salah, hak penggunaan kosong, dan workbook AI/v8.1. Pastikan penolakan tidak meninggalkan batch/stimulus/soal/audit parsial. Uji batch multi-soal yang gagal di tengah publikasi; bandingkan isi dan audit sebelum/sesudah. Untuk sukses publikasi, pastikan tiga tindakan audit per versi dan status/current konsisten; untuk draft, pastikan tidak ada audit publikasi.
5. Setelah staging lolos dan persetujuan produksi diberikan, terapkan migrasi lebih dahulu, baru rilis aplikasi. Aplikasi baru bergantung pada RPC baru untuk kedua mode; jangan rilis UI/server sebelum migrasi. RPC yang belum ada menghasilkan kegagalan aman tanpa fallback atau penyimpanan parsial.
6. Verifikasi hasil memakai data uji yang disetujui, bukan batch historis. Hindari retry buta saat timeout; periksa kode/ID soal di bank soal terlebih dahulu.
7. Rollback aplikasi ke versi sebelumnya terlebih dahulu bila diperlukan; cabut akses/hapus fungsi baru hanya setelah tidak dipakai. Rollback deployment tidak menarik kembali soal yang sudah diterbitkan; pengarsipan membutuhkan tindakan workflow dan persetujuan terpisah.

Pengujian lokal meliputi parser/server/UI, pemeriksaan kontrak SQL, dan eksekusi migrasi pada PostgreSQL tertanam dengan dependency doubles untuk mesin impor/workflow. Pengujian tersebut membuktikan atomisitas pembungkus, bukan pengganti pengujian integrasi skema/workflow lengkap di staging. Tidak ada pengujian mutasi di produksi.
