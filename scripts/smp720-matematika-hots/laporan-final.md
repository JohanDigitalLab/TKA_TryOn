# Finalisasi bank SMP Matematika HOTS 720

## Hasil teknis
- 720 soal literal / 2880 opsi; 18 topik persis CSV × 40; kode AI-20261130-SMP-1241–AI-20261130-SMP-1960.
- Kesulitan: {"Mudah":180,"Sedang":360,"Sulit":180}; bentuk: {"PG":432,"PGK":144,"Kategori":144}; level: {"C2":63,"C3":117,"C4":329,"C5":211}; HOTS desain 540.
- Per topik 10 mudah / 20 sedang / 10 sulit; rasio bentuk 60/20/20 pada setiap tingkat.
- Keenam audit dijalankan ulang oleh build, semua lulus. Cakupan tidak seragam; lihat audit dan log masing-masing batch.
- Enam sheet: SOAL, PETUNJUK, REFERENSI, RINGKASAN, AUDIT_HOTS, VALIDASI; AUDIT_HOTS memiliki 2880 baris opsi beserta alasan dan level setiap soal.
- Roundtrip 68409 sel seluruh sheet cocok nilai, tipe, posisi dan matriks.
- HTTP 200: 1306799 byte identik; SHA256 8d69e0814887bac5f61f1660a392b9b917724557670a6c56183503329b9eaa4e; server tidak direstart.

## Semantik
- 258840 pasangan dipindai; 216000 lintasbatch. Seleksi: Jaccard masking angka ≥0,5 ditambah 35 lintasbatch teratas; 63 kandidat awal ditelaah.
- Revisi substantif 1525 (prapeta affine menjadi domain diskret) dan 1783 (sisi lawan jaring menjadi kapasitas/kedalaman/luapan); kunci, topik, tipe, tingkat tetap. Sumber literal parsial, gabungan dan predikat audit diselaraskan.
- Bukti sebelum/sesudah dan keputusan setiap pasangan ada di [semantic-final.json](semantic-final.json). Kemiripan keluarga prosedur dasar tetap diakui. Tidak mengklaim seluruh pasangan ditelaah manusia atau bebas semua parafrasa.

## Bentrok kode
- Tidak ada bentrok pada metadata lokal terdaftar. Generator lama menyatakan rentang SMP 0001–1240, selaras jumlah SMP 1240 pada metadata validasi. Kode SD berbeda namespace.
- Tidak membuka konten workbook lama, tidak membaca atau menjalankan math.mjs. Tidak mengklaim pemeriksaan seluruh workbook/kode eksternal. DB tidak dikoneksi; bentrok DB belum dapat disimpulkan. [Bukti scope](code-collision-final.json).

## Referensi dan kompatibilitas
- 22 catatan bukti referensi dari arsip Node fetch batch 2026-12-01. Status aktual: {"200":19,"404":3}; kegagalan tidak disembunyikan. Build tidak mengklaim fetch ulang.
- Tipe dan nilai bank sesuai domain aplikasi, tetapi enam sheet ini bukan format TQBS lengkap atau v8.1; impor memerlukan adapter dan pemetaan metadata. Tidak mengubah app atau DB.

## Batas audit
- Audit penyusun berbantuan AI, bukan pengesahan guru/editor independen atau audit empiris.
- Difficulty dan C4/C5 merupakan label desain; belum diuji ke peserta atau dikalibrasi psikometris.
- Batch01/02/04 mengandung rekalkulasi terpilih; alasan 2880 opsi tidak berarti 2880 pembuktian independen.
- Referensi adalah arsip bukti Node fetch batch bertanggal 2026-12-01, bukan fetch baru saat build. Status gagal tetap dicantumkan.
- Bentrok kode hanya metadata lokal terdaftar; DB dan kode sumber luar belum diverifikasi.
- Workbook enam sheet adalah bank pertukaran dengan tipe/nilai kompatibel domain aplikasi, bukan paket impor TQBS lengkap atau format v8.1. Impor langsung membutuhkan adapter/pemetaan subject_code/mapel_id dan RESPON_KUNCI; aplikasi tidak diubah.

## Artefak
- [Build](build-final.mjs), [validasi lengkap](validasi-final.json), [audit semantik](semantic-final.json), [bukti revisi](semantic-revisions.json).
