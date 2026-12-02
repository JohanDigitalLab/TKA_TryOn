# Guard akses halaman belajar

Guard reusable membungkus halaman student tryout, exercise, dan challenge sebelum komponen kontennya dipasang. Selama verifikasi/loading/error, konten tidak dipasang: efek inisialisasi, start RPC, timer, dan interaksi kuis di dalamnya tidak berjalan. Perubahan sesi auth membatalkan hasil verifikasi lama dan memverifikasi ulang.

Profil ADMIN atau is_subscribed=true melewati kuota tanpa membutuhkan setting. Profil lain harus mempunyai is_subscribed=false, tryout_counter integer nonnegatif valid, serta nilai setting SYSTEM/TRIAL_TRYOUT_COUNTER integer nonnegatif valid. Counter >= batas diblokir, termasuk batas nol. Setting hilang/error/invalid tidak memakai default permisif. Tombol Home menggunakan helper dashboard getHomeHref aktual.

Pesan batas trial sengaja memakai sapaan formal persis sesuai permintaan produk; tes copy memiliki pengecualian sempit hanya untuk deklarasi pesan tersebut.

## Batas keamanan dan deployment

Ini guard UX client, bukan authorization backend atau debit kuota atomik. RPC start_tka_tryout/start_student_exercise dan RPC save/submit/resume existing tidak diubah; pemeriksaan auth, kepemilikan attempt, tipe, status, serta deadline tetap berlaku. Migrasi tahap 9 existing menyatakan akses belajar unrestricted; learning_access_context legacy bukan sumber aturan counter ini. Komponen learning-access lama sudah dihapus dan tidak dihidupkan kembali.

Tidak ada migration atau query live DB yang diterapkan untuk fitur ini. Deployment frontend memerlukan kolom profiles account_type/is_subscribed/tryout_counter dan RPC get_setting(p_name,p_group) tersedia dengan izin authenticated serta setting SYSTEM/TRIAL_TRYOUT_COUNTER valid. Jika prasyarat tidak tersedia, akses non-bypass tertutup. Keberadaan/nilai setting dan urutan migrasi produksi belum diverifikasi live. Tidak ada perubahan penambahan counter: sumber debit counter tetap tanggung jawab backend existing dan perlu diverifikasi saat rollout. Jika batas harus tidak dapat dilewati melalui panggilan RPC langsung, dibutuhkan kebijakan server tersendiri yang ditinjau dan diterapkan terkoordinasi; implementasi ini tidak mengklaim sudah menyediakannya.

Regresi otomatis mencakup admin/subscriber, counter bawah/tepat/atas, nol, data invalid, kegagalan auth/profil/setting, helper Home dan struktur pemasangan guard. Tes mount/loading bersifat assertion struktur sumber, bukan browser E2E. Verifikasi browser multi-role, perubahan profil/setting saat halaman tetap terbuka, dan deployment produksi belum dilakukan. Tidak ada subscription realtime profil/setting: nilai tersebut dibaca saat guard dipasang atau sesi auth berubah.

Tidak melakukan commit, push, restart, atau mengubah BossFight maupun edits history/VirtualPet/MapAdventure yang sudah ada.
