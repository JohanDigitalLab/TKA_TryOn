# Inisialisasi kompetensi siswa baru

## Deployment manual

Terapkan [migrasi tambahan](migration-initialize-student-competency.sql) sebagai postgres **setelah** migrasi tabel kompetensi, katalog subject_topics (kolom subject_code), dan kolom account_type pada profiles. Jangan menjalankan ulang migrasi generator lama sesudah migrasi tambahan karena dapat mengganti wrapper publik. Tidak ada backfill akun lama dan tidak ada perubahan data saat deployment selain definisi fungsi/trigger. Migrasi dapat dijalankan ulang; hanya satu trigger dengan nama tersebut terpasang.

## Alur dan keputusan

- Registrasi halaman dan modal memakai Supabase auth.signUp langsung, bukan server action Next.js. Auth membuat profiles melalui handle_new_user; konfirmasi email dapat berarti belum ada session/actor.
- Daftar siswa sekolah memakai RPC create_school_student. RPC memvalidasi actor SCHOOL/ADMIN dan sekolah tujuan, membuat auth.users, lalu upsert profiles. Bila trigger auth lebih dahulu membuat profil, upsert berikutnya hanya update dan tidak menjalankan inisialisasi kedua kali.
- Titik bersama adalah AFTER INSERT profiles. Hanya account_type STUDENT (normalisasi kapital/spasi) yang diproses. Default account_type pada schema deployment harus STUDENT untuk profil yang dibuat handle_new_user tanpa account_type eksplisit; verifikasi sebelum deployment. Profil non-siswa dan perubahan profil tidak menjalankan generator.
- Signature aktual generator adalah public.generate_student_competency(uuid, text), bukan fungsi tanpa parameter. Inti yang sama dipindahkan ke private.generate_student_competency(uuid, text). Trigger memanggil inti privat untuk NEW.id; RPC publik tetap menolak actor kosong dan target selain dirinya kecuali superadmin. Tidak ada impersonasi JWT atau bypass berdasarkan trigger depth.
- Helper privat dan trigger function dimiliki postgres, search_path tetap pg_catalog, referensi tabel qualified, dan hak execute PUBLIC/anon/authenticated/service_role dicabut. Tidak ada RPC baru untuk inisialisasi lintas user. RPC publik lama tetap dapat dipakai siswa untuk dirinya dan superadmin sesuai kontrak sebelumnya.
- Seluruh kode subject non-kosong unik pada subject_topics diproses, sesuai strategi generator berbasis katalog. Tidak disaring jenjang karena jenjang profil sekolah mungkin baru diisi pada upsert berikutnya. Tidak bergantung pada AUTO_CALC_COMPETENCY yang hanya mengatur submit. Katalog kosong berarti tidak ada baris; topik yang ditambahkan kemudian tidak otomatis di-backfill.

## Transaksi dan error

Trigger sinkron berjalan dalam transaksi INSERT profil/auth/RPC yang sama. Error generator tidak ditangkap: seluruh pembuatan akun rollback, bukan akun berhasil dengan kompetensi parsial. Error Supabase kembali ke penanganan error UI yang sudah tersedia; auth mungkin hanya menampilkan pesan umum database error. Advisory transaction lock dan kalkulasi awal (jumlah 0, skor NULL, level NA) dipertahankan. Kegagalan sebelum INSERT profil, termasuk validasi WhatsApp pada versi handle_new_user tertentu, tetap menjadi kegagalan alur lama dan tidak diperbaiki migrasi ini.

## Validasi

Regression tests lokal memeriksa dua alur, pemicu insert saja, non-siswa, deduplikasi kode, ACL, wrapper authorization, kesetaraan body kalkulasi, dan transaksi. Tes tersebut adalah pemeriksaan source, bukan bukti eksekusi PostgreSQL.

Sebelum produksi, gunakan database staging disposable dengan schema aktual: uji signup tanpa session, tambah siswa oleh sekolah dan admin, email duplikat, non-siswa, upsert profil yang sudah ada, katalog kosong/multi-subject, direct RPC lintas siswa (harus ditolak), direct helper oleh authenticated/anon (harus ditolak), dan fault injection generator (auth/profil/kompetensi harus semuanya rollback). Verifikasi default account_type serta pemasangan trigger auth aktual; snapshot repo tidak memuat seluruh DDL auth/profiles. Periksa biaya sinkron saat katalog besar. Tidak ada migrasi atau pengujian terhadap database live yang dijalankan dalam pekerjaan ini.
