# Tryout sekolah: gunakan tabel participants dasar secara in-place

## Jalankan ini di SQL Editor

1. Backup schema/data/ACL/policy, rehearsal staging, dan hentikan writer sementara.
2. Jalankan **seluruh** [diagnostik read-only](diagnose-school-tryout-storage.sql:1). Pastikan parent canonical dan tabel participants sesuai [DDL dasar](migration-create-assignments-tryouts.sql:322), tanpa penyimpanan recipients/legacy yang bersaing. Audit juga consumer eksternal.
3. Untuk instalasi dasar existing, tempel perintah dari [header migrasi](migration-school-tryouts.sql:4), yaitu **SET school_tryouts.source = 'in_place';**, lalu **seluruh isi [migrasi sekolah](migration-school-tryouts.sql:1)** di bawahnya, dalam **SATU eksekusi SQL Editor**. Ini penting karena koneksi pooled dapat berbeda antar eksekusi. Jangan menjalankan hanya statement sesudah error.
4. Bila seluruh penyimpanan tryout belum ada, gunakan pilihan **SET school_tryouts.source = 'fresh';** di header yang sama, bukan in_place. Jangan menjalankan kedua pilihan. Rerun selalu in_place.
5. Bila transaksi sebelumnya masih gagal, jalankan **ROLLBACK;** terlebih dahulu pada koneksi tersebut. Migrasi sudah mempunyai transaksi sendiri; jangan bungkus dengan transaksi lain.
6. Setelah commit, reload schema PostgREST sudah dinotifikasi. Tidak perlu restart. Uji workspace, tambah/hapus penerima, pembatasan sekolah, dan reader siswa sebelum membuka writer kembali.

**Jangan jalankan ulang [migrasi dasar destruktif](migration-create-assignments-tryouts.sql:1). Jangan drop/copy/merge/rename tabel untuk melewati guard.** Tidak ada migrasi live yang dijalankan oleh implementasi ini.

## Mengapa error sebelumnya terjadi dan keputusan target terbaru

Migrasi sekolah sebelumnya mengharuskan anak recipients, sedangkan DDL dasar membuat participants. Error 55000 tersebut adalah konflik kontrak nama, bukan bukti kerusakan data. Sesuai persetujuan eksplisit pengguna terbaru **“gunakan tryout_participants”**, sekolah sekarang menggunakan tabel dasar yang sama secara langsung. Permintaan awal recipients telah diganti secara eksplisit, bukan diam-diam.

| Target aktif | Sumber yang diaudit |
|---|---|
| public.tryouts | [Parent dasar](migration-create-assignments-tryouts.sql:322) |
| public.tryout_question_set | [Soal/versi/set dasar](migration-create-assignments-tryouts.sql:346) |
| public.tryout_question_config | [RANDOM dasar](migration-create-assignments-tryouts.sql:355) |
| public.tryout_participants | [Penerima dasar, ID tryout_participant_id](migration-create-assignments-tryouts.sql:364) |

Kolom penerima dasar: ID UUID default acak/PK, ID tryout UUID wajib, ID user UUID wajib, ID attempt UUID nullable, unique pasangan tryout/user. FK menuju parent canonical, profil, dan attempt, semuanya NO ACTION. Tidak perlu mapping, rename kolom, migrasi rekonsiliasi opt-in, penggantian fungsi siswa, ataupun compatibility view. OID, baris, FK dan policy tetap melekat pada relasi yang sama.

Jika tabel recipients sudah ada (sendiri atau berdampingan), migrasi **menolak meskipun kosong**, tanpa memilih prioritas sumber. Schema alternatif dengan nama ID recipients juga ditolak; jangan menebak mapping. Gunakan hasil diagnostik untuk review terpisah. Legacy scheduled/users dan school-prefixed snapshot juga tetap ditolak. Parent yang hanya berganti nama tetapi masih memakai ID/label/multi-TKA lama bukan parent canonical dan tidak otomatis dikonversi.

## Inventaris consumer repository dan batas audit

Audit literal serta fragmen dinamis dilakukan pada SQL, aplikasi, helper, tes dan skrip repository; tidak mengakses database live.

- [DDL dasar dan RPC dashboard hasil integrasinya](migration-create-assignments-tryouts.sql:81) sudah membaca participants dengan pasangan tryout/user; tidak diubah. Cabang assignment dan signature/owner/ACL RPC tersebut tidak disentuh.
- [Migrasi sekolah](migration-school-tryouts.sql:1): seluruh workspace/create/update/mutate, validasi owner attempt/sekolah, status efektif, RLS/ACL dan FK sekarang mengikat participants. Parent tetap canonical.
- [Preflight sumber](school-tryouts-reconcile.sql:1) tertanam identik di migrasi; **bukan SQL standalone**. Collision recipients dan string fungsi alternatif (termasuk token tryout + recipient yang dipisah) ditolak. Tidak ada blanket replacement fungsi atau compatibility view dengan perluasan hak.
- [Halaman sekolah](../../src/app/school/tryouts/page.js:79) memakai RPC dan payload students/assigned; nama mode UI recipients hanyalah label state, bukan nama tabel. [Helper editor](../../src/lib/school/tryout-editor.mjs:41) menjelaskan target baru dan langkah manual.
- [Halaman siswa](../../src/app/student/page.js) memakai RPC dashboard; tidak mengakses tabel penerima secara langsung. Tidak ditemukan client query dinamis penyusun nama participants/recipients pada aplikasi. Modul start-TKA membentuk attempt TKA, bukan alasan mengganti tabel penerima sekolah.
- [Fixture canonical](../../tests/database/tryouts-canonical.sql:1) sekarang **sama dengan seluruh DDL tryout dasar**, termasuk participants, bukan tiruan yang menyembunyikan mismatch. [Tes database](../../tests/school-tryouts-database.test.mjs:1) menjalankan DDL dasar aktual.
- [Skrip repair lama](../../scripts/rebuild-school-tryout-migration.mjs:1) dinonaktifkan: generator historis tidak boleh mengembalikan target recipients/parent scheduled atau menimpa review terbaru. DDL dan fixture legacy tetap historis; bukan SQL deploy baru.

Diagnostik memberi kolom/default, constraints/FK masuk-keluar, owner/ACL kolom+tabel, RLS/policy, trigger, dependency katalog, definisi fungsi (termasuk string), view/rule/materialized view dan publication. Audit tekstual konservatif dapat menolak komentar atau nama fungsi tak terkait; review diperlukan, bukan bypass. Nama runtime yang disusun dari konfigurasi, SQL client eksternal, job/edge function di luar repo, role inheritance dan race multi-koneksi tidak dapat dibuktikan aman oleh pencarian repository/PGlite. DBA wajib memeriksa hasil diagnostik dan consumer eksternal di staging.

## Validasi, preservasi dan keamanan

Migrasi memerlukan pemilihan source eksplisit, lock ACCESS EXCLUSIVE target existing dan satu transaksi. Struktur/tipe kolom, identity/generation, PK/unique/FK/CHECK dan required extra columns diverifikasi. Trigger/rule/inheritance/partition/forced RLS serta CHECK tidak dikenal ditolak. Default baru hanya memengaruhi penulisan berikutnya; tidak ada UPDATE/backfill historis. Metadata update yang belum ada ditambahkan nullable; token lama fallback ke waktu create.

Upgrade additive memvalidasi NOT NULL, constraints dan FK yang belum tervalidasi. Tidak menghapus data agar lulus. Duplicate versi soal satu set, orphan, waktu invalid, jumlah soal invalid, attempt beda pemilik, penerima beda sekolah, konten SET/RANDOM tidak konsisten menggagalkan seluruh transaksi. Parent global dengan sekolah null tetap dipertahankan. Versi soal historis tidak wajib current/published.

OID tabel, identitas FK existing, UUID, jumlah/baris penerima, link attempt, owner, policy dan privilege SELECT dipertahankan. RLS diaktifkan; direct write PUBLIC/anon/authenticated dicabut sesuai kontrak sekolah sebelumnya. **Ini bukan preservasi seluruh privilege tulis**: jika ada writer siswa langsung dengan role tersebut, audit dan pindahkan ke RPC yang disetujui sebelum deployment. Tidak ditambahkan policy/grant baca atau view baru. RPC sekolah security-definer memakai search path pg_catalog dan scope aktif SCHOOL/ADMIN; helper private tidak diekspos.

## Kontrak UI/RPC

Empat RPC sekolah mempertahankan signature, ID tryout, payload students/assigned, selected_questions dan config. SET mendukung beberapa kode set, versi current/published untuk penulisan baru dan jumlah total terbatas. RANDOM memakai tema/topik valid serta jumlah positif; belum membuat attempt secara otomatis. Jadwal WIB tanpa zona, jenjang/kelas dari sekolah, token mikrodetik dipertahankan.

Status efektif berurutan ARCHIVED, EXPIRED bila deadline lewat, ACTIVE bila ada peserta, selain itu DRAFT. Update hanya draft sebelum deadline tanpa peserta. ADD idempoten untuk siswa aktif satu sekolah; REMOVE sebelum expiry; ARCHIVE setelah deadline dengan konfirmasi. Progress berasal dari attempt peserta yang dimiliki user yang benar: SUBMITTED selesai, IN_PROGRESS sedang, lainnya belum. Tidak ada klaim alur start-attempt sekolah end-to-end produksi telah selesai.

## Rollback

- **Sebelum commit atau saat error:** jalankan ROLLBACK pada koneksi gagal; seluruh perubahan DDL/RPC/ACL transaksi dibatalkan. Jangan meneruskan statement sisa atau mengulang DDL dasar.
- **Setelah commit:** tidak ada rename yang perlu dibalik. Hentikan writer dan rollback versi aplikasi bila perlu; perubahan additive aman dibiarkan sementara. Simpan definisi RPC/ACL/default sebelum deploy bila perlu mengembalikan kontrak sebelumnya melalui migrasi reverse yang direview. Jangan drop tabel/constraint yang sudah dipakai data baru. Pemulihan backup adalah prosedur insiden terencana, bukan skrip penghapusan otomatis.
- Bila collision/struktur tidak dikenal: kirim hanya result set diagnostik kolom/FK/consumer terkait untuk review; jangan membuat recipients kosong sebagai bypass.

## Verifikasi lokal

[Tes PGlite](../../tests/school-tryouts-database.test.mjs:1) menggunakan engine lokal atau ASSIGNMENTS_PGLITE_MODULE dan database in-memory, tanpa kredensial live. Mencakup DDL dasar kosong/terisi, OID/FK/baris/attempt, rerun, policy/reader siswa, lifecycle sekolah, collision recipients/legacy, schema drift, owner/sekolah invalid serta rollback. [Tes UI](../../tests/school-tryouts-ui.test.mjs:1) memeriksa kontrak editor. Hasil eksekusi terbaru dilaporkan terpisah; log historis di root bukan bukti kondisi live.

### Hasil validasi perubahan participants

- [Log regresi lokal](../../tryout-participants-results.txt:290): **128 lulus, 0 gagal, 0 skip**, meliputi PGlite tryout, UI tryout, regresi assignment sekolah, kompetensi, akses tryout dan WhatsApp.
- [Lint global](../../tryout-participants-lint.txt:1): selesai exit 0, tanpa error/warning.
- [Inventaris referensi repository](../../tryout-consumer-audit.txt:1) mencakup berkas tracked maupun untracked; bukan inventaris database live.
- Suite penuh repository dan build tidak dijalankan; tes historis assignment yang masih mengharapkan parent scheduled tidak diubah untuk menyembunyikan perbedaan parent.

PGlite bukan bukti blocking/race multi-koneksi PostgreSQL. Tidak ada database live, restart, atau rerun basis destruktif yang dilakukan.
