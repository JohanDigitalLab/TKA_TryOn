# Release Import Center Wyogap V2 — 2026-12-04

## Scope dan otorisasi

Integrasi rekonstruksi beserta dependency original-workbook dan Import Center terbaru. Mode default DRAFT; PUBLISH_ALL hanya pilihan eksplisit pengguna dengan permission serta konfirmasi hak/metadata. Audit IMPORT_PUBLISH merepresentasikan publikasi bulk satu operator, bukan independent review.

Tidak ada workbook, fixture, atau data soal dikirim ke Production. Tidak ada penghapusan data, termasuk pengulangan cleanup terdahulu. Environment Production tidak diubah. Laporan cleanup/dependency Production yang berpotensi memuat identitas privat dikecualikan dari commit ini.

## Backend schema-only — berhasil

- Kontrak: [wyogap-bank-v2.sql](../database/contracts/wyogap-bank-v2.sql).
- SHA-256 byte migrasi: `85c53d835e96daaa38bb34b6defe2143e7064e650f0e52c3de629a27ef27298c`.
- Target database diverifikasi terhadap project ref yang disetujui; TLS memverifikasi sertifikat dengan CA lokal.
- Audit read-only cocok dengan snapshot kolom/constraints dan empat fungsi workflow lama.
- Backup schema fungsi/ACL/trigger serta fingerprint berada di folder lokal ber-ACL terbatas, tidak termasuk commit/deployment.
- Migrasi satu transaksi, tanpa pemanggilan RPC impor. Dua tabel privat baru kosong, RLS aktif, tanpa akses schema/tabel bagi anon/authenticated.
- Anon tidak memiliki EXECUTE; authenticated memiliki EXECUTE pada dua RPC baru. Capability dengan role authenticated tanpa actor ditolak SQLSTATE 42501; tidak ada fake actor atau fixture.
- Jumlah questions sebelum/sesudah: **674 / 674**. Fingerprint seluruh **79 tabel publik identik**, fungsi lama beserta ACL dan trigger tidak berubah. Verifikasi koneksi baru setelah commit juga lulus.

## Bukti pengujian sebelum release

Run lokal reconstruction-o88ZYk: 358/358 tests, lint dan build produksi lulus; browser regresi 133/133 dan workbook 8/8. Browser tersebut memakai backend offline/fixture, bukan bukti impor Production. Server lama port 3100 tidak digunakan sebagai bukti release dan tetap tidak disentuh.

## Deployment dan batas faktual

Deployment menggunakan snapshot bersih dari commit terpilih, tanpa folder lokal, environment, backup, storage workbook, tests, scripts, atau dokumen audit. Hanya asosiasi project Vercel minimal disalin; tidak menarik/mengubah secret Production.

Parser membatasi XLSX 10 MiB, tetapi batas request Vercel Functions sekitar 4,5 MB tetap berlaku lebih awal. Arsip JSON hasil parsing juga dapat mencapai batas timeout/payload backend. Belum ada klaim upload besar atau concurrency terverifikasi live; semua pengujian mutasi/concurrency hanya offline. Verifikasi Production dibatasi halaman publik dan penolakan endpoint impor tanpa autentikasi, tanpa workbook.

SHA commit, URL deployment, status dan bukti HTTP final dicatat setelah deployment selesai.
