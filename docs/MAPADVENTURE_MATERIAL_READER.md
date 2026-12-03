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
