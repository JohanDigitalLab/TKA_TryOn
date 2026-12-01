# Integrasi pemulihan wyogap + metadata — deployment ditahan

Tanggal audit: 2 Desember 2026 WIB. Branch kandidat: release/restore-wyogap-question-metadata. Worktree terpisah: .vercel/release-wyogap-metadata.

## Sumber yang dipertahankan

- Basis lengkap cc1ee7c mencakup BossFight, MapAdventure, VirtualPet, profil siswa, tema global dengan portal header, admin/master/settings, dan identitas resmi TKA TryOn.
- Basis integrasi 9edb3e2 adalah turunan langsung cc1ee7c, sudah mencakup eb79bb5 (Excel TQBS langsung), b240678 (runtime), serta 9edb3e2 (draft/publish transaksional).
- Metadata 087ee08 di-cherry-pick menjadi a16ec36 tanpa konflik: tema, topik, petunjuk, estimasi 1–180 menit, query, tampilan detail, validasi, dan payload penyimpanan.
- Tidak ada impor learning MVP atau generator varian yang belum di-commit. Tidak ada reset, penghapusan stash, atau perubahan worktree asal.

## Pengujian

- Suite default final: 382 total, 376 lulus, 0 gagal, 6 dilewati.
- Suite dengan PGlite BossFight/VirtualPet: 392 total, 391 lulus, 0 gagal, 1 dilewati.
- Suite SQL diperluas termasuk subject-session: 397 total, 394 lulus, 3 gagal, 0 dilewati. Dua subtest gagal dan satu induk gagal; rincian blocker di bawah.
- Gerbang rilis: 44 lulus. Memastikan route/component/client/server/SQL game tetap ada, tema global dan branding, metadata roundtrip dari fungsi editor aktual, kontrak SQL metadata, serta TQBS draft/publish.
- Lint lulus. Build Next.js 16.4.5 lulus; seluruh route game dan API serta bank soal/TQBS muncul.
- Build lokal memakai nilai publik Supabase dummy, tidak untuk deployment prebuilt.
- Perbaikan harness saja: PGlite MapAdventure memakai dependensi lokal, bukan cache absolut komputer lain; pemeriksaan hasil siswa mengikuti allowlist TRYOUT/PRACTICE/ASSIGNMENT yang memang mengecualikan semua game.

## Blocker produksi — jangan deploy kandidat ini sebelum diselesaikan

Suite opsional subject-session mengungkap bahwa game legacy yang masih berstatus TRYOUT/EXERCISE dan memiliki tautan sesi game dapat melewati pemeriksaan konflik saat waktunya masih aktif. Jalur resume bertipe sama dipanggil sebelum helper konflik. Harapan GAME_SESSION_ACTIVE tidak terpenuhi. Subtest ownership berikutnya gagal berantai karena sesi game tertinggal dari subtest sebelumnya.

Berkas SQL start tryout, start exercise, helper konflik, dan test subject-session identik dengan 9edb3e2 (tidak diubah integrasi). Ini masalah basis yang baru terungkap saat suite opsional diaktifkan, bukan akibat cherry-pick metadata. Tidak dilakukan perbaikan database live atau deploy aplikasi untuk menutupinya.

Tindak lanjut wajib: perbaiki kontrak resume/conflik dengan mempertahankan izin dan snapshot; buktikan seluruh suite SQL terisolasi lulus; audit kesesuaian definisi terpasang sebelum merencanakan perubahan database. Mutasi live memerlukan proses terpisah yang disetujui.

## Bukti database read-only

Audit memakai transaksi READ ONLY, hanya pg_proc dan information_schema.columns, lalu ROLLBACK. Tidak memanggil RPC bisnis atau mengubah data.

- Fungsi terpasang save_question_revision sudah membaca dan menyimpan theme/topic pada questions, clue/estimate_minutes pada question_versions; estimasi wajib integer 1–180, default 2 bila kosong. Menjaga permission bank_soal.edit, profil aktif, row lock, versi PENDING_REVIEW noncurrent, dan opsi/sumber stimulus.
- Keempat kolom tersedia; estimate_minutes NOT NULL default 2.
- Fungsi import_tqbs_batch terpasang mendukung draft/publish.
- Snapshot definisi revisi tanpa data/kredensial disimpan di [kontrak referensi](database/contracts/save-question-revision.sql). Ini referensi audit, BUKAN migrasi otomatis dan tidak dieksekusi ke produksi.
- Tidak ada uji simpan metadata melalui sesi pengguna live. Tidak ada panggilan AI.

## Status produksi aktual

Vercel CLI yang diperiksa: 68.0.0. Tidak ada deployment baru dijalankan karena blocker.

Alias https://tka-tryon-champion.vercel.app masih menunjuk https://tka-tryon-2p2j2aazz-johan-digital-lab.vercel.app, dpl_m2gR6URqEjgUeiqQq9aoC9K9qegQ, Ready, dibuat 1 Desember 2026 23:58 WIB. Sumber Git deployment lama tidak dibuktikan; tidak ada atribusi pelaku.

Smoke HTTP publik: halaman tiga game 404; POST tiga API game 404; POST API impor TQBS 404; halaman bank soal dan impor 200. HTTP 200 halaman bukan bukti lolos autentikasi atau gameplay. Tidak ada browser/gameplay terautentikasi yang diuji.

## Pencegahan dan sumber rilis berikutnya

[Konfigurasi paket](../package.json) menjalankan gerbang regresi rilis sebelum build. Pengujian keberadaan fitur adalah pertahanan terhadap deployment pohon sumber yang tidak lengkap, bukan pengganti seluruh suite SQL opsional.

Untuk mengaktifkan seluruh suite database, set BOSSFIGHT_PGLITE_MODULE, VIRTUALPET_PGLITE_MODULE, dan SUBJECT_SESSION_PGLITE_MODULE ke jalur absolut dependensi PGlite lokal, lalu jalankan suite. MapAdventure otomatis memakai dependensi lokal. Seluruh database uji disposable.

Rilis berikutnya harus berasal dari kandidat integrasi ini setelah blocker diselesaikan dan semua pengujian lulus, bukan branch metadata berbasis lama atau worktree fitur yang dirty. Push branch release baru tidak mengubah branch produksi otomatis di pengaturan remote. Setelah lolos, deploy source ke proyek Vercel existing dengan environment proyek asli, bukan hasil build dummy lokal. File lokal dan environment dikecualikan dari unggahan oleh [.vercelignore](../.vercelignore).
