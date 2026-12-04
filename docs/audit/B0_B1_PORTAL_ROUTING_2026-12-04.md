# Implementasi B0/B1 — fondasi portal/routing

Tanggal: 4 Desember 2026. Branch aktif: integrate/audit-reconstruction-20261204, HEAD dd377cb (tidak dibuat commit). Status: **fondasi B1 diimplementasikan dan diuji lokal; bukan unified dashboard selesai atau kesiapan rilis**.

## Sumber dan preflight aktual

Berbeda dengan keterbatasan tool pada rencana historis, sesi ini menyediakan eksekusi Git. Status singkat, branch, log, statistik commit, merge-base, diff aktual HEAD–b86823f, daftar perubahan b86823f–9edb3e2 dan b86823f–8984f0c telah dibaca. Common ancestor HEAD–b86823f: 5d19de85ae056e93730ca4f90fdb361bab06891c. Sumber port dibaca melalui blob Git, bukan checkout/worktree Vercel:

- 3708f8e8a699f029110160c90f717e668a91eebe: baseline wyogap yang disetujui.
- b86823f21984e1ee4f42a86970ad594fad6a6df2: helper home, shared portal guard, layout home/student, breadcrumb dan pemulihan branding.
- 422f1f118a76a3cfa05c5f38c9d0372dd355b704: helper global-role, prioritas home, override Admin dan tes superadmin.

Dependency closure minimum yang dipakai: helper global role + helper tujuan home + lifecycle autentikasi teruji + shared guard + layout home/student/alias owner + integrasi layout Admin + rekonsiliasi portal sekolah. Breadcrumb sumber diperiksa tetapi tidak ditambahkan karena B1 tidak memerlukan UI breadcrumb baru. Tidak menambah dependency/provider tema, sidebar/master/settings/game, atau SQL.

[Aturan proyek](../../AGENTS.md) dan panduan Next terpasang telah dibaca sebelum kode: [layout/pages](../../node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md), [Cache Components](../../node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md), [auth dengan Cache Components](../../node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md), [direktori build](../../node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/distDir.md). Tidak menambahkan pembacaan sesi server atau cache identitas lintas pengguna.

## Manifest perubahan batch ini

| Berkas | Perubahan |
| --- | --- |
| [global-role](../../src/lib/dashboard/global-role.mjs:1) | Port lookup role super_admin dari owner 422f1f1; error dilempar, bukan pemberian role |
| [home-href](../../src/lib/dashboard/home-href.mjs:1) | Adaptasi helper baseline ke dashboard owner bertahap; subscription hanya memengaruhi routing STUDENT |
| [portal-access](../../src/lib/dashboard/portal-access.mjs:1) | Resolusi global-role sebelum profil; fallback tanpa loop; lifecycle login, error, auth events, generation dan unsubscribe |
| [shared guard](../../src/components/portal-guard.js:1) | Verifikasi getUser; guest ke login dengan next lokal; status error/retry; children tetap pada shell untuk Cache Components tetapi tersembunyi/inert selama checking |
| [home layout](../../src/app/home/layout.js:1) | Guard login tanpa gate tipe profil |
| [student layout](../../src/app/student/layout.js:1) | Guard login seluruh subtree student, termasuk deep link Agenda/CBT/review |
| [mstudent layout](../../src/app/mstudent/layout.js:1) | Guard alias dashboard managed owner |
| [subscription layout](../../src/app/subscription/layout.js:1) | Guard dashboard/panel paket owner |
| [home page](../../src/app/home/page.js:1) | Routing asinkron fail-closed dan pesan retry, global superadmin menang sebelum profil/subscription |
| [admin layout](../../src/app/admin/layout.js:195) | Menambahkan shared verified-login guard setelah login inline existing; tidak menambahkan gate account_type atau tiket subscription untuk semua Admin |
| [school portal](../../src/components/school/portal.js:43) | Generation/cleanup untuk auth/context stale; context dibuang saat akun berubah; tautan login mempertahankan path/query undangan |
| [tes portal](../../tests/portal-routing.test.mjs:1) | 13 kasus perilaku/mock dan pemeriksaan wiring integrasi |
| [rencana baseline](BASELINE_INTEGRATION_PLAN.md:3) | Membedakan rencana historis dari implementasi terbaru |
| [audit rekonstruksi](RECONSTRUCTION_AUDIT_2026-12-04.md:3) | Status terkini di bagian atas; baseline tidak lagi menunggu persetujuan |
| [laporan ini](B0_B1_PORTAL_ROUTING_2026-12-04.md:1) | Manifest, keputusan, hasil dan pending |

## Keputusan routing dan guard

1. Superadmin global menuju Admin sebelum query profil. Error role/profil tidak jatuh ke role yang dianggap sah; home menampilkan error/retry. Profil tidak ada/tidak dikenali kembali ke root, bukan home berulang.
2. **Adaptasi B1, bukan unified selesai:** siswa subscribed mandiri tetap student; managed tetap mstudent agar action tables owner tidak hilang; siswa belum subscribe tetap subscription agar panel paket/trial owner tetap ada. ADMIN/SCHOOL tidak lagi terlempar ke subscription siswa karena flag subscription false. B2 perlu membawa panel managed/subscription ke dashboard tunggal sebelum alias diubah.
3. Guard login menerima akun terautentikasi tanpa membatasi account_type, sehingga operator STUDENT tetap dapat direct-link bank soal. Permission owner per halaman/operasi tetap berwenang; layout bukan gerbang otorisasi seluruh fitur Admin. Tidak menambahkan override superadmin untuk operasi yang masih membutuhkan permission backend.
4. Tidak ada layout induk sekolah baru. Register/join tetap dapat menampilkan informasi publik dan kembali dari login dengan query undangan. Manage/messages/Agenda/teacher tetap mengandalkan context membership aktif, scope sekolah, capability Advanced dan adapter owner, bukan tipe profil. Pembatasan SCHOOL pada panel daftar profil legacy tidak dipakai sebagai gerbang workspace membership.
5. Shared guard hanya UX, bukan otorisasi data. Children tetap dirender saat checking untuk shell Cache Components dan dapat menjalankan effect/RPC; tampilan dibuat invisible/inert. RPC/RLS harus menolak akses data/operasi yang tidak sah, termasuk akun nonaktif/unverified. Tidak mengklaim login guard membuktikan keamanan backend.
6. Auth callback menjadwalkan pemeriksaan di luar callback Supabase; generation membuang hasil lama setelah account-change/logout/unmount. User key mereset subtree saat identitas berganti. Portal sekolah membuang context lama pada perubahan auth dan memvalidasi kembali melalui adapter.

## Hasil pengujian baru (bukan hasil historis)

| Pemeriksaan | Hasil | Batas |
| --- | --- | --- |
| Focused portal + learning-access + Advanced frontend/Agenda + onboarding + school RPC | **61/61 PASS**, 0 skip | Termasuk 13 kasus portal; kombinasi tes perilaku mock dan assertion sumber |
| Suite lengkap, eksekusi terakhir | **207 total: 206 PASS, 1 FAIL, 0 skip** | Satu known failure warna hardcoded pada [landing cadangan](../../src/app/page-backup.js), bukan kegagalan routing baru |
| Lint akhir | **PASS**, exit 0, tanpa warning | Warning ref pada iterasi awal sudah diperbaiki |
| Pemeriksaan whitespace Git | **PASS** | Peringatan konversi LF/CRLF existing bukan error |
| Build produksi terisolasi | **PASS**, 38 halaman, Cache Components + Partial Prefetching aktif | Webpack, dummy Supabase dan mock font offline; bukan default Turbopack atau visual font production |
| Browser build baru | **NOT TESTED** | Tidak memakai server port 3100 yang build-nya lama |
| Auth/permission/RLS/RPC target nyata | **NOT TESTED** | Tidak ada network/live DB atau kredensial |

Focused command: node --test dengan [portal-routing](../../tests/portal-routing.test.mjs), [Advanced frontend](../../tests/school-advanced-frontend.test.mjs), [Agenda](../../tests/school-advanced-agenda.test.mjs), [onboarding](../../tests/school-onboarding.test.mjs), [school RPC](../../tests/school-rpc-contract.test.mjs), [learning access](../../tests/learning-access.test.mjs). Suite penuh melalui skrip test pada [manifest](../../package.json:11), lint melalui skrip lint pada [manifest](../../package.json:10).

Kasus portal meliputi kelas siswa mandiri/managed/unsubscribed, ADMIN/SCHOOL tanpa subscription, superadmin STUDENT dengan profil unavailable, role absent/operator/error, profil missing/error, login operator/staf tanpa query tipe akun, guest/auth error/exception, stale role/profile, account-change, logout pending, unmount pending, local next/invitation dan penolakan external next, membership teacher lintas profil dan RPC denied. Tes membership memakai adapter existing; bukan browser end-to-end atau pembuktian account inactive/unverified di live DB. Suite PostgreSQL tertanam existing tetap dijalankan sebagai fixture disposable, bukan SQL terhadap target/live.

Build dilakukan pada salinan sumber khusus [.local/b1-build-1796354465177](../../.local/b1-build-1796354465177/) dengan dependency junction lokal, tanpa menyalin berkas environment. Environment proses anak dibatasi variabel OS yang diperlukan dan dummy publik; telemetri dimatikan, font Google dimock, HTTP/HTTPS/fetch ditolak melalui preload. Build tidak menulis direktori build server aktif dan tidak mengubah konfigurasi aplikasi. Ada warning workspace-root karena lockfile salinan dan root; kompilasi/prerender/trace tetap selesai. Tidak menghentikan atau me-restart server 127.0.0.1:3100.

## Protected paths dan pending

Tidak mengubah engine/adapters siswa/sekolah, SchoolAdvanced/Agenda UI, teacher, public register/join pages, login/register, branding/aset, CSS/token/provider tema, API/server auth, SQL atau dependency manifest. Perubahan awal pengguna pada ignore/lint, sapaan review, validator CRLF dan tesnya dipertahankan; bukan hasil batch ini. [Parser asli untracked](../../src/lib/import/original-workbook.js) dan [tes pengguna](../../tests/original-workbook.test.mjs) tidak diedit/ditimpa. Tidak ada stage, commit, merge, reset, deploy, instalasi dependency, pembacaan env secrets atau akses live/network.

Pending: B2 unified dashboard/profil, browser mock terhadap build baru, default Turbopack build offline, tema cadangan/temuan kontras historis, pengujian akun nonaktif/unverified dan per-permission Admin pada staging yang disetujui, serta seluruh kontrak/fitur B3–B9 di luar scope. School portal auth/context stale diperbaiki; lifecycle mutasi seluruh halaman owner bukan dinyatakan telah diaudit ulang menyeluruh. Tidak ada klaim kesiapan rilis atau kesesuaian skema target.
