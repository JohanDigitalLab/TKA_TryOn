import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { loadMetadataDictionary, metadataOptions, metadataPayload, validateEstimate } from '../src/lib/admin/question-metadata.mjs';

const source = readFileSync(new URL('../src/components/admin/questions-workspace.js', import.meta.url), 'utf8');
const rows = [
  { subject_code: 'math', theme: 'Bilangan', topic: 'Pecahan' },
  { subject_code: 'math', theme: 'Bilangan', topic: 'Desimal' },
  { subject_code: 'math', theme: 'Geometri', topic: 'Sudut' },
  { subject_code: 'language', theme: 'Bacaan', topic: 'Simpulan' },
];

test('dictionary options isolate subject and dependent theme, deduplicate, preserve exact legacy labels', () => {
  const options = metadataOptions([...rows, rows[0]], 'math', 'Bilangan', ' Tema lama ', ' Topik lama ');
  assert.deepEqual(new Set(options.themes), new Set(['Bilangan', 'Geometri', ' Tema lama ']));
  assert.deepEqual(new Set(options.topics), new Set(['Pecahan', 'Desimal', ' Topik lama ']));
  assert.equal(options.legacyTopic, true);
  const changed = metadataOptions(rows, 'math', 'Geometri', ' Tema lama ', ' Topik lama ');
  assert.deepEqual(new Set(changed.topics), new Set(['Sudut', ' Topik lama ']));
  assert.equal(metadataOptions(rows, 'math', 'Bilangan', '', 'Pecahan').legacyTopic, false);
  assert.deepEqual(metadataOptions([], 'unknown', 'Legacy', 'Legacy', 'Old').topics, ['Old']);
});

test('estimate is required, finite, integer and 1–180; no silent backend default', () => {
  for (const value of ['', ' ', null, undefined, 0, -1, 181, 1.5, 'NaN', 'Infinity', 'abc']) {
    assert.ok(validateEstimate(value), String(value));
    assert.throws(() => metadataPayload({ theme: '', topic: '', clue: '', estimate_minutes: value }), /Estimasi waktu wajib/);
  }
  for (const value of [1, ' 7 ', 180]) {
    assert.equal(validateEstimate(value), '');
    assert.equal(metadataPayload({ theme: ' A ', topic: ' B ', clue: ' C ', estimate_minutes: value }).estimate_minutes, Number(value));
  }
});

function dictionaryProvider(pages, failure = null) {
  const calls = [];
  const provider = { rpc(name, args) {
    calls.push(['rpc', name, args]);
    const query = { abortSignal(signal) { calls.push(['abortSignal', signal]); return query; } };
    query.then = resolve => resolve({ data: { rows: pages.shift() || [] }, error: failure });
    return query;
  } };
  return { provider, calls };
}

test('dictionary read uses exact public columns, subject scope, deterministic pagination and cancellation', async () => {
  const first = Array.from({ length: 500 }, (_, id) => ({ id, ...rows[0] }));
  const { provider, calls } = dictionaryProvider([first, [rows[2]]]);
  const signal = new AbortController().signal;
  assert.equal((await loadMetadataDictionary(provider, 'math', signal)).length, 501);
  assert.deepEqual(calls.filter(x => x[0] === 'rpc'), [0, 500].map(offset => ['rpc', 'admin_master_list', {
    p_table: 'subject_topics', p_search: null, p_limit: 500, p_offset: offset,
  }]));
  const mixed = dictionaryProvider([rows]).provider;
  assert.deepEqual(await loadMetadataDictionary(mixed, 'math'), rows.filter(row => row.subject_code === 'math'));
  assert.equal(calls.filter(x => x[0] === 'abortSignal').length, 2);
  const controller = new AbortController(); controller.abort();
  assert.deepEqual(await loadMetadataDictionary(dictionaryProvider([rows]).provider, 'math', controller.signal), []);
  await assert.rejects(loadMetadataDictionary(dictionaryProvider([], new Error('denied')).provider, 'math'), /denied/);
});

function editorContext(question, failure = null) {
  const state = { question: structuredClone(question), errors: [], saving: [], closed: false, calls: [] };
  const context = vm.createContext({
    metadataPayload, validateEstimate, selectedQuestion: question,
    PERMISSIONS: { edit: 'bank_soal.edit' }, can: permission => permission === 'bank_soal.edit',
    setEditorError: value => state.errors.push(value), setEditorSuccess: value => { state.success = value; },
    setEditorSaving: value => state.saving.push(value), setEditorOpen: value => { state.closed = !value; },
    setEditorForm: () => {},
    supabase: { rpc: async (name, args) => {
      state.calls.push({ name, args });
      if (failure) return { error: failure };
      // Mock the audited RPC contract, not a live write. Keep old/current versions immutable.
      state.question.theme = args.p_payload.theme.trim() || null;
      state.question.topic = args.p_payload.topic.trim() || null;
      state.question.question_versions.push({ ...args.p_payload, id: 'revision-3', version_number: 3,
        version_status: 'PENDING_REVIEW', is_current: false, question_options: args.p_payload.options,
        question_category_items: args.p_payload.category_items });
      return { data: { success: true, question_id: question.id, version_id: 'revision-3' }, error: null };
    } },
    loadQuestions: async () => { context.selectedQuestion = state.question; state.reloaded = true; },
  });
  const helpers = source.slice(source.indexOf('function currentVersion('), source.indexOf('export default function QuestionsWorkspace'));
  const save = source.slice(source.indexOf('  function validateEditor()'), source.indexOf('  function openArchive('));
  vm.runInContext(`${helpers}\n${save}\nglobalThis.editor = { createEditorData, normalizeEditorPayload, currentVersion, saveEditor };`, context);
  context.editorForm = context.editor.createEditorData(question, context.editor.currentVersion(question));
  return { context, state };
}

for (const questionType of ['PG_TUNGGAL', 'PGK_MA', 'PGK_KATEGORI']) {
  test(`actual editor save/reload/reopen round-trip keeps latest revision and published version: ${questionType}`, async () => {
    const published = { id: 'published', version_number: 1, is_current: true, clue: 'Old', estimate_minutes: 4 };
    const latest = { id: 'pending', version_number: 2, is_current: false, clue: 'Latest clue', estimate_minutes: 11,
      question_text: 'Question', question_options: [
        { option_code: 'A', option_text: 'Yes', is_correct: true, option_order: 1 },
        { option_code: 'B', option_text: 'No', is_correct: false, option_order: 2 },
      ], question_category_items: [
        { item_number: 1, item_text: 'First', correct_category: 'BENAR' },
        { item_number: 2, item_text: 'Second', correct_category: 'SALAH' },
      ] };
    const q = { id: 'q1', theme: 'Legacy', topic: 'Old topic', question_type: questionType, question_versions: [published, latest] };
    const { context, state } = editorContext(q);
    assert.equal(context.editorForm.clue, 'Latest clue');
    assert.equal(context.editorForm.estimate_minutes, 11);
    context.editorForm.theme = 'Geometri'; context.editorForm.topic = 'Sudut';
    context.editorForm.clue = 'Edited clue'; context.editorForm.estimate_minutes = '17';
    await context.editor.saveEditor();
    assert.equal(state.calls.length, 1);
    assert.equal(state.calls[0].name, 'save_question_revision');
    assert.equal(state.calls[0].args.p_question_id, 'q1');
    const payload = state.calls[0].args.p_payload;
    for (const key of ['theme', 'topic', 'clue', 'estimate_minutes']) assert.ok(Object.hasOwn(payload, key));
    assert.equal(typeof payload.estimate_minutes, 'number');
    assert.ok(state.reloaded && state.closed);
    const reopened = context.editor.createEditorData(state.question, context.editor.currentVersion(state.question));
    assert.deepEqual(JSON.parse(JSON.stringify({ theme: reopened.theme, topic: reopened.topic, clue: reopened.clue, estimate_minutes: reopened.estimate_minutes })),
      { theme: 'Geometri', topic: 'Sudut', clue: 'Edited clue', estimate_minutes: 17 });
    assert.deepEqual(state.question.question_versions[0], published);
    assert.equal(state.question.question_versions.at(-1).is_current, false);
    assert.equal(state.question.question_versions.at(-1).version_status, 'PENDING_REVIEW');
  });
}

test('actual save rejects blank estimate before provider; provider error keeps editor open and does not reload', async () => {
  const q = { id: 'q1', question_type: 'PG_TUNGGAL', theme: 'Legacy', topic: 'Old', question_versions: [{ version_number: 1,
    question_text: 'Question', clue: 'Keep', estimate_minutes: 9, question_options: [
      { option_code: 'A', option_text: 'Yes', is_correct: true }, { option_code: 'B', option_text: 'No' },
    ] }] };
  const a = editorContext(q); a.context.editorForm.estimate_minutes = '';
  await a.context.editor.saveEditor();
  assert.equal(a.state.calls.length, 0); assert.ok(a.state.errors.at(-1).includes('Estimasi waktu wajib'));
  const b = editorContext(q, new Error('save denied')); await b.context.editor.saveEditor();
  assert.equal(b.state.errors.at(-1), 'save denied'); assert.equal(b.state.closed, false); assert.equal(b.state.reloaded, undefined);
  assert.equal(b.context.editorForm.clue, 'Keep'); assert.equal(b.context.editorForm.estimate_minutes, 9);
});
