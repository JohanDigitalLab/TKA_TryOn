# Bank soal ADMIN

Halaman baru: /admin/bank/questions. Workspace lama tetap tersedia dan tidak ditimpa.

## Instalasi

1. Backup database dan uji di staging terlebih dahulu.
2. Pastikan migrasi [operator questions](migration-stage-7-operator-questions.sql), [archive](migration-stage-10-question-archive.sql), dan [gamification foundation](migration-gamification-foundation.sql) sudah terpasang. Skema wajib memiliki theme/topic pada questions serta clue/estimate_minutes pada question_versions.
3. Jalankan [migrasi bank admin](migration-admin-question-bank.sql) melalui SQL Editor Supabase sebagai pemilik skema. Migrasi bersifat transaksional, menambahkan satu fungsi RPC dan tabel audit, tidak menghapus soal/versi. Migrasi dapat dijalankan ulang.
4. Deploy aplikasi seperti biasa. Tidak ada variabel rahasia tambahan atau service-role client baru.
5. Akun harus ADMIN, aktif, terverifikasi, tidak diblokir, memiliki bank_soal.view dan salah satu bank_soal.review/edit untuk membaca kunci. Simpan memerlukan edit; arsip memerlukan archive; persetujuan/publikasi mengikuti izin RPC workflow lama. Pembatasan ini diperiksa lagi di database, bukan hanya layout/frontend.

## Revisi filter jenis/status

- Margin horizontal konten bank nol dan batas lebar dilepas melalui override lokal; padding tetap selaras header. Layout bersama dan styling master tidak diubah. Pencarian Bebas menempati satu baris penuh pada semua breakpoint.
- Dropdown Jenis Soal dan Status terpisah dari cascade metadata review. Status valid: DRAFT (Draf), PENDING_REVIEW (Menunggu Review), REVISION_NEEDED (Perlu Revisi), APPROVED (Disetujui), PUBLISHED (Diterbitkan). Filter membaca status induk soal, bukan status versi terbaru: soal terbit dengan revisi draf tetap cocok dengan Diterbitkan. ARCHIVED dan SUPERSEDED ditolak sebagai filter; arsip selalu dikecualikan.
- API menormalisasi whitespace, alias PG_KOMPLEKS menjadi PGK_MA serta SUSAH menjadi SULIT. SQL menerapkan kombinasi filter dengan AND sebelum batas kandidat 501/himpunan 500. Filter kosong berarti semua non-arsip. Navigasi tetap memakai kriteria pencarian aktif.
- **Wajib terapkan ulang [migrasi bank soal](migration-admin-question-bank.sql)** pada deployment existing sebelum memakai filter baru. Signature RPC tetap; rerun tidak menghapus histori/audit. Migrasi belum diterapkan ke database live oleh perubahan ini. Uji staging tetap diperlukan.
- Regresi tambahan: [normalisasi dan kontrak UI filter](../../tests/admin-question-bank-filters.test.mjs), serta [handler API dan SQL aktual](../../tests/admin-question-bank-server.test.mjs). SQL diuji dengan PGlite dan workflow lama tiruan, bukan database live atau E2E browser.

## Perilaku

- Tabel kosong sampai Cari ditekan; perubahan filter belum memengaruhi hasil aktif. Pencarian bebas mencakup kode, pertanyaan, kode/nama mapel, tema/topik. Filter persis mengikuti nilai database, termasuk kapitalisasi. Jenjang menggunakan kode seperti sd/smp/sma. Maksimal 25 hasil per halaman, urutan kode lalu ID stabil.
- Review dibuka dalam modal dengan penguncian scroll, pengelolaan fokus dan konfirmasi sebelum ditutup; Sebelum/Sesudah mengikuti hasil pencarian aktif dan dapat melewati batas halaman. Header mengikuti pola halaman master admin; sidebar admin hanya dirender sekali pada halaman, bukan pada layout otorisasi.
- Filter dan review memakai satu dropdown berlabel “Mata pelajaran” yang menampilkan nama mapel aktif sesuai jenjang, dengan kode sebagai nilai pilihan. Tidak ada field nama readonly tambahan. Perubahan pilihan memperbarui kode/nama pada state; penyimpanan tetap mengambil kode/nama dari referensi database. Lookup metadata dilakukan melalui API/RPC ADMIN saat membuka review, bukan pencarian soal otomatis. Mengubah jenjang/kelas mengosongkan pilihan mapel agar dipilih ulang. Kode lama yang tidak lagi valid harus diganti sebelum simpan.
- API membuang nama mapel kiriman pengguna. RPC mencari tepat satu referensi aktif sesuai kode/jenjang, mengunci referensi selama transaksi, mengisi nama dari database, lalu menyimpan kode/nama bersama metadata dan audit dalam transaksi yang sama. Referensi tidak ada/ambigu atau tidak sesuai jenjang ditolak. Izin metadata sama ketatnya dengan pembacaan bank.
- Jenjang/kelas, tema/topik, kesulitan dan status revisi dapat diedit. Baris kelas dan topik pada tabel lebih kecil daripada baris utamanya.
- Label jenis menggunakan Bahasa Indonesia: Pilihan Ganda Tunggal, Pilihan Ganda Kompleks, dan Pilihan Ganda Kategori. Kunci tunggal maupun kompleks menggunakan checkbox; memilih kunci tunggal menonaktifkan kunci lain. Validasi aplikasi dan RPC tetap mewajibkan tepat satu kunci tunggal, minimal satu kunci kompleks; jawaban 2–4. Kategori 2–4 label unik tanpa garis miring, pernyataan 1–4 dan kunci harus anggota kategori. Clue maksimal 100 kata; estimasi lebih dari nol sampai 1440 menit.
- Pencarian baru, pagination, Review lain, dan Sebelum/Sesudah meminta satu konfirmasi sebelum meninggalkan formulir. Pembatalan tidak mengubah halaman/formulir. Kegagalan memuat halaman mempertahankan formulir. Pembukaan internal setelah konfirmasi tidak meminta konfirmasi lagi.
- Stimulus, pertanyaan, opsi/pernyataan kategori dan pembahasan menggunakan [adaptor admin editor bersama](../../src/components/admin/master-rich-text-editor.js). Editor bersama mendukung mode ringkas untuk opsi/pernyataan serta koordinasi dialog fullscreen dengan modal bank; lihat [dokumentasi editor](../RICH_TEXT_EDITOR.md). Pertanyaan tampil sebelum jenis soal, pembahasan setelah jawaban. Sanitasi dilakukan pada endpoint; tampilan menggunakan renderer bersama yang juga melakukan sanitasi. Upload mengikuti otorisasi superadmin endpoint gambar yang sudah ada; operator non-superadmin masih dapat mengedit teks tetapi unggah gambar dapat ditolak.
- Simpan mengunci baris, memeriksa versi/status yang dibaca pengguna, lalu memanggil RPC revisi lama. Konflik menghasilkan pesan untuk mencari ulang, bukan menimpa perubahan pengguna lain. Metadata sebelum/sesudah disimpan di tabel audit owner-only. Versi dan audit lama tidak dihapus.
- APPROVED/PUBLISHED menjalankan review lalu approve, dan publish bila diminta, dalam transaksi yang sama. Kegagalan izin/validasi membatalkan seluruh transaksi. Versi terbit lama tetap current ketika penggantinya belum diterbitkan. Status pilihan adalah status revisi, bukan jaminan mengubah status soal terbit menjadi draft.
- Jenis soal historis/terbit tidak dapat diubah karena jenis disimpan pada induk questions, bukan setiap versi. Membiarkan perubahan itu akan mengubah interpretasi jawaban historis. Buat soal berbeda untuk mengganti jenis soal yang sudah terbit/dipakai. Jenis dapat diganti pada soal yang belum memiliki versi terbit/superseded atau referensi ujian/tugas.
- Metadata pada induk questions tetap mengikuti desain skema lama; snapshot audit menyimpan nilai sebelumnya, tetapi konsumen histori lama yang membaca metadata induk masih dapat melihat metadata terbaru. Ini bukan snapshot metadata per versi pada semua konsumen lama.
- Arsip memakai RPC lama, termasuk pengecekan dependensi dan alasan 5–2000 karakter. Soal yang ditolak RPC karena digunakan tetap tidak diarsipkan. ARCHIVED tidak masuk pencarian.

## Validasi

Pengujian tersedia di [admin-question-bank.test.mjs](../../tests/admin-question-bank.test.mjs): normalisasi jenis/kunci, batas jawaban, kategori, clue/estimasi, sanitasi, kontrak sumber otorisasi/versioning dan lookup mapel. Regresi navigasi mengeksekusi handler aktual dalam sandbox dengan state/API/konfirmasi tiruan untuk kedua arah boundary, batal, pagination dan kegagalan muat. Ini bukan pengujian integrasi PostgreSQL atau halaman bank dalam browser.

Catatan validasi terdahulu (sebelum revisi server ini) mencatat lint seluruh proyek dan 22 tes bank/editor lulus. Hasil tersebut bukan hasil pengujian ulang revisi server saat ini. Lihat bagian validasi server di bawah. Migrasi **tidak dijalankan pada database live**. Definisi RPC revisi lama di database deployment tetap perlu diverifikasi di staging.

## Kontrak server dan deployment revisi

- Referensi schema master: jenjang dan kelas acuan berasal dari master jenjang; tidak mengasumsikan tabel kelas atau rentang kelas baru. Mapel aktif menyimpan kode dan nama; tema berasal dari master tema dengan kolom relasi subject (kode mapel); topik berasal dari master topik dengan pasangan kode mapel–tema. Metadata mengembalikan daftar education_levels, grades, subjects (termasuk subject_name), subject_themes dan topics.
- Metadata tanpa limit mengembalikan seluruh referensi tanpa pemotongan, termasuk bila offset dikirim. Dengan limit, setiap daftar dipaginasi secara independen, maksimum 500 per daftar. Objek pagination memuat total, offset dan limit per daftar; total tetap tersedia pada halaman kosong. Klien harus mengambil halaman lanjutan setiap daftar sampai total terpenuhi.
- Pencarian melakukan filter dan pencarian teks di database, mengurutkan kode lalu ID, mengambil maksimum 501 kandidat ringan untuk mendeteksi pemotongan, dan membatasi himpunan navigasi menjadi 500 sebelum hydration jawaban. Halaman tetap 25 (maksimum 20 halaman untuk cap 500). Total adalah ukuran himpunan terbatas tersebut, bukan jumlah seluruh soal yang cocok. Penanda capped benar bila ada lebih dari 500 kecocokan; cap bernilai 500. Offset kosong tidak menghilangkan total. Persempit filter bila capped benar.
- Simpan memvalidasi dan mengunci referensi: kelas harus sama dengan kelas acuan jenjang, mapel harus aktif dan sesuai jenjang, tema harus milik mapel, topik harus milik mapel dan tema. Nama mapel kiriman diabaikan; kode/nama tersimpan diambil dari referensi database. Tidak ada referensi bebas dari payload yang dapat melewati validasi cascade.
- Kesulitan kanonik MUDAH, SEDANG, SULIT. SUSAH historis dinormalisasi menjadi SULIT ketika disimpan dan tetap cocok pada filter SULIT; tidak ada pembaruan massal histori.
- Helper menyanitasi pertanyaan, stimulus, pembahasan, teks opsi, teks pernyataan kategori serta pembahasan per opsi/pernyataan. Batas empat jawaban/pernyataan tetap berlaku. SQL langsung tetap memerlukan klien tepercaya untuk sanitasi rich text; endpoint API adalah jalur normalisasi aplikasi.
- Penguncian induk, pemeriksaan versi/status, workflow revisi/review/approve/publish, audit append-only dan delegasi arsip lama dipertahankan. Variabel induk dan ID versi diberi nama eksplisit untuk menghindari ambiguitas SQL.
- Terapkan ulang [migrasi bank soal](migration-admin-question-bank.sql) melalui SQL Editor setelah prasyarat tersedia. Migrasi menggunakan pembuatan tabel bila belum ada dan penggantian fungsi dengan signature tetap; rerun tidak menghapus audit/versi. Jangan menganggap perubahan sumber ini sudah terpasang di live.

### Validasi server aktual

Pada 4 Desember 2026, [tes server baru](../../tests/admin-question-bank-server.test.mjs) lulus 3/3 tanpa gagal atau skip, dengan mesin PostgreSQL in-memory PGlite melalui variabel lingkungan ADMIN_BANK_PGLITE_MODULE yang menunjuk modul mesin lokal. Tes menjalankan handler API aktual dengan auth/RPC tiruan, sanitasi helper, serta SQL aktual dua kali dengan fixture master dan 520 soal. Cakupan meliputi metadata/halaman kosong, cap/pagination pencarian, filter kesulitan legacy, penolakan cascade, simpan, konflik stale version, histori, publikasi, arsip dan penolakan non-ADMIN.

Fungsi workflow revisi/review/arsip lama pada fixture ditiru; tes ini tidak membuktikan izin dan dependensi seluruh fungsi lama di deployment. Hasil server di atas bukan verifikasi visual browser atau database live. Redesign UI, mode ringkas editor dan tes regresinya sudah tersedia; tes UI mencakup cascade nama/kode mapel, satu sidebar, pola header dan kontrak modal. Tes mounted editor memakai React + jsdom, bukan E2E browser. Koreksi final tidak menjalankan migrasi live atau restart server.

Sebelum produksi wajib uji pada staging: non-ADMIN dengan role operator ditolak baik API maupun RPC langsung; admin nonaktif ditolak; akun tanpa izin edit/arsip ditolak; pencarian seluruh halaman; penyimpanan semua jenis; dua tab dengan versi berbeda; rollback ketika publish tidak diizinkan; histori versi lama tetap tersedia; arsip dengan dan tanpa dependensi; upload oleh role yang diizinkan. Migrasi belum otomatis dijalankan oleh aplikasi.

### Pembaruan paging 25 soal per halaman

Frontend, normalisasi API dan RPC pencarian memakai 25 soal per halaman; cap total tetap 500. Nomor halaman dan navigasi Sebelum/Sesudah lintas halaman menggunakan ukuran yang sama. Arsip mempertahankan konfirmasi dan alasan 5–2000 karakter; batal konfirmasi atau batal alasan tidak mengirim API. Warna tombol mengikuti Hapus master (border rose, latar putih, teks rose dan hover rose).

Validasi 5 Desember 2026: 29 tes relevan lulus, 0 gagal, 0 skip, termasuk SQL aktual dua kali pada PGlite in-memory (520 soal), boundary 25/26, halaman terakhir, halaman kosong dan cap 500. Lint penuh lulus tanpa error atau warning. Ini bukan verifikasi browser/live.

Rerun migration-admin-question-bank.sql diperlukan bila RPC sebelumnya sudah terpasang dengan halaman 50; perubahan normalisasi API saja tidak mengubah fungsi database. Tidak ada migrasi live, restart aplikasi atau PHP yang dijalankan.
