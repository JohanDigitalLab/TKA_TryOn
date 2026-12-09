# Design decision: timer Misi Sampingan

## Cakupan node aktual (audit 9 Desember 2026)

Inventaris berasal dari [STAGES](../src/lib/student/mapadventure-client.js:6), constraint sesi pada [migrasi dasar](database/migration-mapadventure.sql:107), serta guard timer/proyeksi pada [migrasi jawaban lokal](database/migration-mapadventure-local-answers.sql:144), bukan dugaan nama node.

| ID node | Nama | Timer per pertanyaan | Jalur |
| --- | --- | --- | --- |
| material | Kemah Ilmu | Tidak | Pembacaan materi, bukan sesi soal |
| practice | Latihan | Tidak | Sesi soal lokal; deadline/timeout lama diabaikan |
| sidequest | Misi Sampingan | Ya | Seluruh pulau/topik, seluruh slot dan ketiga tipe soal memakai clock/persistence bersama |
| mysterychest | Peti Misteri | Tidak | Klaim peti, bukan sesi soal |
| gatekeeper | Pos Penjaga | Tidak | Sesi soal lokal; deadline/timeout lama diabaikan |

Sesi soal SQL hanya mengizinkan practice, sidequest, gatekeeper. Tidak ada timed node lain atau total-timer mode MapAdventure pada inventaris ini. BossFight game terpisah tidak termasuk audit dan tidak diubah. Tidak perlu menambahkan timer ke Latihan/Pos Penjaga untuk memenuhi cakupan.

Regresi pada [tes lokal/mounted](../tests/mapadventure-local-answers.test.mjs) mengunci inventaris lima node dan satu timed stage, menguji Misi Sampingan secara parameterized untuk PG_TUNGGAL, PGK_MA, PGK_KATEGORI: timeout terminal, soal belum dibuka tidak berjalan, pause navigasi/close, resume, tanpa request interim, serta payload final tanpa elapsed/remaining/deadline. Guard mounted node tanpa timer diuji terpisah untuk Latihan dan Pos Penjaga. [Tes database](../tests/mapadventure-database.test.mjs) menjalankan migrasi aktual dan memeriksa proyeksi tanpa deadline aktif, resume tanpa perubahan ledger, incomplete batch tanpa partial writes, finalisasi semua timeout sebagai salah tetapi lengkap, hasil exam persisten, dan replay idempoten. Pause browser diuji mounted; database hanya menguji batas persistensinya, bukan mengklaim mengukur waktu tampil.

Audit lanjutan tidak menemukan cabang timer tambahan yang perlu diperluas: implementasi bersama yang sudah diperbaiki tetap digunakan tanpa pengecualian node timed. Perubahan lanjutan ini memperkuat tes dan dokumentasi, bukan memperluas enum atau mengubah mode waktu.

## Keputusan

Timer menggunakan **anggaran waktu per soal yang sedang ditampilkan**, bukan deadline absolut sejak kunjungan pertama. Navigasi sebelum maupun setelah timeout tidak menjalankan timer soal nonaktif. Soal berikut yang belum dibuka tidak dimulai oleh timeout soal sebelumnya. Menutup popup menghentikan anggaran; membuka kembali melanjutkan sisa waktu. Tab browser yang tetap memuat popup tidak dianggap menutup popup.

Waktu terpakai disimpan per attempt di penyimpanan sesi browser, dengan checkpoint satu detik dan checkpoint saat navigasi/unmount. Refresh mendadak dapat kehilangan kurang lebih satu detik terakhir. Draft timer lama yang hanya memiliki waktu mulai absolut tidak ditafsirkan sebagai waktu aktif: anggaran soal terbuka dimulai ulang; record terkunci/timeout server tetap final.

Timeout adalah status terminal yang memenuhi kelengkapan sesi, bukan jawaban benar. Draft parsial soal timeout tidak menghalangi pengiriman batch. Server menyimpan record timeout, menilainya salah, dan tetap menerapkan syarat kelulusan normal. Dengan demikian sesi dapat diselesaikan tanpa berarti misi otomatis lulus.

## Batas otoritas dan keamanan

Ini melanjutkan kontrak jawaban/tool lokal: server tidak melihat navigasi per soal, sehingga tidak mungkin mengukur waktu tampil secara independen tanpa protokol baru per kunjungan. Timer tampilan bukan mekanisme anti-cheat. Klaim timeout hanya dapat merugikan nilai; server tetap memeriksa kepemilikan attempt, pool soal, bentuk jawaban, efek tool deterministik, stok, finalisasi idempoten, dan reward. Fencing identitas serta rekonsiliasi mutasi tak pasti tidak diubah.

Bootstrap server tidak lagi memulai atau menghabiskan deadline soal pada mode proyeksi jawaban lokal. Deadline lama dibersihkan tanpa menghapus record timeout, efek tool, atau hasil selesai. Timer legacy sebelum upgrade tidak memiliki semantik pause ini.

## Deployment manual

Terapkan ulang [migrasi jawaban lokal](database/migration-mapadventure-local-answers.sql) setelah migrasi MapAdventure dasar dan stage timing, bersama frontend perubahan ini. Migrasi dapat dijalankan ulang. Jangan menjalankan ulang migrasi dasar/timing setelahnya tanpa menerapkan kembali migrasi jawaban lokal karena definisi fungsi dapat tertimpa.

Tidak ada SQL yang dideploy otomatis oleh implementasi ini. Pengujian database menggunakan PostgreSQL WASM disposable lokal, bukan kredensial aplikasi.

## Audit persistensi lanjutan

Status sementara per soal dan waktu aktif hanya berada di state browser serta penyimpanan sesi per attempt yang sudah ada; tidak ada penyimpanan persisten browser baru. Pemilihan tampilan tetap mengikuti scope owner dan mata pelajaran, akses attempt tetap dipagari identitas server. Navigasi, pause, close, dan timeout tidak mengirim request. Payload final hanya memuat jawaban, ID timeout dan pemakaian alat, bukan elapsed/remaining/deadline/status draft.

Proyeksi Freeze Time SQL kini read-only: tidak menulis total_seconds atau frozen ke ledger. Batch final yang belum lengkap tidak menyimpan records/tools/cursor; validasi kelengkapan mendahului persistensi. Konfigurasi waktu statis tetap berasal dari pool beku server. Pembersihan deadline legacy saat resume tetap kompatibel; bukan checkpoint timer aktif.

Timeout pada records/review/hasil exam setelah finalisasi adalah fakta penilaian final (salah), bukan status sementara pengerjaan. Hasil final, progres misi, stok alat, bintang, saldo dan reward tetap disimpan secara transaksional dan idempoten. SQL ini tidak menghapus histori hasil/progres. Aksi legacy per-jawaban tetap tersedia untuk kompatibilitas; frontend produksi menolak server tanpa proyeksi soal lokal.

Deployment: terapkan ulang migrasi jawaban lokal secara manual setelah migrasi dasar dan stage timing, bersama frontend. Tidak ada deployment SQL otomatis. Tes snapshot menggunakan PostgreSQL WASM disposable tanpa kredensial database aplikasi.
