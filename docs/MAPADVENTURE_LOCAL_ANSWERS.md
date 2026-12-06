# MapAdventure: jawaban lokal + submit batch (rev. 2026-12-05b)

Dokumen ini adalah kontrak terbaru untuk node kuis **Latihan (practice)**, **Misi Sampingan (sidequest)**, dan **Pos Penjaga (gatekeeper)** pada MapAdventure. Aturan autosave-per-jawaban pada [MAPADVENTURE_STAGE_TIMING.md](MAPADVENTURE_STAGE_TIMING.md) tetap berlaku sebagai fallback untuk server yang belum dimigrasi, dan tetap penuh untuk game lain (BossFight, VirtualPet, tryout) yang **tidak diubah**.

## Perubahan perilaku

| Aksi | Sebelum | Sesudah (dengan migrasi) |
|---|---|---|
| Memilih/mengetik jawaban | RPC `answer` per perubahan (antrean + retry) | State React + `sessionStorage` (`mapadventure-drafts:<attempt_id>`); **tanpa request** |
| Navigasi Sebelumnya/Sesudahnya | RPC `next`/`previous` per soal | Kursor lokal; **tanpa request** |
| Timeout Misi Sampingan | RPC `timeout` otomatis | Ditandai lokal (`timeouts`), jam sisi klien per slot; **tanpa request**. Latihan/Pos Penjaga **tidak pernah timeout/terkunci** |
| Selesaikan sesi | RPC `complete_node` (server sudah punya records) | **Satu** RPC `submit` dengan seluruh jawaban + pemakaian tool: `{ attempt_id, answers:[{question_id, answer_payload}], timeouts:[question_id], tools:[{question_id, tool}] }` |
| Tool (Petunjuk/50:50/Freeze) | RPC `use_tool` mengurangi stok server seketika | `use_tool` menjadi **proyeksi read-only** (efek dikirim ke klien, stok TIDAK dikurangi); pemakaian dicatat di draft lokal (`tools`/`effects` di sessionStorage) dan **baru dikurangkan server saat submit**. Crash = stok kembali utuh. Pengecualian: `freezetime` sidequest tetap menulis perpanjangan deadline + marker `frozen` ke ledger (jam server otoritatif), tetapi stoknya juga baru dikurangi saat submit |
| Pembelian/baca materi/peti/settings | RPC | Tidak berubah |

## Kontrak RPC

- `public.mapadventure` menerima action **`submit`** dengan payload
  `{ attempt_id, answers?: [{question_id, answer_payload}], timeouts?: [question_id], tools?: [{question_id, tool}] }`
  (whitelist field, `tools` dibatasi `tool ∈ {clue, freezetime, fiftyfifty}`, maksimum 1 item per `(question_id, tool)`, ≤10 item per array, payload ≤ 64 KiB; divalidasi ganda di Next.js `validPayload` dan di SQL).
- Otoritas server tidak pernah kalah dari klien:
  - **hanya stage `sidequest` yang dapat timeout/terkunci**: slot sidequest yang sudah `locked`/`is_timeout` tidak ditimpa draft, dan slot yang deadline ledger-nya sudah lewat dikunci timeout saat submit (draft dibuang). Pada practice/gatekeeper, `timeouts` non-kosong ditolak (`Only sidequest questions can time out`) dan kondisi `locked`/`is_timeout` palsu dari state lama **dibersihkan** oleh `mapadventure_timer` (ledger kehilangan `deadline_at`/`total_seconds`/`frozen`, records kehilangan `locked`/`is_timeout`, `feedback`/`question_deadline_at` dikosongkan) — juga dipaksa di proyeksi `session.questions` (`locked:false`, `is_timeout:false`, `deadline_at:null`);
  - setiap draft tetap melewati `mapadventure_draft_valid` + larangan opsi tereliminasi **per slot**;
  - `answers` dengan `question_id` di luar pool beku ditolak (`Unknown question in payload`);
  - `tools` divalidasi: soal harus milik pool, `clue` hanya bila soal punya clue, `fiftyfifty` hanya tipe yang didukung, `freezetime` hanya sidequest **dengan marker `frozen` di ledger** (bukti pemakaian real-time); duplikat `(soal, tool)` ditolak.
- **Konsumsi stok tool terjadi SEKALI di finalisasi submit/complete_node**: server mengunci baris `map_adventure_tools`, mengurangi `greatest(0, stok - pemakaian)` (clamp ≥0 terhadap pembelian/pemakaian lain antar sesi), lalu menulis `session.tools` = daftar pemakaian. Replay submit/complete_node pada sesi selesai mengembalikan `result` beku lebih awal → **idempoten, tidak ada debit kedua**. Browser crash sebelum submit = draft lokal hilang = stok server tidak pernah terpotong.
- Setelah penggabungan, finalisasi identik dengan `complete_node`: validasi kelengkapan (notice "Lengkapi jawaban soal N"; PGK_KATEGORI menganggap pernyataan tereliminasi sudah terjawab), grading privat (`virtualpet_grade`/`mapadventure_slot_grade`), `submit_gamification_attempt` (baris exam PGK_KATEGORI diisi kunci untuk pernyataan tereliminasi oleh server — auto-benar, tanpa bocor ke klien), hadiah/progress idempoten, log bintang, `result` beku. Pemakaian tool membuat `stars` maksimal 2.
- `private.mapadventure_state(uuid)` menambah proyeksi **`session.questions`**: seluruh slot beku (id/tipe/teks/opsi/kategori/stimulus + `answer_payload`, `locked`, `is_timeout`, `effects`, `total_seconds`, `deadline_at`). `answer_keys`, `clue` mentah, dan `explanation` tetap tidak diproyeksikan selama sesi aktif (baru terbuka di `result.review`).
- `use_tool` kini **read-only** (kecuali deadline freezetime): mengembalikan `tool_effect` (`{tool, question_id, eliminated|clue|frozen}`) TANPA mengurangi inventory dan TANPA mempersist efek clue/fiftyfifty. Klien menyimpan efek + pemakaian di draft lokal dan mengirimnya saat submit. Klien lama yang mengirim `use_tool` dan membaca `session.effects` tetap berfungsi untuk freezetime (ledger); clue/fiftyfifty hanya hilang dari proyeksi server (efeknya diambil dari respons `tool_effect`).

## Aturan 50:50 per tipe soal (server-otoritatif, deterministik)

Pemilihan yang dieliminasi dihitung **server** (klien tidak pernah melihat kunci) dengan urutan stabil `md5(attempt_id || '#' || question_id || '#' || kode)` atas kandidat pilihan salah — identik antara proyeksi `use_tool` dan komputasi ulang saat submit (helper `private.mapadventure_eliminated`). Konvensi pembulatan:

| Tipe | Jumlah tereliminasi | Catatan |
|---|---|---|
| PG_TUNGGAL | `min(max(1, floor((total-1)/2)), jumlah salah)` | Konvensi existing dipertahankan: `(total-1)/2` integer-division = **floor**, minimum 1 (4 opsi → 1; 5 opsi → 2). Kunci tidak pernah tersentuh. |
| PGK_MA | `min(floor(total/2), jumlah salah)` | **Maksimal 50% TOTAL opsi** (bukan 50% dari yang salah). Bila jumlah pilihan salah < 50% total, SEMUA pilihan salah tereliminasi. Pilihan benar tidak pernah tereliminasi. |
| PGK_KATEGORI | `min(max(1, floor(total pernyataan/2)), total-1)` | Eliminasi 50% Pernyataan (statements). Pernyataan tereliminasi **dianggap DIJAWAB BENAR** saat penilaian (auto-benar); siswa hanya wajib menjawab sisanya; UI menyembunyikan pernyataan tereliminasi. |

Efek fiftyfifty yang sudah dipersist di `question_ledger` (sesi pra-migrasi) tetap menang atas perhitungan ulang; submit menolak pilihan yang termasuk daftar tereliminasi per slot.

## Upgrade manual wajib, tidak dijalankan live

1. Prasyarat: `migration-mapadventure.sql` (kanonis) + `migration-mapadventure-stage-timing.sql` sudah terpasang.
2. Jalankan [migration-mapadventure-local-answers.sql](database/migration-mapadventure-local-answers.sql) sebagai schema owner. **Additive dan repeatable**: hanya mengganti `private.mapadventure_timer(uuid)`, `private.mapadventure_state(uuid)`, helper no-arg, dan `public.mapadventure(text,jsonb)`, plus menambah helper privat `mapadventure_eliminated`/`mapadventure_slot_complete`/`mapadventure_slot_grade`. Tidak ada perubahan tabel, tidak ada rewrite baris sesi/attempt/progres/saldo, tidak ada action lama yang dihapus. **Deployment yang sudah menjalankan versi 2026-12-05 cukup menjalankan ulang berkas revisi ini** (CREATE OR REPLACE; tidak ada migrasi baru terpisah karena tidak ada perubahan skema).
3. Deploy UI/server bersama migrasi. Tanpa migrasi, klien tetap berfungsi: `session.questions` tidak ada → fallback otomatis ke alur lama per-jawaban (`answer`/`next`/`previous`/`complete_node`) dan `use_tool` lama (debit real-time oleh fungsi server lama). Server JS yang baru memetakan error `Invalid action` lama ke pesan "pembaruan basis data diperlukan".
4. Uji: jawab → refresh tab (draft kembali), pindah-pindah soal tanpa network (DevTools offline masih bisa menjawab), pakai 50:50/Petunjuk → **stok tas berkurang lokal tetapi saldo/ledger server belum berubah** → submit akhir (satu request; stok server baru terpotong; `result.tools` terisi), crash/close tab sebelum submit → login ulang → stok server utuh, submit replay → stok tidak berkurang dua kali, expiry sidequest tetap normal, resume sesi lama (timeout palsu practice/gatekeeper hilang), tool per-slot pada proyeksi.
5. Catatan urutan: klien baru + server lama tetap aman (submit ditolak rapi → fallback pesan migrasi); server baru + klien lama memakai jalur legacy per-jawaban; `use_tool` lama pada server baru menjadi read-only — pemakaian tool klien lama tidak ter-debit (perilaku diterima; deploy UI bersamaan migrasi).

## Proteksi yang dipertahankan

- **Resume**: jawaban server pada slot terkunci selalu menang; slot terbuka memprioritaskan draft lokal terbaru (`mergeAnswers`).
- **Read-only/timer**: slot `locked`/`is_timeout` dari server tampil read-only; jam sidequest memakai deadline server bila ada, atau jam klien sejak kunjungan pertama slot (disimpan di `sessionStorage.started`) untuk slot yang belum dikunjungi server.
- **Stale/conflict**: submit hanya dikonfirmasi jika respons memuat `result`; kegagalan/pending meninggalkan draft lokal + status "Pengiriman gagal… coba lagi" (tanpa status sukses palsu). Rekonsiliasi koneksi (`mapadventure-client`) menambah `submit` ke daftar aksi yang tidak pernah di-replay otomatis.
- **Anti-kecurangan tetap di server**: nilai/kunci tidak pernah dikirim ke klien aktif; grading final memakai snapshot beku; payload `submit` divalidasi berlapis (RPC SQL menolak field tak dikenal dan override skor).
- **Privasi**: draft hanya di `sessionStorage` (lenyap saat tab ditutup); invalidasi akun/logout menghapus view key dan tidak pernah memuat draft ke akun lain (key terikat `attempt_id` milik user).
- **Fallback lama**: tanpa proyeksi `questions`, `useQuizPersistence` memakai antrean serial `answer` + retry backoff + blokir navigasi selama pending, persis kontrak 2026-12-04.

## Validasi lokal

- [tests/mapadventure-local-answers.test.mjs](../tests/mapadventure-local-answers.test.mjs) — kontrak baru: `validPayload('submit')` termasuk `tools`, proyeksi `questions`/`tool_effect` tanpa kebocoran, `submitNode` (bootstrap sekali → submit sekali dengan tool, tolak mismatch/akun asing/tool cacat), sanitasi draft storage (tools/effects), `buildAnswer` PGK_KATEGORI melewati pernyataan tereliminasi, `mergeAnswers`, rekonsiliasi submit tanpa replay, Quiz mounted: **nol network per jawaban/navigasi**, submit batch berisi seluruh jawaban + pemakaian tool, kursor lokal, read-only slot terkunci (sidequest), **node tanpa timer tidak pernah timeout/lock (pop-up tutup-buka, maju-balik, projection/draft palsu dibersihkan)**, expiry sidequest lokal, fallback legacy tetap per-jawaban.
- [tests/mapadventure-database.test.mjs](../tests/mapadventure-database.test.mjs) — subtest `local-answers upgrade …` menjalankan migrasi SQL **aktual di PGlite** (bukan DB live): proyeksi beku, submit sekali jalan + idempoten, soal asing/invalid ditolak, otoritas timeout server atas draft klien (khusus sidequest), **timeouts ditolak pada node tanpa timer + kondisi timeout palsu lama dibersihkan resume**, tool read-only (stok utuh selama sesi), **konsumsi stok sekali saat submit + replay tidak debit ganda + tool ilegal ditolak**, legacy action tetap. Subtest `50:50 …`: deterministik antar panggilan, cap floor(total/2) PGK_MA tanpa kunci, kasus salah < 50% (semua salah hilang), PGK_KATEGORI auto-benar + baris exam lengkap, submit menolak opsi tereliminasi.
- Suite regresi: navigation/popup/client/actions/conflict/quiz-mounted/mounted-lifecycle/auth-lifecycle/logs + challenge-timer + material-reader + virtualpet-quiz/client/database + bossfight-client/backend + gamification-common/access.
