# MapAdventure: refocus dan batas identitas

## Akar masalah dan audit

Panduan AGENTS serta dokumentasi Next terpasang tentang router dan autentikasi telah dibaca sebelum implementasi.

- Rute student/mapadventure dibungkus PortalGuard pada layout dan TryoutAccessGuard pada halaman. TryoutAccessGuard sebelumnya mengubah akses menjadi loading untuk semua event selain INITIAL_SESSION. SIGNED_IN dapat dipancarkan Supabase saat refocus untuk identitas yang sama; TOKEN_REFRESHED juga bukan pergantian pengguna. Loading menggantikan children sehingga MapAdventure/hook/modal dilepas lalu bootstrap dijalankan lagi.
- Dependency effect guard sebelumnya memakai seluruh objek portal user, bukan ID. Objek baru dengan ID sama tidak boleh menjadi batas lifecycle.
- Tidak ditemukan router.refresh atau listener focus/visibility pada rantai MapAdventure. Listener dashboard student berada di halaman dashboard, bukan layout MapAdventure. Hook peta sendiri hanya menjadwalkan bootstrap awal dan berlangganan perubahan auth; tidak memerlukan refresh-on-focus.
- Referensi server actions berada di tingkat modul; run/invalidate hook stabil. Client helper tetap membaca sesi terbaru, POST Bearer ke bridge sebelum setiap perintah, memeriksa identitas sebelum/sesudah action, dan mempertahankan reconciliation eksplisit untuk hasil mutasi yang tidak pasti.

## Perubahan

- Guard bergantung pada status portal, ID pengguna dan fitur, bukan objek sesi/user. INITIAL_SESSION, SIGNED_IN dan TOKEN_REFRESHED pengguna yang sama tidak mengubah akses/loading atau bootstrap. USER_UPDATED masih dapat memeriksa akses di background dan gagal tertutup jika verifikasi gagal.
- Hasil verifikasi memiliki pemilik. Fragment keyed identity menjamin state akun lama tidak digunakan akun baru bahkan jika React menggabungkan loading dan allowed dalam satu render. Generation guard juga membatalkan pekerjaan verifikasi tertunda.
- PortalGuard mempertahankan children untuk rotasi token pengguna sama, tetapi melepas seluruh subtree dan mengarahkan ulang pada logout/pergantian identitas. Respons getUser lama tidak boleh mengizinkan identitas lain setelah event auth.
- Hook menghapus state sensitif dan navigasi aktif pada batas identitas, menolak hasil/session lookup dari generasi lama, serta mencabut cookie bridge melalui DELETE same-origin dengan keepalive. DELETE memerlukan Origin tepat dan metadata same-origin jika tersedia; hanya menghapus cookie MapAdventure HttpOnly. Tidak menonaktifkan auto-refresh token atau membuat cache data global/lintas akun.
- Deferred bootstrap awal yang sudah ada tetap dibatalkan saat cleanup StrictMode; pengujian mounted/browser memastikan hanya satu bootstrap. Refresh gameplay eksplisit, bootstrap yang diminta pengguna, subject/settings, penyelesaian materi dan reconciliation tetap tersedia.
- Teks footer Kemah Ilmu yang diminta dihapus; scroll eligibility, pembukaan URL, readToken, verifikasi server dan anti-hadiah ulang tidak diubah.
- Padding atas viewport aktual `.map-material-scroll` menjadi literal 12px untuk normal/fullscreen. Shared typography/editor/global CSS tidak diubah.

## Pengujian lokal

- Lint proyek bersih.
- Suite terarah: 143 lulus, 0 gagal, 0 skipped; mencakup hook React mounted aktual + StrictMode, PortalGuard aktual, helper klien, action server dan RPC PGlite lokal, guard akses, reader dan editor.
- Harness browser yang sudah ada diperluas menjadi 15 skenario, seluruhnya lulus pada Chrome 158 melalui CDP. Komponen aktual guard/hook/map/reader/IslandMap digunakan dengan Supabase/actions/bridge tiruan dan context portal terkontrol; PortalGuard aktual diuji terpisah di mounted React/jsdom.
- Browser memastikan objek sesi/user baru dengan ID sama, SIGNED_IN, TOKEN_REFRESHED, INITIAL_SESSION, blur/focus/visibility, dan rerender context tidak menambah bootstrap/action/bridge, tidak mengganti node DOM peta/reader, serta mempertahankan popup/fullscreen, scroll materi dan viewport peta. Padding computed 12px di kedua mode. Penyelesaian eksplisit tetap memanggil action. Pergantian akun membuang UI lama, menolak respons in-flight lama, dan bootstrap akun baru sekali. Logout melepas UI dan mencabut bridge.
- Pengujian tipografi shared/editor yang sudah ada tetap lulus. Browser tidak memerlukan request eksternal; akses di luar origin fixture diblokir.
- Suite penuh terakhir: 725 total, 674 lulus, 47 gagal, 4 skipped. Baseline 47 gagal: 43 assignments-tryouts-schema, 3 school-tryouts-database, 1 subscription-category-scoring. Kategori tersebut sama dengan baseline terdokumentasi pada MAPADVENTURE_MATERIAL_READER. Kegagalan terkait fixture scheduled_tryouts/parent tryouts dan assertion dashboard setUnsubscribed(true); bukan disembunyikan atau diubah untuk meluluskan suite.
- Log lokal: mapadventure-refocus-tests.log, mapadventure-refocus-browser.log, mapadventure-refocus-full-tests.log.

## Batas verifikasi

Tidak ada E2E login aplikasi live, database live, migrasi, restart server, production build, instalasi dependensi, commit atau push. PGlite adalah database fixture in-memory. Browser memakai server fixture port acak, bukan server dev aplikasi yang sedang aktif. Perubahan admin/database yang telah ada sebelum tugas dipertahankan.
