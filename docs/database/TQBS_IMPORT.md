# Impor langsung Excel standar TQBS

## Alur pengguna

1. Buka halaman Admin → Import Soal.
2. Unggah Excel XLSX atau XLS maksimal 10 MB.
3. Sistem mengenali sheet PETUNJUK, MATA_PELAJARAN, STIMULUS, SOAL, dan RESPON_KUNCI. Identitas akademik dibaca dari workbook, tanpa input metadata ulang atau AI.
4. Periksa jumlah soal, pratinjau, dan rincian validasi. Kesalahan memblokir seluruh batch; warning seperti pembahasan kosong tidak memblokir.
5. Klik **Impor … soal ke Bank Soal** dan konfirmasi.
6. Hasil menampilkan jumlah soal dan kode batch; tautan Bank Soal membuka hasil untuk telaah berikutnya.

## Penyimpanan dan keamanan

- Endpoint unggah memeriksa sesi dan izin impor sebelum membaca file. Menggunakan identitas pengguna, bukan service role.
- Parser dan validator yang sama digunakan di browser dan server; server membaca ulang Excel asli dan tidak mempercayai hitungan validasi dari browser.
- Memakai RPC impor TQBS yang sudah ada, dengan empat kumpulan baris beserta nomor baris, isu validasi, dan nama file. Tidak membutuhkan migrasi baru.
- Database harus sudah memiliki mesin impor TQBS dan migrasi stage 7 agar operator dengan izin impor dapat menyimpan.
- ID soal atau stimulus yang sudah ada menyebabkan seluruh transaksi ditolak; tidak menimpa data lama dan tidak ada mode upsert pada jalur TQBS standar.
- Soal disimpan DRAFT, versi PENDING_REVIEW/nonaktif, stimulus DRAFT. Impor bukan penerbitan otomatis dan tidak otomatis memenuhi klasifikasi/master materi-topik untuk kelayakan ujian.
- Setelah sukses tombol batch dinonaktifkan. Bila koneksi putus tanpa konfirmasi, periksa Bank Soal sebelum mengulang; penjagaan duplikat database tetap berlaku.

## Ketentuan data

Nama kolom memakai header standar TQBS huruf kecil. Sheet stimulus tetap wajib meskipun tidak ada stimulus. Hak penggunaan soal dan stimulus wajib eksplisit: ORISINAL, BERLISENSI, IZIN_TERTULIS, atau DOMAIN_PUBLIK. Kelas harus angka sesuai jenjang. Alias MI, MTs, MA dan gabungan SD/MI, SMP/MTs, SMA/MA dinormalisasi ke jenjang database. Soal mendukung PG_TUNGGAL, PGK_MA, dan PGK_KATEGORI.

Workbook khusus v8.1 tetap menggunakan jalur impornya sendiri; CSV/PDF/Word/gambar tetap melalui konversi dokumen.
