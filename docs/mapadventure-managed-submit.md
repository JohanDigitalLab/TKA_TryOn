# Investigasi submit managed student

## Temuan dan batas pembuktian

Status awal repositori bersih pada c17e3de, branch 01.00b-20261202. Tidak ada deploy, commit, push, atau koneksi database produksi.

Pesan akses adalah masking SQLSTATE 42501 di [server](../src/lib/server/mapadventure.js:59). Action aktual berada di [actions](../src/app/actions/mapadventure.js:25), bukan direktori student/actions. Enam argumen adalah user, node, answers, timeouts opsional, tools opsional, attempt. Dua nilai undefined bukan token: cookie bridge terverifikasi dan expected-user fence tetap dipakai. UUID nol dari laporan tidak membuktikan ID asli invalid. Jika benar-benar dikirim, UUID itu hanya lolos bentuk UUID, bukan otorisasi; sesi/ownership tetap harus cocok. Jangan menampilkan detail database kepada siswa.

Rantai akhir: [MapAdventure](database/migration-mapadventure-local-answers.sql:526) → [shared submit](database/migration-gamification-common.sql:544) → kalkulasi siswa → kalkulasi sekolah ketika AUTO_CALC_COMPETENCY bernilai 1 dan profil memiliki sekolah. [Recalc sekolah lama](database/migration-recalc-competency.sql:171) menuntut membership operator; [generator publik](database/migration-create-competency-tables.sql:230) menuntut admin sekolah. Pembuatan managed student mengisi relasi profil sekolah, tidak membuat membership operator. Akibatnya submit sah dapat dibatalkan atomik dengan 42501. Bahkan siswa yang diberi membership non-admin masih gagal pada agregat sekolah pertama.

Reproduksi PostgreSQL lokal memakai migrasi nyata, helper school_actor/school_require nyata, role authenticated, ACL RPC nyata, managed profile tanpa membership, dan kalkulasi otomatis aktif. Sebelum patch, submit ditolak School access denied dan attempt tetap IN_PROGRESS. Setelah patch, submit dan replay berhasil, generator langsung tetap ditolak. Ini bukti cacat kode repositori, **bukan bukti body/grants database produksi identik**. Fixture game lama mematikan kalkulasi otomatis sehingga tidak menangkap masalah ini.

## Hasil verifikasi dan perubahan bersamaan

- Suite MapAdventure: 150 tes lulus, tanpa kegagalan atau skip, termasuk reproduksi database managed student dan regresi perbaikannya.
- ESLint untuk tes database yang diubah dan pemeriksaan whitespace diff lulus.
- Suite gabungan kompetensi memiliki satu kegagalan kesetaraan sumber: definisi recalc pada migration-fix-competency-no-scores.sql telah berubah dan tidak lagi identik dengan migrasi canonical. Karena perubahan ini muncul bersamaan dan bukan bagian edit yang disengaja untuk perbaikan ini, perubahan tersebut dipertahankan; hasil suite gabungan tidak dinyatakan seluruhnya lulus.
- Perubahan bersamaan pada migration-bossfight-local-answers.sql juga dipertahankan. Tidak ada perubahan frontend/action, timer, atau penyimpanan jawaban sementara dalam patch ini. Terminal audit Word tidak dihentikan.

## Perbaikan manual

1. Jalankan [diagnostik read-only](database/diagnostic-mapadventure-submit.sql) sebagai operator database. Output hanya metadata fungsi/grants/fingerprint, boolean setting, dan nama trigger; tidak memuat token, ID siswa, jawaban, atau kunci. Periksa juga log PostgreSQL internal untuk konteks 42501; jangan kirim data sensitif ke browser.
2. Review dan terapkan [migrasi managed submit](database/migration-managed-submit-competency.sql) **secara manual**, setelah migrasi school onboarding, competency tables, recalc, serta koreksi no-scores existing. Backup definisi fungsi terpasang sebelum rollout. Bila ada drift/custom body, review perbedaan sebelum menjalankan.
3. Migrasi repeatable hanya menambah worker privat dan mengganti wrapper recalc sekolah; tidak mengubah data historis, timer, draft, counter contract, atau grants tabel. Jalur managed dibatasi akun aktif terverifikasi, profil STUDENT managed, sekolah aktif, dan attempt SUBMITTED milik caller pada sekolah yang sama. Akses operator lama tetap melalui school_require. Generator publik tetap admin-only. Worker privat tidak diberikan ke anon/authenticated.
4. [Migrasi local answers](database/migration-mapadventure-local-answers.sql) tetap prasyarat submit batch dan masih perlu dipasang manual bila belum ada. Jangan menimpa body local answers dengan migrasi MapAdventure lama setelahnya. Pasang migrasi managed-submit setelah migrasi recalc/no-scores; menjalankan ulang migrasi recalc lama akan mengembalikan cacat ACL.
5. Uji akun managed riil: submit, hasil tersimpan, retry tidak mendebit ulang; cek kalkulasi sekolah pertama dan berikutnya. Cek penolakan akun/sekolah inactive, attempt asing, dan akses generator langsung. Jika diagnostik menunjukkan penyebab lain, jangan menganggap patch ini otomatis menyelesaikan insiden live.

Tidak ada perubahan frontend/server action yang diperlukan. Timer per soal hanya Misi Sampingan, jawaban/tool lokal sebelum finalisasi, auth fence, dan izin timeout final database tetap dipertahankan. Tidak ada bypass auth, service-role client, atau grant luas.
