import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';

// 1. Load 10.000 akun dari users.json (hemat memori)
const users = new SharedArray('users', function () {
  return JSON.parse(open('./users.json'));
});

export const options = {
  scenarios: {
    cbt_simulation: {
      executor: 'per-vu-iterations',
      vus: Number(__ENV.VUS) || 10,
      iterations: 1,    // 1 VU = 1 siklus ujian penuh
      maxDuration: '10m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],   // Target error rate < 5%
    http_req_duration: ['p(95)<3000'], // Target 95% request < 3 detik
  },
};

const SUPABASE_URL = 'https://xhuceetgvzcnoiwvbrdu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_14uWkGtdj0MfE8AgnXZnxg_8NPOzzI9';

// Sesuaikan dengan tka_code yang ingin diuji (misal: dari get_student_subjects)
const TKA_CODE = __ENV.TKA_CODE || 'TKA-BI-SD';

function logIfError(stepName, res) {
  if (res.status < 200 || res.status >= 300) {
    if (__VU <= 20) {
      console.error(`[VU ${__VU}] ${stepName} FAIL (${res.status}): ${res.body}`);
    }
  }
}

function buildAnswerPayload(question) {
  const qType = question.question_type || question.type;
  const optionsList = ['A', 'B', 'C', 'D'];

  if (qType === 'PGK_KATEGORI') {
    const categoryAnswers = {};
    const items = question.category_items || [];

    items.forEach((item, idx) => {
      const key = String(item.item_number || idx + 1);
      // Pecah "Tepat / Tidak tepat" menjadi ["Tepat", "Tidak tepat"]
      const choices = item.category_label
        ? item.category_label.split('/').map((s) => s.trim())
        : ['Benar', 'Salah'];
      categoryAnswers[key] = choices[Math.floor(Math.random() * choices.length)];
    });

    return {
      option_codes: [],
      category_answers: categoryAnswers,
    };
  }

  if (qType === 'PGK_MA') {
    // Pilih 2 opsi acak untuk pilihan ganda kompleks
    return {
      option_codes: ['A', 'C'],
      category_answers: {},
    };
  }

  // Default: PG_TUNGGAL
  return {
    option_codes: [optionsList[Math.floor(Math.random() * optionsList.length)]],
    category_answers: {},
  };
};

export default function () {
  const user = users[(__VU - 1) % users.length];

  // ==========================================
  // 1. LOGIN
  // ==========================================
  const loginRes = http.post(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    JSON.stringify({
      email: user.email,
      password: user.password,
      gotrue_meta_security: {},
    }),
    {
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      tags: { step: 'login' },
    }
  );

  logIfError('LOGIN', loginRes);

  const loginOk = check(loginRes, {
    'login status 200': (r) => r.status === 200,
    'has access_token': (r) => !!r.json('access_token'),
  });
  if (!loginOk) return;

  const token = loginRes.json('access_token');
  const rpcHeaders = {
    'Content-Type': 'application/json',
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${token}`,
  };

  // ==========================================
  // 2. START CBT TRYOUT
  // ==========================================
  const startRes = http.post(
    `${SUPABASE_URL}/rest/v1/rpc/start_tka_tryout`,
    JSON.stringify({ p_tka_code: TKA_CODE }),
    { headers: rpcHeaders, tags: { step: 'start_tryout' } }
  );

  logIfError('START', startRes);

  check(startRes, { 'start tryout 200': (r) => r.status === 200 });
  if (startRes.status !== 200) return;

  const startData = startRes.json();
  //console.log('START RESPONSE:', JSON.stringify(startData));

  const attemptType =
    (startData.existing_session && startData.existing_session.attempt_type) ||
    startData.attempt_type ||
    'TRYOUT';

  const saveRpc =
    attemptType === 'EXERCISE' || attemptType === 'ASSIGNMENT'
      ? 'save_exercise_answer'
      : 'save_tka_answer';

  const submitRpc =
    attemptType === 'EXERCISE' || attemptType === 'ASSIGNMENT'
      ? 'submit_exercise_attempt'
      : 'submit_tka_attempt';

  const attemptId =
    startData.attempt_id ||
    (startData.existing_session && startData.existing_session.attempt_id);

  if (!attemptId) return;

  // ==========================================
  // 3. LOAD SOAL (RESUME EXAM ATTEMPT)
  // ==========================================
  const resumeRes = http.post(
    `${SUPABASE_URL}/rest/v1/rpc/resume_exam_attempt`,
    JSON.stringify({ p_attempt_id: attemptId }),
    { headers: rpcHeaders, tags: { step: 'resume_exam' } }
  );

  logIfError('RESUME', resumeRes);

  check(resumeRes, { 'resume exam 200': (r) => r.status === 200 });
  if (resumeRes.status !== 200) return;

  const resumeData = resumeRes.json();
  const questions = resumeData.questions || [];
  if (questions.length === 0) return;

  // ==========================================
  // 4. SIMULASI UJIAN 5 MENIT (RANDOM SAVE ANSWER)
  // ==========================================
  const testDurationSeconds = 300; // 5 menit
  const startTime = Date.now();
  const optionsList = ['A', 'B', 'C', 'D'];

  while ((Date.now() - startTime) / 1000 < testDurationSeconds) {
    // Jeda acak antar simpan jawaban (15 - 35 detik)
    const randomWait = Math.floor(Math.random() * 20) + 15;
    sleep(randomWait);

    if ((Date.now() - startTime) / 1000 >= testDurationSeconds) break;

    const randomQuestion = questions[Math.floor(Math.random() * questions.length)];
    const questionId = randomQuestion.question_id || randomQuestion.id;
    const randomOption = optionsList[Math.floor(Math.random() * optionsList.length)];

    const saveRes = http.post(
      `${SUPABASE_URL}/rest/v1/rpc/${saveRpc}`,
      JSON.stringify({
        p_attempt_id: attemptId,
        p_question_id: questionId,
	p_answer_payload: buildAnswerPayload(randomQuestion),
      }),
      { headers: rpcHeaders, tags: { step: 'save_answer' } }
    );

    logIfError('SAVE', saveRes);

    // Di dalam loop save_tka_answer:
    //if (saveRes.status !== 200) {
    //  console.log(`SAVE FAIL [${saveRes.status}]: ${saveRes.body}`);
    //  console.log('QUESTION STRUCT:', JSON.stringify(randomQuestion));
    //}

    check(saveRes, { 'save answer 200': (r) => r.status === 200 });
  }

  // ==========================================
  // 5. SUBMIT HASIL TEST
  // ==========================================
  const submitRes = http.post(
    `${SUPABASE_URL}/rest/v1/rpc/${submitRpc}`,
    JSON.stringify({ p_attempt_id: attemptId }),
    { headers: rpcHeaders, tags: { step: 'submit_test' } }
  );

  logIfError('SUBMIT', submitRes);

  // Setelah submit_tka_attempt:
  //if (submitRes.status !== 200) {
  //  console.log(`SUBMIT FAIL [${submitRes.status}]: ${submitRes.body}`);
  //}

  check(submitRes, { 'submit test 200': (r) => r.status === 200 });
}

