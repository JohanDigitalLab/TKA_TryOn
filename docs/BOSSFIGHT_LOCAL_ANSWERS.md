# BossFight: jawaban lokal + submit batch di akhir (rev. 2026-12-05)

Dokumen ini adalah kontrak terbaru arena **BossFight** (`src/components/student/fightboss/`).
Keputusan **eksplisit user 2026-12-05**: kunci jawaban (`answer_keys`) dikirim ke browser
bersama pool pertanyaan sesi BossFight aktif, sehingga umpan balik benar/salah, damage HP,
kombo, dan serangan terjadi **instan di klien tanpa request per jawaban**. Pola mengikuti
MapAdventure/VirtualPet ([MAPADVENTURE_LOCAL_ANSWERS.md](MAPADVENTURE_LOCAL_ANSWERS.md),
[VIRTUALPET_LOCAL_ANSWERS.md](VIRTUALPET_LOCAL_ANSWERS.md)) dengan satu perbedaan disengaja:
MapAdventure/VirtualPet **menutup** proyeksi kunci; BossFight justru **membukanya** sesuai
permintaan user. Konsekuensi keamanannya dicatat jujur di bawah.

## Perubahan perilaku

| Aksi | Sebelum | Sesudah (dengan migrasi) |
|---|---|---|
| Menjawab soal | RPC `batch` 1 record per jawaban (server menilai, HP/kombo dari respons) | **Tanpa request.** Verifikasi `answer_keys` di klien (`gradeBossfightAnswer`), HP/kombo/damage/terminal direkonstruksi deterministik (`stepBossfightBattle`), disimpan ke React state + `sessionStorage` (`bossfight-drafts:<attempt_id>`) |
| Navigasi/soal berikutnya | Respons batch membawa queue/refill | Kursor = panjang ledger; **tanpa request**. Refill Fight to Death lewat satu action baru `refill` (read-only terhadap progres) |
| Timeout 30 detik | `answer(null)` → RPC batch | `answer(null)` → record timeout lokal; battle clock tetap klien (perilaku lama) |
| Heal | Flag `heal` per request batch | Dicatat di record lokal; **stok/ledger dipersist server saat submit akhir** (heal sekali per pemain ditegakkan server) |
| Submit akhir | `finish` dengan records kosong (server sudah punya semua) | **Satu-satunya kiriman jawaban**: `batch` dipecah ≤100 records + `finish` kosong; server menilai ULANG dari kunci bekunya |
| Refresh tab | Kehilangan jawaban belum terkonfirmasi server | Draft lokal dipulihkan (ledger + proyeksi HP/kombo) tanpa mengirim jawaban |
| Pool sesi lama tanpa kunci | Alur per-jawaban | Tetap alur legacy per-jawaban (fallback otomatis) |

## Kontrak payload

- **Proyeksi sesi** (`private.bossfight_view`): tetap `attempt_id, settings, hp, combo,
  healed, used, correct, terminal, questions, result, player_name`; **baru** `answered` =
  ringkasan records terkonfirmasi server (`question_id, correct, is_timeout, heal, order`)
  untuk rekonsiliasi ledger. Setiap slot `questions` (hanya selama sesi milik user ini dan
  belum terminal) memuat `answer_keys.options` (kode benar) dan `answer_keys.categories`.
- **`refill`** (baru): `{ action:"refill", attempt_id }` — hanya field itu (route menolak
  field asing). Menambah batch `death_additional` soal unik pada sesi **Fight to Death**
  non-terminal; **tidak menyentuh** records/hp/combo/correct/terminal; cap pool 200 soal;
  pada mode "Maksimal jumlah soal" selalu no-op (batas `MAX_QUESTIONS` dijaga server);
  bank habis → `terminal=true`. Idempoten.
- **Submit akhir**: `{ action:"batch", attempt_id, records:[{question_id, answer_payload,
  is_timeout, heal}] }` dipecah ≤100/panggilan, lalu `{ action:"finish", attempt_id,
  records:[] }`. Batas body naik 64 KiB → **256 KiB** (route + SQL). Server tetap menolak
  record di luar pool beku, urutan mundur, payload cacat, jawaban sesudah terminal, dan
  heal kedua per pemain. **Kebenaran dihitung ulang server** via
  `private.gamification_grade_frozen` — klaim `correct` klien tidak pernah dipercaya.
- **Idempoten**: replay record identik = no-op (`Answer already locked` hanya bila payload
  berbeda); `finish` setelah selesai mengembalikan `result` beku tanpa XP/log/row kedua.

## Draft lokal

Key `bossfight-drafts:<attempt_id>` berisi `{ user, attempt_id, battle, records, sent,
pending_heal }`. `records` menyimpan payload final + snapshot soal (untuk review
pembahasan). Sanitasi ketat saat load (battle/record cacat → draft dibuang). Dibersihkan
saat finish terkonfirmasi server, saat "Main Lagi" (`resetToReady`), saat ganti akun
(`clearStaleBossfightDrafts` membandingkan `user` di dalam draft), dan cache review lama
`bossfight-review-*` ikut disapu.

## Upgrade manual wajib, tidak dijalankan live

1. Prasyarat: `migration-gamification-common.sql` + `migration-bossfight.sql` (kanonis).
2. Jalankan [migration-bossfight-local-answers.sql](database/migration-bossfight-local-answers.sql)
   sebagai schema owner. **Additive + repeatable**: hanya mengganti `private.bossfight_view(uuid)`
   dan `public.bossfight(text,jsonb)`; tidak ada perubahan tabel/trigger/baris; action lama utuh.
3. Deploy UI + route bersama migrasi. **Tanpa migrasi** klien tetap benar:
   - `refill` ditolak (409 "Konflik sesi…") → klien flush jawaban via `batch` (jalur lama
     me-refill otomatis saat records==pool) lalu lanjut mode legacy per-jawaban;
   - pool sesi lama tanpa `answer_keys` → mode legacy penuh.
4. Uji manual: jawab 3 soal → DevTools Network **nol request**; refresh → draft kembali;
   KO → submit akhir (batch + finish, dua request terakhir); replay finish → XP/log singular;
   Fight to Death habis batch → satu `refill`, soal baru unik.

## Tradeoff keamanan (jujur)

- **Kunci jawaban berada di payload browser.** Siswa yang membuka DevTools dapat membaca
  `answer_keys` seluruh pool sesi aktif (termasuk batch refill) dan menjawab sempurna.
  Ini konsekuensi langsung dari keputusan user untuk umpan balik instan; **bukan** bug.
- **Integritas skor BossFight melemah**: XP/log/leaderboard gamification dapat dimanipulasi
  dengan mengirim jawaban "benar" hasil membaca kunci, atau dengan menahan/membuang record
  sebelum submit. Server tetap otoritatif untuk *perhitungan* (grading ulang, HP, terminal,
  reward, idempotensi) dan menolak field asing/skor kiriman klien, tetapi tidak dapat
  membedakan "siswa jujur" dari "siswa membuka kunci" karena kuncinya memang dikirim.
- **Mitigasi yang dipertahankan**: kunci hanya untuk pool sesi BossFight **milik akun itu
  sendiri** (view difilter `user_id=auth.uid()`), sesi lain tidak pernah terproyeksi;
  tryout/latihan sungguhan (exam, MapAdventure, VirtualPet) **tidak berubah** dan tetap
  tanpa kunci di klien. BossFight adalah game low-stakes (1 XP).
- **Rekomendasi opsional** (belum diimplementasikan): audit heuristik di server — rasio
  akurasi vs durasi jawaban, atau menghapus `answer_keys` dari proyeksi bila BossFight
  dipakai untuk penilaian kompetitif di masa depan. Bila suatu saat kunci harus ditutup
  lagi, cukup ganti `private.bossfight_view` (hapus `answer_keys`) dan klien otomatis
  kembali ke mode legacy per-jawaban tanpa perubahan kode.

## File terkait

- SQL: [migration-bossfight-local-answers.sql](database/migration-bossfight-local-answers.sql)
- Route: [src/lib/server/bossfight.js](../src/lib/server/bossfight.js) (action `refill`, body 256 KiB)
- Klien: [src/lib/student/bossfight-client.js](../src/lib/student/bossfight-client.js)
  (`gradeBossfightAnswer`, `stepBossfightBattle`, draft helpers, `hasBossfightKeys`)
- Arena: [src/components/student/fightboss/BossFightArena.jsx](../src/components/student/fightboss/BossFightArena.jsx)
- Tes: [tests/bossfight-local-answers.test.mjs](../tests/bossfight-local-answers.test.mjs)
  (+ bossfight-client/backend/database)
