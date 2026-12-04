# B2/B3 — Unified student, profil, dan kompatibilitas engine

Tanggal: 4 Desember 2026. Status: **implementasi frontend selektif dan verifikasi lokal selesai; kompatibilitas backend target/live belum disertifikasi**. Tidak mengklaim port seluruh baseline atau seluruh B3 selesai.

## 1. Provenance dan batas kerja

- Branch tetap integrate/audit-reconstruction-20261204; HEAD tetap dd377cb3542b7ec6466656f2bc9c82366b1d1ae1. Index tetap kosong. Tidak stage, commit, merge, reset, checkout, deploy, instalasi atau fetch.
- Baseline disetujui: 3708f8e8a699f029110160c90f717e668a91eebe + branding b86823f21984e1ee4f42a86970ad594fad6a6df2. Sumber dibaca dengan git show dan diff objek Git, bukan dianggap sama dengan worktree saudara.
- Blob baseline dashboard: 8ec08a6ce11ed4e8e5a7da2e5a4d25e88f9e0367; profil: 974935843a47b540aed8e82fa61054e50c3914d7; helper konflik: 8bd38555b43e553896c2b36540532461f363a6e5; SQL profil yang ditelaah: 601c4377e76f4ac9b8b29d1ea7f9898d7250fe90.
- Aturan agen, panduan Next terpasang layout/pages, rencana/audit dan laporan B0/B1, B5, B6 ditelaah. Baseline mengganti dispatcher owner dengan RPC tipe-spesifik dan namespace cache berbeda; perubahan tersebut sengaja tidak disalin.
- Tidak membaca environment/rahasia, menghubungi database/network, atau mengeksekusi SQL, termasuk PostgreSQL tertanam. Server lama port 3100 tidak disentuh/dipakai untuk bukti. Parser original pengguna dan tesnya tidak diedit. Perubahan admin, metadata, TQBS, school portal, guard/layout, validator dan konfigurasi yang sudah dirty sebelum batch dipertahankan, bukan diatribusikan ke batch ini.

## 2. Manifest batch

| Berkas | Perubahan |
| --- | --- |
| [Dashboard bersama](../../src/components/student/dashboard.js) | Kartu layanan owner bertema, profil, sesi aktif, history dan retry; panel managed dan paket tidak saling meniadakan; Agenda/tugas dipertahankan |
| [Adapter dashboard](../../src/lib/student/dashboard.mjs) | Profil eksplisit, business RPC hanya siswa, kegagalan panel independen, proyeksi ringkasan tanpa review/kunci |
| [Paket](../../src/components/student/subscription-plans.js) | Ekstraksi harga dan tujuan registrasi existing tanpa mengubah produk |
| [Student](../../src/app/student/page.js), [managed](../../src/app/mstudent/page.js), [subscription](../../src/app/subscription/page.js) | Satu shared surface; URL/query tidak dibuang melalui redirect; subscription tetap membuka panel paket |
| [Home routing](../../src/lib/dashboard/home-href.mjs) | Semua siswa menuju dashboard student; prioritas global role pada resolver existing tetap berlaku |
| [Halaman profil](../../src/app/student/profile/page.js), [adapter profil](../../src/lib/student/profile.mjs) | Baca profil eksplisit; mutasi hanya siswa mandiri; managed baca-saja, auth email baca-saja; retry/logout |
| [Challenge](../../src/app/student/challenge/page.js), [kontrak owner](../../src/lib/student/rpc-contract.mjs), [konflik](../../src/lib/student/subject-session.mjs) | Konflik sesi baseline direkonsiliasi, kegagalan save bertahan sebelum submit, sanitasi payload nested; dispatcher owner tetap |
| [Tes unified](../../tests/student-unified.test.mjs), [callback engine](../../tests/student-engine-behavior.test.mjs), [payload](../../tests/student-payload.test.mjs) | Mocked RPC + eksekusi callback aktual, tanpa browser/database |
| [Routing](../../tests/portal-routing.test.mjs), [learning](../../tests/learning-access.test.mjs), [registrasi](../../tests/registration.test.mjs), [Advanced](../../tests/school-advanced-frontend.test.mjs), [kontrak](../../tests/student-rpc-contract.test.mjs), [start](../../tests/student-start.test.mjs) | Assertion disesuaikan ke lokasi ekstraksi/shared surface; payload kini dibandingkan nilainya, bukan identitas referensi |

## 3. Terintegrasi

- Kombinasi mandiri/managed dan subscribed/unsubscribed menggunakan dashboard sama. Siswa managed tanpa langganan tetap melihat aksi sekolah, paket, layanan, history, Agenda dan tugas. Akses belajar tetap keputusan backend; tidak menambahkan kuota trial frontend.
- Missing/nonstudent profile tidak memanggil business RPC siswa dan tidak membuat profil otomatis. Global superadmin tetap diselesaikan sebelum profile oleh resolver owner.
- History tetap signature owner, lima terakhir/semua, nilai null versus nol dipertahankan. Review langsung hanya untuk status submitted atau timestamp submit; status lain menuju hasil. Ringkasan tidak mempertahankan review/soal/kunci arbitrary.
- Profil menggunakan tepat enam argumen baseline update_student_profile: nama, nickname, avatar existing, jenjang, NISN, WhatsApp. Tidak update tabel langsung, update auth email, fallback RPC, upload atau delete avatar. Permission dan identitas diperiksa ulang sebelum satu mutasi; perubahan profil yang teramati menolak save stale. Ini bukan CAS/atomic concurrency dan tidak menggantikan otorisasi backend.
- Kontrak/schema error menghasilkan tindakan verifikasi kolom/signature/schema cache, bukan tebakan mutation. Respons mutasi ambigu meminta reload sebelum mencoba ulang. Backend profil target masih perlu diverifikasi oleh pengelola secara terpisah; halaman tidak membuktikan deployment kontrak.
- Start/resume/assignment mempertahankan dispatcher owner; schedule tetap start_school_schedule dengan scope membership/capability Advanced dan validasi identitas, deadline serta remaining server. Cache tetap namespace tryon. Tidak mengadopsi RPC save/submit tipe-spesifik baseline.
- Save per soal tetap serial; submit menunggu antrean. Kegagalan save yang sudah settled kini tetap menghalangi submit sampai explicit resave sukses. Submit gagal tidak menganggap selesai atau mengambil review. Tidak ada retry mutasi otomatis.
- Allowlist soal aktif tetap berlaku dan kini memproyeksikan answer payload/category options nested. Review pascasubmit tetap alur owner terpisah.

## 4. Partial / blocked / bukan lingkup

1. Ringkasan get_student_active_attempts pada SQL legacy tidak membawa attempt_type, schedule_id/deadline dan mengecualikan latihan untimed. Ringkasan tanpa tipe ditampilkan dengan petunjuk kembali ke sumber, bukan diberi link generic yang dapat kehilangan scope. Tidak mengklaim daftar seluruh sesi lengkap. Payload bertipe yang tersedia tetap dapat memakai resume owner; schedule yang teridentifikasi selalu memakai scheduledId.
2. Generic resume owner yang ada tidak selalu mengembalikan schedule_id walaupun private resume memeriksa deadline. Jalur tersebut dipertahankan, bukan dinyatakan telah memperoleh attestation scope baru. Pemulihan schedule dari Agenda tetap jalur terverifikasi lokal. Kelengkapan ringkasan/resume scoped memerlukan kontrak backend terpisah; tidak membuat signature spekulatif.
3. Konflik baseline bukan start sukses. UI tidak otomatis berpindah tipe. Hanya konflik dengan schedule ID valid dan can_resume eksplisit diberi link scoped; konflik lain memberi tindakan kembali ke Agenda/tugas/hasil/game asal. Games tidak diport.
4. Unggah/hapus avatar BLOCKED policy bucket target yang belum diverifikasi; URL existing dipertahankan. Provinsi bukan kontrak baseline ini dan tidak ditambahkan. Tidak mengeksekusi migrasi profil atau storage.
5. Port visual adalah rekonsiliasi selektif pada komponen owner bertema branding, bukan pixel-perfect seluruh dashboard/engine baseline. Penambahan backend, games dan seluruh closure B3 lanjutan bukan klaim selesai.
6. Tidak ada pengujian browser, RPC/RLS/grants/storage/live auth. Auth recheck frontend bukan transaksi atomik lintas perubahan sesi. Perlu QA terotorisasi pada lingkungan terpisah sebelum rilis.
7. B5 metadata dan B6 TQBS tetap contract-gated sebagaimana laporan sebelumnya; batch ini tidak membuka gate tersebut.

## 5. Hasil lokal

| Pemeriksaan | Hasil |
| --- | --- |
| Fokus unified/profile/engine/owner/Advanced/routing | **62/62 PASS**, tanpa skip; [log](../../.local/student-focused.log) |
| Sanitasi nested tambahan | **1/1 PASS**; [log](../../.local/student-payload.log) |
| Suite seluruh tes non-SQL | **285/286 PASS**, satu known failure tema backup; [log](../../.local/student-suite.log) |
| Lint seluruh workspace | **PASS**, tanpa diagnostik; [log](../../.local/student-lint.log) |
| Whitespace diff | **PASS**, peringatan normalisasi CRLF existing saja |
| Build webpack produksi terisolasi offline final | **PASS**, kompilasi/prerender **40/40**; [log](../../.local/student-build.log) |

Suite non-SQL sengaja mengecualikan seluruh file tes PostgreSQL tertanam (dua tes), bukan mengubah/menonaktifkan tes repository. Karena penambahan 18 tes dan pengecualian dua tersebut, total berbeda dari baseline 270. Satu kegagalan tetap pada [backup halaman lama](../../src/app/page-backup.js), bukan regresi baru dan tidak diperbaiki di luar scope.

Build memakai [runner lokal](../../.local/build-student.cjs): salinan sumber/public/config tanpa file environment, node_modules junction, whitelist environment OS, Supabase dummy, font mock, preload penolak HTTP/HTTPS/fetch; output terletak pada direktori student-build bertimestamp di .local, bukan build root yang dipakai server3100. Ada warning root tracing akibat lockfile salinan; build tetap selesai. Tidak ada bukti browser/live yang disimpulkan dari build ini.
