# Importer manual Wyogap — kontrak Bank Soal DRAFT V1

## Status dan batas eksekusi

Implementasi dan pengujian **lokal saja**. Migration belum diterapkan live; importer ini belum dinyatakan operasional di Production. Empat workbook pada direktori fixture lokal tidak boleh diimpor ke Production, termasuk untuk fixture sementara yang kemudian di-rollback. Tidak ada commit, push, deploy, migrasi live, pembacaan kredensial, atau perubahan server lama port 3100 dalam pekerjaan ini.

Panduan Route Handler Next terpasang dibaca sebelum implementasi. Format TQBS/v81 dan parser/test original milik pengguna tidak diubah.

## Perilaku

- [Migration](wyogap-bank-draft-v1.sql) merupakan kontrak baru, bukan penerapan proposal staging lama. Satu panggilan RPC menulis soal, seluruh versi, opsi, butir kategori, stimulus, dan arsip private dalam satu transaksi. Status soal/versi/stimulus selalu DRAFT; versi selalu non-current. Tidak ada publish atau modifikasi pool ujian.
- [Mapping dan normalisasi](../../../src/lib/import/wyogap-draft.js) mengisi jenjang/mapel/kelas yang tidak tersedia pada sumber melalui pilihan eksplisit di [UI](../../../src/components/admin/wyogap-preview.js). Tidak ada inferensi nama file. Nilai sumber tidak boleh ditimpa mapping. Workbook campuran memerlukan nilai akademik lengkap per soal. Katalog pilihan berdasarkan snapshot yang diberikan; RPC mengecek kembali tabel akademik aktif saat transaksi.
- Tema/topik ditulis ke soal; clue/estimasi ke versi. Estimasi kosong menggunakan default skema 2 menit; angka nonpositif atau >120 ditolak. Nilai cognitive yang sama persis dengan enum live dipetakan; kode Bloom C2/C3/dll hanya arsip, tidak ditebak menjadi enum. Hak penggunaan tidak disahkan dari sumber: kolom operasional NULL, raw tetap diarsipkan.
- Konten stimulus teks menjadi stimulus DRAFT terpisah per versi. Media URL, instruction/scoring tambahan, strategi/check, HOTS, ulasan opsi dan raw field lain belum dijadikan field operasional; tetap utuh di arsip. Tidak mengambil URL atau menjalankan formula. Arsip memuat byte asli, semua sheet/sel/metadata hasil parser, raw entities, dan dataset hasil mapping. Elemen paket XLSX yang tidak diekstrak tetap ada dalam byte asli.
- Daftar label kategori disimpan sebagai JSON teks agar label seperti `Opini/saran` tidak pecah. [Pembaca kategori](../../../src/lib/student/exam.js:86) tetap mendukung format slash lama dan array lama. Ini bukan sertifikasi seluruh consumer SQL eksternal untuk publikasi; hasil impor tetap nonaktif.

## Keamanan dan idempotensi

[Adapter server](../../../src/lib/server/wyogap-import.js) memeriksa permission sebelum body, membaca ulang byte XLSX, serta memakai batas ZIP/parser lama: 10 MB byte asli, 48 MB inflated deklaratif, 50 sheet, 10000 baris, 100 kolom, 250000 sel. Payload arsip maksimal 100 MB. Mapping header dibatasi 1000 karakter. Pratinjau klien tidak dipercaya sebagai dataset server.

RPC memeriksa actor autentik dan permission private yang diminta, search path hanya katalog PostgreSQL, nama tabel/schema dikualifikasi, akses anon/public ke fungsi dicabut, authenticated hanya menerima execute. Tabel arsip memakai RLS tanpa policy/grant langsung. Pemilik migration harus trusted role dan harus meninjau owner/ACL aktual sebelum release. Tidak ada service-role pada adapter.

Receipt unik berdasarkan hash SHA-256 byte asli + actor + mapping JSON yang dinormalisasi. Database menghitung ulang hash byte dan ukuran. Retry identik mengembalikan receipt tanpa menulis soal lagi; rename file diperbolehkan bila dataset/arsip selain nama sama. Dataset berbeda dengan receipt sama ditolak. Semua kode soal existing di luar receipt identik ditolak, termasuk actor atau mapping berbeda. Tidak ada upsert/update soal existing. Unique kode menyelesaikan konflik lintas transaksi; kegagalan membatalkan seluruh transaksi, termasuk stimulus dan arsip.

Jalur stage lama tetap kompatibel sebagai arsip saja; UI baru memanggil jalur import-draft yang berbeda. Capability baru harus cocok persis, jika belum terpasang UI menerima 409 tanpa simpan. Error receipt ambigu tidak di-retry otomatis.

RPC adalah boundary admin berizin: PostgreSQL tidak mempunyai parser XLSX. Admin dengan izin execute langsung masih dapat mengirim payload JSON; validasi SQL memeriksa akademik/struktur/kunci/bounds/hash tetapi tidak membuktikan JSON merupakan reparsing byte XLSX. Endpoint aplikasi selalu melakukan reparsing. Tidak mengklaim proteksi terhadap admin berizin yang sengaja memalsukan representasi arsip.

## Runner dan release terpisah

[Runner lokal](../../../scripts/migrate-wyogap-draft.mjs) default read-only/dry-run: hanya melaporkan digest migration, tidak membaca env, tidak membuat koneksi, tidak memuat workbook. Mode sandbox menerapkan migration dua kali dalam PGlite ephemeral dengan skema fixture. Argumen live/URL tidak didukung. Parent release process menangani penerapan SQL live terpisah **tanpa fixture**. Setelah penerapan, parent masih harus memverifikasi permission nyata, pemilik fungsi, ACL/RLS, constraint/trigger yang tidak ada di snapshot, PostgREST schema cache, dan capability baru.

## Pengujian lokal

[Tes baru](../../../tests/wyogap-draft.test.mjs) dan [sandbox snapshot](../../../tests/database/wyogap-draft-sandbox.mjs) menguji keempat workbook (2280 soal, 2280 versi, 7296 opsi, 1824 butir kategori), byte dan JSON roundtrip penuh, semua isi operasional, metadata, stimulus, status nonaktif, retry/rename, actor/mapping/dataset berbeda, konflik kode tanpa penimpaan, invalid mapping/hash/estimasi/opsi/kunci/count rollback, anon/permission/actor kosong, ACL/RLS, serta multi-versi sintetis. Snapshot constraint tidak memuat key stimulus: sandbox menambahkan primary/unique key yang diperlukan FK; bukan introspeksi live.

Hasil final terfokus: 3/3 lulus, [log](../../../.local/wyogap-draft-final.log). Migration diuji dua kali di sandbox tanpa workbook, lint terfokus exit 0.

Hasil regresi pada [manifest terisolasi](../../../.local/reconstruction-ITuDi0/manifest.json): suite 353/353 lulus, lint exit 0, build exit 0, browser regresi 133/133 lulus (3576 pengukuran kontras, nol gagal, 36 tidak terukur), browser workbook 8/8 lulus pada lebar 1440 dan 390. Nol unexpected request/page error. Browser menguji mapping lengkap, konflik kelas, reset checkbox, dan kontrak belum terpasang (409); auth/capability sintetis, bukan bukti impor Production. Server milik runner pada port 61658 dihentikan; port 3100 tetap tidak disentuh. Build snapshot memuat kode aplikasi final; setelah run dimulai hanya tes/validasi SQL/dokumentasi ditambah. Suite seluruh aplikasi diulang sesudah tambahan terakhir, tetap 353/353 lulus dengan network diblokir: [log final](../../../.local/wyogap-draft-suite-final.log). SQL final juga lulus tes terfokus dan penerapan dua kali sandbox.

## Residual

Belum ada migrasi/unggah/aktivasi Production. Batas ZIP inflated masih memakai deklarasi metadata; SheetJS berjalan in-process tanpa worker hard memory/CPU limit. Rate limiting/worker isolation perlu ditinjau sebelum beban upload tidak tepercaya. Snapshot lokal tidak membuktikan trigger/ACL/JWT live. Tidak ada workflow review hak/kualitas/kunci atau publish baru. Data DRAFT bukan bukti soal layak dipublikasikan.

## Berkas yang diubah oleh pekerjaan ini

- Baru: [normalisasi DRAFT](../../../src/lib/import/wyogap-draft.js), [migration](wyogap-bank-draft-v1.sql), [runner](../../../scripts/migrate-wyogap-draft.mjs), [tes](../../../tests/wyogap-draft.test.mjs), [sandbox](../../../tests/database/wyogap-draft-sandbox.mjs), dokumen ini.
- Diubah: [adapter](../../../src/lib/server/wyogap-import.js), [UI](../../../src/components/admin/wyogap-preview.js), [pembaca kategori](../../../src/lib/student/exam.js), [browser test](../../../scripts/wyogap-browser.cjs), [audit importer](../../audit/WYOGAP_FULL_IMPORT_2026-12-04.md).
- Tidak diubah: parser full, parser/test original, proposal staging lama, format TQBS/v81, fixture workbook, env, konfigurasi/build server lama, dan rekonstruksi lain yang telah ada di worktree.
