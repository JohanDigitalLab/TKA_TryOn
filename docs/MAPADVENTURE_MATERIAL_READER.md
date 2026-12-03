# Kemah Ilmu: pembaca materi dan tipografi bersama

## Kontrak dan penyebab

- Field aktual adalah `subject_topics.learning_material` (tunggal), bukan bentuk plural; `learning_material_url` menjadi `material.url` dan rich text menjadi `material.text` dalam respons material. Tidak ada perubahan kontrak atau database.
- Pembaca lama di `src/components/student/mapadventure/MapAdventure.jsx` mewarisi `whitespace-pre-wrap` dan `leading-relaxed` pada HTML: newline/indentasi sumber menjadi baris visual. Editor dan consumer sebelumnya mempunyai kumpulan utility descendant terpisah, sehingga margin paragraf, ukuran heading, dan line-height berbeda.
- PDF sebelumnya ditanam setiap kali URL terdeteksi sebagai PDF, tanpa mempertimbangkan isi rich text.
- Tidak ada aturan `.prose` atau spacing lain dalam `mapadventure.css` lama. KaTeX memerlukan stylesheet resminya agar lapisan MathML tersembunyi/absolut dan lapisan visual tidak menggandakan tinggi. Tidak boleh meratakan style semua span internal KaTeX.

## Implementasi

- `src/lib/material-content.mjs`: sanitasi yang sama untuk deteksi semantik dan rendering; scaffolding paragraf/BR/NBSP/zero-width kosong tidak dianggap materi, tetapi gambar aman dan marker formula kanonis dianggap berisi. Tidak menghapus paragraf atau blank line pengguna.
- `src/components/material-content.css`: satu scope tipografi yang diimpor editor dan consumer; whitespace HTML normal, paragraf/margin/heading/list/tabel/gambar/rumus konsisten. Plain text tetap di-escape dan newline dikonversi menjadi BR. Gambar tetap inline, mengikuti dimensi aman dan max-width responsif.
- `src/components/learning-material.js`: sanitize sebelum memasukkan HTML; hidrasi formula kanonis/legacy melalui renderer KaTeX lokal dengan trust false. Stored style/class/event handler tidak dipertahankan.
- `src/components/student/mapadventure/MapAdventure.jsx`: materi berisi hanya menampilkan URL tambahan sebagai tautan HTTP(S) aman dengan target tab baru dan rel noopener noreferrer. Tidak iframe/embed/fetch URL tambahan. Rich text efektif kosong tetap memakai fallback sebelumnya: iframe PDF sandbox/no-referrer dan tautan eksternal; non-PDF hanya tautan. URL tidak aman ditolak.
- Guard baca tetap memerlukan scroll sampai akhir atau konten muat, pembukaan URL yang tersedia, dan busy false. Penyelesaian tetap hanya mengirim nodeId/readToken ke read_complete. Session, reward, server verification, dan anti-hadiah ulang tidak diubah.
- `MaterialReaderFrame.jsx`: portal host stabil dipindahkan ke body untuk menghindari ancestor transform/clipping; tidak remount reader/PDF. Fullscreen mempunyai nama dialog, toggle berlabel/pressed, focus trap dan pengalihan focusin, capture Escape yang hanya keluar fullscreen, pemulihan fokus/posisi gulir/style scroll lock, inner scroll, dan toolbar/footer terlihat pada mobile/desktop.
- Dependensi editor/math yang sudah ada tetapi belum dilacak saat tugas dimulai disertakan agar commit reader mandiri: editor, sanitizer/math/clipboard/DOM helpers, KaTeX dependency/stylesheet, fixture dan harness terkait. Perubahan admin workspace, API upload, settings/topics, public assets, dan database yang sudah ada tidak disertakan.

## Validasi lokal (3 Desember 2026)

Panduan AGENTS serta dokumentasi Next terpasang untuk Client Components dan CSS telah dibaca.

- Baseline terarah sebelum perubahan: 119 lulus, 0 gagal; baseline lint bersih.
- `npm run lint`: bersih, tanpa error/warning.
- `node --test tests/material-content.test.mjs tests/mapadventure-*.test.mjs tests/admin-rich-text-editor.test.mjs tests/admin-learning-material.test.mjs`: 134 lulus, 0 gagal.
- `node tests/admin-rich-text-browser.mjs`: 13 skenario lulus di Chrome 158 melalui CDP; memakai komponen React aktual serta Tailwind aplikasi terkini yang dikompilasi, stylesheet shared dan KaTeX aktual, bukan mock markup atau CSS .next yang usang. Supabase/fetch dimock; semua network luar origin fixture diblokir.
- Browser memeriksa richtext+URL tanpa iframe/request PDF, PDF URL-only/konten efektif kosong dengan sandbox lama, non-PDF, URL unsafe, image/formula-only, payload/guard completion, focus trap/Tab/Escape bertingkat, body portal pada ancestor transformed, focus/scroll/style restoration, kontrol terlihat pada 1100x800 dan mobile 390x844.
- Computed style editor/reader cocok untuk root, heading, paragraf, list, tabel/cell, gambar dan KaTeX. Line-height teks 22.4px; gap paragraf 7px; gap melintasi blank paragraph yang disengaja 36.390625px. Menghilangkan source indentation menghasilkan selisih tinggi 0px. MathML tetap absolute, gambar width 30px tetap 30px.
- `node --test tests/*.test.mjs`: 721 total, 670 lulus, 47 gagal, 4 skipped. Kegagalan tidak terkait perubahan materi: 43 pada assignments-tryouts-schema, 3 school-tryouts-database, 1 subscription-category-scoring. File pengujian dan sumber yang berkaitan tidak berubah dibanding HEAD. Reproduksi terpisah test skema pertama gagal dengan relation public.scheduled_tryouts does not exist; kegagalan sekolah juga terkait fixture scheduled_tryouts/parent tryouts, dan test langganan mengharapkan setUnsubscribed(true) dari potongan sumber kosong. Tidak mengubah SQL atau assertion baseline tersebut.
- `git diff --check`: bersih.

## Batas verifikasi

Tidak ada E2E live/login, pemanggilan data produksi, migrasi, perubahan database, atau restart server aktif. Pengujian database yang berjalan adalah fixture PGlite in-memory dari suite lokal, bukan database aplikasi. Tidak menjalankan Next production build yang dapat mengganggu output server dev aktif. Fullscreen mobile divalidasi emulasi Chrome, bukan perangkat fisik/iOS. Alur upload admin pada harness memakai respons mock, bukan endpoint live.

## Koreksi scroll, padding dan kunjungan ulang (3 Desember 2026)

Bagian ini menggantikan uraian inner-scroll/padding pada validasi sebelumnya.

- Akar masalah: badan Modal memiliki overflow-y-auto dan sm:p-7 (28px), sementara map-material-scroll juga overflow auto dengan max-height 45dvh. Detektor lama hanya mendengarkan elemen dalam dan bergantung pada satu requestAnimationFrame setelah portal mount. Padding 12px sebelumnya mengubah elemen dalam, bukan badan dialog yang terlihat pengguna.
- Badan dialog khusus materi sekarang padding-top tepat 12px dan overflow visible. Isi map-material-scroll height auto, max-height none, overflow visible. Panel map-material-reader adalah satu scroll owner pada normal maupun fullscreen; toolbar/footer sticky pada panel yang sama, bukan scroll owner tambahan. Aturan scope khusus tanpa perubahan shared typography/global CSS. Tailwind utility berada pada layer utilities; aturan reader unlayered mengunggulinya, termasuk sm:p-7.
- MaterialReaderFrame memasang IntersectionObserver sentinel dengan root panel aktual setelah portal tersedia, ditambah pemeriksaan awal/nonoverflow, scroll, window resize, ResizeObserver panel/isi/footer, dan captured image load. Kelayakan dihitung ulang saat gambar/rumus mengubah ukuran; bukan latch dari layout awal yang sudah usang. Tab fullscreen memakai preventScroll agar fokus sticky toolbar tidak melompatkan posisi baca.
- MaterialReaderSession keyed nodeId/readToken memisahkan state setiap bacaan. Ref submit mencegah klik ganda; hasil completion setelah unmount tidak menutup reader pengganti. Hook menolak respons material beda node serta respons material yang datang sesudah pengguna menutup pembaca. Guard identitas/auth yang sudah ada tetap dipertahankan.
- Status COMPLETED berasal dari node matching di state/material response, termasuk bentuk nested yang dinormalisasi proyeksi server. Kunjungan ulang langsung mengaktifkan tombol tanpa scroll/waktu/URL gate, menyembunyikan petunjuk scroll/waktu; tombol hanya menutup dialog tanpa RPC atau hadiah baru.
- Audit RPC lokal migration-mapadventure.sql: material membuat/mengambil token; read_complete tetap memvalidasi token dan ownership, lalu mapadventure_progress memberi reward secara idempoten. RPC repositori tidak memiliki min_read_seconds. Tidak menambah durasi buatan atau mengubah SQL. Proyeksi server kini mempertahankan metadata aman min_read_seconds/remaining_read_seconds/read_started_at/read_available_at/server_now bila backend mengirimkannya. UI menampilkan alasan menunggu dan menghitung ulang sisa waktu dengan jam monotonic; server_now menghindari selisih jam klien. Waktu minimum server tidak dapat dipalsukan dengan menggulir; payload tetap hanya nodeId/readToken dan server tetap otoritas.

### Verifikasi koreksi

- Suite terarah material/editor/actions/client/auth/hook/popup/RPC: 133 lulus, 0 gagal, 0 skipped. RPC dijalankan hanya pada PGlite in-memory; token salah/locked node ditolak dan reward baca ulang tidak bertambah.
- Suite lebih luas pertama termasuk navigasi: 140 lulus, 1 gagal. Assertion mapadventure-navigation mengharapkan breadcrumb Map Adventure, sedangkan sumber terkini memakai Petualangan Peta. Perubahan label pengguna dan assertion tersebut tidak diubah demi meluluskan tes.
- Harness admin-rich-text-browser: 17 skenario komponen React aktual + CSS aplikasi/Tailwind/shared/KaTeX terkini, Chrome 158 CDP; normal/fullscreen 375x812 dan 1100x800, outer computed padding 12px, isi tidak scroll, tepat satu scroll owner, sentinel bottom dan minimum clock, konten pendek otomatis, gambar network terlambat mengubah tinggi, completed nested/state langsung enabled tanpa petunjuk/claim, reset antar node, klik ganda, completion stale, auth/refocus/fokus/scroll restoration, URL precedence dan formula/WYSIWYG tetap diuji. Supabase/actions/bridge dimock; network luar fixture diblokir.
- Lint terarah bersih. Log: material-reader-targeted-tests.log, material-reader-targeted-lint.log, material-reader-browser.log; suite luas awal material-reader-tests.log.
- Tidak ada database live, restart, production build, instalasi, commit atau push. Perubahan yang sudah ada di workspace dipertahankan. Bukan E2E login aplikasi live dan bukan perangkat iOS fisik.
