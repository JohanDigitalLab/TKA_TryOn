# FINAL SMP520 Bahasa Indonesia

- Artefak: [workbook](../../public/downloads/bank-soal-smp-bahasa-indonesia-hots-520-20261130.xlsx).
- Ukuran 1824732 byte; SHA256 157f6a393b6e4a4e475a8627e72f1155eb1f4f99d6aefefe93b572794f94bfe5.
- HTTP 200; unduhan byte-identik, bukti [respons](http-response-final.json) dan [unduhan](http-download-final.xlsx). Server tidak direstart.
- 520 soal / 2080 opsi, kode AI-20261130-SMP-1961 sampai 2480; 13 topik/tema persis CSV.
- Kuota tiap topik: mudah 10, sedang 20, sulit 10; tipe per tingkat 6/2/2, 12/4/4, 6/2/2. Total PG_TUNGGAL 312, PGK_MA 104, PGK_KATEGORI 104.
- Level: {"C2":105,"C3":25,"C4":163,"C5":227}; HOTS 390, non-HOTS 130.
- Revisi substantif terukur sebelum override: group1=41 (klaim 41, cocok=true); group2=15 (klaim 14, cocok=false); group3=68 (klaim 68, cocok=true); group4=35 (klaim 35, cocok=true).
- Metode diff substantif: stimulus, pertanyaan, options, kunci, categories, pembahasan; perubahan label level/ulasan saja tidak dihitung. Rincian per butir tersimpan pada validasi.
- Lima pengganti utuh diterapkan tanpa mengubah sumber: SMP-11, SMP-127, SMP-130, SMP-324, SMP-501. Tidak menjumlahkannya secara naif dengan revisi sebelumnya karena dapat bertumpang tindih.
- Roundtrip keenam sheet: 32124 sel rentang, seluruh nilai/tipe/koordinat/matriks cocok; batas importer lulus.
- Delapan workbook snapshot dibuka hanya-baca, seluruh sel dipindai kode; bentrok rentang target nol. Hash dan ukuran sebelum/sesudah cocok snapshot. Tidak memeriksa collision DB.
- Pemeriksaan sintaks dan lint build lulus; log disimpan. Lint ini khusus build final, bukan klaim lint seluruh aplikasi.
- Bukti akses referensi dibaca dan hash badan/teks diverifikasi, termasuk HTTP 404; tidak mengklaim fetch referensi ulang pada build.

## Batas
- Audit dan telaah berbantuan AI, bukan pengesahan guru.
- Kesulitan, estimasi waktu dan level kognitif editorial; belum diuji empiris/psikometrik.
- PUBLISHED diminta pengguna sebagai metadata workbook; belum diimpor ke DB.
- 130 butir non-HOTS dipertahankan dan diberi level jujur; bukan 520 butir seluruhnya HOTS.
- Keunikan literal bukan jaminan bebas parafrasa; audit semantik terbatas pada kandidat tersimpan, tidak mengklaim seluruh mekanisme inferensi unik.
- Referensi hanya format/penalaran; akses gagal tetap dicatat. Bukan validasi resmi kisi-kisi TKA.
- Enam sheet merupakan artefak bank, bukan template impor TQBS/v8.1 lengkap; memerlukan adapter. App, DB, dan server tidak diubah.

## Bukti
- [Validasi](validation-final.json), [verifikasi](verification-final.json), [audit semantik dan status integrasi](semantic-audit-decisions.json), [audit referensi](reference-review-final.md).

## Penjelasan selisih revisi

Selisih grup 2: butir lokal 65/global 225 mengoreksi pembahasan dari klaim tindakan menyapu berulang yang tidak didukung stimulus menjadi tafsir terbatas menyapu lantai yang sudah bersih. Audit sumber menandainya metadata; build menghitung koreksi bukti pembahasan sebagai substantif. Karena itu 14 perubahan butir lain + 1 koreksi pembahasan = 15.
