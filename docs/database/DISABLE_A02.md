# Penonaktifan empat fungsi A02

## Status dan cakupan

Perubahan ini belum diterapkan ke database live. Tidak tersedia koneksi live terverifikasi; pengujian hanya memakai database lokal sementara. Jalankan [migrasi penonaktifan](migration-disable-a02.sql) sebagai migrasi **terakhir**, sesudah seluruh migrasi historis, khususnya [foundation tahap 5](migration-stage-5-addendum-foundation.sql:327) dan [unrestricted learning tahap 9](migration-stage-9-unrestricted-learning.sql:43). Menjalankan ulang foundation setelahnya dapat mengaktifkan kembali RPC lama; terapkan kembali migrasi penonaktifan bila migrasi historis terpaksa diputar ulang.

- [RPC start](migration-disable-a02.sql:5), [evaluation](migration-disable-a02.sql:11), dan [subscription context](migration-disable-a02.sql:17) selalu melempar pesan A02_FEATURE_DISABLED, termasuk saat dipanggil owner. Tidak ada pembacaan aktor, data, atau dependency lama sebelum error.
- [Helper entitlement](migration-disable-a02.sql:24) menjadi no-op: pemanggilan internal selesai tanpa membaca atau menulis trial/subscription. **Ini bukan pemblokiran sekolah**; alur internal sekolah dapat meneruskan pekerjaan setelah memanggil helper. Ini mempertahankan kebijakan unrestricted tahap 9, bukan menghapus pemeriksaan otorisasi sekolah pada fungsi lain.
- [Pencabutan hak eksekusi](migration-disable-a02.sql:30) mencakup PUBLIC, anon, dan authenticated untuk keempat signature. Pemanggil langsung role tersebut mendapat permission denied, bukan pesan disabled. Owner dan pemanggil internal berhak tetap dapat mencapai body; tiga RPC publik tetap fail-closed. Grant eksplisit role lain tidak dihapus, tetapi tidak dapat menghidupkan kembali body lama. Role yang mewarisi owner/role berprivilege perlu diaudit operator.
- Nama parameter, default, tipe hasil, sifat stable untuk dua RPC pembacaan, keamanan definer, dan search path dipertahankan dari signature historis. Penggantian tanpa drop mempertahankan identitas fungsi serta dependency pemanggil.

Tidak ada tabel, data, fungsi trigger bersama, atau migrasi historis yang dihapus/diubah. Penonaktifan ini **tidak membuktikan tabel A02 siap dihapus**; penghapusan membutuhkan audit dependency, trigger, histori, dan retensi terpisah. Fungsi A02 selain empat target tetap di luar cakupan.

## Backup sebelum apply dan pemulihan

1. Pada koneksi yang telah diverifikasi operator, ambil backup schema melalui alat backup PostgreSQL yang biasa digunakan, termasuk definisi keempat target, owner, serta ACL/grantor/grant option. Simpan artefak di lokasi operasional terbatas, bukan repositori. Backup schema penuh paling sederhana untuk menghindari kehilangan detail ACL; jangan memulihkan seluruh schema untuk rollback empat fungsi.
2. Sebagai inventaris tambahan, ekspor hasil [query backup read-only](backup-disable-a02.sql). Pastikan tepat empat baris dan nama/signature cocok. Query menyertakan definisi, owner, ACL mentah dan ACL efektif (ACL null berarti default, bukan berarti tanpa hak). Query tidak mengubah database dan tidak otomatis membuat file backup. Simpan hasil secara aman **sebelum apply pertama**; jangan timpa dengan snapshot stub pada redeploy.
3. Periksa drift signature/default/owner dan role pada target. Prasyarat: schema public/private serta role anon/authenticated tersedia. Gunakan owner fungsi atau operator berhak; ketidakcocokan tipe/nama parameter akan menggagalkan transaksi, bukan diatasi dengan drop.
4. Terapkan [migrasi](migration-disable-a02.sql) secara utuh. Transaksi mencakup empat penggantian, pencabutan grant, dan notifikasi pemuatan ulang schema API. Migrasi dapat dijalankan ulang; tidak menyimpan backup berulang di tabel aplikasi.
5. Verifikasi owner mendapat disabled untuk tiga RPC, authenticated ditolak, dan smoke test sekolah tetap berjalan. Tes lokal bukan bukti keseluruhan integrasi sekolah live.
6. Jika rollback diperlukan, tinjau dampak mengaktifkan kembali fitur/policy lama. Dalam transaksi terkontrol, pulihkan hanya empat definisi dari backup pra-apply, owner, dan ACL persis seperti semula; bersihkan grant yang tidak ada pada snapshot, lalu kembalikan grant beserta grant option/grantor sesuai backup menggunakan operator berwenang. Jangan memberi grant PUBLIC secara menyeluruh atau mengasumsikan ACL historis sama dengan deployment. Muat ulang schema API dan verifikasi. Jangan menjalankan seluruh foundation sebagai rollback karena dapat mengubah objek lain.

## Pengujian lokal

[Tes terarah](../../tests/disable-a02.test.mjs) membandingkan header terhadap dua migrasi historis dan mengeksekusi migrasi nyata dua kali di PGlite. Fixture menggunakan role minimal, tabel trial sentinel, dependency aktor yang sengaja gagal bila dipanggil, dan pembungkus sekolah berhak definer. Tes memeriksa error owner, penolakan role anon/authenticated, pemanggilan bernama/default, kestabilan identitas/default/ACL saat redeploy, keberhasilan pembungkus internal, serta tabel trial yang tetap identik.

Jalankan tes melalui Node test runner dengan berkas [disable-a02.test.mjs](../../tests/disable-a02.test.mjs). Engine dideteksi dari paket lokal atau cache yang juga digunakan tes database lain; variabel lingkungan A02_PGLITE_MODULE dapat menunjuk modul engine lokal. Jika engine tidak tersedia, tes eksekusi ditandai skip secara eksplisit; tes source tetap dijalankan. Tidak ada koneksi jaringan database atau pembacaan kredensial aplikasi.
