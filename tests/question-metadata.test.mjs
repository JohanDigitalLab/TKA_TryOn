import test from 'node:test';
import assert from 'node:assert/strict';
import { createEditorData, currentVersion, normalizeEditorPayload, validateEditor } from '../src/lib/admin/question-editor.mjs';
import { validateEstimate, metadataPayload, metadataFailure, saveMetadataRevision, METADATA_CONTRACT } from '../src/lib/admin/question-metadata.mjs';
import { QUESTION_LIST_SELECT, QUESTION_SELECT, pagination, listQuery, fetchQuestionDetail } from '../src/lib/admin/question-query.mjs';

const id = '11111111-1111-4111-8111-111111111111';
function fixture(type = 'PG_TUNGGAL') {
  const version = { id: 'latest', version_number: 3, is_current: false, question_text: ' Soal baru ', instruction: ' Instruksi ', explanation: ' Bahasan ', clue: ' Petunjuk ', estimate_minutes: 2,
    question_options: [{ option_order: 2, option_code: ' B ', option_text: ' Tidak ', is_correct: false }, { option_order: 1, option_code: ' A ', option_text: ' Ya ', is_correct: true }],
    question_category_items: [{ item_number: 2, item_text: ' Dua ', category_label: ' Sesuai / Tidak Sesuai ', correct_category: 'Tidak Sesuai' }, { item_number: 1, item_text: ' Satu ', category_label: ' Sesuai / Tidak Sesuai ', correct_category: 'Sesuai' }],
    question_stimuli: { title: ' Stimulus ', content_text: ' Teks ', stimulus_type: 'TEKS', usage_rights: 'ORISINAL' } };
  return { id, question_type: type, theme: ' Tema lama ', topic: ' Topik legacy ', question_versions: [{ version_number: 1, is_current: true, question_text: 'Terbit' }, version] };
}

for (const type of ['PG_TUNGGAL', 'PGK_MA', 'PGK_KATEGORI']) {
  test(`roundtrip metadata dan konten ${type} memakai latest bukan published, tanpa mutasi fixture`, () => {
    const question = fixture(type), before = structuredClone(question);
    const form = createEditorData(question, currentVersion(question));
    assert.equal(validateEditor(form, type), '');
    const payload = normalizeEditorPayload(form, type);
    assert.deepEqual({ theme: payload.theme, topic: payload.topic, clue: payload.clue, estimate_minutes: payload.estimate_minutes }, { theme: 'Tema lama', topic: 'Topik legacy', clue: 'Petunjuk', estimate_minutes: 2 });
    assert.equal(payload.question_text, 'Soal baru');
    assert.equal(payload.stimulus.title, 'Stimulus');
    assert.equal(payload.options.length, type === 'PGK_KATEGORI' ? 0 : 2);
    assert.equal(payload.category_items.length, type === 'PGK_KATEGORI' ? 2 : 0);
    if (type === 'PGK_KATEGORI') assert.equal(payload.category_items[0].correct_category, 'Sesuai');
    else assert.equal(payload.options[0].option_code, 'A');
    assert.deepEqual(question, before);
  });
}

test('estimate ketat: batas valid dan whitespace, tidak default diam-diam atau menerima exponent/hex', () => {
  for (const value of [1, 180, ' 25 ', '002']) assert.equal(validateEstimate(value), '');
  for (const value of ['', ' ', null, undefined, 0, 181, -1, 1.5, '1.0', '1e2', '0x10', NaN, Infinity, true]) {
    assert.ok(validateEstimate(value), String(value));
    assert.throws(() => metadataPayload({ estimate_minutes: value }), /1–180/);
  }
  assert.deepEqual(metadataPayload({ theme: ' ', topic: '\n', clue: ' a\r\nb ', estimate_minutes: ' 1 ' }), { theme: '', topic: '', clue: 'a\r\nb', estimate_minutes: 1 });
});

test('validasi konten owner tetap menolak kunci dan opsi kosong serta kategori kosong', () => {
  const q = fixture(), form = createEditorData(q, currentVersion(q));
  form.options[0].is_correct = false;
  assert.match(validateEditor(form, q.question_type), /tepat satu/);
  form.options[0].is_correct = true; form.options[1].option_text = ' ';
  assert.match(validateEditor(form, q.question_type), /teks pilihan/);
  form.category_items[0].item_text = ' ';
  assert.match(validateEditor(form, 'PGK_KATEGORI'), /pernyataan kategori/);
});

test('metadata existing kosong tidak disulap default estimasi; clearing metadata lain eksplisit', () => {
  const form = createEditorData({}, {});
  assert.equal(form.estimate_minutes, '');
  assert.throws(() => normalizeEditorPayload(form, 'PG_TUNGGAL'), /1–180/);
  form.estimate_minutes = '2';
  assert.equal(normalizeEditorPayload(form, 'PG_TUNGGAL').theme, '');
});

function provider(result = {}) {
  const calls = [];
  const query = {};
  for (const name of ['from', 'select', 'order', 'range', 'eq', 'abortSignal']) query[name] = (...args) => { calls.push([name, ...args]); return query; };
  query.maybeSingle = async () => { calls.push(['maybeSingle']); return result; };
  return { calls, query };
}

test('proyeksi list benar-benar ringan; detail memiliki seluruh dependency editor', () => {
  for (const token of ['question_text', 'instruction', 'explanation', 'question_options', 'question_category_items', 'question_stimuli', 'is_correct', 'clue', 'estimate_minutes']) assert.equal(QUESTION_LIST_SELECT.includes(token), false, token);
  for (const token of ['theme', 'topic', 'question_text', 'clue', 'estimate_minutes', 'question_options', 'question_category_items', 'question_stimuli', 'is_correct']) assert.ok(QUESTION_SELECT.includes(token), token);
  for (const token of ['id', 'version_number', 'version_status', 'is_current']) assert.ok(QUESTION_LIST_SELECT.includes(token));
});

test('pagination 25/50/100 dan tie-break query deterministik created_at + id', () => {
  for (const size of [25, 50, 100]) {
    assert.deepEqual(pagination(2, size, 5 * size), { from: 2 * size, to: 3 * size - 1, lastPage: 4 });
    const { query, calls } = provider(); listQuery(query, 2, size);
    assert.deepEqual(calls, [['from', 'questions'], ['select', QUESTION_LIST_SELECT, { count: 'exact' }], ['order', 'created_at', { ascending: false }], ['order', 'id', { ascending: false }], ['range', 2 * size, 3 * size - 1]]);
  }
  assert.equal(pagination(0, 25, 0).lastPage, 0);
  assert.equal(pagination(20, 25, 26).lastPage, 1);
  for (const args of [[0, 30], [-1, 25], [1.5, 50], [Infinity, 100], [Number.MAX_SAFE_INTEGER, 100]]) assert.throws(() => pagination(...args));
});

test('detail routing mengambil ID tepat dengan full projection, pembatalan dan penolakan invalid/missing', async () => {
  const q = fixture(), { query, calls } = provider({ data: q });
  const controller = new AbortController();
  assert.equal(await fetchQuestionDetail(query, id, controller.signal), q);
  assert.deepEqual(calls, [['from', 'questions'], ['select', QUESTION_SELECT], ['eq', 'id', id], ['abortSignal', controller.signal], ['maybeSingle']]);
  for (const bad of ['', null, `${id},id.eq.other`, '../questions', 'x']) {
    const p = provider(); await assert.rejects(fetchQuestionDetail(p.query, bad), /ID soal tidak valid/); assert.equal(p.calls.length, 0);
  }
  await assert.rejects(fetchQuestionDetail(provider({ data: null }).query, id), /tidak ditemukan/);
  await assert.rejects(fetchQuestionDetail(provider({ error: new Error('denied') }).query, id), /denied/);
  controller.abort();
  assert.equal(await fetchQuestionDetail(query, id, controller.signal), null);
});

test('capability mismatch/gagal menghentikan mutasi sebelum save dan tidak fallback', async () => {
  for (const result of [{ error: { code: 'PGRST202' } }, { data: {} }, { data: { contract: 'old', expected_version: true } }, { data: { contract: METADATA_CONTRACT } }]) {
    const calls = []; const p = { rpc: async (...args) => { calls.push(args); return result; } };
    await assert.rejects(saveMetadataRevision(p, id, 'latest', {}), /Kontrak metadata.*administrator/);
    assert.deepEqual(calls, [['question_metadata_capability']]);
  }
});

test('save mengirim metadata utuh + expected version, memerlukan response konfirmasi, sekali saja', async () => {
  const payload = metadataPayload({ theme: 'Tema', topic: 'Topik', clue: 'Clue', estimate_minutes: 3 });
  for (const final of [{ data: { success: true, metadata_contract: METADATA_CONTRACT, question_id: id, version_id: 'new', is_current: false, version_status: 'PENDING_REVIEW' } }, { error: { code: '42703', message: 'column missing' } }, { error: { code: '40001', message: 'Versi berubah' } }, { data: { success: true } }]) {
    const calls = []; const p = { rpc: async (...args) => { calls.push(args); return calls.length === 1 ? { data: { contract: METADATA_CONTRACT, expected_version: true } } : final; } };
    if (final.data?.metadata_contract) await saveMetadataRevision(p, id, 'latest', payload);
    else await assert.rejects(saveMetadataRevision(p, id, 'latest', payload), /Kontrak metadata|Versi berubah/);
    assert.deepEqual(calls, [['question_metadata_capability'], ['save_question_revision', { p_question_id: id, p_payload: { ...payload, expected_version_id: 'latest' } }]]);
  }
});

test('schema/RPC mismatch actionable; permission denial tidak disamarkan', () => {
  for (const code of ['42703', '42883', 'PGRST200', 'PGRST202', 'PGRST204']) assert.match(metadataFailure({ code }), /administrator.*referensi SQL/);
  assert.equal(metadataFailure({ code: '42501', message: 'Permission denied' }), 'Permission denied');
});
