# Importer ramah kekurangan metadata — implementasi lokal

## Batas pekerjaan

Tidak ada commit, push, deploy, migrasi live, atau impor Production. Server lama port 3100 tidak disentuh. Tiga laporan cleanup yang sudah untracked tetap dipertahankan. Tidak perlu perubahan schema maupun kontrak SQL.

## Perubahan perilaku

- Panduan metadata berada sebelum mode publikasi dan rincian arsip. Memilih mapel secara eksplisit mengisi jenjang dan kelas dari katalog; daftar mapel difilter oleh jenjang. Mengubah jenjang atau mengosongkan mapel mereset dependensi dan konfirmasi. Kelas dikunci saat mengikuti mapel katalog.
- Metadata wajib kosong tetap menjadi blocking issue bagi adapter server, tetapi di UI diklasifikasikan sebagai kebutuhan pelengkapan. Workbook 720 soal menghasilkan satu kelompok kebutuhan pelengkapan kode mapel, bukan 720 paragraf error utama.
- Pure helper mengelompokkan berdasarkan kode/kolom/harapan/pesan, dengan jumlah lokasi unik, rentang sampel, solusi, dan daftar lengkap nilai sumber/pilihan yang hanya dirender ketika detail dibuka. Detail sheet dan serialisasi raw archive juga lazy.
- Nilai akademik sumber terisi tidak ditimpa. File campuran dapat memakai sumber per soal tanpa mapping global. Pilihan global yang bertentangan diblokir; kolom utama dan alias yang saling bertentangan juga diblokir.
- Normalisasi exact: sd/mi, mi, smp/mts, mts, sma/ma, ma (case-insensitive); kelas angka dan awalan Kelas, termasuk VI/IX/XII. Nilai tidak pasti seperti “9 mungkin” tidak ditebak. Tidak ada inferensi akademik atau hak penggunaan dari nama file.
- Metadata opsional tidak dibuat-buat. Default estimasi lama 2 menit dipertahankan dan diungkap jika digunakan. Media eksternal tidak diunduh atau diverifikasi otomatis.
- Jawaban/kategori rusak tetap memblokir. JSON kategori rusak menghasilkan issue terstruktur, bukan crash pratinjau. Diagnostik kode/jenis/kesulitan menunjuk lokasi asli.
- Server tetap membaca ulang byte asli dan memakai normalizer yang sama; respons validasi menyertakan ringkasan tambahan tanpa menghapus daftar issue. Semua guard hak, permission, konfirmasi, transaksi, receipt, DRAFT dan PUBLISH_ALL dipertahankan.

## Verifikasi

Tes terarah: `node --require ./scripts/reconstruction-network.cjs --test tests/wyogap-completion.test.mjs tests/wyogap-draft.test.mjs tests/wyogap-publication.test.mjs tests/wyogap-full.test.mjs tests/wyogap-archive.test.mjs` — 25/25 lulus. Log: `.local/wyogap-completion-targeted.log`.

Cakupan: empat XLSX lokal; total 2280 soal; kebutuhan pelengkapan terkelompok; memilih mapel sekali; sumber alias; konflik sumber vs pilihan dan antar-alias; workbook campuran; sumber invalid tidak ditimpa; metadata opsional kosong; default estimasi; jawaban/kategori rusak; server menolak sebelum RPC; roundtrip byte/JSON; rollback/idempotensi/ACL/RLS dan kedua mode dalam sandbox PostgreSQL lokal.

Suite penuh putaran kedua: 364 tes, 361 lulus, 3 gagal pada tes backup warna yang membandingkan HEAD dengan asumsi warna legacy. Kegagalan tersebut pada school/student/subscription page copy, di luar perubahan importer; tes tidak diubah untuk menyamarkan kegagalan. Lint dan build snapshot kedua lulus; browser umum lulus. Snapshot `.local/reconstruction-gqPPv1`.

Verifikasi final snapshot `.local/reconstruction-x5AWIc`: suite penuh 364 tes, 361 lulus dan tiga kegagalan backup warna yang sama; lint PASS; build PASS; browser umum PASS; browser importer PASS 8 kasus (empat workbook pada 1440×1000 dan 390×844). Tidak ada page error maupun request eksternal tak terduga. Pemeriksaan mencakup satu pilihan mapel, reset konfirmasi, filter jenjang, kelas katalog terkunci, detail raw lazy, tanpa overflow panel, dan guard publikasi. Overflow mobile yang ditemukan pada putaran awal diperbaiki dengan batas lebar eksplisit fieldset/select. Tes lazy detail menunggu event toggle sebelum memeriksa DOM.

Bukti final: `.local/reconstruction-x5AWIc/manifest.json`, `wyogap-browser-report.json`, `wyogap-browser.log`, `wyogap-1440.png`, dan `wyogap-390.png`. Server snapshot dihentikan oleh harness. Hash file sumber snapshot diverifikasi sebelum penyelesaian. Status keseluruhan harness tetap nonzero karena tiga tes backup warna tersebut, bukan karena lint/build/browser/importer.

Harness `node scripts/verify-wyogap-offline.cjs` menyalin sumber tanpa dotenv, menggunakan kredensial dummy/fixture auth, menolak jaringan eksternal dan menjalankan server port terisolasi. Sandbox dan fixture bukan bukti verifikasi Auth/RLS/database/deployment Production. Test publikasi sandbox bukan impor Production. Tidak menguji media eksternal maupun inferensi nama file (fitur itu sengaja tidak ditambahkan).
