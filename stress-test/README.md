# Panduan Stress Test CBT TKA_TryOn (10.000 User Simultan)

Skenario yang disimulasikan (sesuai alur aplikasi nyata):

1. **Login** 10.000 user distinct `test-user-0001@jejakku.id` … `test-user-10000@jejakku.id` via Supabase Auth (`POST /auth/v1/token?grant_type=password`).
2. **Mulai tryout** → RPC `get_student_subjects` lalu `start_tka_tryout` (sama seperti `/student/tryout` dan `/m/start-session`).
3. **Menyimpan jawaban acak** selama ±5 menit → RPC `save_tka_answer` tiap 4–12 detik (sleep pikir acak).
4. **Submit serentak** setelah 5 menit → RPC `submit_tka_attempt` pada jam dinding global `SUBMIT_AT` + jitter ≤8 detik.

## Framework & Platform (open source, self-hosted)

| Komponen | Pilihan | Alasan |
|---|---|---|
| Load generator | **k6** (Grafana k6, MIT) | Go binary tunggal, efisien untuk 10k VU lama (idle+sleep), skrip JS, threshold bawaan. Alternatif: Locust (Python, GUI) tapi boros memori untuk 10k user idle. |
| Orchestration multi-mesin | **k6 `distributed-executors` / split `USER_START`–`USER_END`** | 10k VU aktif ±5–8 menit butuh ~4–8 GB RAM total; bagi ke 2–4 mesin/VPS. |
| Monitoring server | **Supabase Dashboard** (Logs, PG Insights) + **Vercel Analytics/Logs** | Tanpa infra tambahan. Opsional self-hosted: k6 → InfluxDB + Grafana via Docker Compose. |
| Data test | SQL [`docs/database/migration-perf-test-users.sql`](../docs/database/migration-perf-test-users.sql) | Sudah tersedia: `test_create_users(10000)` (password `2wsxZAQ!`) dan `test_destroy_users()`. |

> Catatan penting: yang di-stress adalah **Supabase (Auth + PostgREST + Postgres)**, bukan Vercel. Halaman Next.js di Vercel bersifat statis/ISR dan tidak dilalui RPC. Set `INCLUDE_PAGES=1` + `APP_ORIGIN` hanya bila ingin ikut membebani Vercel (perhatikan limit CPU/function invocation Vercel Pro).

## Step-by-Step

### 1. Siapkan akun test (10.000)

Jalankan di **Supabase SQL Editor** sebagai super admin (login dulu di app), atau panggil RPC:

```sql
select public.test_create_users(10000);
-- password semua akun: 2wsxZAQ!
```

Pastikan:
- `email_confirmed_at` sudah di-set (skrip SQL sudah melakukannya) — RPC tryout mensyaratkan email terkonfirmasi.
- Ada **`tka_configurations`** aktif untuk jenjang `sd`/`smp` dengan cukup soal `PUBLISHED`, karena user test dibuat random sd/smp. Cek: `select education_level, total_questions from public.tka_configurations;`
- `profiles.education_level` terisi (sudah ditangani skrip).

### 2. Install k6

- Windows: `winget install k6` atau unduh dari https://grafana.com/oss/k6/
- VPS Linux: `curl -fsSL https://raw.githubusercontent.com/grafana/k6/master/install.sh | sh`

### 3. (Opsional) matikan rate-limit sementara & kabari Supabase

- Supabase Auth punya rate limit per-IP untuk login (default ~30/menit). Untuk 10k login dari IP yang sama, **hubungi/atur via dashboard** atau sebar generator ke beberapa IP. Alternatif paling praktis: **login di-distribusi ke 4 mesin** (lihat langkah 5).
- Naikkan connection pool: gunakan **transaction mode (PgBouncer)** URL Supabase (`db.<region>.pooler.supabase.com:6543`) bila project Support Tier memungkinkan; PostgREST sudah memakai pooler.
- Set `SUBMIT_AT` di luar jam sibuk; siapkan rollback via `test_destroy_users()`.

### 4. Smoke test dulu (20 user, 1 menit)

PowerShell (dari folder `TKA_TryOn`):

```powershell
$env:SUPABASE_URL = "https://<project-ref>.supabase.co"
$env:API_KEY      = "<anon/publishable key>"
$env:TEST_PASSWORD= "2wsxZAQ!"
$env:SMOKE        = "1"
k6 run stress-test/k6/cbt-stress.js
```

Validasi: login 200, `start_tka_tryout` mengembalikan `attempt_id` + `questions`, save & submit hijau.

### 5. Jalankan full run 10.000 user

Tentukan jam submit global (mis. 15 menit dari sekarang, UTC ISO-8601) lalu jalankan **paralel di 4 mesin/VPS** (Windows/Linux), masing-masing 2.500 user:

```powershell
# mesin A
$env:SUBMIT_AT = (Get-Date).ToUniversalTime().AddMinutes(15).ToString("o")
$env:USER_START=1;     $env:USER_END=2500
$env:RAMP="5m"
k6 run stress-test/k6/cbt-stress.js

# mesin B: USER_START=2501 USER_END=5000  (SUBMIT_AT harus identik!)
# mesin C: USER_START=5001 USER_END=7500
# mesin D: USER_START=7501 USER_END=10000
```

Linux: `export SUBMIT_AT="2026-12-11T08:15:00.000Z"` (salin string yang sama persis ke semua mesin).

Timeline yang terjadi:
- Menit 0–5: gelombang login + `start_tka_tryout` (ramp 5m → ±33 login/detik agregat).
- Menit 5–15: tiap user menyimpan jawaban tiap 4–12 detik (±10k save RPC per ±8 detik agregat ≈ 1.200–2.500 req/menit).
- Pada `SUBMIT_AT`: ±10.000 `submit_tka_attempt` dalam jendela ±8 detik — ini **momen kritis** (grading + update `student_competency` + `tryout_counter` dalam satu transaksi; perhatikan lock contention & connection pool).

### 6. Amati selama run

- **Supabase Dashboard → Database → Logs / Query Performance**: tunggu `lock_timeout`, `deadlock_detected`, koneksi habis (`FATAL: remaining connection slots`).
- **Auth → Logs**: rate limit `429`.
- **Vercel → Metrics**: hanya relevan bila `INCLUDE_PAGES=1`.
- k6 mencetak threshold gagal secara real-time; hasil lengkap ke `stress-test/results/summary.json`.

### 7. Bersihkan data

```sql
select public.test_destroy_users();
```

## Kriteria Sukses (suggested SLO)

| Metrik | Target |
|---|---|
| Login error rate | < 1% |
| `start_tka_tryout` p95 | < 3 s |
| `save_tka_answer` p95 / error | < 2 s / < 2% |
| `submit_tka_attempt` p95 | < 5 s, tidak ada gagal permanen |
| Deadlock di Postgres | 0 |
| Jawaban hilang | 0 (cek `exam_attempt_answers` = jumlah save sukses) |

## Tuning yang Mungkin Perlu Setelah Run Pertama

- **Lock contention saat submit serentak**: `submit_tka_attempt` mengunci baris `exam_attempts` + update `profiles` + recalc competency. Jika p99 submit jebol, pertimbangkan queue/batch atau perluas `connection_pool`, atau naikkan instance Supabase.
- **Rate limit login**: sebar `USER_START/END` ke lebih banyak mesin/IP, atau perpanjang `RAMP`.
- **Batas memori k6**: ±10–15 MB per 1.000 VU idle; 2.500 VU/mesin sangat aman.

## File

- [`stress-test/k6/cbt-stress.js`](k6/cbt-stress.js) — skrip k6.
- [`docs/database/migration-perf-test-users.sql`](../docs/database/migration-perf-test-users.sql) — pembuat/penghapus 10k akun test.
