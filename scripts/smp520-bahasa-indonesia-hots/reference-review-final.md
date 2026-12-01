# Audit referensi aktual SMP520

Tanggal akses: **2026-12-01**; waktu UTC 2026-12-01T11:19:34.612Z–2026-12-01T11:19:35.472Z (18:19 WIB). Audit terisolasi; build utama terpisah.

## Metode dan provenance

Pedoman [AGENTS.md](../../AGENTS.md) dibaca. Sebanyak 44 berkas referensi/audit diparsing penuh; klaim akses dan keterbatasannya ditelaah, bukan audit ulang semua butir. Inventaris URL berasal dari nilai URL eksplisit dalam berkas lokal, bukan perayapan seluruh tautan artikel. GET jaringan baru mengikuti pengalihan, batas 45 detik, tanpa menonaktifkan TLS.

## Hasil akses aktual

| URL | HTTP | Hasil | Bukti badan respons | SHA-256 |
|---|---:|---|---|---|
| https://www.ruangguru.com/blog/wp-json/wp/v2/posts/2842 | 200 | Contoh teks dibaca | [reference-evidence-final/01-body.json](reference-evidence-final/01-body.json) | 36755b9b9105330c079c360849bb56c6cf6fda40fb505f359760f86860849693 |
| https://www.ruangguru.com/blog/contoh-soal-akm-numerasi-dan-literasi | 200 | Contoh teks dibaca | [reference-evidence-final/02-body.html](reference-evidence-final/02-body.html) | 6526166e32a1cae0bee1810a475e6c4aec5fe672e790f3c7d2b25d0791324049 |
| https://www.ruangguru.com/blog/contoh-soal-akm-literasi-smp | 404 | Gagal; tidak dipakai | [reference-evidence-final/03-body.html](reference-evidence-final/03-body.html) | f7607a57ad6428d9e48a9448254cfde2746cbce7e8560cf4d51afc468e7639ac |
| https://www.ruangguru.com/blog/contoh-soal-akm-smp | 404 | Gagal; tidak dipakai | [reference-evidence-final/04-body.html](reference-evidence-final/04-body.html) | f7607a57ad6428d9e48a9448254cfde2746cbce7e8560cf4d51afc468e7639ac |

Dua respons 200 berasal dari **satu artikel yang sama**. Kedua kegagalan 404 disimpan apa adanya, termasuk badan respons dan header; tidak ada klaim contoh soal dibaca dari halaman gagal. Metadata per permintaan, waktu, URL akhir, ukuran dan hash teks ada dalam [reference-access-final.json](reference-access-final.json).

## Contoh yang benar-benar dibaca

Bukti pertanyaan/pembahasan berasal dari teks respons baru yang tampil pada terminal. Gambar tidak dibaca.

### 1. Manakah pernyataan yang merupakan fakta…

> Manakah pernyataan yang merupakan fakta atau opini terkait ironi konsumsi ikan di Indonesia.

Empat pernyataan: konsumsi ikan dibanding negara tetangga, pendistribusian, pengolahan/pengawetan, dan potensi hampir 10 juta ton. Pembahasan menyebut nomor 1 dan 4 fakta, nomor 2 dan 3 opini karena tidak didukung data.

**Batas/kritik:** Tidak adanya data tidak otomatis menjadikan klaim yang dapat diuji sebagai opini; pisahkan jenis klaim dari kecukupan buktinya.

### 2. Seorang pengamat nutrisi…

> Setelah membaca ketiga teks, setujukah kamu dengan pernyataan pengamat nutrisi tersebut?

Pertanyaan menilai slogan Sehat cerdas dan pintar karena makan ikan; respons Setuju/Tidak Setuju disertai alasan. Pembahasan SETUJU membatasi klaim: manfaat ikan tidak menunjukkan ikan satu-satunya faktor kesehatan/kecerdasan.

**Batas/kritik:** Slogan karena tidak dengan sendirinya bermakna satu-satunya; hubungan eksklusif dalam pembahasan perlu ditelaah, bukan disalin sebagai aturan logika.

### 3. Si gadis kecil adalah…

> Jelaskan mengapa dia penting di dalam semua kejadian cerita itu?

Pembahasan mengaitkan tindakan gadis membentuk tanah liat menjadi barang berguna dengan harapan tanah liat. Ini bukti peran kausal/perubahan, bukan sekadar menyebut sifat tokoh.

**Batas/kritik:** Pertanyaan dan pembahasan teks dibaca; cerita stimulus yang bergambar tidak diklaim sudah dibaca utuh.

### 4. Si anak laki-laki telah…

> Bahaya apakah itu?

Anak laki-laki meninggalkan tanah liat dalam bahaya; pembahasan menjelaskan risiko mengering/mengeras sehingga harapan menjadi sesuatu tidak terwujud.

**Batas/kritik:** Yang diverifikasi hanya teks pertanyaan/pembahasan, bukan gambar stimulus.

### 5. Waktu dekomposisi popok…

> Berapa waktu dekomposisi yang mungkin dari popok sekali pakai?

Pilihan 100, 250, 375, 475, 575 tahun. Pembahasan menyebut plastik 400 dan kulit sintetis 500 tahun, sehingga memilih D, 475 tahun.

**Batas/kritik:** Ini contoh numerasi, bukan bukti validitas topik puisi maupun kalibrasi kelas IX. Diagram tidak diinspeksi visual.

Bukti lengkap: [teks API](reference-evidence-final/01-text.txt) dan [teks artikel HTML](reference-evidence-final/02-text.txt). Offset karakter per contoh dicantumkan dalam laporan terstruktur.

## Temuan riwayat

- references1 melaporkan akses awal langsung; references2 membedakan laporan parent dan penyusun ide dari fetch integrator.
- references3 dan references4 secara eksplisit tidak mengklaim fetch integrator; rekaman penyusun/parent bukan pengamatan jaringan baru.
- Laporan historis 503 no healthy upstream tetap riwayat; audit baru ini tidak mengalami 503.
- Dua endpoint berhasil adalah representasi API dan HTML dari artikel yang sama, bukan dua sumber independen.
- part4-audit bercakupan Urutan dan langkah, bukan audit langsung tiga topik group4; jangan memindahkan kelulusannya ke topik lain.

## Putusan untuk integrasi

**Layak terbatas sebagai rujukan format dan penalaran**, bukan otorisasi resmi seluruh bank. Contoh evaluasi slogan dan peran gadis kecil relevan untuk pembatasan klaim dan inferensi berbukti. Contoh numerasi tidak cukup untuk mengesahkan topik puisi. Ketiadaan bukti tidak otomatis sama dengan opini; kata karena juga tidak otomatis menunjukkan sebab tunggal.

Tidak membuktikan kisi-kisi resmi TKA SMP 2026, HOTS seluruh 520 butir, validitas psikometrik, atau bebas plagiarisme global. Akses baru tidak membuktikan ulang waktu akses sebelum penulisan historis.

## Integritas dan kegagalan operasional

105 berkas terlindungi memiliki SHA-256 sebelum/sesudah identik, termasuk sumber soal/audit dan workbook yang tercantum. Tidak mengubah workbook, sumber soal, aplikasi, basis data, atau server; tidak menjalankan integrator/build maupun menghentikan server pengembangan. Hanya skrip audit baru, laporan, dan artefak bukti ditulis.

Satu perintah inventaris gagal karena quoting shell Windows; dicatat sebagai kegagalan operasional, bukan kegagalan internet. Pemeriksaan sintaks skrip dan eksekusi akses kemudian berhasil. Tidak ada kegagalan jaringan atau 503 pada akses baru ini.

Rekaman mentah [access-run.json](reference-evidence-final/access-run.json) dan metadata request tetap tidak diubah setelah telaah; penanda baca final berada di [reference-access-final.json](reference-access-final.json).
