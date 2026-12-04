# Wyogap Bank V2 — draft atau langsung terbit

## Status dan batas rilis

Implementasi lokal; **belum diterapkan live**. Parent menangani review dan rilis. Tidak ada impor Production, migrasi live, commit, push, deploy, atau perintah Vercel dalam pekerjaan ini. [Runner](../../../scripts/migrate-wyogap-bank-v2.mjs) hanya mengizinkan dry-run atau sandbox PGlite sementara tanpa workbook/koneksi live.

[Migration V2](wyogap-bank-v2.sql) adalah kontrak baru, bukan perubahan arti [kontrak DRAFT V1](wyogap-bank-draft-v1.sql). V1 tetap nonaktif. UI baru hanya menggunakan V2 dan gagal tertutup jika capability hilang; tidak fallback diam-diam ke V1.

## Perilaku

- DRAFT adalah default. Semua soal/versi/stimulus nonaktif; seluruh versi noncurrent; hak penggunaan belum dianggap terverifikasi. Operator menggunakan alur telaah biasa setelah impor.
- PUBLISH_ALL harus dipilih eksplisit. Operator memilih hak penggunaan (tanpa default ORISINAL), memasukkan referensi sumber/bukti izin dan catatan 5–4000 karakter, serta memverifikasi hak seluruh soal/stimulus dan kesiapan metadata/isi/kunci. Konfirmasi akhir terpisah wajib; perubahan mode, mapping, atau bukti membatalkannya.
- Hak berlaku bagi seluruh batch termasuk stimulus. Batch dengan hak beragam harus dipisah oleh operator. Referensi soal yang telah ada dalam sumber dipertahankan; referensi batch menjadi bukti verifikasi dan fallback untuk sumber kosong, bukan perubahan diam-diam sumber nonkosong.
- Publikasi menetapkan setiap soal PUBLISHED dan tepat satu versi bernomor terbesar PUBLISHED/current. Versi lama SUPERSEDED/noncurrent; tidak dibuang. Stimulus yang diimpor disetujui dalam tindakan bulk operator yang sama. Hash konten dibuat lokal oleh database; status/current/hash/hak/review dari sumber tidak dipercayai.
- Seluruh versi divalidasi: teks, tipe, jumlah opsi, kunci tunggal/majemuk, kategori dan kecocokan label/kunci, estimasi, mapping akademik dan constraint relasional. Semua byte XLSX, seluruh sheet/sel/field dan dataset terpetakan disimpan private. Mapping akademik eksplisit tetap tidak diinfer dari nama file.

## Izin dan audit yang jujur

Aktor diperiksa oleh pemeriksaan akun existing (aktif, email terverifikasi, tidak banned/deleted). Semua mode mewajibkan izin impor. PUBLISH_ALL juga mewajibkan izin lihat, telaah, moderasi, publikasi **di RPC**, bukan hanya UI/HTTP. Tidak ada service-role bypass.

[Snapshot workflow/trigger lokal](../../../tests/database/wyogap-workflow-snapshot.sql) berasal dari audit read-only lokal tanggal 4 Desember 2026. Review RPC biasa mensyaratkan versi terbaru, catatan, pemeriksaan isi/kunci, hak penggunaan, guard rekonstruksi, dan histori REVIEW/APPROVE sebelum PUBLISH. Menjalankan tiga tindakan itu secara otomatis untuk impor baru akan membuat kesan persetujuan terpisah yang tidak terjadi.

V2 karena itu memakai jalur bulk terbatas pada **soal baru dalam transaksi yang sama**, dengan seluruh izin di atas. Audit private mencatat tindakan IMPORT_PUBLISH, aktor autentik, versi terbaru, receipt batch, bukti hak dan waktu. Catatan review biasa hanya COMMENT yang terang menyatakan publikasi bulk satu operator dan bukan persetujuan manusia terpisah. Tidak membuat baris REVIEW/APPROVE palsu, tidak mengganti aktor pembuat, tidak menonaktifkan trigger, tidak menambal RPC/guard global atau constraint audit lama. Ini adalah kapabilitas bulk khusus, bukan bukti bahwa tiap soal menjalani persetujuan independen. Publikasi tidak membuat klasifikasi A02 atau kelayakan kurikulum otomatis.

## Atomisitas, receipt dan konflik

Satu panggilan RPC adalah satu transaksi. Kegagalan validasi, constraint, trigger, publikasi atau audit membatalkan seluruh batch. Tidak ada exception yang ditelan, loop transaksi terpisah, upsert, overwrite atau penyimpanan parsial.

Receipt diserialisasi berdasarkan aktor + SHA-256 byte asli + mapping. Identitas semantik retry mencakup mode, hak/bukti/verifikasi, dataset, arsip dan hitungan. Retry tepat identik mengembalikan receipt sama tanpa audit ganda. Nama file arsip boleh berubah. Mode/hak berbeda pada original/mapping yang sama adalah konflik eksplisit, bukan sukses diam-diam atau upgrade draft menjadi published. Receipt V1 tidak diadopsi V2: kode existing menolak tanpa overwrite. Mapping/aktor/file berbeda dengan kode existing juga konflik. Permission dan metadata diperiksa lagi bahkan untuk retry receipt.

Adapter selalu membaca ulang byte asli di server. Receipt harus cocok kontrak V2, mode, hak, status, aktivasi, hash dan counts. Respons ambigu tidak di-retry otomatis; operator harus memeriksa receipt terlebih dahulu.

## Pengujian dan residual

[Tes V2](../../../tests/wyogap-publication.test.mjs) menguji kedua mode, hak tidak valid, akun tidak aktif, setiap izin termasuk publish melalui RPC langsung, konfirmasi, rollback validasi, kegagalan publikasi soal kedua setelah penulisan soal pertama, retry/conflict mode/hak/kode, dua versi, retensi arsip byte/JSON, ACL audit, guard arsip dan penolakan workflow biasa tanpa persetujuan. Sandbox memakai skema/constraint dari snapshot lokal dan definisi workflow/trigger yang ditangkap, bukan JWT live.

### Bukti verifikasi lokal terbaru

- [Manifest offline](../../../.local/reconstruction-o88ZYk/manifest.json): **358/358 tes lulus**, lint dan build produksi offline exit 0. Environment memakai whitelist tanpa dotenv dan jaringan diblokir; server pengguna port 3100 tidak digunakan.
- [Log suite](../../../.local/reconstruction-o88ZYk/test.log) mencakup publikasi **2280 soal dari keempat workbook nyata** di PGlite ephemeral: seluruh soal PUBLISHED, versi terbaru current, 2280 audit bulk, 1824 butir kategori, hak eksplisit operator, byte asli serta arsip/dataset identik dan retry tanpa duplikasi. Ini bukan impor Production.
- Migration diterapkan dua kali di sandbox lokal. Pengujian langsung RPC juga membuktikan penolakan setiap permission, konflik mode/hak, versi majemuk dan rollback seluruh tabel ketika publikasi soal kedua sengaja digagalkan.
- [Browser regresi](../../../.local/reconstruction-o88ZYk/browser-report.json): **133/133 lulus**, 3576 pengukuran kontras tanpa kegagalan (36 tidak terukur), tanpa request tak terduga atau page error. [Browser workbook](../../../.local/reconstruction-o88ZYk/wyogap-browser-report.json): **8/8 lulus**, empat workbook pada desktop 1440 dan mobile 390, pilihan kedua mode, hak kosong awal, konfirmasi eksplisit dan reset konfirmasi saat bukti berubah. Capability yang belum terpasang ditolak tertutup. Kegagalan locator textarea pada run awal sudah diperbaiki tanpa perubahan kode aplikasi.
- Runner offline selesai dan server child miliknya dihentikan; server pengguna port 3100 tetap berjalan. Pemeriksaan whitespace Git lulus (hanya peringatan normalisasi CRLF pada perubahan existing).

Residual yang harus ditelaah parent sebelum rilis:

1. Snapshot lokal bukan pembuktian definisi database terkini. Bandingkan skema, seluruh trigger/constraint, owner, ACL/RLS, akun/JWT dan permission aktual di lingkungan tujuan secara terpisah. Bukti PGlite tidak mensertifikasi Supabase Auth atau konkurensi PostgreSQL live.
2. Persetujuan kebijakan jalur bulk satu operator diperlukan. Tindakan bulk ini tidak menggantikan independent-human review; UI dan audit tidak mengklaimnya.
3. Verifikasi hak/metadata adalah pernyataan operator, bukan pembuktian legal otomatis. Batch hak campuran tidak didukung. Publikasi bukan jaminan lolos eligibility A02/taksonomi atau semua filter pool ujian.
4. Parser SheetJS tetap in-process dan menggunakan metadata ZIP untuk batas dekompresi. Worker CPU/memori dan rate limiting belum ditambahkan.
5. Browser offline menggunakan auth/permission sintetis dan capability backend yang belum terpasang; sukses penyimpanan/publikasi dibuktikan pada RPC PGlite lokal, bukan browser ke database live.
6. Uji kegagalan batch membuktikan rollback lokal, bukan stress test konkurensi transaksi live. Unique constraints/advisory lock tetap menjadi perlindungan kode/receipt.

Artefak root [category_label](../../../'category_label') diperiksa kosong dan untracked. File dipertahankan, bukan dihapus; [aturan ignore](../../../.gitignore) mengecualikan kedua variasi nama dari rilis Git. Parent tetap perlu memakai allowlist file karena workspace memiliki banyak perubahan pekerjaan sebelumnya.
