# Perbaikan timeout pembukaan Bank Soal

## Diagnosis dari sumber lokal

Enam sumber beban ditinjau: join seluruh revisi, count exact, full catalog scan, permission/RLS, indeks order/filter, dan request tumpang tindih. Query lama daftar di workspace menggabungkan `question_versions!inner` sekaligus meminta count exact; memperkecil select tidak menghapus biaya join/count/RLS. Efek katalog lama memindai seluruh questions per 500 baris saat pembukaan, paralel dengan daftar. Dua bentuk query tersebut merupakan sumber beban terkuat yang terbukti dari kode, bukan hasil EXPLAIN database live.

Sumber permission lokal: migration-stage-10-question-archive.sql mendefinisikan admin_has_permission melalui private.has_admin_permission; migration-stage-7-operator-questions.sql memperlihatkan permission workflow dan policy opsi/kategori. Snapshot lokal parsial tidak membuktikan seluruh policy maupun indeks questions/question_versions yang sedang terpasang di produksi. Tidak ada perubahan RLS/grant atau bypass dengan service role.

## Perilaku baru

- Query pagination hanya tabel questions, filter tetap sama, order created_at + id stabil, mengambil pageSize + 1 tanpa count/join. Satu baris ekstra menentukan tombol Berikutnya.
- Query kedua hanya ID halaman; embedding kiri question_versions diurutkan version_number DESC dan limit 1 per parent. Revisi draft terbaru tetap dipilih, bukan is_current/published saja. Soal tanpa versi terlihat tidak hilang diam-diam.
- Pencarian tetap lokal pada halaman aktif sesuai kontrak UI lama, termasuk teks revisi terbaru dan metadata.
- Total halaman presisi tetap tersedia lewat tombol Hitung ulang total halaman: count head-only tabel questions dengan filter yang sama, tanpa join revisi. Kegagalannya ditampilkan terpisah dan tidak menggagalkan daftar. Total diinvalidasi setelah reload/filter agar angka lama tidak dianggap mutakhir.
- Katalog lengkap baru dipindai saat dropdown jenjang/kelas/mapel difokuskan, bukan saat opening/pagination. Query tetap hanya kolom katalog dan menghormati RLS. Hasil dideduplikasi menjadi kombinasi pilihan, dimuat sekali per sesi, dapat dibatalkan, dan memiliki retry terlihat. Scan ini masih dapat mahal pada katalog sangat besar, tetapi tidak lagi ada pada jalur kritis pembukaan.
- Nilai filter tersimpan dipertahankan meski katalog belum dimuat. Pergantian autentikasi mereset katalog. Cleanup dan request berikutnya membatalkan request lama termasuk refresh manual setelah workflow.
- Detail/editor tetap memakai select lengkap satu ID beserta stimulus, opsi, kategori, clue, explanation dan estimasi. Kamus dropdown tema/topik editor tidak diubah.
- Warning diagnostik kegagalan daftar/detail hanya mencatat tahap, kode error, halaman dan ukuran halaman; tidak mencatat token, isi soal, atau kredensial.

## Indeks opsional

migration-question-bank-list-indexes.sql hanya proposal lokal, TIDAK dijalankan. Tinjau indeks ekuivalen dan rencana eksekusi staging sebelum mempertimbangkan penerapan. Indeks created_at/id membantu order pagination; question_id/version_number membantu lookup revisi terbaru (constraint unik yang sudah ada mungkin cukup sehingga indeks baru tidak perlu). CONCURRENTLY tidak boleh dijalankan dalam transaksi. Tidak mengubah timeout, permission atau data. Halaman offset yang sangat dalam dan count eksplisit masih dapat mahal; hasil aktual bergantung indeks, data dan RLS.

## Validasi dan batas

Regresi mencakup mock perilaku query dan request HTTP yang dihasilkan SDK Supabase dengan fetch lokal palsu: tanpa count/inner join pada opening/pagination, hanya ID halaman untuk revisi, per-parent limit/order, filter numerik, sentinel/halaman akhir, error dan pembatalan. Regresi workspace/detail/editor/metadata/arsip juga dipertahankan.

Suite lokal, lint terarah dan build dijalankan. Tidak menguji browser end-to-end atau database live; tidak ada EXPLAIN/benchmark produksi dan tidak ada klaim timeout live sudah terukur hilang. Tidak push, deploy, menjalankan migrasi, membaca rahasia env atau mengganti kredensial. Berkas untracked awal, stash dan worktree deployment tidak disentuh.
