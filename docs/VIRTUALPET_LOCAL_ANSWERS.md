# VirtualPet: jawaban lokal + submit batch (2026-12-05)

Dokumen ini adalah kontrak terbaru untuk mode **Kuis (KUIZ)**, **HOTS**, dan **Misi Penyelamatan (PENYELAMATAN)** pada VirtualPet, mengikuti pola yang telah lulus tes pada [MAPADVENTURE_LOCAL_ANSWERS.md](MAPADVENTURE_LOCAL_ANSWERS.md). Aturan lama tetap berlaku sebagai fallback untuk server yang belum dimigrasi, dan game lain (MapAdventure, BossFight, tryout/challenge) **tidak diubah**.

## Perubahan perilaku

| Aksi | Sebelum | Sesudah |
|---|---|---|
| Memilih/mengetik jawaban | State React saja (sudah tanpa RPC), hilang saat refresh | State React + `sessionStorage` (`virtualpet-drafts:<attempt_id>`); **tetap tanpa request** dan tahan refresh |
| Navigasi Sebelumnya/Berikutnya | Kursor React, reset ke soal 1 saat remount | Kursor lokal tersimpan di storage ter-scoped attempt; **tanpa request** |
| Submit akhir | RPC `finish` `{attempt_id, answers:[…]}` (sudah batch) | Identik — tetap **satu** RPC batch; payload dibekukan untuk retry identik bila respons ambigu |
| Review jawaban | Klien menghitung benar/salah dari `answer_keys` yang dikirim server (tradeoff lama) | **Records otoritatif server** (`result.review` dari migrasi); tanpa migrasi, review tidak ditampilkan |
| Proyeksi sesi aktif | `session.questions` = pool mentah **termasuk `answer_keys`** (bocor ke klien) | `session.questions` whitelist **tanpa `answer_keys`/`clue`/`explanation`** (SQL baru + `publicState` JS) |
| Feed/adopsi/settings/tips | RPC | Tidak berubah (stok/ledger server tetap otoritatif) |

VirtualPet tidak memiliki timer/lock per soal (sesi "tanpa batas waktu"), sehingga tidak ada aksi `answer`/`timeout`/`next` per-jawaban yang perlu dilonggarkan — kontrak MapAdventure untuk slot terkunci/timeout disiapkan future-proof di `mergeAnswers` dan proyeksi `questions` (`locked`, `is_timeout`, `answer_payload` per slot) tanpa mengubah perilaku kanonis saat ini.

## Kontrak RPC

- Action tetap `bootstrap|settings|adopt|feed|start|finish` (whitelist payload tidak berubah; `finish` = `{attempt_id, answers:[{question_id, answer_payload}]}`, 1..15 jawaban, divalidasi ganda di Next.js `validPayload` dan SQL).
- Otoritas server tidak pernah kalah dari klien:
  - `question_id` di luar pool beku ditolak (`Answer does not belong to frozen question pool`);
  - duplikat soal, jumlah tidak pas, PGK_MA kosong, dan kategori tidak lengkap ditolak **sebelum** `submit_gamification_attempt` dipanggil (sesi tetap `IN_PROGRESS`);
  - nilai, skor, dan reward dihitung server dari snapshot beku; payload skor/reward klien ditolak;
  - replay `finish` pada sesi selesai mengembalikan **result beku yang sama** tanpa reward/log ganda (idempoten).
- `private.virtualpet_state(uuid)` (migrasi baru) memproyeksikan `session.questions` tanpa `answer_keys`, `clue`, `explanation` — menutup tradeoff lama "kunci dikirim ke klien".
- `finish` menambahkan **`review`** pada result beku: `{question (dengan answer_keys+explanation, tanpa clue), answer_payload, correct, is_timeout}` per soal pool. Kunci hanya terbuka setelah finalisasi.
- `publicState` (Next.js) mem-whitelist field soal sesi aktif dan hanya meneruskan `review` dari result — dua lapis pertahanan terhadap kebocoran kunci.

## Upgrade manual wajib, tidak dijalankan live

1. Prasyarat: `migration-gamification-foundation.sql` + `migration-gamification-common.sql` + `migration-virtualpet.sql` (kanonis) sudah terpasang sesuai urutan [virtualpet-deployment.md](virtualpet-deployment.md).
2. Jalankan [migration-virtualpet-local-answers.sql](database/migration-virtualpet-local-answers.sql) sebagai schema owner, satu transaksi. **Additive dan repeatable**: hanya `CREATE OR REPLACE` tiga fungsi (`private.virtualpet_state(uuid)`, helper no-arg, `public.virtualpet(text,jsonb)`) + REVOKE/GRANT ulang. Tidak ada perubahan tabel, tidak ada rewrite baris pet/inventory/sesi/attempt, tidak ada action/field lama yang dihapus, trigger guard tidak disentuh.
3. Deploy UI/server bersama atau sesudah migrasi. Tanpa migrasi, klien tetap berfungsi penuh: jawaban lokal + submit batch `finish` memang sudah kontrak lama; hanya review berbasis kunci klien yang dihilangkan (result lama tanpa `review` → tombol Review tidak muncul). `publicState` JS tetap memotong `answer_keys` bila server lama mengirimnya.
4. Uji: jawab → refresh tab (draft + kursor kembali), pindah-pindah soal tanpa network, submit akhir (satu request), putuskan koneksi saat submit (draft bertahan, kirim ulang payload identik), resume sesi lama, replay hasil (reward tidak ganda).

## Proteksi yang dipertahankan / ditambahkan

- **Resume lokal**: draft ter-scoped `attempt_id`; `mergeAnswers` memberi otoritas penuh ke record server pada slot `locked`/`is_timeout` (future-proof) dan memprioritaskan draft lokal pada slot terbuka.
- **Rekonsiliasi tanpa replay**: `createVirtualpetClient` menolak perintah paralel; kegagalan `finish` tidak otomatis diulang — pengguna menekan "Kirim ulang" dengan payload beku identik; `submit_gamification_attempt` menolak double-submit.
- **Anti-kecurangan**: nilai/kunci tidak pernah dikirim ke klien aktif (SQL + JS); grading final memakai snapshot beku; payload `finish` menolak field tak dikenal dan override skor/reward.
- **Privasi**: draft hanya di `sessionStorage` (lenyap saat tab ditutup); invalidasi akun/logout (`invalidate` pada `useVirtualpetRoom`) menghapus draft attempt aktif; key terikat `attempt_id` milik user.
- **Stok/ledger server**: `feed`, `adopt`, `settings` tetap RPC penuh — tidak dilonggarkan karena mengubah state server.

## Validasi lokal

- [tests/virtualpet-local-answers.test.mjs](../tests/virtualpet-local-answers.test.mjs) — `validPayload('finish')` berbatas; proyeksi publik memotong kunci/clue (aktif) dan membukanya hanya di review; sanitasi draft storage; `mergeAnswers`; adapter review server; Quiz mounted (jsdom): **nol network per jawaban/navigasi**, satu batch `finish` berisi seluruh jawaban, retry payload identik, cleanup saat terkonfirmasi, resume kursor+draft, slot terkunci server menang atas draft basi.
- [tests/virtualpet-database.test.mjs](../tests/virtualpet-database.test.mjs) — subtest `local-answers upgrade …` menjalankan SQL migrasi **aktual di PGlite** (bukan DB live): instalasi dua kali (repeatable), proyeksi bebas kunci, finish batch sekali jalan + review otoritatif, replay idempoten tanpa log ganda, soal asing/jawaban cacat ditolak dengan sesi tetap `IN_PROGRESS`.
- Suite terdampak disesuaikan: [virtualpet-quiz.test.mjs](../tests/virtualpet-quiz.test.mjs) (draft lokal + isolasi storage antar tes), [virtualpet-client.test.mjs](../tests/virtualpet-client.test.mjs) (kontrak sumber UI: review server-only, `saveDrafts`/`clearDrafts`, tidak ada `gradeVirtualpetAnswer` di komponen). Regresi luas: virtualpet-actions, mapadventure-* (client/actions/database/navigation/popup/quiz-mounted/mounted-lifecycle/auth-lifecycle/conflict/local-answers), gamification-common-database, bossfight-*, maintenance-delete-virtualpet, challenge-timer, material-reader, gamification-access, ui-copy, student-results-summary — semua lulus; ESLint bersih pada berkas yang diubah.

## Batasan

- Review jawaban hanya tersedia setelah migrasi SQL diterapkan (result lama tanpa `review`).
- Sesi lama yang sudah berjalan tetap memakai pool beku miliknya; tidak ada replay/migrasi data.
- Tidak ada perubahan skema tabel; kolom `locked`/`is_timeout`/`answer_payload` per slot sudah diproyeksikan (default aman) untuk kontrak server masa depan tanpa perubahan klien.
