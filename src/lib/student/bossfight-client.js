// Resolve live PvP labels without rewriting authoritative session/history snapshots.
export function bossfightDisplayNames(settings, profileName, savedNames = {}) {
  const pvp = settings.IS_PVP === '1';
  const p1 = savedNames.P1_NAME ?? settings.P1_NAME;
  const p2 = savedNames.P2_NAME ?? settings.P2_NAME;
  return [pvp ? p1?.trim() || profileName : profileName, p2?.trim() || 'Player2'];
}

export function categoryOptions(items = []) {
  return [...new Set(items.flatMap(item => [item.category_label, ...(item.category_options || [])])
    .filter(Boolean).flatMap(label => label.split(/\s*[/|;]\s*/)).map(label => label.trim()).filter(Boolean))];
}
export function normalizeQuestion(q, subject) {
  return { ...q, subject, question: q.text, passage: q.stimulus?.content_text,
    optionDetails: q.options,
    options: (q.options || []).map(o => o.option_text),
    answer: (q.options || []).findIndex(o => (q.answer_keys?.options || []).includes(o.option_code)) };
}
// Kontrak jawaban lokal: seluruh pool outstanding dinormalisasi sekali di klien.
export function normalizeBossfightPool(questions = [], subject = '') {
  return questions.map(q => normalizeQuestion(q, subject));
}
// Mode lokal aktif hanya bila SEMUA slot outstanding membawa kunci (sesi pasca
// migration-bossfight.sql). Pool sesi lama tanpa kunci → fallback alur legacy per-jawaban.
export function hasBossfightKeys(questions = []) {
  return questions.length > 0 && questions.every(q => q.answer_keys &&
    (Array.isArray(q.answer_keys.options) ||
      (q.answer_keys.categories && typeof q.answer_keys.categories === 'object')));
}
// Verifikasi klien identik private.gamification_grade_frozen (kode opsi terurut unik;
// kategori case-insensitive terhadap label; PGK_KATEGORI wajib lengkap). null = tanpa kunci.
export function gradeBossfightAnswer(question, payload) {
  const keys = question?.answer_keys;
  if (!keys) return null;
  if (question.type === 'PGK_KATEGORI') {
    const answers = payload?.category_answers || {};
    const cats = keys.categories || {};
    const norm = value => String(value ?? '').trim().toUpperCase();
    const items = question.category_items || [];
    return items.length > 0 && items.every(item =>
      norm(cats[item.item_number]) !== '' && norm(answers[item.item_number]) === norm(cats[item.item_number]));
  }
  const selected = [...(payload?.option_codes || [])].sort();
  const expected = [...(keys.options || [])].sort();
  if (question.type === 'PG_TUNGGAL' && selected.length !== 1) return false;
  return expected.length > 0 && selected.length === expected.length &&
    selected.every((code, index) => code === expected[index]);
}
export function computeBossfightFiftyFifty(question) {
  if (!question) return { eliminatedOptions: [], eliminatedStatements: [] };
  if (question.type === 'PGK_KATEGORI') {
    const items = question.category_items || [];
    if (items.length < 2) return { eliminatedOptions: [], eliminatedStatements: [] };
    const count = Math.min(Math.max(1, Math.floor(items.length / 2)), items.length - 1);
    return {
      eliminatedOptions: [],
      eliminatedStatements: items.slice(0, count).map(item => String(item.item_number)),
    };
  }
  const options = question.options || [];
  const keys = new Set(question.answer_keys?.options || []);
  const wrong = options.filter(option => !keys.has(option.option_code));
  if (options.length <= 1 || wrong.length <= 0) {
    return { eliminatedOptions: [], eliminatedStatements: [] };
  }
  const count = question.type === 'PG_TUNGGAL'
    ? Math.max(1, Math.floor(wrong.length / 2))
    : Math.min(Math.floor(options.length / 2), wrong.length);
  return {
    eliminatedOptions: wrong.slice(0, Math.max(0, count)).map(option => option.option_code),
    eliminatedStatements: [],
  };
}
// Rekonstruksi deterministik aturan server (heal/kombo/HP/terminal) di klien.
// actor 0-based (pemain aktif), limited = mode "Maksimal jumlah soal" dan soal
// terakhir dari pool saat ini. Damage/kritis mengikuti SQL: benar 20 (30 bila kombo>=3),
// salah/timeout self-damage 20; heal +20 maks 100 sekali per pemain sebelum jawaban.
export function stepBossfightBattle(state, { ok, heal, actor, lastInPool, limited }) {
  const hp = [...state.hp];
  const combo = [...state.combo];
  const healed = [...(state.healed || [false, false])];
  if (heal && !healed[actor]) { healed[actor] = true; hp[actor] = Math.min(100, hp[actor] + 20); }
  // target = pihak yang KEHILANGAN HP (lawan saat benar, diri sendiri saat salah),
  // identik dengan konvensi umpan balik arena lama.
  const victim = ok ? 1 - actor : actor;
  let correct = state.correct;
  let damaged;
  if (ok) {
    correct += 1;
    combo[actor] += 1;
    const before = hp[victim];
    hp[victim] = Math.max(0, before - (combo[actor] >= 3 ? 30 : 20));
    damaged = before - hp[victim];
  } else {
    combo[actor] = 0;
    const before = hp[victim];
    hp[victim] = Math.max(0, before - 20);
    damaged = before - hp[victim];
  }
  const terminal = hp[0] === 0 || hp[1] === 0 || (!!limited && !!lastInPool);
  return { hp, combo, correct, healed, terminal, target: victim, damage: damaged, critical: ok && combo[actor] >= 3 };
}
// Draft lokal ter-scoped attempt id (tahan refresh; sessionStorage lenyap saat tab
// ditutup, dan sweep akun membuang milik pengguna lain). `records` menyimpan snapshot
// soal + payload final agar finish dapat direkonstruksi tanpa request per jawaban;
// `sent` = jumlah record yang sudah diakui server (retry tidak menduplikasi).
const DRAFT_PREFIX = 'bossfight-drafts:';
const LEGACY_REVIEW_PREFIX = 'bossfight-review-';
export function draftKey(attemptId) { return `${DRAFT_PREFIX}${attemptId}`; }
function validRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    typeof value.question_id === 'string' &&
    value.payload && typeof value.payload === 'object' && !Array.isArray(value.payload) &&
    typeof value.is_timeout === 'boolean' && typeof value.heal === 'boolean' &&
    typeof value.correct === 'boolean' && value.question && typeof value.question === 'object';
}
export function loadBossfightDraft(attemptId) {
  if (!attemptId) return null;
  try {
    const parsed = JSON.parse(sessionStorage.getItem(draftKey(attemptId)) || 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (parsed.attempt_id !== attemptId) return null;
    const records = Array.isArray(parsed.records) ? parsed.records.filter(validRecord) : [];
    const hp = Array.isArray(parsed.battle?.hp) && parsed.battle.hp.length === 2 &&
      parsed.battle.hp.every(v => Number.isFinite(v) && v >= 0 && v <= 100) ? parsed.battle.hp : null;
    const combo = Array.isArray(parsed.battle?.combo) && parsed.battle.combo.length === 2 &&
      parsed.battle.combo.every(v => Number.isInteger(v) && v >= 0) ? parsed.battle.combo : null;
    const healed = Array.isArray(parsed.battle?.healed) && parsed.battle.healed.length === 2 &&
      parsed.battle.healed.every(v => typeof v === 'boolean') ? parsed.battle.healed : [false, false];
    const correct = Number.isInteger(parsed.battle?.correct) && parsed.battle.correct >= 0 ? parsed.battle.correct : null;
    const sent = Number.isInteger(parsed.sent) && parsed.sent >= 0 && parsed.sent <= records.length ? parsed.sent : 0;
    if (!hp || !combo || correct === null || records.length === 0) return null;
    return { user: typeof parsed.user === 'string' ? parsed.user : '', attempt_id: attemptId,
      battle: { hp, combo, correct, healed }, records, sent, pending_heal: parsed.pending_heal === true };
  } catch { return null; }
}
export function saveBossfightDraft(attemptId, value) {
  if (!attemptId) return;
  try { sessionStorage.setItem(draftKey(attemptId), JSON.stringify(value)); } catch { /* Ketahanan refresh bersifat opsional. */ }
}
// Cari draft milik user tertentu (satu attempt aktif per user dijamin server;
// sweep menjaga tab yang dipakai bergantian antar akun).
export function findBossfightDraft(userId) {
  if (!userId) return null;
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (!key || !key.startsWith(DRAFT_PREFIX)) continue;
      const draft = loadBossfightDraft(key.slice(DRAFT_PREFIX.length));
      if (draft && draft.user === userId) return draft;
    }
  } catch { /* Abaikan storage tidak tersedia. */ }
  return null;
}
export function clearBossfightDraft(attemptId) {
  if (!attemptId) return;
  try {
    sessionStorage.removeItem(draftKey(attemptId));
    sessionStorage.removeItem(`${LEGACY_REVIEW_PREFIX}${attemptId}`);
  } catch { /* Abaikan storage tidak tersedia. */ }
}
// Akun berganti di tab yang sama: buang draft/review milik pengguna lain (best-effort).
export function clearStaleBossfightDrafts(userId) {
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (!key || (!key.startsWith(DRAFT_PREFIX) && !key.startsWith(LEGACY_REVIEW_PREFIX))) continue;
      let owner = '';
      try { owner = JSON.parse(sessionStorage.getItem(key) || '{}')?.user ?? ''; } catch { owner = ''; }
      // Format review lama (array tanpa pemilik) dianggap milik akun lain: dibuang.
      if (owner !== userId) sessionStorage.removeItem(key);
    }
  } catch { /* Abaikan storage tidak tersedia. */ }
}
// Bentuk records untuk RPC batch/finish (payload beku saat jawaban diberikan).
export function bossfightServerRecords(records = []) {
  return records.map(r => ({ question_id: r.question_id, answer_payload: r.payload,
    is_timeout: r.is_timeout, heal: r.heal }));
}
export function answerPayload(q, selection) {
  if (q.type === 'PGK_KATEGORI') return { category_answers: { ...selection } };
  const indexes = Array.isArray(selection) ? selection : [selection];
  return { option_codes: indexes.map(i => q.options[i].option_code).sort() };
}
export function createBossfightClient(getToken, fetcher = fetch) {
  return async function request(payload) {
    const token = await getToken();
    if (!token) throw new Error('Sesi berakhir. Silakan login kembali.');
    const response = await fetcher('/api/bossfight', {
      method: payload ? 'POST' : 'GET', cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, ...(payload ? { 'Content-Type': 'application/json' } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Gagal menghubungi BossFight.');
    return body.data;
  };
}
