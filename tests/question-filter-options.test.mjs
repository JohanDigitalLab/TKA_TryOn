import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { emptyFilterCatalog, loadQuestionFilterReferences, normalizeQuestionFilterGrade, questionFilterOptions, rememberFilterRows } from '../src/lib/admin/question-filter-options.mjs';
import { applyQuestionFilters } from '../src/lib/admin/question-list.mjs';

const masters = {
  levels: [{ id: 'sd', grade: 6 }, { id: 'smp', grade: 9 }, { id: 'sma', grade: 12 }],
  subjects: [
    { id: '1', education_level_id: 'sd', name: 'Matematika', subject_code: 'MTK-SD', is_active: false },
    { id: '2', education_level_id: 'smp', name: 'IPA', subject_code: 'IPA-SMP' },
  ],
  observed: [],
};

test('reference options publish before a delayed second master, never fetch questions or require focus', async () => {
  let resolveSubjects;
  const delayed = new Promise(resolve => { resolveSubjects = resolve; });
  const requests = [];
  const provider = createClient('https://example.invalid', 'local-test-not-secret', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (url) => {
      const request = new URL(url);
      requests.push(request);
      const table = request.pathname.split('/').at(-1);
      assert.ok(['education_levels', 'subjects'].includes(table));
      assert.equal(request.searchParams.get('offset'), '0');
      assert.equal(request.searchParams.get('limit'), '500');
      assert.equal(request.searchParams.has('is_active'), false);
      if (table === 'subjects') await delayed;
      return new Response(JSON.stringify(table === 'subjects' ? masters.subjects : masters.levels), { headers: { 'content-type': 'application/json' } });
    } },
  });
  let catalog = emptyFilterCatalog();
  let levelsReady;
  const ready = new Promise(resolve => { levelsReady = resolve; });
  const loading = loadQuestionFilterReferences(provider, { onRows: (key, rows) => {
    catalog = { ...catalog, [key]: rows };
    if (key === 'levels') levelsReady();
  } });
  await ready;
  assert.deepEqual(questionFilterOptions(catalog).levels, ['sd', 'sma', 'smp']);
  assert.deepEqual(questionFilterOptions(catalog, { level: 'smp' }).grades, ['9']);
  resolveSubjects();
  await loading;
  assert.deepEqual(questionFilterOptions(catalog, { level: 'sd' }).subjects, ['Matematika']);
  assert.equal(requests.length, 2);
});

test('super-admin uses existing master RPC with complete paging, not student RPC or question scan', async () => {
  const calls = [];
  const provider = { rpc(name, args) {
    calls.push([name, args]);
    const rows = args.p_table === 'subjects' && args.p_offset === 0
      ? Array.from({ length: 500 }, (_, id) => ({ id })) : [];
    return Promise.resolve({ data: { rows } });
  } };
  const published = [];
  await loadQuestionFilterReferences(provider, { superAdmin: true, onRows: (key, rows) => published.push([key, rows.length]) });
  assert.equal(calls.length, 3);
  assert.ok(calls.every(([name]) => name === 'admin_master_list'));
  assert.ok(calls.some(([, args]) => args.p_table === 'subjects' && args.p_offset === 500));
  assert.ok(published.some(([key, count]) => key === 'subjects' && count === 500));
});

test('dependent options retain raw legacy/selected values and server filters remain exact', () => {
  const legacy = { education_level_id: 'SD', grade: 5, subject_name: 'MTK-SD' };
  const catalog = rememberFilterRows(rememberFilterRows(masters, [legacy]), [legacy, { education_level_id: 'lama', grade: 13, subject_name: 'Mapel Lama' }]);
  assert.equal(catalog.observed.length, 2);
  const sd = questionFilterOptions(catalog, { level: 'sd' });
  assert.deepEqual(sd.subjects, ['MTK-SD', 'Matematika']);
  assert.equal(sd.subjectLabels['MTK-SD'], 'Matematika');
  assert.deepEqual(sd.grades, ['6']);
  const smp = questionFilterOptions(catalog, { level: 'smp', grade: '5', subject: 'MTK-SD' });
  assert.deepEqual(smp.subjects, ['IPA', 'MTK-SD']);
  assert.deepEqual(smp.grades, ['9']);
  assert.ok(questionFilterOptions(catalog).levels.includes('lama'));
  assert.deepEqual(questionFilterOptions(catalog, { level: 'lama' }).grades, []);
  const restored = questionFilterOptions(emptyFilterCatalog(), { level: 'old', grade: '4', subject: 'Nama Legacy' });
  assert.deepEqual(restored.subjects, ['Nama Legacy']);
  assert.deepEqual(restored.levels, ['old']);
  const calls = [];
  const query = { eq(...args) { calls.push(args); return this; } };
  applyQuestionFilters(query, { education_level_id: 'SD', grade: '5', subject_name: 'MTK-SD' });
  assert.deepEqual(calls, [['education_level_id', 'SD'], ['grade', 5], ['subject_name', 'MTK-SD']]);
});

test('kelas Bank Soal dikunci meski master, legacy dan persisted selection bercampur', () => {
  const polluted = rememberFilterRows({
    ...masters,
    levels: [...masters.levels.map(row => ({ ...row, grade: 4, grade_reference: 11 })), { id: 'smk', grade: 12 }],
  }, ['sd', 'smp', 'sma', 'smk'].flatMap(education_level_id =>
    [1, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(grade => ({ education_level_id, grade }))));
  for (const catalog of [emptyFilterCatalog(), masters, polluted]) {
    for (const [level, expected] of [['sd', ['6']], ['SD', ['6']], ['smp', ['9']], ['SMP', ['9']], ['sma', ['12']], ['SMA', ['12']], ['ALL', ['6', '9', '12']], ['smk', []], ['unknown', []]]) {
      for (const grade of ['ALL', '1', '5', '6', '8', '9', '12', '13']) {
        assert.deepEqual(questionFilterOptions(catalog, { level, grade }).grades, expected);
        const normalized = normalizeQuestionFilterGrade(level, grade);
        assert.equal(normalized, expected.includes(grade) ? grade : 'ALL');
        const calls = [];
        applyQuestionFilters({ eq(...args) { calls.push(args); return this; } }, { education_level_id: level, grade: normalized });
        assert.deepEqual(calls.filter(([key]) => key === 'grade'), normalized === 'ALL' ? [] : [['grade', Number(normalized)]]);
      }
    }
  }
  for (const level of ['constructor', 'toString', '__proto__']) {
    assert.deepEqual(questionFilterOptions(polluted, { level }).grades, []);
    assert.equal(normalizeQuestionFilterGrade(level, '12'), 'ALL');
  }
  for (const grade of [undefined, null, '', 12, {}, '012']) {
    assert.equal(normalizeQuestionFilterGrade('smp', grade), 'ALL');
  }
});

test('errors surface, partial options survive, and aborted reads publish nothing', async () => {
  const published = [];
  const provider = { rpc: (_, args) => Promise.resolve(args.p_table === 'subjects' ? { error: new Error('permission denied') } : { data: { rows: masters.levels } }) };
  await assert.rejects(loadQuestionFilterReferences(provider, { superAdmin: true, onRows: (key, rows) => published.push([key, rows]) }), /permission denied/);
  assert.equal(published[0][0], 'levels');
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(loadQuestionFilterReferences(provider, { signal: controller.signal, onRows: () => assert.fail('aborted') }), { name: 'AbortError' });
});
