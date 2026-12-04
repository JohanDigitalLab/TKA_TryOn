# B5 — Integrasi metadata Bank Soal dan daftar ringan

Tanggal: 4 Desember 2026. Status: **implementasi frontend dan tes lokal selesai; aktivasi simpan metadata BLOCKED oleh kontrak backend yang belum diterapkan/diverifikasi**. Ini bukan sertifikasi end-to-end atau persetujuan migrasi.

## 1. Batas dan preservasi pekerjaan

- Dikerjakan selektif pada branch integrate/audit-reconstruction-20261204, HEAD tetap dd377cb3542b7ec6466656f2bc9c82366b1d1ae1. Baseline disetujui 3708f8e ditambah branding b86823f; sumber metadata utama 8984f0c.
- Perubahan B0/B1 yang belum committed dipertahankan. Tidak melakukan stage, commit, merge, reset, checkout, deploy, instalasi, fetch/network, pembacaan environment, akses database live, atau eksekusi SQL.
- Server lama port 3100 tidak disentuh dan tidak dipakai sebagai bukti hasil baru. Build root tidak ditimpa.
- [Parser asli pengguna](../../src/lib/import/original-workbook.js) dan [tesnya](../../tests/original-workbook.test.mjs), School Advanced/Agenda, engine ujian, branding dan CSS tema tidak diubah dalam batch ini. Perubahan portal sekolah yang terlihat pada diff merupakan pekerjaan B0/B1 sebelumnya.
- [Aturan agen](../../AGENTS.md), [rencana integrasi](BASELINE_INTEGRATION_PLAN.md), [laporan B0/B1](B0_B1_PORTAL_ROUTING_2026-12-04.md), dan panduan Next terpasang untuk layout/pages, komponen klien serta search params telah dibaca sebelum implementasi.
- TQBS, dropdown kamus master, unified dashboard dan perubahan backend live tetap pekerjaan terpisah.

## 2. Bukti objek Git, bukan salinan worktree

Identitas commit diverifikasi dari objek Git lokal, tanpa fetch:

| Peran | Commit penuh |
| --- | --- |
| Baseline PR | 3708f8e8a699f029110160c90f717e668a91eebe |
| Branding | b86823f21984e1ee4f42a86970ad594fad6a6df2 |
| Remote metadata | 8984f0c0606584242abd991b4bf926b2c6acf678 |
| Release metadata tambahan | 4361646ce591a278dcb92c3eb8644d48dd00d2fa |

Isi sumber dibaca langsung dari blob commit. Hash blob yang diverifikasi:

| Sumber | Blob |
| --- | --- |
| Workspace baseline 3708f8e | 89fa523be66eb37cd82938126a73bceb9047bef5 |
| Workspace branding b86823f | 3857070891948743f1c3ec74ebf11b1fe728ccab |
| Workspace metadata 8984f0c | dd0f00dd0a3dcb47ec128701c69c4e804560c44d |
| Kontrak revisi release 4361646 | d875b9a5bec838c045110e732857626de462d48a |

Path kontrak revisi release tidak tersedia pada commit metadata 8984f0c; kegagalan pembacaan path tersebut adalah temuan provenance, bukan bukti ketiadaan fungsi database. Kontrak SQL dibaca dari release secara terpisah, bukan diatribusikan ke branch metadata. Helper release dan koreksi dropdown tambahan juga diperiksa, tetapi tidak otomatis diport.

## 3. Manifest perubahan batch ini

| Berkas | Perubahan |
| --- | --- |
| [Workspace Bank Soal](../../src/components/admin/questions-workspace.js) | Editor/tampilan metadata, payload baru, penanganan kontrak eksplisit, daftar ringan, detail/arsip independen, expected version saat editor dibuka dan pencegah double-save |
| [Helper editor](../../src/lib/admin/question-editor.mjs) | Ekstraksi perilaku owner untuk versi terbaru, form, normalisasi payload dan validasi; metadata ditambahkan tanpa menghapus validasi konten |
| [Helper metadata](../../src/lib/admin/question-metadata.mjs) | Trim, estimasi ketat, pesan incompatibility, capability sebelum mutasi dan verifikasi respons revisi |
| [Helper query](../../src/lib/admin/question-query.mjs) | Proyeksi daftar/detail terpisah, validasi UUID, pagination dan urutan deterministik |
| [Referensi SQL terpisah](../database/contracts/save-question-revision-metadata.reference.sql) | Usulan kontrak metadata dan concurrency, jelas BELUM DITERAPKAN |
| [Tes perilaku metadata](../../tests/question-metadata.test.mjs) | Dua belas tes perilaku helper, payload, query routing dan kontrak simpan |
| [Tes operator](../../tests/operator-questions.test.mjs), [detail](../../tests/question-detail.test.mjs), [tabel](../../tests/questions-table.test.mjs) | Assertion wiring dipindah ke helper hasil ekstraksi; validasi bermakna tidak dilonggarkan |
| Laporan ini, [rencana](BASELINE_INTEGRATION_PLAN.md), [audit rekonstruksi](RECONSTRUCTION_AUDIT_2026-12-04.md) | Status terbaru dan batas bukti; bagian historis dipertahankan |

Wrapper rute detail tetap menggunakan Suspense dan workspace berkunci ID; tidak perlu diubah.

## 4. Semantik metadata dan kontrak simpan

- Tema/topik berada pada induk soal; petunjuk/estimasi pada revisi. Keempatnya dimuat untuk editor dan dikirim pada revisi. String dipangkas; pengosongan string yang disengaja tetap dikirim.
- Estimasi wajib bilangan bulat 1–180. Kosong, pecahan, eksponen, heksadesimal, negatif dan di luar batas ditolak. Nilai existing yang hilang tetap kosong, bukan default rekaan.
- Form mengambil revisi terbaru berdasarkan nomor versi, bukan selalu versi terbit/current. Validasi opsi, jawaban benar, kategori dan stimulus owner tetap berlaku untuk tiga tipe soal.
- Tema/topik berubah di induk ketika revisi disimpan, **sebelum review**; petunjuk/estimasi mengikuti versi pending. Seluruh metadata tidak diklaim terisolasi per versi.
- Input bebas mengikuti sumber 8984f0c. Dropdown release memakai RPC master khusus superadmin; tidak dipasang agar operator sah tidak kehilangan editor atau mendapat perluasan hak master.
- [Adapter simpan](../../src/lib/admin/question-metadata.mjs:31) meminta attestation backend sebelum mutasi. Marker kontrak harus sesuai dan dukungan expected version harus eksplisit. Kehadiran kolom saja tidak membuktikan bahwa fungsi lama memproses key JSON baru.
- Expected version ditangkap saat editor dibuka. Satu mutasi revisi dikirim; tidak ada retry payload legacy, penghilangan metadata, atau retry mutasi otomatis. Respons harus mengonfirmasi identitas soal/versi, pending review, noncurrent dan marker kontrak. Respons ambigu meminta pemeriksaan detail/riwayat sebelum mencoba lagi.
- Error kolom/schema/RPC yang tidak cocok menjadi pesan actionable. Form tetap tersedia ketika simpan gagal. Permission dan review/archive owner tidak diganti oleh guard klien.

## 5. SQL referensi — BELUM DITERAPKAN

[Referensi usulan](../database/contracts/save-question-revision-metadata.reference.sql) diperlukan karena kontrak release belum memiliki attestation/expected-version yang dipersyaratkan integrasi ini. Tidak ada SQL yang dieksekusi, termasuk pada database disposable. Sintaks/runtime, grants dan kesesuaian skema **belum divalidasi dengan PostgreSQL**.

Adaptasi mempertahankan pemeriksaan sesi, profil aktif, permission edit, parent row lock, pembuatan versi pending noncurrent dan struktur isi revisi. Penambahan meliputi kewajiban key metadata, estimasi ketat tanpa default, penolakan soal arsip, pembandingan versi terbaru dengan expected version di bawah lock, dan marker respons. Basis revisi memakai versi terbaru; kategori slash tidak dipaksa menjadi kategori tetap BENAR/SALAH.

Capability adalah usulan reader berpermission view/edit, dengan search path terbatas dan grant authenticated. Ia hanya boleh dipasang bersama fungsi revisi yang persis sudah ditelaah. Ini bukan migrasi bootstrap: kolom, tipe, tabel, helper private, grants revisi dan kontrak owner harus diperiksa terpisah. Jangan menjalankan fondasi gamifikasi untuk menambahkan dua kolom.

**Blocker aktivasi:** administrator perlu menelaah referensi, membuktikan skema/otorisasi/grants dan menerapkan kontrak secara terpisah setelah persetujuan. Sampai itu terjadi, penyimpanan sengaja gagal eksplisit sebelum mutasi bila capability tidak cocok. Daftar/detail juga menampilkan error eksplisit bila kolom atau relasi belum tersedia.

## 6. Daftar ringan, detail dan pencarian

- Daftar hanya mengambil identitas/taksonomi/metadata induk/status serta ringkasan identitas/status versi. Isi soal, instruksi, stimulus, opsi, kunci, kategori rinci, pembahasan dan metadata versi lengkap tidak dimuat pada daftar.
- Preview/detail/edit menggunakan query detail penuh per ID; arsip juga mengambil detail penuh sebelum menyiapkan expected version/status. Baris daftar ringan tidak boleh menggantikan detail. Fetch detail mendukung abort; persiapan arsip dibatalkan saat auth berubah atau unmount.
- Filter server dan katalog RLS existing tetap dipertahankan. Katalog tetap batch 500 lintas halaman, bukan hanya data halaman yang aktif; ini belum menjadi RPC katalog baru yang dioptimalkan.
- Ukuran 25/50/100 dipertahankan, urutan menurun berdasarkan waktu dibuat lalu ID. Pagination offset deterministik untuk data tetap, **bukan snapshot isolation** terhadap insert/update bersamaan.
- Search sengaja **metadata halaman aktif saja**, dengan label jujur dan tanpa memindahkan halaman saat mengetik. Pencarian isi soal tidak lagi tersedia melalui daftar ringan. Pencarian global/server masih pending; tidak diklaim selesai.

## 7. Hasil verifikasi lokal

| Pemeriksaan | Hasil dan batas |
| --- | --- |
| Tes fokus metadata/tabel/detail/arsip/operator + portal/Advanced/Agenda/engine | **63/63 PASS**, tanpa skip; [log](../../.local/metadata-focused-final.log) |
| Suite penuh final | **218/219 PASS**, satu gagal baseline; [log](../../.local/metadata-full-tests-final.log) |
| Lint | **PASS**, tanpa diagnostik; [log final](../../.local/metadata-lint-confirmed.log) |
| Pemeriksaan whitespace diff | **PASS**; hanya peringatan normalisasi LF/CRLF Windows |
| Build produksi offline webpack terisolasi | **PASS**, kompilasi dan prerender **38/38**; [log](../../.local/metadata-build.log) |
| Browser, RPC/RLS/grants dan database live | **NOT TESTED** |
| SQL referensi di PostgreSQL | **NOT EXECUTED / NOT VERIFIED** |

Kegagalan suite penuh tetap pemeriksaan warna hardcoded pada [landing cadangan](../../src/app/page-backup.js); sama dengan baseline B0/B1 206/207. Tes tersebut tidak diubah atau dilemahkan. Dua belas tes baru menaikkan total menjadi 219. Tes perilaku mencakup roundtrip tiga tipe soal, trim/clearing, estimasi batas/invalid, revisi terbaru, proyeksi, query ordering/range, UUID/detail/abort/not-found, capability sebelum mutasi, payload expected version dan respons/error tanpa retry. Tes ini memakai fixture/query doubles, bukan Supabase nyata atau UI browser.

Build memakai [runner lokal](../../.local/build-question-metadata.cjs) dan salinan sumber di [.local/metadata-build-1796355872861](../../.local/metadata-build-1796355872861/), dependency junction existing, environment proses yang disaring, dummy publik Supabase, font mock dan preload penolak jaringan. Tidak menyalin atau membaca berkas environment. Peringatan multiple-lockfile/workspace-root tetap muncul; build tetap selesai. Ini membuktikan kompilasi/prerender dengan dummy, bukan konektivitas layanan atau font produksi.

Percobaan build pertama berhasil kompilasi tetapi gagal prerender karena nama variabel dummy Supabase tidak sesuai. Nama yang benar dikonfirmasi dari [modul publik](../../src/lib/supabase.js:3), runner diperbaiki tanpa membaca environment, dan build diulang berhasil. [Log percobaan awal](../../.local/metadata-build-initial.log) dipertahankan, bukan dihapus untuk menyembunyikan kegagalan.

## 8. Pending dan kriteria lanjut

1. Review dan penerapan backend terpisah dengan izin eksplisit; verifikasi kolom, fungsi, permission, grants, attestation dan respons aktual. Jangan menganggap SQL referensi sudah aktif.
2. Fixture PostgreSQL dan uji concurrency dua editor, archive-vs-save, double-submit, rollback isi/kategori/stimulus, permission denial, metadata pending-vs-current serta perilaku paket/attempt beku.
3. QA browser operator dan reviewer: preview/edit/review/archive lintas halaman, perubahan auth, kegagalan jaringan ambigu, refresh detail dan tema terang/gelap. Tes helper/build bukan bukti alur browser lulus.
4. Kontrak pencarian global dan katalog filter terotorisasi yang efisien, bila dibutuhkan; dropdown operator memerlukan reader khusus yang disetujui.
5. TQBS berikutnya sebagai batch terpisah, tanpa menyentuh parser/workbook asli pengguna atau melonggarkan kontrak engine/School Advanced/Agenda.
