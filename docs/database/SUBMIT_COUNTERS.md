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

## Kalkulasi kompetensi otomatis

Di akhir ketiga submit spesifik, sesudah status dan counter berhasil ditulis, server membaca [get_setting](migration-auto-calc-competency.sql:18) dengan grup SYSTEM. Hanya nilai teks tepat `1` mengaktifkan kalkulasi; `0`, nilai hilang/null, `TRUE`, dan nilai tidak valid tidak mengaktifkannya. Setting dari grup lain diabaikan.

Urutannya [recalc_student_competency](migration-recalc-competency.sql:23) dengan pemilik row attempt terkunci dan ID attempt, lalu [recalc_school_competency](migration-recalc-competency.sql:146) dengan school_id profil pemilik dan ID attempt. Siswa tanpa sekolah tetap dihitung; kalkulasi sekolah dilewati. Kedua signature adalah dua UUID, bukan satu UUID. Dispatcher tidak menghitung ulang atau menambah counter sendiri.

Semua berjalan dalam transaksi submit yang sama, tanpa exception swallowing: kegagalan setting/kalkulasi membatalkan status, jawaban, counter, dan kompetensi. Retry attempt selesai tetap ditolak sebelum kalkulasi. Ini berbeda dari best-effort client sebelumnya. Kalkulasi incremental siswa tidak idempoten; pemanggilan otomatis lama di [challenge](../../src/app/student/challenge/page.js:497) dihapus karena kini redundan dan berisiko kontribusi ganda. RPC manual dan signature/ACL kalkulasi tetap tersedia; jangan memanggil ulang untuk attempt yang telah dihitung otomatis.

## Deployment manual — belum diterapkan

1. Audit staging: schema exam/profiles/auth existing, kolom is_subscribed, serta foundation counter harus tersedia. Pertahankan semua hardening aplikasi dan migrasi existing. Jangan menjalankan reset game destruktif untuk fitur ini.
2. Instalasi baru mengikuti dependensi existing: stage-1/category grading dan helper konflik; tryout lalu exercise; foundation dan gamification common; migrasi game terkait; dispatcher generik sesudah migrasi game. Perhatikan foundation juga diperlukan sebelum RPC counter dipanggil.
3. Sebelum rollout, pasang [settings](migration-create-settings-table.sql), dependensi generate kompetensi siswa/sekolah dan helper otorisasinya, [recalc](migration-recalc-competency.sql), lalu [setting dan pembacanya](migration-auto-calc-competency.sql). Pastikan kedua recalc dua-UUID dan get_setting(text,text) tersedia. Nilai default seed adalah 1; nilai existing tidak ditimpa. Jalankan [migration additive](migration-submit-attempt-counters.sql) **TERAKHIR**, sebagai owner terpercaya, satu transaksi. Ini hanya mengganti empat body submit (tryout, exercise, dispatcher generik, gamifikasi) dengan salinan identik kanonik; tidak rename/drop fungsi atau mengubah ACL. ACL existing tetap dipertahankan. Prasyarat fungsi existing harus dipenuhi, bukan memakai additive sebagai fresh-install mandiri.
4. Untuk redeploy berikutnya gunakan sumber kanonik terbaru dalam repo ini; jangan replay salinan lama dari luar repo setelah additive. Tes parity memastikan additive identik dengan kanonik. Pengecualian rollout mirror ini tidak membuat sumber kanonik kedua; perubahan selanjutnya harus menyinkronkan keduanya.
5. Uji staging dengan role authenticated dan owner nyata; periksa custom hooks live untuk debit ganda. Verifikasi return, status, reward dan counter. Persetujuan eksplisit tetap diperlukan sebelum SQL live.

Deploy SQL server terlebih dahulu dengan setting 0, lalu deploy client challenge yang tidak lagi memanggil recalc, tutup/reload tab client lama, dan baru aktifkan nilai 1. Client lama yang masih memanggil recalc dengan setting TRUE harus dihentikan sebelum aktivasi untuk mencegah kontribusi ganda. Jangan gunakan kombinasi client baru dan SQL lama dengan setting aktif karena tidak ada kalkulasi otomatis. Tidak ada backfill attempt historis, restart, commit atau push.

## Validasi lokal

[Tes counter](../../tests/submit-attempt-counters.test.mjs) menjalankan body RPC nyata dalam PostgreSQL WASM disposable PGlite tanpa koneksi jaringan/kredensial aplikasi. Mencakup keempat RPC, direct tryout/exercise/assignment dan dispatcher TRYOUT/EXERCISE/ASSIGNMENT, ADMIN non-subscriber, subscriber/null subscription, counter null/normal, gagal ownership/payload, rollback luar, retry dan redeploy additive. Helper grading fixture sengaja minimal; suite game existing menguji grader/reward asli.

Hasil validasi ulang koreksi: suite penuh 421 pemeriksaan, 417 lulus, 0 gagal, 4 dilewati. Suite counter sendiri 44 lulus tanpa skip (42 kombinasi direct/dispatcher/subscription/counter, parity, dan induk integrasi). Lint terarah tes counter/timer serta pemeriksaan whitespace diff lulus. Gamification canonical tidak diubah pada koreksi ini; body additive dijaga identik lewat parity.

Concurrency dua koneksi belum diuji: PostgreSQL server native tidak ditemukan dan Docker daemon tidak aktif; PGlite satu koneksi tidak membuktikan race multi-session. Tidak menyalakan daemon. Sebelum production, uji dua sesi serentak pada attempt sama (hanya satu sukses), serta dua attempt owner sama (dua increment tanpa lost update). Sifat locking diverifikasi lewat kode, bukan klaim tes concurrency nyata.

Dokumen guard UX [tryout](../tryout-access-deployment.md) dan [gamifikasi](../gamification-access-deployment.md) menjelaskan pekerjaan frontend sebelumnya; pernyataan historis bahwa SQL/debit belum diubah kini dilengkapi rollout backend lokal di dokumen ini. Belum ada SQL live yang diterapkan.

## Validasi pembaruan auto competency

Targeted suite: 199 lulus, 0 gagal, 0 skip (counter/auto competency, sekolah, timer, database game common/VirtualPet/MapAdventure/BossFight, backend BossFight, dan WhatsApp). Tambahan 70 kombinasi menguji setting 1/0/hilang/TRUE/invalid, grup lain, sekolah ada/tidak, direct/dispatcher, urutan dan argumen, retry, rollback luar serta kegagalan kalkulasi siswa/sekolah. Settings reader dan submit memakai SQL asli; recalc pada suite submit berupa spy dua-UUID dengan validasi owner/status dan injeksi kegagalan, bukan bukti algoritme agregasi penuh/RLS native. Suite sekolah memeriksa SQL algoritme secara statis; fixture game menonaktifkan auto competency. Concurrency multi-session dan deployment live belum diuji.

Suite penuh pembaruan: 500 pemeriksaan, 495 lulus, 1 gagal, 4 skip. Kegagalan tests/subscription-category-scoring.test.mjs pada guard dashboard langganan berada di luar perubahan kompetensi; halaman siswa lokal user tidak diubah oleh tugas ini.
