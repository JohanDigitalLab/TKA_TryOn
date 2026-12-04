# Implementasi impor workbook Wyogap lengkap

> **Permintaan terbaru — DRAFT atau langsung terbit:** [kontrak Bank V2](../database/contracts/WYOGAP_BANK_V2.md) dan [migration V2](../database/contracts/wyogap-bank-v2.sql) menggantikan perilaku UI DRAFT-only di bawah. DRAFT tetap default; PUBLISH_ALL eksplisit memerlukan semua izin impor/lihat/telaah/moderasi/publikasi, verifikasi hak dan metadata serta konfirmasi. Audit IMPORT_PUBLISH mencatat satu operator secara jujur tanpa REVIEW/APPROVE palsu. V1 tidak diubah menjadi aktif. Seluruh bukti di bagian historis berikut bukan klaim importer terkini hanya mendukung draft.

> **Pembaruan importer manual Bank Soal DRAFT:** tersedia [kontrak baru dan batas release](../database/contracts/WYOGAP_BANK_DRAFT_V1.md) serta [migration baru](../database/contracts/wyogap-bank-draft-v1.sql), belum diterapkan live. UI kini meminta mapping akademik eksplisit dan memakai jalur Bank Soal DRAFT + arsip private atomik, bukan jalur stage lama. Bagian di bawah adalah bukti historis staging V1; batas “tidak menulis tabel Bank Soal” hanya berlaku untuk kontrak staging lama, bukan implementasi baru. Tidak ada workbook fixture yang diimpor ke Production. Parser/test original dan format TQBS/v81 tetap dipertahankan.

## Hasil terbaru Bank Soal V2 — DRAFT/PUBLISH_ALL (lokal)

- [Manifest final V2](../../.local/reconstruction-o88ZYk/manifest.json): **358/358 tes**, lint, build, browser regresi **133/133** dan browser workbook **8/8** berhasil. Browser tidak memiliki request tak terduga/page error; 3576 pengukuran kontras tanpa kegagalan, 36 tidak terukur. Server child runner sudah dihentikan; port 3100 tidak disentuh.
- Tes PGlite mempublikasikan seluruh **2280 soal** dari empat workbook nyata hanya di database sementara, memeriksa versi current terbaru, audit satu operator, hak eksplisit, kategori serta retensi byte/arsip/dataset lengkap. Tes kedua mode mencakup permission RPC langsung, rollback setelah soal pertama sempat dipublikasikan, konflik mode/hak/kode, retry identik, multi-versi dan kompatibilitas guard workflow/arsip.
- [Kontrak V2 dan residual](../database/contracts/WYOGAP_BANK_V2.md) menjelaskan kebutuhan review kebijakan bulk satu operator, kesesuaian skema/trigger/ACL/RLS/JWT aktual, batas parser in-process, dan belum adanya stress test konkurensi live. Browser memakai auth sintetis dan capability belum terpasang; bukan bukti integrasi database live.
- Tidak ada akses live, impor Production, migrasi live, commit, push, deploy atau perintah Vercel. Artefak kosong root bernama literal ['category_label'](../../'category_label') dipertahankan dan di-ignore, bukan dihapus. Parent tetap memiliki kendali release dan perlu memakai allowlist terhadap workspace existing.

## Hasil tambahan Bank Soal DRAFT manual (lokal, historis)

- [Manifest run baru](../../.local/reconstruction-ITuDi0/manifest.json): 353/353 tes, lint, build, browser regresi 133/133 dan browser workbook 8/8 lulus. Network diblokir, env whitelist tanpa dotenv; server runner dihentikan, port 3100 tidak disentuh.
- [Suite final ulang](../../.local/wyogap-draft-suite-final.log): 353/353 lulus setelah tambahan tes kategori/multi-versi dan validasi mapping SQL terakhir. [Tes kontrak final](../../.local/wyogap-draft-final.log): 3/3 lulus. Migration final diterapkan dua kali hanya di sandbox ephemeral tanpa workbook.
- Persistensi baru dibuktikan di PGlite lokal terhadap snapshot skema yang diberikan, bukan Production: 2280 soal fixture nyata, semua versi/opsi/kategori/stimulus, arsip byte/JSON utuh, metadata, DRAFT/non-current, exact retry, konflik kode tanpa penimpaan, rollback dan permission/ACL/RLS.
- Tidak ada commit/push/deploy/migrasi live atau impor/rollback fixture live. Release live terpisah masih memerlukan peninjauan owner, JWT/ACL/RLS, trigger/constraint lengkap dan capability. Rincian berkas serta residual ada pada [dokumen kontrak baru](../database/contracts/WYOGAP_BANK_DRAFT_V1.md).

## Sumber yang benar-benar diperiksa

Seluruh ref lokal diperiksa dengan daftar rekursif Git lalu filter ekstensi (bukan pathspec wildcard). Tidak ada branch bernama persis wyogap. Empat XLSX terlacak berasal dari commit dd377cb, tersedia pada branch fitur impor asli, ref remote lokal branch tersebut, dan integration aktif. Byte lokal cocok dengan HEAD. Tidak ada fetch. Manifest rinci beserta SHA-256, nama/urutan sheet, setiap kolom, jumlah sel terisi, tipe, formula, contoh identitas non-kunci dan target pemetaan tersedia pada [manifest](WYOGAP_WORKBOOK_MANIFEST.json). Ini tidak membuktikan isi branch remote yang belum tersedia lokal.

| Workbook | Sheet | Soal | Versi staging | Opsi | Butir kategori | Sel dalam rentang |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| SD Bahasa Indonesia | 7 | 520 | 520 | 1664 | 416 | 15028 |
| SD Matematika | 7 | 520 | 520 | 1664 | 416 | 16721 |
| SMP Bahasa Indonesia HOTS | 6 | 520 | 520 | 1664 | 416 | 32124 |
| SMP Matematika HOTS | 6 | 720 | 720 | 2304 | 576 | 68409 |
| Total | 26 | 2280 | 2280 | 7296 | 1824 | 132282 |

Semua workbook nyata memiliki nol formula dan nol error pemetaan. Nama HOTS bukan bukti setiap soal HOTS: metadata sumber tetap dipertahankan tanpa mengubah nilai kognitifnya.

## Jalur baru dan pemetaan

- [Parser lengkap](../../src/lib/import/wyogap-full.js) terpisah dari parser lama. [Parser original milik pengguna](../../src/lib/import/original-workbook.js) dan [tes original](../../tests/original-workbook.test.mjs) tidak ditimpa; dipakai kembali untuk validasi format QUESTIONS multi-versi.
- Format nyata SOAL dikenali sebelum v8.1/TQBS. Setiap baris menghasilkan identitas soal, versi sumber 1, opsi berkunci atau butir kategori dengan label/kunci. Tidak ada inferensi jenjang/mapel dari nama file; akademik yang tidak diberikan sumber harus dilengkapi dalam workflow aktivasi terpisah.
- Seluruh header dan nilai asli tetap ada pada data entitas; metadata clue, tema, topik, estimasi, strategi/check, kognitif, HOTS, ulasan opsi, signature, hak penggunaan dan provenance tidak dihapus. Target setiap kolom didaftarkan eksplisit dalam manifest dan UI. Kolom baru berada di extension source fields, bukan diam-diam dianggap didukung engine live.
- Format QUESTIONS menyimpan setiap versi/opsi/kategori dengan identitas gabungan yang tidak bergantung pemisah raw; duplikat dan induk hilang ditolak. Boolean sumber tidak dipakai sebagai aktivasi; null/false tetap dipertahankan.
- PETUNJUK, REFERENSI, RINGKASAN, AUDIT, AUDIT_HOTS, SEMANTIK, REVISI, KOREKSI, VALIDASI, sheet tambahan dan kolom duplikat pada laporan tetap diarsipkan sebagai matriks posisi, sel lengkap, metadata sheet dan workbook. Tidak dipaksakan menjadi soal operasional.
- File XLSX asli ikut disimpan byte-for-byte. Ini mempertahankan elemen yang tidak diekstrak SheetJS (misalnya styling/package parts); tidak ada klaim semua artefak paket adalah field operasional.

## Server, keamanan dan persistensi

[Endpoint](../../src/app/api/import/wyogap/route.js) memakai [handler](../../src/lib/server/wyogap-import.js): autentikasi dan permission sebelum pembacaan body, byte stream dibatasi 10 MB, nama file divalidasi, workbook dibaca ulang di server. Klien tidak dapat mengirim preview/entities buatan untuk mengganti hasil parsing server. Tidak ada service role. Respons private/no-store. Hanya preview dan stage, tidak ada publish.

Preflight ZIP menolak format non-XLSX, ZIP64/split/encrypted, metode selain store/deflate, path traversal, duplikasi, ketidaksesuaian local/central header, macro/embedding, ukuran inflated deklaratif >48 MB, satu entry >20 MB dan rasio >200 untuk entry besar. Batas SheetJS 50 sheet, 10000 baris, 100 kolom, 250000 sel; ukuran sparse memakai posisi absolut. Risiko residual: batas dekompresi memercayai metadata ZIP dan SheetJS tetap berjalan in-process, belum ada worker memory/CPU sandbox. Rate limiting dan parser worker wajib ditelaah sebelum membuka endpoint pada beban tidak terpercaya.

Formula tidak dieksekusi. Formula pada tabel relasional memblokir staging sampai diganti nilai terverifikasi; formula pada laporan diarsipkan. UI menampilkan teks React, bukan HTML workbook, dan tidak mengambil URL sumber/media. Konten dan kunci hanya pada jalur admin berizin, bukan endpoint siswa.

[Proposal SQL](../database/contracts/wyogap-staging-v1.proposal.sql) BELUM DITERAPKAN LIVE. Ia membuat skema private dengan RLS dan tanpa akses tabel/sequence untuk anon/authenticated. Dua RPC definer memiliki search path sempit dan permission check, tanpa akses anon. Batch menyimpan byte asli, SHA-256 server/database, arsip semua data, relasi entitas serta receipt audit. Relasi bertingkat FK, uniqueness, draft/current constraints dan transaksi mencegah simpan parsial. Actor+hash dikunci untuk idempotensi; file berubah menjadi batch baru, tidak menimpa soal lama. File identik dengan dataset/nama sumber berubah ditolak untuk review kontrak, bukan ditimpa.

Capability dicek versi tepat dan activation=false sebelum RPC simpan. Kontrak hilang/tidak cocok menghasilkan 409 dengan petunjuk pemasangan, bukan klaim sukses atau hardcoded 503. Respons tidak sesuai dianggap ambigu dan tidak di-retry otomatis.

**Batas utama:** persistence yang dibuktikan adalah arsip penuh + staging relasional baru. Tidak ada penulisan ke tabel Bank Soal live atau pengaktifan pool ujian. Skema dan workflow live multi-versi belum dibuktikan sesuai seluruh kolom ini; karena itu tidak dibuat adapter aktivasi spekulatif. Semua status PUBLISHED/is_current/hash/hak sumber adalah informasi sumber saja. Owner perlu menyetujui/menerapkan proposal staging, memverifikasi owner/ACL/RLS/auth nyata, lalu merancang mapping akademik, review hak/kunci dan aktivasi engine live secara terpisah. Belum boleh menyatakan “seluruh workbook telah masuk Bank Soal produksi”.

## Bukti pengujian

[Tes lengkap](../../tests/wyogap-full.test.mjs) memeriksa keempat XLSX nyata dan variasi sintetis: seluruh sel/header/tipe, unknown sheet/field, formula, null/false, multi-version, duplicate ID/header/child, relation mismatch, jawaban tidak cocok, sparse bounds dan ZIP rusak. Adapter endpoint diuji permission-before-body, preview tanpa mutasi, validasi ulang dan capability missing.

PGlite in-memory menggunakan proposal SQL yang sama (auth/permission fixture eksplisit, bukan JWT/Supabase live): keempat workbook disimpan, original bytes dan seluruh JSON dibandingkan utuh, setiap data entitas dibandingkan, repeated import idempotent, FK failure rollback batch, anon dan actor tanpa izin ditolak, akses tabel langsung ditolak. 9/9 tes terfokus lulus; bukti lokal pada [log](../../.local/wyogap-focused.log).

Runner [verifikasi offline](../../scripts/verify-wyogap-offline.cjs) membungkus harness lama tanpa mengubahnya, memakai environment whitelist tanpa dotenv/secrets, blokir network, build snapshot terisolasi dan server port sementara selain 3100. Build awal menolak konfigurasi segment runtime eksplisit pada Cache Components, kemudian deklarasi tersebut dihapus.

Hasil final lengkap pada [manifest run](../../.local/reconstruction-pgMXZe/manifest.json):

- Suite aplikasi: 350/350 lulus, nol skip/fail; [log tes](../../.local/reconstruction-pgMXZe/test.log).
- Lint exit 0; [log lint](../../.local/reconstruction-pgMXZe/lint.log).
- Build produksi terisolasi exit 0; [log build](../../.local/reconstruction-pgMXZe/build.log). Warning root lockfile berasal dari snapshot bersarang, bukan kegagalan build.
- Browser regresi 133/133 lulus, 3576 pengukuran kontras tanpa kegagalan, 36 kasus kontras tidak terukur; nol unexpected request/page error; [laporan browser](../../.local/reconstruction-pgMXZe/browser-report.json).
- Browser workbook 8/8 lulus: keempat file pada lebar 1440 dan 390, preview semua sheet/mapping dan keadaan backend belum terpasang; [laporan workbook](../../.local/reconstruction-pgMXZe/wyogap-browser-report.json). Autentikasi fixture dan backend missing capability sintetis; ini bukan bukti impor live dari browser.
- Server milik runner pada port 56405 dihentikan dengan sukses; server 3100 tidak disentuh.

## Preservasi workspace

Tidak ada commit/stage/merge/reset/delete/deploy, tidak membaca file env atau menghubungi database live. Semua perubahan rekonstruksi sebelumnya dipertahankan. Server 3100 tidak disentuh. Artefak verifikasi berada di direktori .local baru, bukan mengganti build server lama.
