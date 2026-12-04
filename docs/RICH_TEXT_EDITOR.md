# Komponen editor teks bersama

Komponen [RichTextEditor](../src/components/rich-text-editor.js) dapat dipakai dari komponen klien untuk kolom HTML selain materi topik. Inti editor tidak meminta sesi admin atau mengakses endpoint admin.

## Antarmuka

| Properti | Keterangan |
| --- | --- |
| value | Nilai HTML terkontrol; bawaan kosong. |
| onChange | Callback yang menerima HTML tersanitasi. Simpan hasilnya kembali ke state kolom. |
| id | ID opsional; jika tidak diberikan, editor membuat ID unik, termasuk ID bantuan dan dialog. |
| label | Nama aksesibel kolom; bawaan “Editor teks”. |
| disabled | Mengunci perubahan saat formulir sedang disimpan. |
| onBusy | Callback status unggahan. Gunakan untuk mengunci simpan/tutup selama unggahan. |
| uploadImage | Callback opsional yang menerima file dan objek berisi signal pembatalan, lalu menghasilkan Promise URL gambar permanen. Tanpa callback ini, kontrol unggah disembunyikan. |
| className | Kelas tambahan pembungkus editor. |
| compact | Boolean opsional, bawaan false. Memperkecil tinggi minimum konten dari 12rem menjadi 5rem, tinggi maksimum dari 20rem menjadi 12rem, serta padding konten, bantuan, dan toolbar. Semua kontrol tetap tersedia; fullscreen selalu memakai ukuran normal. |

Editor mempertahankan format teks, daftar, paste HTML/Word, rumus LaTeX, fullscreen, sanitasi, dan pembatalan unggahan saat nilai diganti atau komponen dilepas. Gambar unggahan harus PNG/JPEG/WebP valid maksimal 2 MB; URL hasil unggahan tetap divalidasi. Callback unggahan harus menghormati signal pembatalan dan melakukan otorisasi pada backend miliknya sendiri.

[Adaptor admin](../src/components/admin/master-rich-text-editor.js) menghubungkan komponen ini dengan sesi Supabase dan endpoint gambar materi topik yang sudah ada. Halaman master topik tetap memakai adaptor tersebut melalui workspace sehingga tidak ada perubahan format data atau migrasi database.

Gunakan [LearningMaterial](../src/components/learning-material.js) untuk menampilkan kembali HTML dengan sanitasi dan rendering rumus yang kompatibel. Jangan tampilkan HTML mentah tanpa sanitasi. Validasi dan otorisasi backend tetap wajib pada setiap field baru.

## Modal bank dan verifikasi

Adaptor master meneruskan properti compact tanpa perubahan transport unggahan. Bank soal memakai mode ringkas untuk opsi/pernyataan kategori; pemanggil yang tidak mengaktifkannya tetap memakai tampilan lama. Pergantian mode tidak me-remount konten atau mengubah HTML.

[Modal bank](../src/components/admin/question-bank-modal.js) menyerahkan fokus dan Escape kepada portal fullscreen/dialog rumus. Escape menutup rumus terlebih dahulu, lalu fullscreen, baru modal bank; keluar fullscreen tetap mengunci scroll selama modal bank terbuka. Saat modal dan editor fullscreen dilepas bersamaan, pemulihan fokus dan style body diulang setelah cleanup anak agar tidak tertimpa snapshot fullscreen. Replay efek Strict Mode tidak boleh melepas kunci scroll modal aktif.

[Tes mounted editor](../tests/admin-rich-text-editor.test.mjs) mencakup mode default/ringkas, forwarding adaptor, portal modal bank aktual di Strict Mode, prioritas Escape, pemulihan fokus/scroll dan cleanup, selain regresi sanitasi, formula, clipboard Word, serta unggahan/pembatalannya. Tes ini memakai React + jsdom, bukan E2E browser; layout visual, clipboard OS, dan layanan unggahan produksi tidak dibuktikan olehnya.

Tes SQL lokal dapat memakai instalasi PGlite sementara yang sudah ada (misalnya direktori temporary question-bank-server-check atau bossfight-db-tests), tanpa mengubah manifest/lockfile. Set ADMIN_BANK_PGLITE_MODULE untuk [tes server bank](../tests/admin-question-bank-server.test.mjs) dan ADMIN_MASTER_PGLITE_MODULE untuk [tes database editor/master](../tests/admin-rich-text-database.test.mjs) ke entry modul PGlite absolut. Kedua tes tersebut membaca variabel khusus itu, bukan PGLITE_MODULE_PATH generik. Jangan menganggap tes yang dilewati sebagai verifikasi database.
