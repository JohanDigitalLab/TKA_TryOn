# Guard UX kuota gamifikasi

Guard pada halaman [Map Adventure](../src/app/student/mapadventure/page.js), [Boss Fight aktual](../src/app/student/fightboss/page.js), dan [Virtual Pet](../src/app/student/virtualpet/page.js) memakai [guard bersama](../src/components/student/tryout-access-guard.jsx) dengan konfigurasi GAMIFICATION dari [evaluator akses](../src/lib/student/tryout-access.mjs). API tryout tetap kompatibel dengan default TRYOUT.

## Perilaku

- Tipe akun berasal dari kolom account_type profil aktual. ADMIN atau is_subscribed=true melewati pemeriksaan counter/setting.
- Non-admin dengan is_subscribed=false diblokir bila gamification_counter >= batas TRIAL_GAMIFICATION_COUNTER (grup SYSTEM), dibaca melalui RPC get_setting existing. Tidak ada default batas permisif.
- Batas/counter harus integer nonnegatif yang aman (angka atau string angka). Profil hilang, setting hilang/invalid, maupun kegagalan query menutup akses; halaman error persisten menyediakan muat ulang dan tautan Home, bukan popup error.
- Blocker fullscreen semitransparan menggunakan pesan trial existing. Home ditentukan helper getHomeHref, bukan rute hardcoded.
- Verifikasi awal memakai user terverifikasi portal. Selama portal pending, hanya loader portal yang tampil. Sesudah itu pemeriksaan akses memakai komponen Memuat halaman... existing tanpa modal. Header, game, hooks/bootstrap dan request sesi game tidak di-mount sebelum allowed. Perubahan auth mengulang pemeriksaan akses.

## Deployment dan batas keamanan

Ini **guard UX klien**, bukan penguatan otorisasi backend. RPC, RLS, autentikasi dan otorisasi backend existing tetap dipertahankan; perubahan ini tidak membuktikan endpoint terlindungi dari akses langsung atau race kuota. Debit counter dan SQL tidak diubah; tidak ada migrasi atau SQL live yang dijalankan.

Sebelum deployment, pastikan akun biasa dapat membaca profilnya (termasuk gamification_counter) dan RPC get_setting mengembalikan batas valid untuk TRIAL_GAMIFICATION_COUNTER/SYSTEM di lingkungan target. Bila prasyarat tersebut gagal, UI sengaja fail closed. Pemeriksaan ini merupakan snapshot akses saat verifikasi, bukan reservasi kuota atomik atau subscription realtime terhadap perubahan database.

Validasi otomatis: [tes gamifikasi](../tests/gamification-access.test.mjs) memeriksa mapping, query, batas, bypass, fail closed serta render halaman aktual dengan sentinel mount game/header. [Tes tryout existing](../tests/tryout-access.test.mjs) menjaga regresi API/UX. Tes render terkontrol bukan pengganti uji browser dengan akun dan database deployment.
