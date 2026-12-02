# Counter setelah submit berhasil

## Sumber kanonik dan audit lokal

- [Dispatcher generik](migration_generic_exam_attempt.sql) adalah sumber tunggal RPC exam generik. [Stage 1](migration-stage-1.sql) tidak lagi mendefinisikannya.
- [Exercise](migration-start-student-exercise.sql) mendefinisikan submit exercise/assignment.
- [Gamification common](migration-gamification-common.sql) mendefinisikan submit game bersama. BossFight, VirtualPet, dan MapAdventure memanggil RPC tersebut langsung, bukan dispatcher exam/exercise; reward dan guard game tidak diubah.
- [Tryout](migration-start-tka-tryout.sql) mendefinisikan RPC existing submit_tka_attempt(uuid), yaitu submit tryout yang dimaksud (bukan nama baru submit_tryout_attempt). Signature/ACL tetap. Tes selalu memilih definisi TERAKHIR (last-wins) agar replay tidak menyembunyikan regresi.
- Pencarian seluruh SQL repo menemukan deklarasi counter hanya pada [foundation](migration-gamification-foundation.sql), tanpa increment/trigger counter atau debit start legacy. Client hanya membaca counter. Kondisi database terpasang belum diaudit; operator wajib memeriksa drift/custom trigger sebelum rollout.

## Perilaku

Submit exercise/assignment/tryout menaikkan tryout_counter di akhir transaksi. RPC tryout dan exercise masing-masing mendebit sendiri setelah transisi SUBMITTED sukses, sehingga pemanggilan langsung maupun dispatcher tepat +1, bukan +2. Dispatcher exam HANYA mendelegasikan TRYOUT/EXERCISE/ASSIGNMENT, tanpa increment sendiri. Submit gamifikasi menaikkan gamification_counter setelah penilaian dan transisi status berhasil. Counter menggunakan owner attempt yang dibaca dari row terkunci, bukan identitas pemanggil, dan hanya profil dengan is_subscribed eksplisit false yang diubah. Counter null dimulai dari nol. Tidak ada pengecualian ADMIN.

Signature, bentuk respons, ACL, auth/ownership, penilaian dan reward tetap. RPC existing hanya mengizinkan owner; tidak ada kemampuan admin submit on behalf yang ditambahkan. Retry selesai tetap menghasilkan error existing, tetapi tidak mendebit lagi. Lock attempt dan guard status existing menserialisasi submit yang bersaing. Update aritmetika profil menghindari lost update antar-attempt. Kegagalan submit, kegagalan update counter, atau rollback transaksi luar membatalkan seluruh transaksi.

## Deployment manual — belum diterapkan

1. Audit staging: schema exam/profiles/auth existing, kolom is_subscribed, serta foundation counter harus tersedia. Pertahankan semua hardening aplikasi dan migrasi existing. Jangan menjalankan reset game destruktif untuk fitur ini.
2. Instalasi baru mengikuti dependensi existing: stage-1/category grading dan helper konflik; tryout lalu exercise; foundation dan gamification common; migrasi game terkait; dispatcher generik sesudah migrasi game. Perhatikan foundation juga diperlukan sebelum RPC counter dipanggil.
3. Jalankan [migration additive](migration-submit-attempt-counters.sql) **TERAKHIR**, sebagai owner terpercaya, satu transaksi. Ini hanya mengganti empat body submit (tryout, exercise, dispatcher generik, gamifikasi) dengan salinan identik kanonik; tidak rename/drop fungsi atau mengubah ACL. ACL existing tetap dipertahankan. Prasyarat fungsi existing harus dipenuhi, bukan memakai additive sebagai fresh-install mandiri.
4. Untuk redeploy berikutnya gunakan sumber kanonik terbaru dalam repo ini; jangan replay salinan lama dari luar repo setelah additive. Tes parity memastikan additive identik dengan kanonik. Pengecualian rollout mirror ini tidak membuat sumber kanonik kedua; perubahan selanjutnya harus menyinkronkan keduanya.
5. Uji staging dengan role authenticated dan owner nyata; periksa custom hooks live untuk debit ganda. Verifikasi return, status, reward dan counter. Persetujuan eksplisit tetap diperlukan sebelum SQL live.

Tidak ada backfill attempt historis, perubahan client, restart, commit atau push.

## Validasi lokal

[Tes counter](../../tests/submit-attempt-counters.test.mjs) menjalankan body RPC nyata dalam PostgreSQL WASM disposable PGlite tanpa koneksi jaringan/kredensial aplikasi. Mencakup keempat RPC, direct tryout/exercise/assignment dan dispatcher TRYOUT/EXERCISE/ASSIGNMENT, ADMIN non-subscriber, subscriber/null subscription, counter null/normal, gagal ownership/payload, rollback luar, retry dan redeploy additive. Helper grading fixture sengaja minimal; suite game existing menguji grader/reward asli.

Hasil validasi ulang koreksi: suite penuh 421 pemeriksaan, 417 lulus, 0 gagal, 4 dilewati. Suite counter sendiri 44 lulus tanpa skip (42 kombinasi direct/dispatcher/subscription/counter, parity, dan induk integrasi). Lint terarah tes counter/timer serta pemeriksaan whitespace diff lulus. Gamification canonical tidak diubah pada koreksi ini; body additive dijaga identik lewat parity.

Concurrency dua koneksi belum diuji: PostgreSQL server native tidak ditemukan dan Docker daemon tidak aktif; PGlite satu koneksi tidak membuktikan race multi-session. Tidak menyalakan daemon. Sebelum production, uji dua sesi serentak pada attempt sama (hanya satu sukses), serta dua attempt owner sama (dua increment tanpa lost update). Sifat locking diverifikasi lewat kode, bukan klaim tes concurrency nyata.

Dokumen guard UX [tryout](../tryout-access-deployment.md) dan [gamifikasi](../gamification-access-deployment.md) menjelaskan pekerjaan frontend sebelumnya; pernyataan historis bahwa SQL/debit belum diubah kini dilengkapi rollout backend lokal di dokumen ini. Belum ada SQL live yang diterapkan.
