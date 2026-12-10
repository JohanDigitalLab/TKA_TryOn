# Aplikasi Mobile Siswa (`/m`) + Android (Capacitor)

Aplikasi Android siswa adalah route `src/app/m/*` di project ini, dibungkus Capacitor (`android/`). Satu code base
dan satu deployment dengan web. Desain: `C:\wamp64\www\genai\AndroidApp\DESIGN.md`.

## Rute

| Rute | Isi |
|---|---|
| `/m/login`, `/m/register` | Masuk / daftar (Supabase Auth, dua kolom kata sandi) |
| `/m/beranda` | CTA langganan, sesi aktif (resume: TRYOUT/EXERCISE/ASSIGNMENT → `/m/ujian`; GAMIFICATION → `/m/boss`, `/m/sahabat`, atau `/m/peta` sesuai `gamification_app`), api semangat 14 hari, status Sahabat Virtual, CTA topik lemah, skor per mapel, Tugas Sekolah, Jadwal TryOut |
| `/m/aktivitas` | Game, Simulasi TKA, Latihan Soal, Perlu Pendalaman (inline) |
| `/m/simulasi`, `/m/latihan` | Mulai sesi (gate akses `loadTryoutAccess`) |
| `/m/ujian?attemptId=` / `?assignmentId=` | CBT; mode ujian Ringan hanya untuk `TRYOUT` |
| `/m/pembahasan?attemptId=` | Pembahasan per soal |
| `/m/review?subject=` | Review per mapel (2 line graph + kompetensi per tema/topik) |
| `/m/riwayat`, `/m/tugas`, `/m/profil` | Riwayat, daftar tugas sekolah, profil |
| `/m/sahabat` | Sahabat Virtual (UI mobile; hook & server action yang sama dengan web) |
| `/m/peta`, `/m/boss` | Petualangan Peta & Boss Fight: komponen web yang sama (layout layar kecil) di `GameShell` |

Struktur: `src/app/m/(auth)`, `(app)` (bottom nav), `(exam)` (tanpa nav), `(game)` (header sticky + scroll area).
Logika murni ada di `src/lib/m/*.mjs` dan diuji di `tests/m-*.test.mjs`.

## Mode ujian Ringan (Simulasi TKA saja)

- `FLAG_SECURE` via plugin `ExamSecure` (`android/.../ExamSecurePlugin.java`, didaftarkan di `MainActivity`).
- Aplikasi ke latar (`visibilitychange` / `@capacitor/app appStateChange`) dihitung sebagai keluar. Keluar ke-3 mengunci
  sesi dan mengirim jawaban otomatis. Hitungan disimpan lokal per attempt (`m-exam-guard:<attemptId>`).
- Tombol Back dikunci selama ujian (history lock + `backButton` native).
- Selama pop-up aktivitas game aktif (pertanyaan BossFight, node/kuis/material/chest MapAdventure, kuis/misi VirtualPet), `useBackNavigationLock` menahan tombol Back pada setiap tekanan (sentinel history dipasang ulang) dengan toast. Saat aktivitas selesai, sentinel dibuang sehingga satu tekanan Back langsung kembali.
  (**Draft SQL, belum diterapkan**: `docs/database/migration-active-attempts-type-app.sql` menambahkan `attempt_type` + `gamification_app` ke payload `get_student_active_attempts()`; tanpa migrasi ini, sesi game tetap diarahkan ke `/m/aktivitas`.)
- Server (**draft SQL, belum diterapkan**: `docs/database/migration-mobile-exam-events.sql`): `log_exam_event` mencatat keluar-aplikasi dan menghitung ke-3 secara resmi; `lock_exam_attempt` menilai jawaban tersimpan lalu mengubah `exam_attempts.status` menjadi `EXPIRED`, sehingga save/submit berikutnya ditolak. Sebelum RPC terpasang, kejadian masuk antrean `localStorage` (`m-exam-events`) dan penguncian memakai submit biasa (hanya di sisi aplikasi). Asumsi SQL yang perlu diverifikasi ada di komentar berkas migrasi.



## Menjalankan

```bash
npm run dev            # web + /m di http://localhost:3000/m
npm run cap:sync       # salin konfigurasi ke android/
npm run cap:open       # buka Android Studio
```

`capacitor.config.json` → `server.url` saat ini `https://tka.temansiswa.com/m` (butuh `/m` ter-deploy). Untuk emulator:
`http://10.0.2.2:3000/m` dan `"cleartext": true`. App memuat halaman dari server (WebView), jadi butuh internet.

## Batasan yang diketahui

- Belum diuji di perangkat/emulator; plugin Java belum dikompilasi (butuh Android Studio).
- Boss Fight membutuhkan migrasi `migration-bossfight-local-answers.sql` aktif (sama dengan web).

- Jadwal TryOut hanya daftar (tanpa pengingat). Notifikasi push (FCM) belum ada.
- Label level per mapel di Beranda/Review memakai RPC `get_competency_level` (cadangan lokal 80/60 bila RPC gagal).
