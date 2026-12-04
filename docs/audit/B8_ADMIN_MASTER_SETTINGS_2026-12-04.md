# B8 — Integrasi Admin master/settings, 4 Desember 2026

## Status aktual

**IMPLEMENTED lokal:** navigasi bersama, enam halaman master baca-saja, editor empat settings nonrahasia dan tes perilaku. **BLOCKED:** seluruh mutasi master generik; aktivasi backend settings/list pada target belum diverifikasi. Ini bukan sertifikasi operasional live.

Branch integrasi tetap integrate/audit-reconstruction-20261204, HEAD dd377cb3542b7ec6466656f2bc9c82366b1d1ae1. Tidak ada staging/commit/merge/reset/deploy, pembacaan env, network eksternal, migrasi atau koneksi DB live. Server lama3100 dan root build cache tidak digunakan. Original pengguna dan direktori alat lama tidak ditimpa; hanya direktori verifikasi baru dibuat.

## Bukti sumber dan keputusan port

Objek Git diverifikasi langsung menggunakan show/rev-parse, bukan salinan dirty worktree. Baseline 3708f8e8a699f029110160c90f717e668a91eebe dan branding b86823f21984e1ee4f42a86970ad594fad6a6df2; owner remote origin/feature/admin-platform-settings adalah 9edb3e2254587f4539508ee0186264d5a027231a. Branch lokal bernama sama berbeda dan tidak dipakai sebagai owner. [Manifest](ADMIN_MASTER_SETTINGS_PROVENANCE.json) mencatat source path/blob/destination.

Enam definisi halaman berasal dari blob branding baseline; helper settings owner diadaptasi hanya untuk pesan error aman. Sidebar, workspace dan editor settings merupakan adaptasi selektif atas sumber yang ditelaah, bukan salinan penuh. Tes SQL diturunkan dari dua tes owner; regex navigasi historis tidak diport. Panduan [Next client/server](../../node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md) dan route handler terpasang dibaca sebelum perubahan.

## Manifest implementasi

- [Layout admin](../../src/app/admin/layout.js) mempertahankan login inline dan guard bersama, menambahkan [provider akses](../../src/components/admin/admin-access.js) dan [navigasi responsif](../../src/components/admin/admin-sidebar.js).
- [Dashboard](../../src/app/admin/page.js) memakai navigasi layout tanpa menu ganda; destinasi operator tetap hash dashboard, pemuatan kandidat dibatasi superadmin. Payload/workflow operator tidak diganti.
- [Akses](../../src/lib/admin/access.mjs:4) menggunakan role global, profil aktif/terverifikasi untuk master/settings, permission bank per action dan capability reviewer owner dari portal sekolah. Pemeriksa permission bank stage10 tidak mendukung kode reviewer, sehingga reviewer tidak disimpulkan dari endpoint itu. Tidak ada account_type guard atau bypass otomatis permission bank karena role.
- [Menu](../../src/lib/admin/navigation.mjs) mempertahankan reviewer, subscriptions, operator, bank dan import sebagai destinasi berbeda dari master sekolah.
- [Workspace master](../../src/components/admin/master-data-workspace.js) menyediakan pencarian eksplisit, reload, pagination25, view model allowlist, empty/error/unavailable dan invalidasi async saat query/identity/unmount berubah. [Adapter](../../src/lib/admin/master-data.mjs) hanya mengizinkan enam tabel; tidak ada generic save/delete atau direct table fallback.
- Halaman master: [jenjang](../../src/app/admin/master/education-levels/page.js), [tipe sekolah](../../src/app/admin/master/school-types/page.js), [sekolah](../../src/app/admin/master/schools/page.js), [mapel](../../src/app/admin/master/subjects/page.js), [topik](../../src/app/admin/master/topics/page.js), [pengguna](../../src/app/admin/master/users/page.js).
- [Editor settings](../../src/app/admin/settings/page.js) dan [adapter kontrak](../../src/lib/admin/settings-contract.mjs) hanya memanggil get/save/history owner. Nomor WA, pesan siswa/sekolah dan flag kompetensi saja; tidak ada secret server/config environment. Normalisasi request/response, revisi CAS, alasan, konfirmasi, riwayat cursor, preview chat siswa tanpa pengiriman, draft navigation/beforeunload guard dan pemisahan generasi riwayat/snapshot tersedia. Save hanya satu percobaan; error ambigu mewajibkan reload eksplisit, tanpa retry. Preview sekolah dan penghitungan ulang kompetensi tidak diimplementasikan.

[Reviewer sekolah](../../src/app/admin/schools/page.js) dan [subscriptions](../../src/app/admin/subscriptions/page.js) tidak berubah terhadap HEAD (diff exit0). Batch ini tidak mengubah questions/import, metadata B5, gate TQBS B6, tema atau branding. Perubahan dirty dari batch terdahulu tetap ada, tidak diklaim sebagai hasil B8.

## Audit keamanan SQL

[Referensi baseline UNSAFE](../database/contracts/admin-master-data.baseline.UNSAFE.reference.sql) dipertahankan persis sebagai bukti, **JANGAN DITERAPKAN**. Generic save menerima field profil sensitif termasuk status, verified, subscription, managed, school_id dan account_type serta status sekolah, melewati workflow owner. Guard tidak membuktikan eligibility aktif/verified/banned yang setara owner. Tidak ada audit/CAS setara settings. Delete menggunakan parameter dinamis tanpa USING binding. List memiliki whitelist tabel/kolom dan parameter search terikat, tetapi LIMIT/OFFSET berada sebelum urutan stabil: pagination lintas halaman tidak dijamin dan UI menyatakannya. Semua mutasi master dinonaktifkan; list hanya mencoba RPC yang ada, gagal actionable bila hilang/ditolak. Tidak mengarang perbaikan SQL atau hak tulis.

[Referensi owner settings](../database/contracts/admin-platform-settings.owner.reference.sql) membuktikan allowlist nonrahasia, actor auth, global superadmin aktif/verified, penolakan banned/deleted, lock/revision CAS, audit, no-op tanpa revision bump, revokasi direct table/helper ACL, idempotensi dan duplicate preflight. SQL itu **belum diterapkan**, hanya dijalankan dalam fixture PGlite lokal. Dokumentasi historis owner tentang deployment bukan bukti target saat ini. Browser filter adalah defense-in-depth, tidak memperbaiki potensi kebocoran payload mentah backend yang berbeda kontrak. RPC/RLS tetap batas otorisasi; menu/guard bukan boundary keamanan.

## Verifikasi offline

Runner [verifikasi](../../scripts/verify-admin-offline.cjs) memakai whitelist environment OS, network-denial preload, tanpa dotenv. Build di direktori baru dengan key publik dummy, mock font, junction dependency; tidak memakai root cache atau server3100. Tidak ada dependency install. PGlite lokal yang sudah tersedia dipakai in-memory; dependency hilang menyebabkan gagal, bukan skip diam-diam.

Hasil akhir [results](../../.local/admin-verification-1796371884982/results.json):

| Pemeriksaan | Hasil |
| --- | --- |
| [Fokus Admin + portal](../../.local/admin-verification-1796371884982/admin-focused.log) | 25/25 PASS, 0 skip |
| [Suite lengkap termasuk PostgreSQL tertanam](../../.local/admin-verification-1796371884982/suite.log) | 312/313; 0 skip |
| [Non-SQL](../../.local/admin-verification-1796371884982/non-sql.log) | 308/309; 0 skip; mengecualikan file PGlite dan settings-SQL (termasuk satu tes helper owner dalam file tersebut) |
| [Lint](../../.local/admin-verification-1796371884982/lint.log) | PASS |
| [Build offline webpack terisolasi](../../.local/admin-verification-1796371884982/build.log) | PASS, 53/53 static pages |
| Git diff whitespace | PASS; peringatan konversi CRLF saja |

Satu kegagalan penuh/non-SQL tetap [tes tema](../../tests/theme.test.mjs:49) pada [halaman cadangan](../../src/app/page-backup.js), sama dengan batch sebelumnya; tidak dihapus atau dilemahkan. Run pertama menemukan satu lint inisialisasi ref workspace; diperbaiki, run final lint PASS. Run pertama tersimpan terpisah di .local/admin-verification-1796371694186.

[Tes perilaku baru](../../tests/admin-master-settings.test.mjs) mencakup action permission matrix termasuk profil STUDENT tanpa type gate, reviewer owner, superadmin master, normalisasi enam list, empat settings, cursor/allowlist, no-op, revision/save concurrency, ambiguous-error reload, history gagal tanpa replay, auth/session stale completion, query/unmount generation dan destinasi owner. [Tes settings SQL](../../tests/admin-settings-sql.test.mjs) menjalankan fixture auth/profiles/settings sintetis: role/active/verified/banned/deleted/anon, ACL, stale/no-op, audit actor/null-before, Unicode, rollback mid-loop, duplicate abort dan penerapan ulang pada fixture. Belum ada browser E2E/render interaction nyata; tes navigasi/stale adalah helper behavior + source integration assertions, bukan klaim browser tervalidasi.

## Pending / gerbang aktivasi

1. Audit schema/prasyarat, keberadaan RPC dan ACL/RLS backend target melalui proses terpisah yang disetujui; tidak dilakukan pada batch ini.
2. Master add/edit/delete memerlukan kontrak scoped per-action, invariant owner, validasi relasi, audit dan pagination stabil; baseline generik tidak layak langsung dipasang.
3. Settings perlu review/penerapan owner reference terpisah bila target belum memiliki kontrak; tidak ada fallback permissive.
4. Browser E2E lintas login/role/perubahan identity, draft/back navigation dan backend target belum diuji. Guard draft menangani klik link dokumen dan beforeunload; navigasi history SPA/programmatic tidak dijamin terblok.
