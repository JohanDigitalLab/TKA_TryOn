# Rumus materi topik — deployment manual

## Audit

Panduan AGENTS dan panduan client component Next lokal sudah dibaca. Sebelum perubahan ini manifest/lockfile, aset publik, tampilan soal/review dan editor tidak memuat KaTeX/MathJax atau question-render matematika bersama. Materi topik hanya diedit pada master topics dan dibaca lewat material.text MapAdventure; pembaca tersebut dahulu meng-escape HTML menjadi teks.

KaTeX **0.19.1** ditambahkan sebagai dependency aplikasi lokal, dengan CSS/font paket melalui root layout; tidak ada CDN atau secret baru. Versi awal 0.16.28 ditinggalkan setelah audit menemukan advisori trust/prototype-pollution. Tampilan soal bukan bagian perubahan ini karena tidak memakai learning_material.

## Penggunaan

- Toolbar **Pangkat** dan **Subscript** untuk format teks sederhana. Untuk pecahan bertingkat gunakan **Rumus**.
- Dialog Rumus menerima LaTeX tanpa delimiter, menyediakan pilihan Sebaris/Blok terpisah, contoh pecahan, pangkat, indeks, akar, dan persamaan kuadrat, serta pratinjau KaTeX aktual. Rumus tidak valid tidak dapat diterapkan.
- Klik rumus, atau fokuskan dengan Tab lalu tekan Enter/Spasi untuk mengedit. Selection sebelum dialog dipertahankan; penerapan mengganti rumus terpilih tanpa menggandakan dan memosisikan caret sesudah rumus.
- Dialog memakai portal body, bukan form bersarang; semua tombol bertipe button. Tab terkurung dalam dialog. Escape membatalkan dialog terlebih dahulu; Escape berikutnya keluar fullscreen. Fokus kembali ke pemicu. Editor/image upload/Word tetap memakai host stabil dan upload bookmark lama.

## Kontrak keamanan dan roundtrip

Sumber kanonis adalah elemen span kosong dengan dua atribut saja: data-math berisi LaTeX yang di-escape dan data-display bernilai inline/display. Sup/sub tanpa atribut juga diperbolehkan. Atribut UI sementara (contenteditable, role, tabindex, title, marker render), style/class/event handler dan seluruh subtree hasil KaTeX tidak diserialisasi. Tidak ada whitelist MathML/SVG dari input pengguna: output tersebut hanya dihasilkan lokal oleh renderer.

Validator klien dan SQL memakai vocabulary perintah TeX terbatas yang sama. Macro definition, perintah HTML, URL, gambar dan file tidak diizinkan. Batas sumber **4096 Unicode code point dan 8192 byte pada representasi atribut ter-escape**, tanpa C0/C1/control; batas keseluruhan materi tetap **256 KiB** pada trigger. Render memakai trust false, strict error, maxExpand 100, maxSize 20; validasi penyimpanan bukan parser TeX penuh. Sumber aman tetapi sintaks salah dari database legacy ditampilkan sebagai teks dan tetap dapat diedit. Unicode didukung penyimpanan, tetapi glyph/perintah yang tidak didukung renderer dapat ditolak pratinjau.

Serializer mengklon editor, mengganti setiap subtree formula dengan marker sumber kosong, lalu menjalankan sanitizer. Nilai terakhir yang dibandingkan dengan prop parent adalah sumber kanonis, bukan HTML presentasi; rerender controlled dan save/reload tidak menghapus rumus.

Delimiter legacy berpasangan backslash-parenthesis, backslash-bracket, dan double-dollar dirender bila sintaks aman/valid. Editor menyimpan kembali delimiter asli sampai rumus itu benar-benar diedit; harga single-dollar, bare x^{2}, dan prosa tidak diubah otomatis. Delimiter harus lengkap dalam satu text node, tidak melintasi tag. Pembaca materi menjaga prosa tanpa tag sebagai teks literal, menyaring rich HTML, baru merender matematika.

### Paste rumus dari Microsoft Word

Konversi sekarang berjalan **sebelum komentar/XML Office dibersihkan**, bukan lagi fallback token datar. [Converter clipboard](../../src/lib/admin/office-math.mjs) membaca pohon DOM inert; hasilnya memakai [konstruktor sumber kanonis yang sama dengan dialog](../../src/lib/admin/learning-material.mjs:37).

- OMML langsung maupun tersembunyi dalam komentar kondisional Office: envelope mso/msEquation, termasuk gte versi dan pembungkus xml. Hanya akar OfficeMath yang dikenali diekstrak dari komentar; HTML/gambar/script lain di dalam komentar tidak dipromosikan.
- Akar oMath/oMathPara, pecahan num/den bertingkat, sSup/sSub/sSubSup, akar dengan degree (deg kosong untuk akar kuadrat), run r/t, properti format Word, serta delimiter d/dPr dengan begChr/endChr/sepChr. Pecahan di dalam pangkat dan pangkat di dalam pecahan dipertahankan.
- Namespace OMML transitional/strict, prefiks alias dan namespace default didukung; fragmen browser yang kehilangan deklarasi memakai prefiks m standar. Namespace yang dideklarasikan tetapi salah tidak dipercaya. Normalisasi elemen XML self-closing dilakukan sebelum parsing HTML agar properti Word tidak menelan saudara berikutnya.
- MathML langsung atau pada alt gambar: math/mrow/mstyle, mi/mn/mo/mtext, mfrac, msup/msub/msubsup, msqrt/mroot, dan cabang presentasi semantics. Namespace MathML/prefiks alias didukung. Annotation bukan sumber HTML aktif.
- Unicode matematika umum (minus, kali/bagi, relasi, huruf Yunani yang tercantum, pecahan Unicode umum) dipetakan ke perintah yang sudah diizinkan; huruf matematika Unicode dinormalisasi. Ini bukan pemetaan seluruh Unicode Math.
- Heading, paragraf, teks sebelum/sesudah rumus, gambar URL aman, serta sup/sub HTML semantik tetap mengikuti alur richtext lama. Sup/sub prosa tidak otomatis dijadikan rumus.

Struktur/simbol yang belum didukung menghasilkan teks **berlabel dan berstruktur**, misalnya pecahan `(a)/(b)` dan pangkat `(x)^(2)`, ditambah peringatan. Tidak mengklaim matriks, integral/n-ary OMML, equation array, tracked changes, seluruh properti layout Word, atau impor DOCX sempurna. Sumber yang terlalu panjang tidak dipotong menjadi rumus salah; beralih ke fallback. Batas: HTML clipboard 1 MiB (unit UTF-16), total 20000 node/kedalaman 256; per rumus 2048 node/kedalaman 48/teks 64 KiB; sumber kanonis tetap 4096 code point/8192 byte ter-escape. Fallback dibatasi 4096 karakter teks. Input yang melampaui batas memakai penanda/peringatan eksplisit atau teks clipboard, bukan menjanjikan tanpa kehilangan data.

Tidak ada parser XML dengan resolusi DTD/entity atau jaringan. Parsing hanya di template inert milik dokumen terlepas. DTD/entity dalam komentar Office ditolak; entity tidak diperluas melalui XML. Tidak ada atribut XML, source URL CF_HTML, event handler, style, atau HTML komentar arbitrer yang disimpan. Sanitizer penyimpanan tetap tidak menerima XML/MathML mentah.

### Batas clipboard browser

Browser/Word tidak selalu mengekspos OMML dalam text/html. Clipboard RTF-only memakai teks biasa/gambar yang benar-benar tersedia dengan peringatan; tidak ada parser RTF besar atau ekstraksi DOCX. Bitmap-only tetap melalui upload PNG/JPEG/WebP yang sudah ada, disertai informasi bahwa gambar bukan rumus editable. Gambar dengan alt LaTeX ber-delimiter eksplisit atau awalan LaTeX dapat menjadi rumus kanonis; alt MathML hanya dikonversi bila tepat satu akar MathML berhasil dikonversi. Deskripsi alt biasa tidak ditafsirkan sebagai matematika. Gambar file/cid tidak diambil dari komputer/Outlook; gunakan bitmap clipboard atau upload terpisah. Gambar URL aman dipertahankan. Tidak ada OCR rumus atau jaminan seluruh versi Word/OS/browser menyediakan representasi matematika.

[Fixture](../../tests/fixtures/word-math-clipboard.mjs) adalah HTML sintetis bergaya CF_HTML/Word dengan namespace, komentar multiline dan nested fraction/power; bukan hasil sesi clipboard Word desktop langsung. Harness browser mengirim fixture ke handler paste React aktual. Pengujian manual Word desktop lintas versi tetap diperlukan untuk memastikan apa yang diekspos clipboard pada lingkungan pengguna.

**Tambahan fitur paste ini tidak membutuhkan migrasi SQL baru.** Kontrak kanonis tidak berubah; hasil konversi diuji insert/update/reload melalui sanitizer/trigger SQL yang sudah ada pada PGlite terisolasi. Persyaratan migrasi pada bagian berikut hanya berlaku bagi deployment yang belum memasang dukungan rumus kanonis sebelumnya.

## Langkah deployment wajib

1. Backup dan uji di staging; ikuti prasyarat [panduan master](ADMIN_SETTINGS_TOPICS.md:19).
2. **Terapkan ulang [migrasi keamanan terbaru](migration-admin-settings-topics-security.sql:69), meskipun versi lama sudah terpasang.** Versi lama membuang atribut sumber dan sup/sub. Fungsi baru beserta ACL privat dan trigger diperbarui secara idempotent; tidak ada rewrite massal materi lama.
3. Pastikan [RPC master terbaru](migration-admin-master-data.sql) sudah terpasang sesuai panduan master/sorting. Tidak ada perubahan signature RPC khusus rumus.
4. Deploy aplikasi beserta dependency/lockfile dan CSS/font KaTeX lokal. Jangan hanya deploy frontend sebelum SQL diperbarui.
5. Staging terautentikasi: buat pecahan sebaris dan blok, edit, simpan, buka ulang topik, baca di MapAdventure; coba keyboard dan Word asli serta upload storage. Pemeriksaan ini belum dilakukan terhadap layanan live.

## Verifikasi konversi Word (3 Desember 2026)

- **56 tes terarah lulus, 0 gagal/skip**: sanitizer/konversi clipboard, handler editor React aktual, pembaca materi, upload, settings/topics, sorting, gaya sapaan, SQL parity dan roundtrip. Hasil HTML Word penuh diuji insert/update melalui trigger SQL yang sudah ada di PGlite terisolasi; tidak mengubah berkas migrasi.
- **9/9 pemeriksaan Chrome 158 headless lulus** melalui [harness editor aktual](../../tests/admin-rich-text-browser.mjs:1). Pecahan bersarang memiliki garis terukur 1 px; posisi atas glyph pangkat sekitar 230 px dibanding basis 255 px pada fixture. Paste handler mempertahankan heading, teks sebelum/sesudah, sup/sub dan gambar; sumber tersimpan tetap identik sesudah reload lalu Terapkan rumus. Tidak ada exception atau permintaan eksternal. Sesi/upload dimock; bukan aplikasi terautentikasi atau Word desktop langsung.
- Lint seluruh proyek dan pemeriksaan whitespace diff lulus. Tidak menambah dependency, memasang tooling, menjalankan database live, restart, commit, atau production build.
- Suite penuh dijalankan: **719 tes; 668 lulus, 47 gagal, 4 skip**. Kegagalan di luar fitur ini: 43 pada [tes assignments/tryouts](../../tests/assignments-tryouts-schema.test.mjs), 3 pada [database school tryouts](../../tests/school-tryouts-database.test.mjs), dan 1 pada [subscription scoring](../../tests/subscription-category-scoring.test.mjs:7). Contoh: tabel scheduled_tryouts tidak tersedia pada fixture SQL, serta ekspektasi pola sumber dashboard yang tidak cocok. Berkas implementasi/tes tersebut tidak diubah oleh fitur clipboard ini; tidak menyatakan suite penuh hijau.

## Riwayat verifikasi implementasi rumus sebelumnya

- 97 tes regresi terarah lulus, 0 gagal/skip: editor React aktual dengan jsdom, pembaca materi aktual, sanitizer klien/SQL parity, Unicode/entity/length/malicious-source, trigger dan RPC PostgreSQL aktual di PGlite terisolasi, image/fullscreen/upload, admin/settings/sorting/access dan MapAdventure.
- Harness Chrome 158 headless: 8 pemeriksaan lulus dengan CSS aplikasi + CSS/font KaTeX lokal, termasuk pecahan bertingkat (garis pecahan terukur), insert/edit/display/save/reload, Tab/Enter/Escape, caret, clipboard, viewport desktop/mobile, image/fullscreen. Sesi dan upload dimock; bukan E2E aplikasi terautentikasi. Word HTML/bitmap sintetis; plain-text clipboard native.
- Lint seluruh proyek dan pemeriksaan whitespace diff dijalankan. Tidak menjalankan production build agar tidak berebut output server development yang sedang aktif.
- Audit npm sesudah pembaruan KaTeX masih melaporkan 8 advisori dependency lain (7 moderate, 1 critical); tidak menjalankan audit fix otomatis. KaTeX tidak lagi tercantum pada audit tersebut.
- Tidak ada database/storage live, restart server, commit atau push.
