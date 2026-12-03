# Penghapusan tabel A02 secara gagal-tertutup

## Status dan batas keselamatan

Belum diterapkan ke live. Koneksi tidak terverifikasi. Tidak ada backup yang telah diambil oleh pekerjaan ini. Migrasi destruktif hanya boleh diterapkan operator setelah ekspor dan latihan pemulihan berhasil pada salinan terisolasi.

Migrasi baru [penghapusan A02](migration-drop-a02-tables.sql:1) memasang kembali [penonaktifan RPC](migration-disable-a02.sql:5) dalam transaksi yang sama. Tiga RPC publik menolak operasi; hak eksekusi PUBLIC, anon, authenticated dicabut. Entitlement privat tetap no-op. Penghapusan hanya tiga tabel dengan RESTRICT, tanpa CASCADE. Fungsi freeze bersama, profil, sesi, jawaban, pertanyaan, dan tabel inti lain tidak dihapus.

## Audit referensi dan rekonsiliasi

Pencarian seluruh repositori menemukan referensi dalam [fondasi tahap 5](migration-stage-5-addendum-foundation.sql:430), [review modern](migration-results-review-metadata.sql:27), dua skrip maintenance penghapusan virtualpet, serta tes historis. Skrip maintenance memakai registri tabel opsional; bukan jalur start aplikasi. Migrasi historis dan tes historis sengaja tidak diedit.

- Wrapper tahap 5 dipindah oleh [tahap 6](migration-stage-6-learning-access.sql:61) ke privat, lalu dipanggil oleh [tahap 9](migration-stage-9-unrestricted-learning.sql:33). Migrasi mengganti hanya badan wrapper historis yang cocok persis. Hanya blok penulisan snapshot setelah start dihapus. Pemeriksaan aktor, recipient, membership, eligibility, penguncian baris/pertanyaan, dan panggilan implementasi dasar sekolah dipertahankan. RPC publik tahap 9 dan implementasi dasar sekolah tidak diganti.
- Pengaturan enforcement tetap digunakan untuk eligibility; mengaktifkannya kembali tidak memunculkan penulisan snapshot. Pengaturan bisnis dan fungsi pengubah pengaturan tidak diubah.
- Riwayat lama bisa bernama exam atau tryout setelah [rename](migration-rename-student-exam-history-to-tryout.sql:1). Hanya badan tahap 5 yang cocok persis diganti: metadata historis menjadi legacy/null tanpa join. Override modern yang tidak merujuk tabel dibiarkan, termasuk limit 500 dan label aplikasi. Override tak dikenal yang masih merujuk tabel menyebabkan kegagalan, bukan ditimpa versi limit 100.
- Review modern disalin utuh dari [definisi kanonis](migration-results-review-metadata.sql:1): seluruh field, owner check, submitted check, sumber metadata, opsi, kategori, dan fallback historis dipertahankan. Snapshot opsional dibaca dinamis hanya bila tabel ada.
- Audit badan fungsi semua schema non-sistem menolak referensi tersisa, kecuali freeze bersama dan review dinamis kanonis. Lookup pengecualian memakai to_regprocedure dan perbandingan IS DISTINCT FROM per OID: freeze boleh tidak terpasang, tanpa membuat fungsi pengganti dan tanpa melewati audit referensi tak dikenal akibat NULL. Freeze yang sudah ada tidak diubah. Pemeriksaan ini konservatif, bukan parser SQL: referensi yang dirakit lewat konkatenasi/dynamic SQL atau objek nonfungsi perlu inspeksi operator. Dependensi katalog lain tetap dihentikan oleh RESTRICT.

## Sebelum penerapan: ekspor, bukan asumsi backup

1. Verifikasi identitas host/proyek, database, role, versi PostgreSQL, dan daftar migrasi melalui prosedur operator yang disetujui. Jangan mengambil kredensial aplikasi secara otomatis.
2. Ambil backup database lengkap format custom menggunakan pg_dump versi yang kompatibel; simpan tanpa opsi penghilangan owner/ACL. Ekspor pula globals/role melalui pg_dumpall sesuai izin organisasi. Simpan di lokasi aman di luar repositori.
3. Ekspor data tiga tabel secara terpisah, lengkap dengan urutan kolom, row count dan checksum. Simpan dump schema lengkap agar FK, indeks, RLS/policy, trigger, owner, serta grants dapat direstorasi. [Backup penonaktifan](backup-disable-a02.sql:1) bukan backup data tiga tabel dan tidak cukup untuk rollback penghapusan.
4. Simpan definisi seluruh fungsi schema publik/privat melalui katalog, termasuk owner, konfigurasi, defaults, ACL (termasuk null/default ACL), dan identitas signature. Khususnya wrapper sekolah, implementasi legacy, kedua nama history, review, freeze, dan empat fungsi penonaktifan. Simpan dependensi katalog dan default privileges.
5. Restore backup di database terisolasi; jalankan migrasi ini di sana dengan klien yang berhenti pada error. Jika terjadi error (termasuk 42883 dari versi lama saat freeze absen), jalankan ROLLBACK pada session yang gagal sebelum perintah lain. Setelah penyebab diperbaiki, jalankan ulang seluruh skrip dari BEGIN sampai COMMIT; jangan hanya melanjutkan bagian audit/penghapusan. Cocokkan row count/checksum tabel inti dan uji sekolah dengan aktor berwenang/tidak berwenang.
6. Jika error A02_DROP_UNRECONCILED_FUNCTIONS muncul, ambil definisi/ACL fungsi yang tercantum, audit override terhadap sumber historis, buat migrasi rekonsiliasi eksplisit yang mempertahankan kontrak modern, lalu ulangi latihan. Jangan menonaktifkan pemeriksaan, mengganti teks badan fungsi secara massal, atau memakai CASCADE. Instalasi sebelum pemindahan tahap 6 memerlukan rekonsiliasi eksplisit juga.
7. Hanya setelah persetujuan destruksi data, jalankan [migrasi additive](migration-drop-a02-tables.sql:1) sebagai migrasi terakhir. Jangan menjalankan ulang fondasi lama setelahnya. Verifikasi tabel sudah tidak ada dan smoke-test review/riwayat/sekolah. Pemulihan memerlukan restore data beserta DDL/fungsi/ACL dari backup terverifikasi; bukan sekadar membuat tabel kosong.

## Pengujian lokal dan keterbatasan

[Tes terarah](../../tests/drop-a02-tables.test.mjs:1) memakai PGlite dalam memori dan migrasi asli. Fixture menjalankan wrapper historis, pemindahan tahap 6 dan wrapper tahap 9; implementasi dasar sekolah pada fixture merupakan double otorisasi minimal, bukan seluruh schema live. Tes mencakup riwayat fallback, penonaktifan, idempotensi, konservasi sesi inti, rollback dependensi view RESTRICT, dan penolakan override limit 500 yang belum direkonsiliasi. [Tes penonaktifan terdahulu](../../tests/disable-a02.test.mjs:1) memeriksa default, ACL, dan no-op.

Regresi tambahan menjalankan migrasi lengkap dua kali tanpa freeze, memastikan freeze tidak dibuat, serta memastikan fungsi tak dikenal tetap ditolak saat freeze absen. Setelah error, tes memverifikasi session gagal, rollback definisi/katalog fungsi dan data tabel, lalu rerun seluruh skrip setelah dependensi fixture direkonsiliasi. Kasus freeze terpasang membandingkan seluruh entri katalog fungsi sebelum/sesudah, termasuk OID, badan, owner, konfigurasi, dan ACL.

Tes ini belum menggantikan latihan integrasi pada salinan schema live lengkap: jalur sekolah dasar tahap 3 secara penuh, semua cabang membership/status/waktu/konkurensi, review per-pertanyaan runtime, serta konservasi seluruh row jawaban/profil belum seluruhnya dibuktikan oleh fixture minimal ini. Review diperiksa kesamaan sumber terhadap definisi kanonis. Jangan menganggap kelulusan tes sebagai izin menerapkan ke live.
