// Stress test CBT TKA_TryOn — 10.000 user simultan (login -> start tryout -> 5 menit
// menyimpan jawaban acak -> submit serentak).
//
// Target: Supabase (Auth + PostgREST RPC). Vercel hanya dilibatkan bila
// INCLUDE_PAGES=1 (fetch halaman HTML).
//
// Cara pakai singkat (lihat stress-test/README.md untuk panduan lengkap):
//   $env:SUPABASE_URL="https://xxxx.supabase.co"
//   $env:API_KEY="eyJ..."            # anon / publishable key
//   $env:TEST_PASSWORD="2wsxZAQ!"
//   $env:TOTAL_USERS="10000"
//   $env:SUBMIT_AT=(Get-Date).AddMinutes(8).ToUniversalTime().ToString("o")
//   k6 run stress-test/k6/cbt-stress.js
//
// Mode smoke (20 user, 60 detik):
//   $env:SMOKE="1"; k6 run stress-test/k6/cbt-stress.js
//
// Distribusi multi-mesin: set USER_START / USER_END per mesin, mis.
//   mesin A: USER_START=1     USER_END=2500
//   mesin B: USER_START=2501  USER_END=5000  (dst), dengan SUBMIT_AT yang sama.

import http from "k6/http";
import { check, sleep } from "k6";
import exec from "k6/execution";
import { randomInt } from "k6/util/random";

// ---------------------------------------------------------------------------
// Konfigurasi via environment
// ---------------------------------------------------------------------------
const BASE = __ENV.SUPABASE_URL;
const API_KEY = __ENV.API_KEY;
const TEST_PASSWORD = __ENV.TEST_PASSWORD || "2wsxZAQ!";
const USER_START = Number(__ENV.USER_START || 1);
const USER_END = Number(__ENV.USER_END || __ENV.TOTAL_USERS || 10000);
const SMOKE = __ENV.SMOKE === "1";
const INCLUDE_PAGES = __ENV.INCLUDE_PAGES === "1";
const APP_ORIGIN = __ENV.APP_ORIGIN || ""; // mis. https://tka-tryon.vercel.app
const EMAIL_DOMAIN = __ENV.EMAIL_DOMAIN || "jejakku.id";
const JENJANG_FILTER = (__ENV.JENJANG || "").toLowerCase(); // "sd" | "smp" | "sma" | "" (semua)

// Batas waktu submit global (ISO-8601). Semua user "menyelesaikan ujian" dan
// submit pada jam dinding ini +/- jitter, sehingga mensimulasikan submit serentak.
// Default bila tidak diset: ~5 menit sejak VU mulai (submit tidak serentak global).
const SUBMIT_AT = __ENV.SUBMIT_AT ? Date.parse(__ENV.SUBMIT_AT) : null;
const EXAM_SECONDS = Number(__ENV.EXAM_SECONDS || 300); // durasi simulasi ujian (5 menit)
const SUBMIT_JITTER_MS = Number(__ENV.SUBMIT_JITTER_MS || 8000); // sebar submit 0..8 detik
const SAVE_MIN = Number(__ENV.SAVE_MIN || 4); // jeda antar-save (detik)
const SAVE_MAX = Number(__ENV.SAVE_MAX || 12);

if (!BASE || !API_KEY) {
  throw new Error("Wajib set SUPABASE_URL dan API_KEY (anon/publishable key).");
}

const TOTAL_VUS = USER_END - USER_START + 1;
const RAMP_DURATION = __ENV.RAMP || "3m";

export const options = {
  scenarios: {
    cbt: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: SMOKE
        ? [
            { duration: "15s", target: 20 },
            { duration: "1m", target: 20 },
            { duration: "10s", target: 0 },
          ]
        : [
            { duration: RAMP_DURATION, target: TOTAL_VUS }, // login + start tryout bergelombang
            { duration: "1m", target: TOTAL_VUS }, // menjaga VUs tetap hidup selama ujian
            { duration: "30s", target: 0 }, // drain setelah submit
          ],
      exec: "cbtSession",
      tags: { scenario: "cbt" },
    },
  },
  thresholds: {
    "http_req_failed{api:login}": ["rate<0.01"],
    "http_req_failed{api:subjects}": ["rate<0.01"],
    "http_req_failed{api:start}": ["rate<0.01"],
    "http_req_failed{api:save}": ["rate<0.02"],
    "http_req_failed{api:submit}": ["rate<0.01"],
    "http_req_duration{api:login}": ["p(95)<2000"],
    "http_req_duration{api:start}": ["p(95)<3000"],
    "http_req_duration{api:save}": ["p(95)<2000"],
    "http_req_duration{api:submit}": ["p(95)<5000"],
  },
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

// ---------------------------------------------------------------------------
// Helper HTTP
// ---------------------------------------------------------------------------
function userEmail(n) {
  return `test-user-${String(n).padStart(4, "0")}@${EMAIL_DOMAIN}`;
}

function baseHeaders() {
  return { apikey: API_KEY, "Content-Type": "application/json" };
}

function authHeaders(token) {
  return { ...baseHeaders(), Authorization: `Bearer ${token}` };
}

function rpc(token, name, payload, apiTag) {
  const res = http.post(`${BASE}/rest/v1/rpc/${name}`, JSON.stringify(payload), {
    headers: authHeaders(token),
    tags: { api: apiTag || name },
  });
  return res;
}

function login(email, password) {
  const res = http.post(
    `${BASE}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email, password }),
    { headers: baseHeaders(), tags: { api: "login" } },
  );
  return res;
}

// Pilih konfigurasi TKA pertama yang tersedia (opsional difilter per jenjang).
function pickTkaCode(subjectsPayload) {
  const subjects = Array.isArray(subjectsPayload) ? subjectsPayload : [];
  for (const s of subjects) {
    const cfg = s?.configuration;
    if (cfg?.tka_code) {
      if (JENJANG_FILTER && String(cfg.education_level || s.education_level || "").toLowerCase() !== JENJANG_FILTER) continue;
      return cfg.tka_code;
    }
  }
  return null;
}

// Bangun payload jawaban sesuai kontrak app: { option_codes: [], category_answers: {} }
function buildAnswer(q) {
  const items = Array.isArray(q.category_items) ? q.category_items : [];
  const options = Array.isArray(q.options) ? q.options : [];
  if ((q.question_type === "PGK_KATEGORI" || options.length === 0) && items.length > 0) {
    const categoryAnswers = {};
    for (const it of items) categoryAnswers[String(it.item_number)] = it.category_label;
    return { option_codes: [], category_answers: categoryAnswers };
  }
  if (options.length > 0) {
    return { option_codes: [options[randomInt(0, options.length)].option_code], category_answers: {} };
  }
  return { option_codes: ["A"], category_answers: {} };
}

function waitUntil(ts) {
  let remain = ts - Date.now();
  while (remain > 0) {
    sleep(Math.min(remain, 4000) / 1000);
    remain = ts - Date.now();
  }
}

// ---------------------------------------------------------------------------
// Skenario utama: 1 VU = 1 user = 1 sesi ujian penuh
// ---------------------------------------------------------------------------
export function cbtSession() {
  // Satu VU hanya menjalankan satu user (satu iterasi penuh).
  if (exec.vu.iterationInInstance > 0) {
    sleep(1);
    return;
  }
  const userNo = USER_START + exec.vu.idInTest - 1;
  if (userNo > USER_END) {
    sleep(1);
    return;
  }
  const email = userEmail(userNo);

  // 0) (opsional) muat halaman app — hanya relevan untuk menguji Vercel/SSR.
  if (INCLUDE_PAGES && APP_ORIGIN) {
    http.get(`${APP_ORIGIN}/m/login`, { tags: { api: "page" } });
  }

  // 1) Login
  const loginRes = login(email, TEST_PASSWORD);
  if (!check(loginRes, { "login 200": (r) => r.status === 200 })) return;
  const token = loginRes.json("access_token");
  if (!token) return;

  // 2) Ambil mapel + kode TKA (sama seperti /student/tryout & /m start-session)
  const subjectsRes = rpc(token, "get_student_subjects", {}, "subjects");
  if (!check(subjectsRes, { "subjects 200": (r) => r.status === 200 })) return;
  const tkaCode = pickTkaCode(subjectsRes.json());
  if (!tkaCode) {
    console.warn(`${email}: tidak ada konfigurasi TKA tersedia (cek tka_configurations + jenjang).`);
    return;
  }

  // 3) Mulai tryout
  const startRes = rpc(token, "start_tka_tryout", { p_tka_code: tkaCode }, "start");
  if (!check(startRes, { "start 200": (r) => r.status === 200 })) return;
  const attempt = startRes.json();
  const attemptId = attempt?.attempt_id;
  const questions = Array.isArray(attempt?.questions) ? attempt.questions : [];
  if (!check(startRes, { "attempt valid": () => Boolean(attemptId) && questions.length > 0 })) return;

  // 4) Ujian: simpan jawaban acak dengan jeda pikir 4-12 detik sampai mendekati SUBMIT_AT
  const sessionStart = Date.now();
  const globalDeadline = SUBMIT_AT || sessionStart + EXAM_SECONDS * 1000;
  const stopSavingAt = globalDeadline - 15000; // sisakan waktu untuk menunggu & submit
  let saves = 0;
  while (Date.now() < stopSavingAt) {
    const q = questions[randomInt(0, questions.length)];
    const saveRes = rpc(token, "save_tka_answer", {
      p_attempt_id: attemptId,
      p_question_id: q.question_id,
      p_answer_payload: buildAnswer(q),
    }, "save");
    check(saveRes, { "save ok": (r) => r.status === 200 || r.status === 201 });
    saves += 1;
    sleep(randomInt(SAVE_MIN, SAVE_MAX));
  }

  // 5) Submit serentak (deadline global + jitter kecil)
  waitUntil(globalDeadline + randomInt(0, SUBMIT_JITTER_MS));
  const submitRes = rpc(token, "submit_tka_attempt", { p_attempt_id: attemptId }, "submit");
  check(submitRes, { "submit ok": (r) => r.status === 200 });
}

export function handleSummary(data) {
  return {
    "stress-test/results/summary.json": JSON.stringify(data, null, 2),
    stdout: textSummary(data),
  };
}

function textSummary(data) {
  const m = data.metrics || {};
  const lines = ["\n=== RINGKASAN STRESS TEST CBT ==="];
  for (const [name, metric] of Object.entries(m)) {
    if (metric.type === "trend" || (metric.p95 !== undefined && metric.avg !== undefined)) {
      lines.push(`${name}: avg=${Math.round(metric.avg)}ms p95=${Math.round(metric.p95)}ms max=${Math.round(metric.max ?? 0)}ms`);
    } else if (metric.type === "rate" || metric.rate !== undefined) {
      lines.push(`${name}: ${(metric.rate * 100).toFixed(2)}%`);
    } else if (metric.type === "counter" || metric.count !== undefined) {
      lines.push(`${name}: ${metric.value ?? metric.count}`);
    }
  }
  return lines.join("\n");
}
