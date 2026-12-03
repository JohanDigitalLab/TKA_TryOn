# MapAdventure: aturan tahap dan autosave (2026-12-04)

Dokumen ini adalah kontrak terbaru dan menggantikan aturan timer/reset historis dalam [deployment lama](mapadventure-deployment.md).

## Pemetaan nyata

| Nama UI | Stage RPC/privat | node_type log | Waktu |
|---|---|---|---|
| Latihan | practice | PRACTICE | Tanpa batas |
| Misi Sampingan | sidequest | SIDEQUEST | Deadline per soal |
| Pos Penjaga | gatekeeper | GATEKEEPER | Tanpa batas |

Materi dan peti bukan tahap kuis. Tidak ada perubahan batas baca materi, autentikasi, fullscreen, pemilihan soal, ambang kelulusan, hadiah, atau game lain.

## Upgrade manual wajib, tidak dijalankan live

1. Backup dan validasi staging. Prasyarat: kontrak draft editable MapAdventure 2026-12-02 beserta dependensi bersama dan guard exam sudah terpasang.
2. Jalankan [migrasi upgrade khusus](database/migration-mapadventure-stage-timing.sql) sebagai owner. Dapat diulang; hanya menambah kolom audit nullable dan mengganti tiga fungsi MapAdventure berikut hak aksesnya. **Jangan menjalankan reset atau migrasi destruktif historis.** Tidak ada penghapusan atau rewrite massal attempt/progres/saldo.
3. Deploy UI/server bersama migrasi ini. Kode UI saja tidak menonaktifkan validator database lama. Instalasi baru memakai [migrasi kanonis](database/migration-mapadventure.sql), yang berisi definisi fungsi sama.
4. Uji resume, edit/hapus jawaban, navigasi, finish, expiry Misi Sampingan, dan stok Freeze Time. Jalankan ulang migrasi untuk memastikan repeatability.

### Kebijakan sesi historis

- Hasil submitted/final dan jawaban exam historis tidak dimutasi atau dinilai ulang. Migrasi sendiri tidak mengubah baris sesi.
- Sesi aktif practice/gatekeeper mengikuti aturan tanpa timer saat diakses eksplisit berikutnya, bukan mempertahankan timer tersembunyi yang berbeda dari nama tahap. Deadline/lock/timeout sebelumnya disalin sekali ke kolom privat timing_before_untimed (records, ledger, feedback, deadline). Ledger asli tetap dipertahankan. Draft dan efek tetap tersedia; timeout lama pada sesi **belum selesai** dibuka menjadi draft editable. Jawaban parsial/kosong wajib dilengkapi sebelum finish. Tidak ada hadiah otomatis.
- Sesi sidequest mempertahankan deadline ledger asli, termasuk deadline yang sudah lewat; tidak di-reset oleh upgrade, jawaban, navigasi, resume, refocus, atau pergantian subject. Slot baru mulai pada kunjungan pertama, berdasarkan estimasi versi beku (fallback 120 detik, minimum 1 detik). Tidak ada deadline attempt global; metadata durasi exam bukan otoritas waktu.
- Hanya sidequest boleh memakai Freeze Time (+30 detik sekali per soal). Server menolak penggunaannya pada tahap lain tanpa debit. Kolom total_seconds mencakup tambahan ini; untuk ledger lama nilainya diturunkan dari estimasi beku dan ledger tool tanpa mengubah deadline.

## Tampilan dan pemulihan

- Kalimat autosave panjang dan tombol “Coba simpan draft lagi” dihapus dari DOM, bukan disembunyikan saat saving. Instruksi soal tidak dirender dalam Quiz MapAdventure. Prop opsional showInstructions bernilai false pada renderer bersama meniadakan helper/counter; default pemanggil game lain dipertahankan.
- Progressbar hanya sidequest: label sisa waktu, minimum 0, maksimum total detik server, nilai sisa detik, lebar dijepit 0–100%. Jam memakai sisa waktu server dikurangi elapsed monotonic sejak respons diterima; tick 250 ms dan sinkronisasi focus/visibility. Latensi respons dikurangi konservatif oleh client. Tidak memakai decrement berbasis jumlah interval.
- Timeout otomatis dikirim sekali per mount soal pada nol (termasuk replay effect StrictMode), menunggu operasi aktif selesai. Kegagalan respons tidak memicu loop timeout; aksi navigasi/finish berikutnya memvalidasi expiry lagi di server. Server melakukan lazy lock idempoten dan tidak mengungkap benar/salah sebelum finish.
- Draft lokal terbaru disimpan melalui antrean serial; perubahan saat request berlangsung tidak dibuang. Respons rekonsiliasi yang berisi draft lama bukan konfirmasi. Retry otomatis memakai backoff 1, 2, 4, 8, 16, maksimum 30 detik; online/focus serta kontrol Sebelumnya/Sesudahnya/Selesaikan sesi dapat memicu retry tanpa tombol retry khusus.
- Navigasi dan finish menunggu konfirmasi payload terakhir. Close/backdrop/Escape diblokir selama draft pending; beforeunload memperingatkan reload/keluar. Tool diblokir selama pending agar efek eliminasi tidak bersaing dengan draft. Pada expiry, kontrol navigasi merekonsiliasi jawaban terkunci dan menjelaskan bila perubahan terakhir tidak sempat tersimpan. Tidak pernah menampilkan status sukses palsu atau melewati pending secara diam-diam.
- Tidak ada jaminan penyimpanan bila pengguna memaksa menutup browser setelah peringatan, atau logout/pergantian akun (memori privat harus dibuang). Tidak menyimpan jawaban privat dalam storage lintas akun.

## Validasi lokal

[Suite React aktual](../tests/mapadventure-quiz-mounted.test.mjs) memasang Quiz, renderer pilihan, dan kedua hook, termasuk tiga tipe soal, save pending/error/stale reconciliation, antrean terbaru, recovery online/backoff, countdown awal/tengah/akhir/refocus/sekali, serta stale deadline pada tahap untimed. [Suite PGlite](../tests/mapadventure-database.test.mjs) menjalankan migrasi dan RPC aktual, repeatability upgrade, audit resume historis, deadline sidequest, guard/auth, grading/reward idempoten, dan isolasi game lain. Tidak memakai kredensial atau database aplikasi.

Hasil validasi lokal:
- Suite MapAdventure + challenge timer + material reader + BossFight client + VirtualPet quiz/database + gamification-common database: **156 lulus, 1 gagal, 0 dilewati**. Kegagalan yang sama sudah ada pada baseline: ekspektasi breadcrumb “Map Adventure” di [tes navigasi](../tests/mapadventure-navigation.test.mjs:54), sedangkan edit pengguna memakai “Petualangan Peta”. Label pengguna sengaja dipertahankan. Baseline subset sebelum implementasi: 124 lulus, 1 gagal.
- [Harness browser yang sudah ada](../tests/admin-rich-text-browser.mjs:607), memakai komponen aktual dan API mock terisolasi: **18 skenario lulus**, termasuk skenario baru Quiz dan skenario lama auth/material fullscreen, tanpa exception maupun request eksternal. Ini bukan E2E akun/database live.
- Lint berkas implementasi terkait dan pemeriksaan whitespace diff lulus. Log lokal: [suite](../mapadventure-timing-tests.log), [browser](../mapadventure-timing-browser.log), [lint](../mapadventure-timing-lint.log).
- Tidak menjalankan build/restart server, deployment SQL live, commit, atau push. Perubahan pengguna yang sudah ada tetap dipertahankan.
