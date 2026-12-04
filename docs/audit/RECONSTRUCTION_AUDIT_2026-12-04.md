# Audit awal rekonstruksi TKA TryOn — 4 Desember 2026

**STATUS TERBARU OTORITATIF:** [Final School + tema/browser](FINAL_RECONSTRUCTION_STATUS_2026-12-04.md) menggantikan angka historis di bawah. Suite final **341/341**, 0 gagal/skip; lint PASS; build offline terisolasi **55/55**; browser current build **133/133**, 3.576 pengukuran kontras, 0 gagal dan 36 kejadian tidak terukur. Warna empat cadangan diperbaiki tanpa penghapusan/pengecualian; School selektif di atas owner, Advanced/Agenda tetap. TQBS503, gameplay, mutasi master, metadata target dan generic resume scope masih BLOCKED; stale teacher/context residual eksplisit. Bukan sertifikasi live/Production; server3100 dan originals pengguna tidak disentuh.

**Pembaruan B8:** [Admin master/settings baseline+owner](B8_ADMIN_MASTER_SETTINGS_2026-12-04.md) kini diimplementasikan lokal, bukan pending audit saja: shared navigation, enam master baca-saja dan empat settings nonrahasia owner. Generic master writes tetap BLOCKED; keberadaan/ACL backend target belum diverifikasi. Fokus25/25, suite312/313 termasuk embedded SQL sintetis, non-SQL308/309 (known backup-theme), lint PASS, build isolated53/53. Reviewer sekolah/subscriptions dipertahankan; SQL reference belum diterapkan dan tidak ada DB live/network/deploy. Pernyataan pending Admin pada B7 di bawah adalah historis.

**Pembaruan B7:** [gamifikasi selektif dan blocker keamanan](B7_GAMIFICATION_2026-12-04.md) memuat integrasi aktual tiga pratinjau UI, dashboard links jelas unavailable dan adapter status server fail-closed. Gameplay/RPC/mutasi tidak diaktifkan karena guard BossFight/kunci respons aktif BossFight–VirtualPet serta kontrak owner belum terverifikasi. Final: 13/13 game, 298/299 non-SQL, 300/301 suite termasuk PostgreSQL fixture offline (known backup-theme), lint PASS, build isolated 46/46. Tidak mengklaim DB game atau Auth live diuji. Inventaris admin master/settings tetap pending. Status historis dokumen ini harus dibaca bersama pembaruan B7.

## Status terkini setelah batch B0/B1, B5 dan B6

Fondasi portal/routing telah diimplementasikan di branch integrasi atas permintaan pemilik. Baseline 3708f8e + branding b86823f sudah disetujui; kalimat menunggu konfirmasi pada bagian historis bukan blocker saat ini. Lihat [manifest perubahan, verifikasi blob Git, pengujian baru dan pending B0/B1](B0_B1_PORTAL_ROUTING_2026-12-04.md). Unified student masih adaptasi bertahap, bukan selesai. Tidak ada izin/eksekusi migrasi, deployment atau validasi database live.

Metadata Bank Soal dan pemisahan daftar ringan/detail telah diimplementasikan selektif dari bukti blob 8984f0c, dengan kontrak SQL release ditelaah terpisah. Lihat [laporan B5: manifest, provenance, hasil dan pending](B5_QUESTION_METADATA_2026-12-04.md). Status: **frontend/tes lokal selesai; aktivasi simpan BLOCKED kontrak backend yang belum diterapkan**. Tes fokus 63/63, penuh 218/219 dengan satu kegagalan tema baseline, lint PASS, build offline 38/38. Referensi SQL tidak dieksekusi; database/browser belum diverifikasi. Search tetap metadata halaman aktif. Matriks dan blocker pada bagian audit awal di bawah adalah historis, bukan status implementasi B5 terkini; TQBS tetap terpisah.

TQBS selektif dari objek Git 9edb3e2 kini mempunyai parser standar empat sheet dengan metadata eksplisit, preview dan endpoint permission/JSON/schema fail-closed. [Laporan B6](B6_TQBS_2026-12-04.md) memisahkan **COMPLETED lokal** dari **BLOCKED mutasi draft/publish**: engine dasar dan persistence metadata belum ditemukan/terverifikasi. Tidak membuat backend kontrak rekaan; SQL wrapper owner hanya referensi BELUM DITERAPKAN. Tes fokus 91/91, penuh 269/270 (known backup-theme), lint PASS dan build offline terisolasi 39/39. SchoolAdvanced/Agenda, B5, jalur doc/AI/proprietary dan original pengguna dipertahankan. Tidak ada live workflow success, eksekusi SQL, network, stage/commit/deploy atau interaksi server3100.

Unified student dan profil kini diimplementasikan selektif, bukan lagi hanya rencana: [laporan B2/B3](B2_B3_STUDENT_PROFILE_2026-12-04.md) memisahkan dashboard bersama, preservasi owner, mutasi profil terbatas, tes callback RPC dan blocker kontrak. Fokus 62/62 + nested payload 1/1, suite non-SQL 285/286 dengan known backup-theme, lint PASS, build offline 40/40. Ringkasan legacy tanpa tipe/scope lengkap, generic resume attestation dan avatar storage tetap terbatas; seluruh B3/games/backend live tidak diklaim selesai. Tidak ada SQL/network/deploy, staging atau interaksi server3100.

## Ruang lingkup dan batas bukti

Ini laporan audit awal, **bukan sertifikasi kesiapan Production**. Pemeriksaan dilakukan terhadap checkout lokal dan referensi Git lokal tanpa fetch. Status remote aktual di GitHub dan status penerimaan PR belum diverifikasi. Database live, kredensial, dan data pengguna tidak dibaca. Tidak ada migrasi, deployment, push, penghapusan, atau penerapan stash.

PASS berarti pemeriksaan yang disebutkan lulus, bukan keseluruhan fitur lulus end-to-end. PARTIAL berarti implementasi/bukti hanya sebagian. BLOCKED berarti ada keputusan, dependensi, atau kegagalan yang menghalangi. NOT TESTED berarti belum diuji pada lapisan yang dimaksud.

## 1. Kondisi awal dan sumber Git

- Checkout awal: feat/original-workbook-import, HEAD dd377cb, sama dengan referensi origin untuk branch itu.
- Branch integrasi dibuat dari HEAD tersebut: integrate/audit-reconstruction-20261204. Branch sumber tidak diubah.
- Perubahan pengguna belum terlacak: direktori [.local](../../.local/), parser [original-workbook.js](../../src/lib/import/original-workbook.js), serta [pengujiannya](../../tests/original-workbook.test.mjs). Tidak ditimpa, dihapus, atau dimasukkan staging.
- Dua stash masih tersedia; hanya statistiknya diperiksa. Keduanya berisi perubahan produk/database/UI yang harus dievaluasi tersendiri, bukan diterapkan massal.
- main lokal 8d65087 lebih maju satu commit daripada origin/main 593f90a. Artinya label main tidak cukup untuk memilih fondasi.
- Common ancestor checkout dengan origin/pr-1 maupun origin/feature/admin-platform-settings: 5d19de8, commit wyogap tanggal 19 November.
- origin/pr-1 menunjuk 3708f8e; terdapat banyak perubahan wyogap tanggal 19–25 November setelah common ancestor yang belum terdapat pada checkout.
- origin/resolve-pr-1 b86823f memulihkan branding TryOn di atas perubahan PR tersebut.
- origin/feature/admin-platform-settings 9edb3e2 memuat fondasi PR, pemulihan identitas, perbaikan superadmin, pengaturan platform, dan impor TQBS draft/publish.
- origin/fix/question-metadata 8984f0c memuat editor metadata dan pemisahan query daftar/detail yang tidak ada pada checkout.
- Beberapa branch digunakan worktree lain. Tidak menyentuh worktree tersebut.

**Keputusan yang belum dapat disimpulkan dari Git lokal:** PR dan commit mana yang secara resmi diterima pemilik sebagai baseline wyogap. Referensi origin/pr-1 bukan dengan sendirinya bukti bahwa seluruhnya sudah diterima. Tidak melakukan merge/cherry-pick sebelum keputusan ini.

## 2. Arsitektur aktual

Aplikasi menggunakan Next.js App Router 16.4.5, React 19.3.0, Supabase JS, Tailwind, SheetJS, dan ekstraksi dokumen. Konfigurasi mengaktifkan Cache Components serta partial prefetching pada [konfigurasi Next](../../next.config.mjs). Panduan route handler versi terpasang telah dibaca sebelum usulan perubahan.

Pada checkout ini, halaman portal kebanyakan komponen klien dan berkomunikasi langsung dengan Supabase menggunakan publishable key. Otorisasi data harus ditegakkan oleh RPC/RLS; guard klien tidak menggantikannya. Kontrak siswa dipusatkan sebagian pada [adapter siswa](../../src/lib/student/rpc-contract.mjs), dan sekolah pada [adapter sekolah](../../src/lib/school/rpc-contract.mjs) serta [School Advanced](../../src/lib/school/advanced.mjs).

Branch PR lebih baru membawa guard portal bersama, konsolidasi siswa, RPC public-specific, profil siswa, master data, dan gamifikasi. Branch pengaturan Admin berselisih 288 berkas terhadap checkout, termasuk penghapusan artefak School Advanced, adapter, dan tes tertentu. **Mengganti checkout dengan branch tersebut secara utuh berisiko menghilangkan diferensiasi TryOn dan pengamanan tambahan.**

Tidak ditemukan server action pada pencarian sumber checkout; server actions gamifikasi ada pada garis pengembangan PR. Ini inventaris checkout, bukan klaim seluruh branch sudah diaudit per fungsi.

## 3. Matriks kompatibilitas fitur

| Area | Checkout aktual | Garis pengembangan lain | Status dan rencana |
| --- | --- | --- | --- |
| Fondasi portal wyogap | Berbasis ancestor 19 November | Guard bersama dan konsolidasi pada PR 25 November | BLOCKED: konfirmasi baseline resmi, lalu port dengan dependency closure |
| Identitas TryOn | Logo resmi, favicon, slogan tersedia | resolve-pr-1 memulihkan identitas di atas PR | PARTIAL: pertahankan branding checkout, bandingkan komponen bersama |
| Admin dan permission | Pengelolaan operator, bank soal, sekolah, subscription | Master data/settings/sidebar pada branch Admin | PARTIAL: jangan mengganti semua layout tanpa audit permission |
| Routing superadmin | Redirect home hanya membaca tipe profil dan subscription | Perbaikan global role 422f1f1 di garis Admin | BLOCKED: risiko superadmin berprofil siswa salah tujuan; perlu port pola resmi |
| Bank Soal metadata | Query/editor belum membawa theme, topic, clue, estimate_minutes | 087ee08 dan 8984f0c memiliki implementasi | BLOCKED: cocokkan kontrak revision dan skema target sebelum aktivasi |
| Bank Soal performa | Daftar mengambil versi, stimulus, opsi, kunci dan pembahasan | Branch metadata mempunyai proyeksi daftar ringan | PARTIAL: port proyeksi tanpa mengurangi detail/edit/arsip |
| Filter dan pagination | Ukuran 25/50/100 dan query range tersedia | Perlu evaluasi kontrak pencarian server | PARTIAL: search saat ini hanya halaman aktif; urutan created_at belum tie-break ID |
| Katalog filter | Loop mengambil seluruh ID/jenjang/mapel dalam batch 500 | Belum ada kontrak katalog resmi yang dibuktikan | PARTIAL: paginasi jaringan bukan batas total; perlu RPC katalog terotorisasi |
| TQBS standar | Validasi workbook empat sheet, belum jalur simpan standar lengkap | eb79bb5, b240678, 9edb3e2 memuat jalur impor dan mode transaksional | BLOCKED: port parser/server/UI/SQL/test sebagai satu kontrak; SQL hanya usulan |
| Workbook v8.1 | Parser 474 soal dan impor draft terpisah | Dokumentasi branch lain mencatat perbedaan penanda format | PARTIAL: jangan samakan TQBS/v8.1/arsip; verifikasi dispatch target |
| Workbook asli wyogap | Arsip tersimpan; parser pengguna belum terlacak | Parser arsip read-only tracked terpisah | PARTIAL: pertahankan keduanya; belum terhubung Import Center sebagai jalur mutasi |
| Sekolah/onboarding | Komponen profil, anggota, transfer, komunikasi, reviewer | PR mempunyai perubahan pengelolaan siswa/sekolah | PARTIAL: rekonsiliasi keanggotaan dan identitas sekolah tanpa fallback permisif |
| School Advanced dan Agenda | Capability version dan fail-closed, kontrak tugas/jadwal tersedia | Sebagian artefak hilang dari branch Admin | BLOCKED: jangan hilangkan; kegagalan validasi PostgreSQL lokal harus dijelaskan |
| Guru | Workspace tugas/ranking tersedia | Keanggotaan legacy tingkat sekolah | PARTIAL: belum membuktikan pembatasan per kelas/mapel |
| Siswa dan engine | Start/resume/save/submit, review/history melalui RPC | PR mengganti alur/kontrak dan menghapus dashboard legacy | PARTIAL: pertahankan attempt dan agenda; jangan hidupkan RPC lama untuk mengatasi error |
| Gamifikasi | Misi UI tersedia; game PR belum terintegrasi | BossFight, MapAdventure, VirtualPet di PR | BLOCKED: bergantung keputusan baseline dan skema/RPC, bukan sekadar salin halaman |
| Profil siswa | Rute profil tidak ada di checkout | Ada di garis PR | BLOCKED: perlu integrasi komponen, validasi, dan RPC profil yang sesuai |
| Tema | Token dan toggle global tersedia | Sistem tema garis PR berbeda | PARTIAL: regresi otomatis warna pada berkas cadangan; UI browser belum diuji |
| RLS, isolasi sekolah dan race attempt | SQL dan laporan historis tersedia | Berbagai migrasi setelah laporan historis | NOT TESTED pada target terkini; wajib staging terisolasi dengan akun A/B |

## 4. API dan keamanan checkout

Inventaris seluruh route handler checkout:

| Endpoint | Bukti | Penilaian statis |
| --- | --- | --- |
| Struktur dokumen | [handler struktur](../../src/app/api/import/structure/route.js) | Permission bank_soal.import, validasi body, keluaran butuh telaah manusia |
| Ekstraksi | [handler ekstraksi](../../src/app/api/import/extract/route.js) | Permission bank_soal.import, batas ukuran; multipart dibaca sebelum ukuran aktual dicek |
| Alias Admin struktur | [alias](../../src/app/admin/import/structure/route.js) | Re-export handler utama, tidak menduplikasi logika |
| Tes koneksi AI | [handler AI](../../src/app/api/groq-test/route.js) | Superadmin terverifikasi; tidak terbuka untuk anon |

[Auth server](../../src/lib/server/auth.js) memverifikasi token dengan Supabase dan permission melalui RPC. Error lookup ditolak. Import tidak memakai service role untuk melewati RLS. Namun, akses superadmin pada endpoint diagnosis perlu dibedakan dari guard akun aktif pada permission import; pengujian akun nonaktif masih diperlukan.

[Layout Admin](../../src/app/admin/layout.js) hanya memeriksa adanya sesi sebelum merender children; sejumlah halaman memeriksa permission sendiri. Jangan menyatakan guard layout sebagai otorisasi role menyeluruh.

[Adapter soal aktif](../../src/lib/student/rpc-contract.mjs:149) memakai allowlist dan membuang kunci/pembahasan/metadata analisis dari model tampilan. Ini tidak membuktikan response jaringan RPC tidak membocorkan data; tetap perlu verifikasi response server.

Batas ekstraksi berdasarkan Content-Length tidak menjamin pembatasan body streaming tanpa header tersebut. Batas parsing spreadsheet diterapkan setelah decoder membaca workbook; bukan proteksi ZIP bomb menyeluruh.

## 5. Database dan RPC yang perlu perhatian

Dokumen [audit live lama](../database/LIVE_AUDIT_REPORT.md) bertanggal 13 November. Hasil historis tidak dijadikan bukti kondisi database 4 Desember. Dokumen lama juga memiliki pernyataan akhir yang tidak sejalan dengan pembaruan tahap 1; perlu dipertahankan sebagai catatan historis, bukan panduan status live tunggal.

Sebelum rekonstruksi, siapkan inventaris katalog **staging** yang disetujui: tabel/kolom metadata, seluruh overload RPC, FK, index, grants, RLS, search_path dan owner SECURITY DEFINER. Cocokkan setidaknya kontrak revision, review/archive, import batch, start/resume/save/submit, review/history, portal sekolah, membership, assignment, dan schedule.

Perhatian khusus:

1. Metadata theme/topic berada pada soal dan clue/estimate_minutes pada versi menurut implementasi branch metadata. Pastikan save_question_revision menyimpan field tersebut; jangan mengirim payload yang diam-diam diabaikan.
2. Jalur TQBS mode draft/publish garis Admin bergantung wrapper transaksi dan permission publikasi. Jangan mengaktifkan UI baru sebelum kontrak target tersedia.
3. Workbook v8.1 tetap terpisah; penanda format dan pemetaan material/sub_material ke metadata analisis perlu bukti, bukan rename massal.
4. School Advanced mengandalkan capability school-advanced-sql/1, snapshot paket, ownership, dan referensi schools.id. Kontrak ini tidak boleh dilemahkan demi menghilangkan error.
5. Pengujian isolasi sekolah, anon, akun nonaktif, dua siswa, submit paralel, save-versus-submit, dan batas review belum dilakukan ulang.

Tidak membuat SQL baru sebelum baseline dan skema sasaran jelas. Migrasi existing tidak dieksekusi. Rekomendasi perubahan SQL harus berupa berkas terpisah, ditinjau pemilik, dengan preflight dan rollback; bukan penghapusan object agar kode cocok.

## 6. Hasil baseline pengujian

| Pemeriksaan | Status | Bukti / batas |
| --- | --- | --- |
| Suite otomatis | BLOCKED | 193 kasus: 190 lulus, 3 gagal, 0 skip |
| Parser workbook, validasi, adapter, guard dan kontrak statis | PASS terbatas | Kasus terkait lulus dalam suite; regex sumber bukan bukti integrasi live |
| PostgreSQL tertanam School Advanced | BLOCKED | Snapshot lokal + PGlite PostgreSQL 19; verifikasi private.school_assignment_access gagal meskipun hasil bertipe timestamp with time zone |
| Tema statis | BLOCKED | Pemeriksaan menemukan warna hardcoded pada berkas cadangan landing yang bukan rute aktif |
| Sapaan UI | BLOCKED | Sapaan formal tertinggal pada halaman review |
| Lint | PARTIAL | Proses awal belum selesai saat laporan dibuat; direktori alat lokal belum di-ignore ESLint |
| Production build lokal | NOT TESTED | Akan dijalankan terpisah, bukan deploy |
| UI browser desktop/tablet/mobile | NOT TESTED | Harness tersedia, hasil lama tidak dihitung sebagai bukti baru |
| Integrasi Supabase/Auth/RLS nyata | NOT TESTED | Tidak mengakses database atau akun eksternal |
| Deployment/migrasi Production | NOT TESTED | Dilarang tanpa persetujuan, tidak dilakukan |

## 7. Rencana rekonstruksi dan gerbang keputusan

1. **P0 — Konfirmasi sumber:** tetapkan commit PR wyogap yang diterima. Kandidat kuat berdasarkan riwayat adalah 3708f8e dengan pemulihan branding b86823f, ditambah fitur kompatibel dari garis Admin. Ini masih kandidat, bukan keputusan otomatis.
2. **P0 — Baseline aman:** pertahankan seluruh perubahan pengguna, kecualikan alat lokal dari lint/Git tanpa menghapusnya, perbaiki sapaan nyata; investigasi validator PostgreSQL tanpa melemahkan pemeriksaan keamanan.
3. **P1 — Rekonsiliasi portal:** port struktur resmi beserta shared guard, routing global role dan dashboard; petakan semua path legacy sebelum redirect. Pertahankan branding serta akses operator berpermission.
4. **P1 — Bank Soal:** port metadata dan proyeksi query ringan setelah validasi kontrak database; tambahkan pengujian perilaku metadata dan detail/revisi/arsip, pagination deterministik dan pencarian lintas halaman.
5. **P1 — TQBS:** integrasikan parser, validasi relasi, preview, metadata, endpoint terotorisasi, duplicate policy, wrapper transaksi, UI dan tests sebagai satu paket. Tidak mengeksekusi SQL atau mengubah format workbook sepihak.
6. **P1 — School Advanced:** pertahankan capability fail-closed dan tes paket beku, gabungkan fitur sekolah PR tanpa menghapus agenda/tugas/riwayat. Selidiki perbedaan identitas sekolah dan membership.
7. **P2 — Siswa/guru/gamifikasi:** port kontrak spesifik resmi; bukti tidak ada kunci pada start/resume, skor server, ownership dan histori tetap utuh; game bergantung skema resmi.
8. **P2 — UI:** satu sistem tema dan branding; uji keadaan berisi data, modal, form, tabel, navigasi dan responsivitas pada dua tema, bukan hanya respons halaman 200.
9. **Gerbang rilis:** unit/integrasi lokal, lint, build, browser mocked dan staging nyata dilaporkan terpisah. Tidak ada label siap Production sebelum staging A/B, role/permission, impor atomik dan race attempt lulus.

## 8. Perubahan dipertahankan, direkonstruksi, dan risiko

Pada saat laporan awal ditulis, belum ada perubahan kode aplikasi. Seluruh branding, workbook arsip, metadata branch sumber, artefak School Advanced, stash dan berkas pengguna dipertahankan. Rekonstruksi besar **ditahan**, bukan dinyatakan selesai.

Risiko tertinggi: baseline PR yang belum dikonfirmasi, kontrak database di luar checkout, dua garis perubahan portal yang divergen, potensi penghapusan fitur sekolah lewat merge utuh, pencarian halaman-lokal, dan bukti keamanan live yang kedaluwarsa.

Laporan tindak lanjut harus mencantumkan berkas yang benar-benar diubah, hasil perintah baru, dan status fitur yang masih tertahan; tidak boleh menyalin klaim sukses historis sebagai hasil pekerjaan ini.

## Keputusan pemilik setelah audit awal

Pemilik secara eksplisit menyetujui PR wyogap 3708f8e dengan pemulihan branding b86823f sebagai baseline rekonstruksi. Fitur owner diintegrasikan selektif, dengan School Advanced dan Agenda wajib dipertahankan. Pernyataan baseline belum dikonfirmasi pada bagian historis di atas tidak lagi menjadi penghalang keputusan. Kontrak database target dan izin migrasi/deployment tetap belum diberikan. Rekonstruksi akan dilakukan bertahap di branch integrasi, bukan mengganti seluruh checkout secara massal.

## 9. Tindak lanjut pengujian dan perbaikan aman — 4 Desember 2026

Status keseluruhan: **PARTIAL; belum layak dinyatakan siap rilis**. Rekonstruksi lintas branch masih **BLOCKED** menunggu konfirmasi baseline resmi. Bagian hasil baseline di atas sengaja dipertahankan sebagai catatan sebelum perbaikan; tabel berikut adalah hasil terbaru.

### Perubahan yang benar-benar dilakukan

| Berkas | Perubahan dan batas |
| --- | --- |
| [.gitignore](../../.gitignore) | Mengabaikan seluruh alat/keluaran lokal; tidak menghapus isi direktori pengguna |
| [Konfigurasi lint](../../eslint.config.mjs) | Mengecualikan direktori alat lokal dan worktree Vercel dari lint aplikasi |
| [Halaman pembahasan](../../src/app/student/review/[attemptId]/page.js:27) | Menyelaraskan sapaan menjadi pembahasan milikmu; tidak mengubah auth/RPC |
| [Validator PostgreSQL offline](../../scripts/validate-school-advanced-pglite.cjs:9) | Menormalisasi CRLF menjadi LF saat membaca SQL agar sama dengan generator; snapshot mentah tetap diperiksa SHA-256 |
| [Tes validator](../../tests/school-advanced-pglite.test.mjs:6) | Regresi normalisasi Windows; perubahan isi dan indentasi tetap terdeteksi berbeda |
| [Laporan ini](RECONSTRUCTION_AUDIT_2026-12-04.md) | Audit, matriks kompatibilitas, rencana, bukti terbaru, dan batas pengujian |

Tidak mengubah artefak SQL deployment/verification, hash yang diharapkan, gerbang persetujuan manusia, izin database, atau kontrak aplikasi. Tidak melakukan merge, cherry-pick, commit, push, migrasi eksternal, maupun deployment. Parser dan tes workbook asli yang belum terlacak tetap milik pengguna, bukan perubahan yang dibuat pada pekerjaan ini.

### Akar kegagalan PostgreSQL offline

Artefak deployment pada checkout Windows memiliki 1.791 akhir baris CRLF, sedangkan generator menghitung hash badan fungsi dari sumber LF. Validator sebelumnya mengeksekusi SQL mentah CRLF sehingga pemeriksaan hash badan fungsi gagal. Percobaan normalisasi hanya di memori membuat seluruh pemeriksaan lulus; perbaikan kemudian diterapkan hanya pada pembaca SQL validator offline.

Hash snapshot historis tetap diverifikasi dari byte asli. Pemeriksaan katalog tidak dilonggarkan. Pengujian membuktikan bahwa gerbang persetujuan, penyimpangan ACL, indeks wajib yang hilang, dan instalasi ulang tetap ditolak. Ini **bukan bukti** kesiapan SQL pada database live dengan skema yang mungkin berbeda.

### Hasil terbaru

| Pemeriksaan | Status | Hasil dan cakupan |
| --- | --- | --- |
| Suite otomatis lengkap | PARTIAL | 194 tes: 193 lulus, 1 gagal; kegagalan warna hardcoded pada berkas cadangan landing yang bukan rute aktif |
| Sapaan UI | PASS | Regresi sapaan yang semula gagal kini lulus dalam suite lengkap |
| PostgreSQL tertanam | PASS terbatas | 55 tabel snapshot, 26 fungsi migrasi, 106 pemeriksaan katalog; skenario tugas/jadwal sintetis hingga submit dan skor 100 |
| Lint | PASS | Eksekusi ulang selesai dengan kode keluar 0 setelah pengecualian direktori alat |
| Pemeriksaan whitespace diff | PASS | Tidak ada error; Git memberi peringatan konversi akhir baris Windows, bukan kegagalan |
| Build produksi lokal | PASS | Kompilasi dan prerender 38 halaman selesai; bukan deployment |
| Browser dengan data tiruan | PARTIAL | 58 kasus lulus pada dua tema; pemeriksaan kontras menghasilkan 15 temuan pada landing mode gelap sehingga proses keseluruhan keluar 1 |
| Supabase Auth/RLS dan RPC nyata | NOT TESTED | Tidak memakai akun atau database eksternal; auth PostgreSQL dan browser adalah mock |
| Tablet dan visual review manual | NOT TESTED | Harness hanya desktop 1440 dan mobile 390; screenshot bukan review visual manusia |
| Metadata, TQBS transaksional, portal/game dari branch lain | BLOCKED | Belum diintegrasikan; perlu baseline dan kontrak skema/RPC target |

Browser memakai server produksi lokal yang hanya mendengarkan pada 127.0.0.1:3100. Seluruh permintaan keluar dari origin lokal diintersep harness. Hasil baru disimpan dalam subdirektori timestamp unik di direktori audit tema lokal agar tidak menimpa keluaran pengguna sebelumnya. Tidak menyamakan halaman HTTP 200, respons kosong mock, atau login tiruan dengan keberhasilan alur bisnis nyata.

Cakupan 58 kasus meliputi preferensi tema, pre-hydration, toggle/refresh/navigasi, login/logout tiruan, 25 rute per tema, serta kontrol tema/overflow mobile. Temuan kontras pada landing gelap mencakup teks muted rasio 2,27 dan tautan/penanda accent rasio 3,54. Temuan perlu direproduksi dalam keadaan hover/focus/default yang terkendali serta ditinjau visual sebelum memutuskan perubahan token; belum dinyatakan pasti sebagai akar masalah desain. Berkas cadangan bertema lama tidak dihapus dan pemeriksaan tema tidak dilemahkan untuk memaksakan suite hijau.

### Gerbang berikutnya dan rekomendasi rilis

1. Konfirmasi commit baseline PR wyogap yang diterima sebelum rekonstruksi portal dan integrasi lintas branch.
2. Rekonsiliasi metadata, impor, portal, School Advanced, dan game berdasarkan dependency closure serta kontrak RPC, bukan penggantian branch utuh.
3. Selesaikan keputusan penempatan/tema berkas cadangan dan diagnosis kontras landing; jalankan ulang suite dan browser setelah perubahan.
4. Lakukan audit katalog staging yang disetujui serta pengujian akun A/B, role, isolasi sekolah, atomic import, ownership dan race attempt. Siapkan SQL usulan secara terpisah bila diperlukan; jangan menjalankannya tanpa persetujuan.
5. **Tahan rilis Production** sampai integrasi arsitektur, regresi otomatis, aksesibilitas, dan pengujian staging nyata memenuhi gerbang rilis. Build dan lint yang lulus belum cukup.
