# Perbaikan timeout pembukaan Bank Soal

## Diagnosis dari sumber lokal

Enam sumber beban ditinjau: join seluruh revisi, count exact, full catalog scan, permission/RLS, indeks order/filter, dan request tumpang tindih. Query lama daftar di workspace menggabungkan `question_versions!inner` sekaligus meminta count exact; memperkecil select tidak menghapus biaya join/count/RLS. Efek katalog lama memindai seluruh questions per 500 baris saat pembukaan, paralel dengan daftar. Dua bentuk query tersebut merupakan sumber beban terkuat yang terbukti dari kode, bukan hasil EXPLAIN database live.

Sumber permission lokal: migration-stage-10-question-archive.sql mendefinisikan admin_has_permission melalui private.has_admin_permission; migration-stage-7-operator-questions.sql memperlihatkan permission workflow dan policy opsi/kategori. Snapshot lokal parsial tidak membuktikan seluruh policy maupun indeks questions/question_versions yang sedang terpasang di produksi. Tidak ada perubahan RLS/grant atau bypass dengan service role.

## Perilaku baru

- Query pagination hanya tabel questions, filter tetap sama, order created_at + id stabil, mengambil pageSize + 1 tanpa count/join. Satu baris ekstra menentukan tombol Berikutnya.
- Query kedua hanya ID halaman; embedding kiri question_versions diurutkan version_number DESC dan limit 1 per parent. Revisi draft terbaru tetap dipilih, bukan is_current/published saja. Soal tanpa versi terlihat tidak hilang diam-diam.
- Pencarian tetap lokal pada halaman aktif sesuai kontrak UI lama, termasuk teks revisi terbaru dan metadata.
- Total halaman presisi tetap tersedia lewat tombol Hitung ulang total halaman: count head-only tabel questions dengan filter yang sama, tanpa join revisi. Kegagalannya ditampilkan terpisah dan tidak menggagalkan daftar. Total diinvalidasi setelah reload/filter agar angka lama tidak dianggap mutakhir.
- Tindak lanjut dropdown: pemindaian katalog questions dihapus, termasuk pemicu focus. Pemicu lama menunggu seluruh batch sebelum memasang opsi sehingga dropdown terlihat belum bisa digunakan. Kini hanya master education_levels dan subjects dibaca setelah akses terverifikasi, terpisah dari pagination dan tanpa menunggu interaksi. Setiap batch master langsung dipasang; dropdown tidak dinonaktifkan selama pembacaan. Tidak ada daftar mapel/kode buatan dan master tidak dibatasi is_active karena Bank Soal juga memuat data lama.
- Super admin menggunakan RPC admin_master_list existing (maksimal 500 per batch; count di RPC hanya master, bukan questions). RPC ini khusus super admin; operator menggunakan SELECT kolom master dengan sesi/RLS existing, bukan RPC siswa atau bypass izin. Error tetap terlihat dengan retry. Snapshot repo tidak membuktikan grant/policy SELECT master di produksi untuk operator; ini perlu verifikasi terpisah, tanpa perubahan permission pada perbaikan ini.
- Mapel master memakai name sebagai nilai subject_name pada filter server, bukan menggantinya dengan subject_code. Kode legacy yang ditemukan pada halaman ditampilkan dengan label nama master dan kode, tetapi nilai query tetap persis kode legacy. Kelas mengikuti jenjang (SD 1–6, SMP 7–9, SMA/SMK 10–12), ditambah kelas acuan master dan nilai legacy yang ditemukan. Jenjang dibandingkan tanpa membedakan kapital hanya untuk menyusun opsi dependen; nilai filter server tidak dinormalisasi.
- Nilai filter tersimpan selalu dipertahankan, termasuk kombinasi lintas jenjang, bukan otomatis direset saat opsi dependen berubah. Metadata filter dari halaman yang sudah dibaca diakumulasi dalam memori sesi sehingga pilihan legacy yang ditemukan tidak hilang saat pagination. Ini bukan katalog legacy lengkap: nilai di luar master yang belum pernah muncul pada halaman atau pilihan tersimpan tidak bisa ditemukan seluruhnya tanpa sumber backend distinct yang murah. Tidak ada klaim cakupan legacy global penuh dari frontend saja.
- Pergantian autentikasi mereset referensi dan metadata filter teramati. Cleanup dan request berikutnya membatalkan request lama termasuk refresh manual setelah workflow. Tidak ada cache isi soal global atau penyimpanan katalog ke browser storage.
- Detail/editor tetap memakai select lengkap satu ID beserta stimulus, opsi, kategori, clue, explanation dan estimasi. Kamus dropdown tema/topik editor tidak diubah.
- Warning diagnostik kegagalan daftar/detail hanya mencatat tahap, kode error, halaman dan ukuran halaman; tidak mencatat token, isi soal, atau kredensial.

## Indeks opsional

migration-question-bank-list-indexes.sql hanya proposal lokal, TIDAK dijalankan. Tinjau indeks ekuivalen dan rencana eksekusi staging sebelum mempertimbangkan penerapan. Indeks created_at/id membantu order pagination; question_id/version_number membantu lookup revisi terbaru (constraint unik yang sudah ada mungkin cukup sehingga indeks baru tidak perlu). CONCURRENTLY tidak boleh dijalankan dalam transaksi. Tidak mengubah timeout, permission atau data. Halaman offset yang sangat dalam dan count eksplisit masih dapat mahal; hasil aktual bergantung indeks, data dan RLS.

## Validasi dan batas

Regresi mencakup mock perilaku query dan request HTTP yang dihasilkan SDK Supabase dengan fetch lokal palsu: tanpa count/inner join pada opening/pagination, hanya ID halaman untuk revisi, per-parent limit/order, filter numerik, sentinel/halaman akhir, error dan pembatalan. Regresi opsi filter memastikan master pertama siap meski master kedua tertunda, tidak ada query questions dari pemuatan opsi, pagination master lengkap, pilihan tersimpan/legacy tetap persis, kelas/mapel dependen benar, error tetap terlihat, serta tidak ada pemicu focus atau disabled pada dropdown. Regresi workspace/detail/editor/metadata/arsip juga dipertahankan.

Suite lokal, lint terarah dan build dijalankan. Tidak menguji browser end-to-end atau database live; tidak ada EXPLAIN/benchmark produksi dan tidak ada klaim timeout live sudah terukur hilang. Tidak push, deploy, menjalankan migrasi, membaca rahasia env atau mengganti kredensial. Berkas untracked awal, stash dan worktree deployment tidak disentuh.
