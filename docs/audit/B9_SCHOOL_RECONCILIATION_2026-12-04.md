# B9 — Rekonsiliasi School selektif, 4 Desember 2026

## Status dan batas

**PARTIAL: surfaces lokal terintegrasi; bukan sertifikasi backend/rilis.** Subtask School saja pada branch aktif integrate/audit-reconstruction-20261204, HEAD dd377cb3542b7ec6466656f2bc9c82366b1d1ae1. Worktree sudah dirty dari pekerjaan parent/pengguna; perubahan tersebut bukan hasil subtask ini dan tidak dibersihkan. Tidak ada checkout, stage, reset, commit, fetch, network, SQL execution, DB connection, pembacaan environment/secrets, build, browser, atau interaksi server3100. Original pengguna dan skrip tema/browser tidak disentuh. Parent bertanggung jawab atas theme/build/browser/full checks.

Sebelum kode, dibaca [aturan agen](../../AGENTS.md:1), [rencana integrasi](BASELINE_INTEGRATION_PLAN.md:15), [audit rekonstruksi](RECONSTRUCTION_AUDIT_2026-12-04.md:17), [onboarding owner](../database/SCHOOL_ONBOARDING.md:11), [kontrak Advanced/Agenda](../database/SCHOOL_ADVANCED_AGENDA_CONTRACT.md:5), serta dokumentasi Next terpasang [layout/pages](../../node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md:41) dan [search params/Suspense](../../node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md:72). Layout persisten bukan tempat otorisasi membership. Boundary Suspense portal tetap dipertahankan.

## Provenance blob Git lokal

Baseline disetujui 3708f8e8a699f029110160c90f717e668a91eebe dengan branding b86823f21984e1ee4f42a86970ad594fad6a6df2. Daftar objek diperiksa melalui Git lokal read-only; isi empat halaman/portal baseline dibaca melalui Git show, bukan menyalin worktree saudara. Diff statistik 3708f8e → b86823f pada subtree School/komponen School kosong: tidak ada perubahan School pada lapisan branding tersebut.

| Permukaan baseline | Blob b86823f | Rekonsiliasi terhadap owner |
| --- | --- | --- |
| [Layout sekolah](../../src/app/school/) (baseline saja; tidak dibuat) | 711dea21646d1efee2500bb759e95db3b886ae67 | Guard SCHOOL/ADMIN ditolak: memblokir register/join guest dan staff bermembership lintas tipe akun. Tidak menambahkan layout induk. |
| [Dashboard](../../src/app/school/page.js) | a6857a2b40222112c1724bd7ee0afd958c3eda3c | Tidak menyalin modal provisioning/edit/reset sandi siswa atau statistik kompetensi. Pertahankan ringkasan workspace membership dan daftar profil legacy baca-saja; tambahkan navigasi dan lifecycle auth yang aman. |
| [Profil sekolah](../../src/app/school/profile/page.js) | 3ae13a85543056798a1fb918d076b9b062541ef3 | Baseline memakai profil akun + pemilihan admin, pembaca profil, update_school_profile dan set_school_operator. Tidak diaktifkan. Rute kompatibel memakai workspace owner dengan schools.id, membership admin, identitas tetap, profile_update untuk empat field kontak/alamat saja. |
| [Operator](../../src/app/school/operator/page.js) | a60626425634147c516e428219ed72effec1894e | Baseline mengedit profil operator dan storage avatar (upload/remove). Kontrak owner belum terbukti: hanya akun/peran baca-saja dan penerimaan transfer owner, tanpa mutasi profil/storage atau direktori email staf. |
| [Portal bersama](../../src/components/school/portal.js) | b9ae4c3faae900a5ab603961d9c98842edaeea91 | Helper baseline menerima nama RPC generik. Tetap memakai allowlist adapter owner, lifecycle generation dan capability gate, bukan helper generik. |

Objek owner HEAD yang dibandingkan/ditelusuri dengan sumber aktif: portal 85cf09e940cc05f6d0b3c8c411b6a53c6392a854; overview f9f13c8d82898fa4f18048be1cfbb040d05fe7a8; communications dd1a0570121a37335eac866c378eb819460d910c; transfers 33361aec00a4cd2126a621546321b2b5d2214669; teacher 30a99e06c084476a4e3a01054ed0c9577f97757b; agenda 40363b3d96bc1370b128c6f215c2dd5671958ed3; adapter dd7378e0167dd18b3d91c2a7da0ac84320f8e678. Portal sudah mempunyai perubahan parent sebelum subtask ini; implementasi menambahkan perubahan terarah di atasnya, bukan mengembalikan isi HEAD.

### Owner yang dipertahankan

- [Workspace manajemen](../../src/app/school/manage/page.js:9): membership siswa, kelas, undangan, permintaan, profile_update dan transfer primary tetap memakai RPC owner. Akun/staf legacy tidak dipromosikan dari profil.
- [Komunikasi](../../src/components/school/communications.js:6) dan [transfer](../../src/components/school/transfers.js:6): visibility pesan privat/tiket dan target transfer tetap keputusan server. Tidak menambah direktori, forwarding otomatis, atau acceptance dengan identitas browser.
- [Guru](../../src/app/teacher/page.js:35), [Agenda](../../src/app/school/agenda/page.js:6), [adapter Advanced](../../src/lib/school/advanced.mjs): tidak diganti atau diturunkan capability-nya. school-advanced-sql/1, school_reference schools.id, full duration, SET beku, revision, ownership dan revoke-deny tetap wajib.
- [Register](../../src/app/school/register/page.js) dan [join](../../src/app/school/join/page.js) tetap publik untuk informasi/login; preview/confirm/mutasi tetap sesi terverifikasi dan RPC berwenang. next/kode undangan tetap melalui alur auth owner.

## Manifest persis subtask

**9 berkas: 3 existing dimodifikasi + 6 baru; 7 sumber aplikasi, 1 tes, 1 laporan.** Tidak mengatribusikan seluruh dirty worktree kepada subtask ini.

| Berkas | Status | Perubahan |
| --- | --- | --- |
| [Dashboard sekolah](../../src/app/school/page.js) | Modified | Memakai watcher auth parent + loader generasi-aware; reset semua state pribadi saat auth event; publish satu snapshot setelah seluruh pembacaan berhasil; navigasi School. |
| [Portal](../../src/components/school/portal.js) | Modified, sebelumnya sudah dirty | Kosongkan/unmount konteks sebelum auth read; null session tidak menerima stale user dari respons error; auth epoch menolak notice/error/refresh hasil operasi akun lama; unsubscribe/unmount invalidate; tanpa replay mutasi; navigasi. |
| [Adapter RPC](../../src/lib/school/rpc-contract.mjs:71) | Modified | UUID null/undefined ditolak sebelum request workspace/mutasi. Null hanya sah bagi communications aggregate scope sesuai kontrak owner. Tidak menambah RPC. |
| [Loader dashboard](../../src/lib/school/dashboard.mjs:1) | New | Konteks owner lebih dahulu, verified email, profile read terbatas, membership + exact school scope untuk legacy read, guard generasi sesudah setiap await. Tidak membaca env atau mengimpor klien Supabase. |
| [Navigasi](../../src/components/school/navigation.js:1) | New | Discovery dashboard/profil/operator/manage/pesan/guru/Agenda/pengajuan; bukan otorisasi. Tidak memakai query sekolah sebagai izin. |
| [Rute profil](../../src/app/school/profile/page.js:1) | New | Re-export workspace owner; tidak menyalin editor/penetapan operator baseline. Parameter owner school tetap divalidasi terhadap membership; alias schoolId/school_id baseline tidak diterjemahkan menjadi authority. |
| [Rute operator](../../src/app/school/operator/page.js:1) | New | Email sendiri, membership aktif/peran, blocker editor eksplisit, IncomingTransfers owner. Guest hanya penjelasan; tanpa storage atau provisioning. |
| [Regresi School](../../tests/school-reconciliation.test.mjs:1) | New | 11 tes: loader/cross-profile/auth stale/scope/UUID, callback portal aktual via VM, lock/no replay/reload stale dan preservasi surfaces. |
| [Laporan B9](B9_SCHOOL_RECONCILIATION_2026-12-04.md) | New | Dokumen ini. |

Statistik Git terhadap HEAD untuk tiga tracked file sesudah implementasi: dashboard +21/-64, portal +38/-13, adapter +1/-1. **Angka portal mencakup perubahan parent yang sudah ada**, sehingga bukan net delta subtask dan tidak dijumlahkan sebagai klaim additions/deletions milik subtask. File count manifest di atas merupakan atribusi kerja yang tepat.

## Hasil tes aktual

Semua proses lokal; tidak memakai npm scripts/Next env loader. Pemeriksaan dependency tes School tidak menemukan dotenv, env.local, loadEnv atau process.env; harness mengimpor helper murni, membaca sumber/SQL/fixture katalog lokal sebagai data, dan menggunakan mocks/VM. Tidak mengimpor klien Supabase aplikasi. Beberapa tes existing memeriksa generator SQL offline dan snapshot katalog historis: **bukan eksekusi SQL/DB atau bukti live**.

Run pertama: **88 tes, 88 PASS, 0 fail/cancelled/skipped/todo**, exit 0. Setelah menambahkan dua regresi callback aktual, perintah final yang sama dijalankan ulang:

Perintah executable: node --test, dengan sembilan argumen file berikut (urutan persis):

1. [tests/school-reconciliation.test.mjs](../../tests/school-reconciliation.test.mjs)
2. [tests/school-rpc-contract.test.mjs](../../tests/school-rpc-contract.test.mjs)
3. [tests/school-onboarding.test.mjs](../../tests/school-onboarding.test.mjs)
4. [tests/school-assignments.test.mjs](../../tests/school-assignments.test.mjs)
5. [tests/school-advanced-frontend.test.mjs](../../tests/school-advanced-frontend.test.mjs)
6. [tests/school-advanced-agenda.test.mjs](../../tests/school-advanced-agenda.test.mjs)
7. [tests/school-advanced-deployment.test.mjs](../../tests/school-advanced-deployment.test.mjs)
8. [tests/school-blocker-migration.test.mjs](../../tests/school-blocker-migration.test.mjs)
9. [tests/portal-routing.test.mjs](../../tests/portal-routing.test.mjs)

**Final: 90 tests; 90 PASS; 0 fail, 0 cancelled, 0 skipped, 0 todo; exit 0; duration 511.2803 ms.** Di dalamnya 11 tes baru rekonsiliasi + 79 regresi existing. Pemeriksaan whitespace Git untuk tiga tracked path manifest exit 0, tanpa output error. Tidak menjalankan full suite, lint, build, browser atau PGlite pada subtask ini.

Batas harness: tes VM menjalankan body callback aktual dari portal dengan state sink tiruan; bukan mounted React/browser test. Tes capability dan SQL adalah mock/statis. Race account-change/logout dashboard mengeksekusi watcher parent dan loader nyata dengan deferred RPC; hasil lama tidak boleh menerbitkan snapshot atau memulai profile read setelah invalidate.

## Unresolved: stale/context/resume dan kontrak target

1. **Teacher auth lifecycle masih partial.** [Inisialisasi guru](../../src/app/teacher/page.js:44) membaca auth/context sekali. School switch mempunyai generation, tetapi tidak subscribe auth event. UI lama dapat tetap terlihat setelah account-change/revoke sampai reload; RPC tetap boundary dan capability diperiksa per operasi. Tidak mengklaim auth hardening teacher selesai; perlu scope berikutnya + regresi mounted/async mutasi. Tidak mengubah engine/tugas guru massal di subtask surfaces ini.
2. **Revokasi tanpa auth event belum realtime.** Dashboard/portal reset pada auth event atau refresh eksplisit. Perubahan membership eksternal dengan sesi sama tidak otomatis mengirim event; context lama dapat tampil sampai refresh. Workspace/komunikasi/Advanced tetap wajib otorisasi server setiap RPC. Tidak ada polling/subscription rekaan untuk memaksakan status live.
3. **Mutasi yang sudah dikirim tidak dapat dibatalkan oleh epoch UI.** Guard menolak hasil/notice/refresh lintas akun, bukan rollback request server yang telah berjalan. Ambiguitas respons tidak di-retry. Browser mounted, pergantian akun saat token refresh, pending form, serta unmount/reload bersamaan masih perlu pengujian parent. VM bukan bukti bahwa seluruh state komponen anak sudah aman.
4. **Refresh/unmount mereset form.** Reload portal kini sengaja menutup children sebelum auth read agar tidak menampilkan data lama. Draft lokal form/pilihan sekolah dapat hilang; konfirmasi UX dan preservasi draft yang terikat actor+school membutuhkan desain/test terpisah, bukan cache tanpa scope.
5. **Generic resume Agenda tetap BLOCKED verifikasi kontrak.** Start via scheduledId owner dipertahankan. Dispatcher resume generik harus terbukti membawa schedule identity/deadline dan menolak revoked/cancelled serta game legacy. Subtask ini tidak mengubah dispatcher atau menyatakan direct resume dashboard sudah lengkap; jangan memulihkan metadata dari browser cache. Lihat [gerbang resume](BASELINE_INTEGRATION_PLAN.md:102).
6. **Operator/profil baseline hanya selektif.** Edit profil operator/avatar, tambah/lepas staff legacy, provisioning/reset akun siswa dan analitik kompetensi belum direkonsiliasi terhadap owner. Tidak memanggil RPC baseline yang belum ada allowlist; tidak menambahkan SQL untuk membuat UI tampak berhasil. Profil sekolah mendukung hanya empat field owner; name/NPSN/type immutable. Rute profil menampilkan seluruh workspace admin, bukan editor baseline terpisah.
7. **Backend target dan ACL/RLS belum diverifikasi.** Snapshot lokal/histori dokumen bukan inventaris live. Perlu izin terpisah untuk staging A/B, revoked membership, transfer race, privat pesan/tiket, publish/cancel/revision, SET beku/full-duration dan resume/save/submit. Capability success hanya membuktikan kontrak untuk aktor yang dipanggil, bukan seluruh readiness deployment.

**Handoff:** parent dapat memasukkan sembilan path manifest ke review/full checks tanpa menyentuh originals pengguna. Tidak ada perubahan shared theme/header/browser scripts atau SQL. School Advanced, Agenda, communications, transfers dan membership owner tetap menjadi fondasi, bukan diganti baseline.
