# Tryout sekolah — database baru

## Urutan instalasi

1. Siapkan tabel inti sekolah, tipe sekolah, profil, mata pelajaran/topik, soal/versi, konfigurasi TKA dan attempt beserta autentikasi serta role Supabase.
2. Jalankan [bootstrap assignment/tryout](migration-create-assignments-tryouts.sql:1) satu kali secara utuh.
3. Jalankan [enhancement sekolah](migration-school-tryouts.sql:1) secara utuh: constraint sekolah, default, indeks, helper private, empat RPC publik dan ACL. Enhancement bergantung pada tabel kanonis bootstrap, tidak membuat tabel alternatif dan tidak memilih sumber penyimpanan.
4. Untuk dashboard siswa, pasang [migrasi dashboard](migration-mstudent-dashboard.sql:1) setelah bootstrap dan seluruh dependensi dashboard tersedia.

Seluruh eksekusi SQL dilakukan manual. Tidak ada deployment otomatis. Bootstrap dan enhancement bukan skrip rerun/upgrade database existing. Jika transaksi gagal, rollback pada koneksi tersebut; jangan melanjutkan statement sisa atau mengulang bootstrap sebagai perbaikan otomatis. Setelah commit, jangan menghapus tabel berisi data untuk membalik deployment; gunakan prosedur pemulihan atau migrasi reverse yang direview.

## Kontrak penyimpanan dan RPC

[Bootstrap kanonis](migration-create-assignments-tryouts.sql:1) mendefinisikan parent tryout dan detail set/config/peserta. [RPC sekolah](migration-school-tryouts.sql:1) menggunakan tabel tersebut langsung. Peserta menyimpan tautan attempt opsional; belum membuat attempt secara otomatis.

Sekolah aktif dengan akun SCHOOL hanya mengakses sekolahnya. ADMIN aktif dapat memilih sekolah aktif. Helper private tidak diekspos ke role aplikasi; fungsi publik security-definer menggunakan search path terbatas. RLS aktif dan akses tulis langsung dicabut. Tidak ditambahkan policy baca siswa sebagai jalan pintas.

SET mendukung beberapa kode set dan versi soal current/published untuk penulisan baru. Soal yang sama boleh ada di set berbeda, bukan dua kali pada set sama. RANDOM memerlukan tema/topik valid dan jumlah positif. Jumlah seluruh detail dibatasi question count. Jadwal menggunakan WIB tanpa zona; jenjang/kelas berasal dari sekolah. Update memakai token optimistis presisi mikrodetik.

Status efektif berurutan ARCHIVED, EXPIRED bila deadline lewat, ACTIVE bila ada peserta, selain itu DRAFT. Update hanya sebelum deadline tanpa peserta. ADD idempoten untuk siswa aktif satu sekolah; REMOVE sebelum expiry; ARCHIVE setelah deadline dengan konfirmasi. Progress hanya memakai attempt milik peserta yang benar: SUBMITTED selesai, IN_PROGRESS sedang dikerjakan, status lain belum dikerjakan.

Otorisasi dilakukan sebelum lock penulisan, lock parent tetap scoped sekolah, dan deadline diperiksa ulang setelah lock/validasi. Alur ini tidak membuktikan start-attempt sekolah end-to-end produksi sudah selesai.

## Verifikasi lokal

[Tes database](../../tests/school-tryouts-database.test.mjs:1) menjalankan bootstrap lalu enhancement pada PGlite in-memory: lifecycle, validasi, isolasi sekolah/role, token, archive, ACL, rollback urutan salah, serta pemeriksaan kontrak lock. [Tes UI](../../tests/school-tryouts-ui.test.mjs:1) memeriksa editor dan pesan instalasi. [Tes skema/dashboard](../../tests/assignments-tryouts-schema.test.mjs:1) memeriksa kontrak DDL dan akses peserta.

PGlite bukan bukti blocking/race multi-koneksi PostgreSQL. Tidak ada koneksi database live yang diperlukan. Catatan validasi historis tetap historis dan tidak menyatakan suite penuh saat ini hijau.
