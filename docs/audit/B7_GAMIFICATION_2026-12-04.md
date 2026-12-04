# B7 — integrasi gamifikasi selektif, gameplay BLOCKED

Tanggal: 4 Desember 2026. Branch: integrate/audit-reconstruction-20261204. Hasil: **UI pratinjau runnable dan adapter status fail-closed diintegrasikan; bukan closure gameplay penuh atau kesiapan rilis**.

## Provenance dan metode

Aturan [AGENTS](../../AGENTS.md), dokumentasi Next terpasang untuk [route](../../node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md) dan [page](../../node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md), [audit](RECONSTRUCTION_AUDIT_2026-12-04.md), [plan](BASELINE_INTEGRATION_PLAN.md), dan laporan batch sebelumnya ditelaah. Pemeriksaan sumber memakai git show/ls-tree/rev-parse lokal, bukan asumsi berdasarkan nama branch.

- Baseline wyogap: 3708f8e8a699f029110160c90f717e668a91eebe; “wyogap3708f8e” bukan ref Git valid.
- Branding: b86823f21984e1ee4f42a86970ad594fad6a6df2; perubahan branding diperiksa dengan git show, tidak menimpa logo/header/layout owner.
- HEAD integrasi tetap dd377cb3542b7ec6466656f2bc9c82366b1d1ae1; tidak berpindah branch atau membuat commit.
- Blob baseline arena: 2541183d66264aba7884a29b5ea048df012e92cc; IslandMap: 1542235ff3ee1b50157dc0600acb6592d32d2656; VirtualPetRoom: 614ae5242f402e9def46d7562f3ff96e1b829be8.
- Blob backend BossFight: 931770a479d8240748bdd533ce8577c278beca18; MapAdventure: e458ce7e053993c01eff1e0e22098946cce4e87e; VirtualPet: 1bc1c91f7d29ffcf601c10e3c96f6e2869637af4.
- Blob client BossFight: a530c26f21a5cd0154097e7198de64f9af08bc25; MapAdventure: 68629923a70036c88764f8902175f9318cd5dc1d; VirtualPet: 9eb386ece495e0cf3fa294f35f04414791e8a353.
- Blob SQL sumber BossFight: 6a5f047ba988a825fbec7d5e15490984f5a4d16f; MapAdventure: a66aefe4f7165ceac06cc5fde69ed0a5978054f3; VirtualPet: 62aea192a428f90dea4b8f752bad062033b058f2. SQL hanya dibaca dari Git; **tidak disalin sebagai migrasi aman, tidak diterapkan**.

## Audit dependency closure dan keputusan keamanan

Baseline pages mengimpor arena/room/map, game header, hooks, client, server actions/cookie bridge dan tiga RPC game; komponen visual mengandalkan theme-provider/dashboard-breadcrumb serta framer-motion/lucide-react yang tidak ada pada manifest owner. Port utuh akan mengubah fondasi tema dan membawa gameplay belum aman. Implementasi ini mengadaptasi motif Fighter, pulau Materi–Latihan–Gatekeeper dan kapibara sebagai ilustrasi statis, **bukan salinan utuh visual/interaksi baseline**. Tidak perlu dependency tambahan; manifest/lockfile tidak diubah.

Temuan dari git show baseline (path/nomor baris di bawah adalah lokasi di commit sumber, bukan file yang dipasang):

1. SQL BossFight, fungsi view baris 69–78 mengembalikan s.pool aktif tanpa membuang kunci; pool baris 101 membentuk answer_keys. Entry point baris 121 hanya menolak auth.uid NULL; tidak memastikan profil STUDENT aktif/email verified/banned/deleted. Handler baseline meneruskan data RPC tanpa allowlist. Client normalizeQuestion memakai kunci untuk menentukan jawaban. **BLOCKED: account guard dan active response harus diperbaiki di kontrak sumber, tidak cukup menyembunyikan kunci di UI.**
2. SQL VirtualPet state baris 244–246 menyertakan seluruh s.pool aktif. Pool baris 160 membentuk answer_keys; client gradeVirtualpetAnswer menilai dari snapshot kunci. Entry point baris 261–264 sudah memiliki guard profil/auth lebih kuat, tetapi kebocoran kunci tetap blocker. **BLOCKED: server feedback dan scoring; active payload tidak boleh membawa kunci/explanation.**
3. MapAdventure lebih baik: entry point baris 431–433 memeriksa active STUDENT/email/deleted/banned; state baris 402 menghapus kunci/clue/explanation; backend memiliki allowlist respons. Namun tabel/functions/foundation, trigger guard exam dan kompatibilitas skema owner belum terpasang/terbukti pada branch integrasi. Bootstrap/settings juga dapat menulis state. **BLOCKED: tidak memanggil RPC bahkan untuk capability probe.** Tidak menyatakan kontrak MapAdventure intrinsik tidak aman hanya karena belum tersedia.
4. Ketiga entry point baseline menggunakan auth.uid sebagai actor; tidak perlu mengarang parameter user-scoped baru. Aktivasi berikutnya harus memakai JWT actor, explicit ownership pada attempt/node/pet, guard akun aktif, ACL/RLS, deadline/score/reward server dan idempotensi transaksi; tidak menerima userId/score/reward dari browser. Tidak mengganti kontrak yang benar dengan RPC spekulatif.

Tidak ada cookie bridge atau server action gameplay yang dipasang. Tidak ada service-role client, bypass permission, engine exam baru, fallback legacy, key atau soal aktif dalam respons integrasi. Semua mutasi ditolak sebelum body dibaca/diteruskan. Status sukses HTTP berarti **pembacaan status unavailable berhasil**, bukan gameplay sukses.

## Manifest perubahan batch ini

| Berkas | Fungsi |
| --- | --- |
| [BossFight page](../../src/app/student/fightboss/page.js) | Rute UI pratinjau berbranding owner |
| [MapAdventure page](../../src/app/student/mapadventure/page.js) | Rute UI peta ilustrasi |
| [VirtualPet page](../../src/app/student/virtualpet/page.js) | Rute UI pet ilustrasi |
| [Komponen bersama](../../src/components/student/games/game-preview.js) | Header owner, ilustrasi, blocker actionable, retry status, logout berpenanganan error/unmount |
| [CSS game](../../src/components/student/games/game-preview.css) | Seluruh warna memakai token pusat owner; tidak ada palette Tailwind named atau hex game |
| [Registry dan pure answer adapter](../../src/lib/student/games.mjs) | Tiga state unavailable tetap; transport pilihan tunggal/multipilihan/kategori tanpa penilaian |
| [Client lifecycle](../../src/lib/student/games-client.mjs) | Abort, generation invalidation auth-refresh/unmount; timeout mencakup auth/fetch/JSON; respons tidak bisa mengaktifkan gameplay |
| [Server status adapter](../../src/lib/server/games.mjs) | getUser server; profil dibaca dengan ID verified; hanya akun STUDENT active; error fail-closed; nol RPC/mutasi |
| [API BossFight](../../src/app/api/bossfight/route.js) | Status terautentikasi; mutasi 503 |
| [API MapAdventure](../../src/app/api/mapadventure/route.js) | Status terautentikasi; mutasi 503; bukan cookie-session bridge baseline |
| [API VirtualPet](../../src/app/api/virtualpet/route.js) | Status terautentikasi; mutasi 503; bukan cookie-session bridge baseline |
| [Dashboard owner](../../src/components/student/dashboard.js) | Tambahan bagian link “Lihat pratinjau UI”, status gameplay unavailable; layanan owner tidak diganti |
| [Tes game](../../tests/games-integration.test.mjs) | 13 tes perilaku/security/lifecycle/closure |
| [Runner offline](../../scripts/verify-games-offline.cjs) | OS-env whitelist, network-denial preload, suite/lint/build salinan terisolasi |
| [Laporan ini](B7_GAMIFICATION_2026-12-04.md), [audit](RECONSTRUCTION_AUDIT_2026-12-04.md), [plan](BASELINE_INTEGRATION_PLAN.md) | Hasil, provenance, blocker dan inventaris pending |

Dashboard sudah untracked sebelum batch; hanya penambahan import registry dan bagian pratinjau dilakukan pada komponen itu atas scope tugas. Parser original/workbook/tes original pengguna, perubahan dirty sebelumnya, guard, shared header, branding, theme globals, School Advanced, Agenda, engine, profil dan konfigurasi dependency **tidak diedit oleh batch ini**.

## Verifikasi aktual

Runner terakhir menyimpan [hasil](../../.local/games-verification-1796370378594/results.json), [tes game](../../.local/games-verification-1796370378594/games-focused.log), [suite](../../.local/games-verification-1796370378594/suite.log), [non-SQL](../../.local/games-verification-1796370378594/suite-nonsql.log), [lint](../../.local/games-verification-1796370378594/lint.log), [build](../../.local/games-verification-1796370378594/build.log).

| Pemeriksaan | Hasil |
| --- | --- |
| Game focused | **13/13 PASS**, tanpa skip |
| Non-SQL (selain berkas fixture PostgreSQL) | **298/299**, satu known backup-theme failure; baseline sebelumnya 285/286 +13 tes game |
| Suite lengkap termasuk fixture PostgreSQL | **300/301**, satu kegagalan sama, 0 skip |
| PostgreSQL tertanam | **PASS**; migrasi School Advanced aktual pada fixture lokal dengan mock Auth; 106 katalog, ACL/index/human gate rejection dan runtime sintetis score 100 |
| Lint seluruh workspace | **PASS**, exit 0, tanpa diagnostik |
| Build webpack offline isolated | **PASS**, 46/46 prerender; tiga page + tiga API baru |
| Git diff whitespace | **PASS**; hanya warning konversi CRLF pada berkas dirty sebelumnya |
| DB game aktual / Supabase Auth/RLS live / browser visual | **NOT TESTED**, tidak mengklaim aktif atau sukses |

Tes handler menggunakan mock getUser/profil, membuktikan scope server, tidak percaya body/query actor, denial token expired/missing, profil wrong owner/nonstudent/inactive/missing, lookup exception/error, mutasi blocked termasuk JSON malformed/oversize dan respons no-store/nosniff. Tes respons menyaring kunci/score/pesan asing dan menolak flag playable. Tes lifecycle mencakup account refresh, stale callback, unmount, HTTP/JSON invalid, fetch yang mengabaikan abort dan auth promise yang macet. Pure answer transport diuji; tidak ada scoring lokal. Pure answer adapter belum dipakai untuk gameplay aktif karena gameplay memang diblokir.

Iterasi awal tes lifecycle memakai tidur 20ms tetap dan gagal saat beban paralel; diganti penantian transisi berbatas 3 detik dengan assertion tetap. Build/lint awal juga lulus; hasil tabel adalah eksekusi ulang final, bukan menyembunyikan percobaan gagal. Tes tema [cadangan landing](../../src/app/page-backup.js) tetap gagal seperti baseline; file maupun assertion tidak dilemahkan/dihapus.

Runner menyalin source/public/config tanpa dotenv, membuat junction dependency lokal, font mock dan preload penolak HTTP/HTTPS/net/tls/UDP/fetch; environment child hanya whitelist OS dan dummy Supabase. Build tidak memakai atau menimpa root .next. Warning tracing root karena lockfile salinan dicatat, tidak mengubah konfigurasi owner untuk menyembunyikannya. PostgreSQL hanya in-memory fixture yang sudah tersedia; tidak menginstal engine/dependency atau menjalankan SQL pada live DB. Tidak membaca file environment/secret, tidak network, tidak menghubungi server3100, tidak stage/commit/merge/reset/deploy.

## Remaining / gerbang berikutnya

- Full gameplay ketiganya **BLOCKED**. Butuh audit/revisi kontrak sumber BossFight/VirtualPet tanpa kunci aktif, guard kuat, transaksi reward/server scoring dan pembuktian kompatibilitas skema/trigger/attempt owner; kemudian fixture game dan pengujian akun A/B nyata yang disetujui. Tidak ada SQL deployment dihasilkan karena belum ada kontrak aman yang dapat dinyatakan siap.
- MapAdventure membutuhkan proof kontrak source terhadap owner School Advanced/Agenda sebelum aktivasi, bukan fallback atau invent RPC.
- Tampilan ini lebih sederhana daripada baseline; tidak mengklaim visual parity, review browser manual, navigasi quiz, PvP, pet decay atau progres peta selesai. Owner shared header, theme dan portal guard dipertahankan.
- Account verification endpoint status memeriksa hasil getUser dan profil STUDENT active. Tidak mengklaim query profil ini ekuivalen seluruh guard auth.users pada kontrak mutasi; tidak ada mutasi yang diizinkan.
- Admin **PENDING, di luar scope implementasi**: baseline mempunyai enam halaman master education-levels, school-types, schools, subjects, topics, users serta master-data-workspace/admin-sidebar. Owner belum memiliki closure admin master tersebut. Settings foundation/WhatsApp migrations ada pada baseline; bukan bukti ada halaman settings lengkap. Inventaris permission/settings persistence, sidebar/menu, API/RPC dan schema tetap perlu audit terpisah. Tidak membuat admin besar di batch ini.
- Backup-theme dan pengujian browser/staging tetap gerbang rilis. Hasil suite partial dan build lulus **bukan persetujuan production**.
