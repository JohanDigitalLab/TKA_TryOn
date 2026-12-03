# Sorting global master data admin

## Cakupan dan kontrak

- Tujuh halaman master menggunakan [workspace bersama](../../src/components/admin/master-data-workspace.js): pengguna, mata pelajaran, tema/topik, sekolah, tipe sekolah, jenjang pendidikan, dan settings. Tidak ditemukan CRUD master kustom lain di direktori admin/master. Bank Soal bukan bagian master referensi ini dan tidak diubah.
- Setiap header data mempunyai tombol native yang dapat digunakan dengan Tab, Enter, dan Space; indikator netral/naik/turun, fokus terlihat, dan status aria-sort none/ascending/descending. Header Aksi tidak dapat diurutkan; kolom nomor sintetis dapat memakai penanda sortable=false.
- Klik pertama menaik; klik ulang kolom aktif menurun; berpindah kolom kembali menaik. Halaman kembali ke 1, pencarian dan ukuran halaman existing (25) dipertahankan. Request sebelumnya dibatalkan; respons sukses/error terlambat tidak boleh menimpa hasil baru. Dependensi effect mencakup kolom dan arah, bukan objek konfigurasi yang berubah setiap render.
- Filter pencarian existing diterapkan dahulu di SQL; seluruh hasil filter diurutkan sebelum pagination, lalu agregasi JSON mempertahankan urutan yang sama. Total menghitung seluruh hasil filter, bukan halaman aktif.
- RPC menerima parameter opsional p_sort_column (default NULL: urutan legacy) dan p_sort_direction (default asc). Panggilan lama dengan 1–4 argumen tetap bekerja. Kolom di luar whitelist entitas serta arah selain asc/desc ditolak dengan SQLSTATE 22023. NULL pada arah memakai default asc; string kosong bukan default. Nama identifier di-quote dan arah hanya dari whitelist, bukan ekspresi SQL klien.
- Kolom mempertahankan tipe PostgreSQL asli: angka numerik, tanggal kronologis, boolean false sebelum true untuk asc, teks menurut collation database; NULL selalu terakhir untuk kedua arah. ID ascending memecah nilai seri, termasuk urutan legacy yang dahulu belum stabil. Tidak mengubah nilai kosong menjadi NULL atau menganggap NISN/NPSN sebagai angka. Nilai settings tetap teks opaque sesuai schema, bukan dipaksa numerik berdasarkan isinya.
- Email pengguna diurutkan memakai nilai tampilan hasil trim dari auth.users, termasuk NULL untuk email kosong. FK saat ini ditampilkan sebagai kode/ID mentah tanpa render mapping, sehingga urutannya juga kode/ID tersebut. Jika kelak UI menampilkan label hasil mapping, ekspresi sorting backend wajib ikut dipetakan; jangan hanya mengurutkan ID tersembunyi.
- Proyeksi field, whitelist payload simpan/hapus, otorisasi super-admin, sanitizer materi, upload ikon, navigasi, dan formulir settings/topics dipertahankan. Tambahan materi tetap hanya di editor topik, bukan kolom tabel.

## Deployment manual wajib (SQL sebelum frontend)

Implementasi dan pengujian tidak menjalankan migrasi di database live.

1. Backup dan uji pada staging. Ikuti prasyarat schema serta urutan [settings/topics](ADMIN_SETTINGS_TOPICS.md:11), termasuk [keamanan dan kolom aditif](migration-admin-settings-topics-security.sql).
2. Jalankan keseluruhan [migrasi RPC master terbaru](migration-admin-master-data.sql), bukan hanya menyalin badan fungsi daftar. Migrasi berjalan dalam transaksi: menghapus **signature lama tepat empat parameter tanpa CASCADE**, membuat satu signature enam parameter dengan default backward-compatible, mengembalikan komentar dan grants authenticated, mencabut akses PUBLIC/anon, lalu mengirim notifikasi reload schema PostgREST. Migrasi dapat dijalankan ulang. Pemilik migration harus memiliki wewenang mengubah fungsi dan grants.
3. Bila DROP melaporkan dependensi eksternal, jangan menggantinya dengan CASCADE. Transaksi dibatalkan sehingga fungsi/grants lama tetap utuh. Audit dependensi yang disebut PostgreSQL, simpan definisinya, lalu koordinasikan pelepasan dan pembuatan ulang dependensi di staging dalam deployment terkontrol; jalankan ulang migrasi penuh. Tidak ada dependensi SQL internal ke fungsi daftar yang ditemukan dalam repositori ini. ACL custom tambahan pada signature lama tidak disalin: kebijakan resmi tetap authenticated saja.
4. Pastikan hanya ada satu signature public.admin_master_list, dengan enam parameter dan default untuk lima parameter terakhir; tidak boleh tersisa overload empat parameter yang membuat pemanggilan PostgREST ambigu. Uji panggilan lama dan baru dengan sesi super-admin. Pastikan sesi non-super-admin dan anon ditolak. Jika aplikasi menampilkan pesan RPC belum tersedia, periksa penerapan migrasi dan reload schema cache PostgREST; jangan fallback ke sorting halaman lokal.
5. Deploy frontend setelah SQL berhasil. Tidak perlu dependency aplikasi atau environment secret baru. Tidak perlu me-restart dev server untuk menerapkan SQL. Jangan menjalankan migrasi settings/get_setting lama setelah migrasi keamanan.
6. Uji manual: dataset lebih dari 25 baris, pencarian aktif, pindah ke halaman 2, klik setiap header, balik arah, dan gabungkan halaman untuk memastikan urutan global tanpa duplikasi pada dataset yang tidak berubah. Uji cepat beberapa klik saat jaringan lambat; hasil terakhir harus menang. Uji Tab/Enter/Space dan indikator arah; pastikan Aksi/form/edit/hapus tetap bekerja. Pagination offset masih dapat bergeser bila data diubah secara konkuren; pemecah seri PK menjamin determinisme untuk dataset yang tidak berubah, bukan snapshot lintas request.

## Pengujian lokal

- [Tes sorting](../../tests/admin-master-sorting.test.mjs) menjalankan komponen aktual melalui SWC dengan hook/RPC harness: seluruh header tujuh entitas, status aksesibilitas, klik, reset halaman, retensi query/ukuran, pembatalan, respons lama sukses/error, dan tidak ada loop effect.
- Tes yang sama menjalankan migrasi dan fungsi SQL aktual melalui PGlite in-memory: upgrade signature lama, rollback aman ketika ada dependensi, reapply, panggilan legacy, ACL, seluruh kolom tampilan, sorting global multi-halaman pada hasil filter, nilai seri, angka/tanggal/boolean/email/NULL, total/clamp/offset, serta penolakan input berbahaya. Engine dapat disediakan melalui ADMIN_MASTER_PGLITE_MODULE; mengikuti resolver cache lokal yang sudah dipakai tes existing. Tidak menggunakan kredensial database live.
- Jalankan tes sorting bersama [regresi master](../../tests/admin-master-data.test.mjs), [settings/topics](../../tests/admin-settings-topics.test.mjs), dan [akses admin](../../tests/admin-access.test.mjs), serta lint proyek. Harness bukan browser E2E atau pengujian Supabase live.

### Hasil 3 Desember 2026

- Tes terarah empat berkas admin: **20 lulus, 0 gagal, 0 skip**, termasuk dua pengujian database PGlite nyata dan harness komponen aktual.
- Lint seluruh proyek dan pemeriksaan whitespace diff: **lulus**.
- Suite penuh: **676 tes, 625 lulus, 47 gagal, 4 skip**. Seluruh 47 nama kegagalan direproduksi identik pada salinan HEAD terpisah di direktori sementara, menjalankan tiga suite assignments-tryouts-schema, school-tryouts-database, dan subscription-category-scoring (78 tes baseline: 31 lulus, 47 gagal). Tidak ada nama kegagalan tambahan akibat sorting.
- Log suite penuh dan baseline disimpan di direktori TEMP sistem dengan nama tka-master-sorting-full-tests-20261203.log dan tka-master-sorting-baseline-tests-20261203.log; log existing proyek tidak ditimpa.
- Build produksi tidak dijalankan karena dev server existing aktif. Tidak ada restart, commit, koneksi database/storage live, atau klaim browser E2E.
