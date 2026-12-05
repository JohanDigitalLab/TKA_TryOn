# Kompetensi: belum ada nilai versus nilai nol

## Kontrak

- Siswa tanpa jawaban tersubmit pada topik: jumlah jawaban/benar 0, skor NULL, level NA. Jawaban nyata yang seluruhnya salah: skor 0, level KURANG.
- Sekolah tanpa skor valid: jumlah skor valid 0, rata-rata NULL, level NA. Skor siswa 0 adalah nilai valid: masuk jumlah dan rata-rata, bukan dikeluarkan. Campuran 0 dan 100 menghasilkan rata-rata 50/KURANG; NULL dan 100 menghasilkan 100/KUAT.
- Classifier tidak berubah: >=80 KUAT, >=60 CUKUP, >=0 KURANG, NULL NA. Generator dan recalc meneruskan NULL, bukan menggantinya dengan 0.
- Makna jumlah siswa yang sudah ada tidak diubah: generator menghitung siswa dengan jawaban, recalc menghitung siswa pada ringkasan kompetensi. Perbaikan ini hanya menyelaraskan validitas skor dan klasifikasi.

## Deployment manual

Tidak ada SQL live yang dijalankan saat implementasi. Backup dan uji dahulu pada staging disposable dengan schema deployment aktual.

1. Untuk instalasi baru, gunakan urutan migrasi tabel, recalc, lalu inisialisasi siswa: [create](migration-create-competency-tables.sql), [recalc](migration-recalc-competency.sql), [initialize](migration-initialize-student-competency.sql).
2. Untuk deployment existing yang sudah memasang ketiganya, jalankan [upgrade](migration-fix-competency-no-scores.sql) secara manual sebagai postgres. Bila recalc/initialize belum terpasang, pasang versi terkini lebih dahulu. Upgrade transaksional dan dapat diulang; hanya mengganti empat definisi fungsi serta ACL, tidak mengubah classifier, wrapper publik siswa, trigger, atau data tersimpan. Jangan menimpa kembali dengan salinan migrasi lama.
3. Nilai/label lama tidak otomatis diperbaiki. Setelah upgrade, regenerasi dari jawaban sumber menggunakan [batch siswa](batch-generate-student-competency.sql), lalu [batch sekolah](batch-generate-school-competency.sql), setelah meninjau cakupannya. Batch siswa memakai konvensi sufiks kode mapel sesuai jenjang; batch sekolah memerlukan sekolah aktif dan admin sekolah terverifikasi. Batch sekolah masih mencocokkan subject_name attempt dengan kode subject: verifikasi pemetaan kode/nama dahulu. Keduanya tetap memakai generator yang sama, tanpa classifier salinan. Baris di luar cakupan batch perlu regenerasi terarah melalui RPC berotorisasi.
4. Jangan memakai ulang recalc siswa sebagai backfill: jalur incremental menambah kontribusi attempt dan tidak idempoten. Regenerasi generator menghitung ulang dari sumber.

## Validasi

Tes lokal [regresi](../../tests/competency-no-scores.test.mjs) memeriksa kontrak source SQL semua definisi, kesamaan upgrade dengan definisi kanonis, NULL pada cabang siswa, penerimaan skor sekolah nol, ACL, classifier, dan delegasi batch. Ini bukan eksekusi PostgreSQL.

Pada staging, jalankan generator dan recalc untuk: topik tanpa jawaban; jawaban ada tetapi belum tersubmit; semua jawaban salah; semua benar; sekolah tanpa siswa; sekolah dengan semua skor NULL; sekolah dengan skor [0]; [NULL, 0]; [0, 100]; [NULL, 100]. Verifikasi berturut-turut rata-rata sekolah NULL, NULL, 0, 0, 50, 100 untuk enam kasus sekolah terakhir dan level NA, NA, KURANG, KURANG, KURANG, KUAT. Pastikan nilai 0 dihitung dalam jumlah skor valid, NULL tidak; uji pula RPC lintas user/sekolah tetap ditolak. Jalankan setiap skenario incremental siswa dengan attempt baru, bukan memanggil ulang attempt sama.
