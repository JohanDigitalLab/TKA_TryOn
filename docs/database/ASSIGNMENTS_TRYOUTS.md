# Assignment dan tryout — instalasi database baru

Dokumen ini hanya untuk database baru. Tidak ada konversi, penghapusan tabel lama, pemilihan sumber penyimpanan, atau rewrite RPC melalui pemeriksaan definisi lama.

## Urutan instalasi manual

1. Siapkan skema inti: sekolah, profil, soal, versi soal, konfigurasi TKA, mata pelajaran, attempt ujian, serta role dan autentikasi Supabase.
2. Jalankan seluruh [bootstrap assignment/tryout](migration-create-assignments-tryouts.sql:1) satu kali. Bootstrap membuat delapan tabel kanonis dalam satu transaksi, mengaktifkan RLS, dan mencabut akses langsung role publik/siswa.
3. Jalankan [migrasi dashboard siswa](migration-mstudent-dashboard.sql:1) setelah seluruh dependensi dashboard tersedia. Definisi RPC dashboard langsung menggunakan skema kanonis; tidak dipasang oleh bootstrap.
4. Untuk fitur sekolah, jalankan [enhancement tryout sekolah](migration-school-tryouts.sql:1) setelah bootstrap. Lihat [panduan sekolah](SCHOOL_TRYOUTS.md:1).

Tidak ada deployment otomatis. Jangan menjalankan ulang bootstrap pada database berisi tabel tersebut. Jika transaksi gagal, lakukan rollback pada koneksi yang gagal sebelum memperbaiki penyebabnya. Jangan melanjutkan potongan statement tersisa. Migrasi ini bukan prosedur upgrade database existing.

## Kontrak data

[DDL kanonis](migration-create-assignments-tryouts.sql:1) adalah satu-satunya definisi dasar assignment/tryout. Parent tryout memakai identitas UUID, kode wajib maksimal 20 karakter tanpa default, judul unik, jenjang/mapel/kelas, jumlah soal, jadwal WIB tanpa zona, tipe, status, sekolah opsional, lima slot konfigurasi TKA dan audit. Detail terpisah menyimpan set soal, konfigurasi acak dan peserta beserta attempt opsional. Seluruh FK dasar memakai perilaku NO ACTION.

RPC dashboard mempertahankan bentuk hasil total/rows, lima baris per halaman, urutan waktu lalu ID, autentikasi dan isolasi peserta. Daftar tryout hanya mencakup status ACTIVE yang belum melewati deadline dan memiliki peserta sesuai pengguna. Konfigurasi TKA ditampilkan dalam urutan slot dengan nama mapel unik.

## Keamanan dan validasi

Bootstrap tidak menambahkan policy baca/tulis siswa. Akses aplikasi harus melalui kontrak RPC yang diizinkan. Enhancement sekolah menambahkan constraint jumlah, rentang waktu, kode set serta keunikan soal per set tanpa mendefinisikan ulang tabel dasar.

[Tes skema dan dashboard](../../tests/assignments-tryouts-schema.test.mjs:1) mengeksekusi DDL dan RPC aktual pada PGlite in-memory, termasuk kontrak kolom/default/FK/ACL, rollback benturan, pagination dan isolasi pengguna. Ini bukan pengujian database produksi maupun bukti race multi-koneksi. Log validasi historis bukan bukti hasil terbaru.
