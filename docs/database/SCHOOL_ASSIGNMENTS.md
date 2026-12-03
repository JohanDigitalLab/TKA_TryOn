# Tugas Sekolah

## Deployment manual

1. Cadangkan database dan telaah schema staging. Jangan menjalankan migrasi otomatis ke live.
2. Bila tabel canonical belum tersedia, jalankan seluruh [migration-create-assignments-tryouts.sql](migration-create-assignments-tryouts.sql) secara atomik sesuai [ASSIGNMENTS_TRYOUTS.md](ASSIGNMENTS_TRYOUTS.md). Migrasi dasar bersifat destruktif terhadap pasangan legacy yang dikenal dan tidak boleh diulang pada schema baru. Perubahan target tryouts tetap dipertahankan.
3. Setelah schema dasar tersedia, jalankan [migration-school-assignments.sql](migration-school-assignments.sql) dalam staging. Migrasi menambah constraint sehingga data lama yang tidak valid akan menggagalkan transaksi; periksa dan koreksi secara manual, bukan menghapus data diam-diam. Migrasi ini juga tidak untuk dijalankan ulang tanpa review constraint.
4. Untuk database yang **sudah** menerima migrasi school assignments, jalankan hanya [migration-school-assignments-update.sql](migration-school-assignments-update.sql) secara utuh. Upgrade ini mengganti RPC workspace dan menambahkan RPC update tanpa menghapus tabel/data atau menambah ulang constraint. Aman diterapkan ulang. Jangan rerun migrasi dasar destruktif maupun migrasi school assignments yang memiliki ADD CONSTRAINT nonidempotent. Untuk instalasi baru, RPC update sudah disertakan pada migrasi school assignments terbaru.
5. Uji di staging dan deploy aplikasi setelah migrasi berhasil; pastikan cache schema PostgREST diperbarui. Semua akses tugas melalui RPC, tanpa service-role di browser dan tanpa grant tabel ke authenticated. Bila transaksi migrasi gagal, lakukan ROLLBACK sebelum mencoba lagi. Tidak ada deployment live otomatis.

## Kontrak

Sekolah diambil dari profil aktif; akun SCHOOL tidak dapat memilih sekolah lain. ADMIN dapat menyebut UUID sekolah melalui RPC; UI memakai sekolah yang ditautkan ke profil. Akun tanpa sekolah aktif ditolak. Jenjang berasal dari school_types, kelas akhir SD/SMP/SMA masing-masing 6/9/12. Mata pelajaran memakai subject_code. Jumlah UI question_count disimpan sebagai total_questions; baris RANDOM memakai no_of_questions. Deadline timestamp tanpa zona diperlakukan konsisten sebagai WIB, bukan zona perangkat.

Daftar menghitung status efektif menggunakan waktu database: EXPIRED setelah deadline, selain itu ACTIVE dengan penerima dan DRAFT tanpa penerima. Status tersimpan diperbarui ketika penerima berubah; tidak ada scheduler yang mematerialisasi EXPIRED. ARCHIVED disimpan permanen, hanya melalui konfirmasi setelah deadline. RPC membaca status efektif, bukan mengandalkan jam browser.

Pembuatan header dan satu jenis detail berada dalam satu transaksi. Total detail 1 sampai batas tugas. SET menyimpan FK versi published/current milik pertanyaan yang sesuai mapel, jenjang, dan kelas; teks ditampilkan sebagai teks aman, bukan HTML. Pencarian dibatasi 50 hasil per permintaan. RANDOM memakai pasangan tema/topik dari subject_topics; total boleh kurang dari batas tugas sesuai permintaan.

Tambah/hapus penerima mengunci header terlebih dahulu, memvalidasi siswa sekolah yang sama, memeriksa deadline memakai clock_timestamp setelah lock, dan memperbarui status dalam transaksi yang sama. Penerima dengan attempt yang sudah berjalan juga dapat dihapus sebelum deadline; attempt tidak dihapus. Status pengerjaan diambil dari attempt_id: SUBMITTED sudah, IN_PROGRESS sedang, selain itu belum. Fitur ini mengelola tugas/penerima; tidak menambahkan mesin pengerjaan tugas siswa atau mengubah alur legacy siswa.

## Edit Detail DRAFT

Detail DRAFT membuka form terisi judul, mapel, jumlah, deadline WIB, tipe RANDOM/SET dan tabel existing yang editable. Simpan memperbarui daftar/detail; Batal membuang perubahan lokal dan memuat ulang data tersimpan. Detail status selain DRAFT hanya-baca. Status tersimpan ACTIVE/EXPIRED tetap dihormati walaupun penerima kosong.

RPC update mengotorisasi sekolah aktif sebelum SELECT header scoped sekolah FOR UPDATE. Setelah lock, hanya status tersimpan DRAFT, deadline asli belum lewat, dan tanpa recipients yang diterima. Lock header sama dengan RPC penerima sehingga update dan penugasan terserialisasi. Token expected_updated_at wajib disertakan (boleh null untuk draft yang belum pernah diubah); token basi ditolak, bukan menimpa perubahan. Validasi header/mapel/jenjang/kelas/soal sama dengan create. Kedua jenis detail lama dihapus dan diganti dalam transaksi yang sama; kegagalan membatalkan seluruh perubahan. Versi soal harus current/published dan milik question_id yang sesuai, dikunci FOR SHARE; duplikasi dan total di luar 1 sampai batas ditolak. Deadline asli dan baru diperiksa lagi setelah lock soal, sebelum header disimpan.

## Verifikasi

Tes tambahan [school-assignment-update.test.mjs](../../tests/school-assignment-update.test.mjs) menjalankan PostgreSQL lokal PGlite: upgrade dua kali, penolakan ACTIVE/EXPIRED/ARCHIVED, penerima, deadline, sekolah asing, versi salah, rollback, perpindahan RANDOM/SET, dan token basi. Engine dapat disediakan melalui environment ASSIGNMENTS_PGLITE_MODULE; tanpa engine tes database dilewati secara eksplisit. Ini bukan simulasi dua koneksi PostgreSQL: wajib uji staging dua sesi untuk update versus ADD penerima, update versus update, serta deadline habis ketika menunggu lock. Tidak ada koneksi database live atau smoke test browser yang dijalankan oleh implementasi ini.

Jalankan tes school-assignments dan assignments-tryouts-schema serta lint halaman baru. Tes repository memeriksa kontrak sumber, bukan eksekusi PostgreSQL. Sebelum produksi wajib uji integrasi staging memakai token SCHOOL A/B, ADMIN, STUDENT dan anon: isolasi daftar/detail, penolakan UUID sekolah asing, versi salah, rollback total melebihi batas, duplikasi, perubahan penerima bersamaan, deadline terlewati selama menunggu lock, dan arsip yang tidak dapat dibuka kembali. Lakukan smoke test browser untuk pembuatan kedua jenis, pencarian soal, detail, penugasan, dan konfirmasi arsip. Tidak ada klaim tes database live atau browser otomatis.
