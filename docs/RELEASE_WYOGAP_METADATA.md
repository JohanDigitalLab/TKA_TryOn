# Pemulihan wyogap + metadata — berhasil deploy produksi

Tanggal: 2 Desember 2026 WIB. Branch: release/restore-wyogap-question-metadata. Worktree terpisah: .vercel/release-wyogap-metadata.

## Sumber yang dipertahankan

- Basis lengkap cc1ee7c: BossFight, MapAdventure, VirtualPet, profil siswa, tema global, portal header, admin/master/settings, identitas resmi TKA TryOn.
- Basis integrasi 9edb3e2 mencakup eb79bb5 (Excel TQBS), b240678 (runtime), dan 9edb3e2 (draft/publish transaksional).
- Metadata 087ee08 di-cherry-pick menjadi a16ec36: tema, topik, petunjuk, estimasi integer 1–180 menit, query, detail dan payload simpan.
- eb6e87c menambahkan gerbang rilis. Tidak ada impor learning MVP/generator AI yang dirty, reset, penghapusan stash, force push, atau perubahan worktree lain.

## Diagnosis dan penyelesaian blocker

Kegagalan SQL sebelumnya nyata pada basis, bukan regresi metadata atau fixture yang salah: pengecualian `private.is_game_exam_attempt(id)` pada shortcut resume start tryout/exercise dikomentari. Game legacy bertag TRYOUT/EXERCISE bisa melewati helper konflik ketika waktu masih aktif. Test statis sebelumnya lolos karena mencocokkan teks komentar. Kegagalan ownership berikutnya merupakan efek sesi game yang tertinggal setelah subtest gagal.

Perbaikan sumber migrasi mengaktifkan pengecualian tersebut dan menolak game juga pada dua RPC resume spesifik. Definisi CREATE OR REPLACE tetap bisa diterapkan ulang, tanpa menghapus indeks, constraint, sesi, snapshot atau jawaban. Test statis kini menghapus komentar sebelum memeriksa SQL; test database menguji ketiga tautan game legacy, status tetap aktif, dua start, resume spesifik, dispatcher, ownership, grant dan indeks unik.

Pertahanan aplikasi pada tryout, exercise dan challenge mewajibkan `requireSafeCbtSession` melalui dispatcher kanonik `resume_exam_attempt` sebelum navigasi, penyimpanan konfigurasi latihan atau aktivasi soal. Respons start/resume spesifik tidak dipercaya hanya berdasarkan attempt_type. Dispatcher menolak tautan game privat meskipun tag lama TRYOUT/EXERCISE. Error, RPC tidak tersedia, ID berubah, tipe game/tidak dikenal atau soal tidak valid menghentikan alur tanpa fallback. Snapshot, jawaban dan tipe otoritatif diambil dari hasil dispatcher. Tidak ada perubahan pada kontrak game.

Satu ekspektasi test navigasi diperbarui dari respons mentah ke hasil validasi, dengan assertion urutan validasi sebelum navigasi; tidak ada pelemahan guard.

## Pengujian kandidat

- Suite default: 386 total, 380 lulus, 0 gagal, 6 dilewati.
- Suite lengkap dengan BOSSFIGHT_PGLITE_MODULE, VIRTUALPET_PGLITE_MODULE dan SUBJECT_SESSION_PGLITE_MODULE ke dependensi lokal: 401 total, 401 lulus, 0 gagal, 0 dilewati. Semua database disposable; MapAdventure memakai dependensi lokal otomatis.
- Gerbang prebuild: 53 lulus, 0 gagal; mencakup fitur lengkap, tema, branding, metadata roundtrip, TQBS dan fail-safe CBT.
- Lint lulus. Build Next.js 16.4.5 lulus; route game/API/bank soal/TQBS tersedia dalam build.
- Build lokal memakai URL/key publik Supabase dummy hanya dalam proses terminal itu. Deployment wajib sumber dengan environment Vercel asli, bukan prebuilt dummy.
- `git diff --check` lulus.

## Bukti database read-only dan batasan SQL live

Audit sebelumnya: transaksi READ ONLY, katalog pg_proc/information_schema, ROLLBACK; tidak memanggil RPC bisnis atau mengubah data.

- `save_question_revision` terpasang mendukung theme/topic dan clue/estimate_minutes, estimasi integer 1–180/default 2. Permission bank_soal.edit, profil aktif, row lock dan versi PENDING_REVIEW noncurrent tetap dijaga.
- Keempat kolom tersedia; estimate_minutes NOT NULL default 2.
- `import_tqbs_batch` terpasang mendukung draft/publish.
- [Kontrak referensi metadata](database/contracts/save-question-revision.sql) bukan migrasi otomatis.

Audit lanjutan 2 Desember 2026 WIB juga hanya membaca definisi `public.resume_exam_attempt` dalam transaksi READ ONLY lalu ROLLBACK. Satu definisi terpasang ditemukan: memeriksa ketiga private game sessions, menolak tag GAMIFICATION, memfilter user_id=auth.uid(), dan dispatch ke resume tryout/exercise spesifik. Ini mendukung fail-safe aplikasi tanpa migrasi produksi.

**Perubahan sumber SQL start/resume pada rilis ini TIDAK diterapkan ke database live.** Konflik game legacy pada RPC start lama mungkin masih mengembalikan respons CBT, tetapi aplikasi menolak mengaktifkannya lewat validasi dispatcher yang sudah terpasang. Jangan menyatakan SQL live telah diperbaiki. Perbaikan database menyeluruh memerlukan persetujuan mutasi terpisah.

Tidak ada uji simpan metadata terautentikasi live, mutasi database live atau panggilan AI. Audit definisi bukan uji gameplay.

## Deployment dan verifikasi

Status sebelum deploy: alias https://tka-tryon-champion.vercel.app menunjuk dpl_m2gR6URqEjgUeiqQq9aoC9K9qegQ; halaman/API game dan API TQBS 404, halaman bank soal/impor 200.

Commit aplikasi ecd35ad telah dipush ke branch release sebelum deploy. Deployment dijalankan dari sumber worktree integrasi memakai `npx --yes vercel deploy --prod --yes --scope johan-digital-lab`, bukan prebuilt. Vercel memakai environment proyek asli dan menjalankan ulang gerbang 53/53 serta build Next.js dengan sukses.

- Deployment: dpl_DBLBzeRQR6JoSkmfbB4Kf8HTH1bY, target production, Ready.
- URL immutable: https://tka-tryon-3hhbbwimg-johan-digital-lab.vercel.app.
- Dibuat: 2 Desember 2026 02:09:28 WIB; smoke selesai sekitar 02:12 WIB.
- Alias https://tka-tryon-champion.vercel.app diverifikasi melalui Vercel inspect menunjuk deployment baru tersebut, bukan deployment lama.
- Proyek linked prj_fK83R0o8uCCHNYH4sx7mRDqIwzYZ, org team_bmk4lamQbPqNUFx5W411msUM, scope johan-digital-lab.
- File lokal, environment dan log dikecualikan oleh [.vercelignore](../.vercelignore).

Smoke HTTP terhadap alias produksi:

| Pemeriksaan | Hasil |
| --- | --- |
| GET /student/fightboss, /student/mapadventure, /student/virtualpet | Seluruhnya 200, HTML |
| GET /student/profile, /student/tryout, /student/exercise, /student/challenge | Seluruhnya 200, HTML |
| GET /admin/questions, /admin/questions/detail, /admin/import, /admin/settings | Seluruhnya 200, HTML |
| POST /api/bossfight tanpa sesi | 401, Silakan login |
| POST /api/import/tqbs tanpa sesi | 401, Sesi login tidak ditemukan |
| POST /api/mapadventure/session, /api/virtualpet/session tanpa Origin | 403, Origin tidak diizinkan (guard CSRF) |
| POST kedua API sesi tersebut dengan Origin produksi sah, tanpa sesi | 401, Sesi login tidak valid |

Tidak ada lagi 404 pada route game/API/TQBS yang diuji. Pemeriksaan 11 chunk JavaScript halaman tryout menemukan fail-safe CBT dan URL proyek Supabase; nilai dummy build lokal tidak ditemukan. Tidak ada kredensial yang dicetak.

HTTP 200 halaman hanya membuktikan route/render publik; respons API unauthorized membuktikan route terpasang dan menolak request tanpa sesi, bukan gameplay terautentikasi atau simpan metadata end-to-end.
