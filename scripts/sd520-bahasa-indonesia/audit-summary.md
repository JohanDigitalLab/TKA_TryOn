# Finalisasi workbook 520 Bahasa Indonesia

## Hasil
- 520 soal / 2080 opsi; 13 topik × 40; tiap topik 10 MUDAH, 20 SEDANG, 10 SULIT.
- Bentuk 312 PG_TUNGGAL / 104 PGK_MA / 104 PGK_KATEGORI; rasio 60/20/20 pada setiap topik dan tingkat.
- Kode AI-20261130-SD-1601 sampai AI-20261130-SD-2120.
- Seluruh kunci kategori per A–D; distribusi jumlah label pertama: {"1":35,"2":28,"3":41}.
- 520 stimulus dan gabungan teks unik setelah normalisasi.

## Audit lintas kelompok
- Pemindaian 134940 pasangan: stimulus token digitmask ambang 0,30 menghasilkan satu kandidat internal; kedua tugas diagram berbeda. Ditambah telaah 12 pasangan lintas kelompok terdekat.
- Empat penggantian substantif: 2001, 2007, 2013, 2017. Bukan sekadar perubahan nama/angka. Kunci, bentuk, topik dan tingkat tetap.
- Bukti lengkap sebelum–sesudah: [semantic-decisions.json](semantic-decisions.json); setiap kandidat memiliki alasan keputusan. Irisan tema yang dipertahankan diakui.
- Snapshot 520 item final dan 2080 alasan opsi terikat hash. Seluruh verdict audit cocok kunci final; teks opsi yang tersedia pada audit lama juga dicocokkan. Ini bukan pembuktian semantik otomatis alasan bebas kesalahan.

## Verifikasi
- Roundtrip 15028 sel: nilai, tipe, baris, kolom dan nama seluruh sheet cocok.
- HTTP 200, 1226709 byte identik, SHA256 0be132526bcb7c9f13ba38dc378d034218ad08c2f3aa46bfeb4d94248a286724; server tidak direstart.
- 6 workbook lama diperiksa kode saja; nol bentrok. Hash sebelum–sesudah seluruhnya identik.
- [Validasi lengkap](validation-final.json), [baseline](baseline-workbooks.json), [hash sesudah](workbooks-after.json), [audit final](audit-content-final.json).

## Referensi dan batasan
- Artikel resmi Badan Bahasa: penguat konteks kejujuran, disiplin dan gotong royong. Bukti HTTP200 dan teks fetch sudah tersedia dari group1; tidak ada klaim fetch ulang. Beranda bukan sumber substansi. Pusmendik gagal; bukan bukti contoh resmi TKA.
- Audit AI bukan pengesahan guru; kesulitan editorial belum dikalibrasi dengan siswa. Tidak menjamin 520 strategi unik atau seluruh parafrasa terdeteksi. Tidak diimpor ke DB. Aplikasi dan workbook lama tidak diubah.
- [Workbook unduhan](../../public/downloads/bank-soal-sd-bahasa-indonesia-520-20261130.xlsx).

## Revisi
- 1761/2001: REVISED. Perawatan sudut baca dan rak memiliki gagasan serta rincian tindakan hampir sama; ganti 2001.
- 1783/2007: REVISED. Botol pribadi, isi ulang, dan penurunan gelas sekali pakai mengulang gagasan; ganti 2007.
- 1898/2003: RETAIN. Kesamaan percobaan tunas, tetapi satu menguji rantai sebab dan satu cakupan judul; dipertahankan sebagai irisan kompetensi.
- 1880/2017: REVISED. Verifikasi kabar penutupan sementara mengulang alur; ganti 2017.
- 1855/1900: RETAIN. Alasan keluarga sama, tetapi 1855 memadukan pemulihan kesepakatan; 1900 membedakan ketidakhadiran dari kegagalan pesan.
- 1620/2085: RETAIN. Benda kerajinan sama, tetapi 1620 menanyakan langkah tengah; 2085 menerapkan syarat pemakaian pada keadaan baru.
- 1783/2032: RETAIN. 2032 mengevaluasi ukuran keberhasilan lomba, bukan sekadar simpulan pengurangan gelas; dipertahankan.
- 1613/2044: RETAIN. 2044 membandingkan dua perubahan berbeda, sedangkan 1613 mengambil satu jadwal; dipertahankan.
- 1613/1963: RETAIN. 1963 menguji sifat penilaian subjektif, bukan jadwal; dipertahankan.
- 1682/2109: RETAIN. 2109 menerapkan batas generalisasi jajak pendapat; 1682 membaca deret simbol terbanyak; dipertahankan.
- 1756/2113: RETAIN. 1756 mewajibkan pengujian ulang seluruh versi dan dua gerbang; 2113 membatasi pemeriksaan pada bagian berubah serta kehadiran. Irisan revisi diakui; aturan dan inferensi berbeda.
- 1768/2013: REVISED. Tas bergilir di pasar mengulang konteks dan gagasan; ganti 2013.

## Pemeriksaan akhir terpisah
- 520 baris × 20 kolom, snapshot audit dan 2080 opsi cocok sumber final.
- ESLint dan node --check untuk kedua script final: PASS, exit 0.
- HTTP200 byte-identik dan enam hash workbook lama dikonfirmasi ulang.
- Normalisasi entitas HTML hanya pada cuplikan referensi sebelum penulisan agar roundtrip stabil; arsip asli tidak diubah.
- [Bukti verifikasi](verification-final.json), [hasil lint](lint-results.json).
