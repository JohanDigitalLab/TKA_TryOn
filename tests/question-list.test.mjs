import test from 'node:test';
import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import { loadQuestionPage, countQuestions, loadQuestionCatalog, QUESTION_PAGE_SELECT, PAGE_VERSION_SELECT } from '../src/lib/admin/question-list.mjs';

function mock(results) {
  const calls = [];
  return { calls, from(table) {
    const call = [['from', table]];
    calls.push(call);
    const result = results.shift();
    const query = { then(resolve, reject) { return Promise.resolve(typeof result === 'function' ? result() : result).then(resolve, reject); } };
    for (const method of ['select', 'eq', 'order', 'range', 'in', 'limit', 'abortSignal']) {
      query[method] = (...args) => { call.push([method, ...args]); return query; };
    }
    return query;
  } };
}
const options = { page: 2, pageSize: 25, filters: { education_level_id: 'SD', grade: '6', subject_name: 'IPA', question_status: 'DRAFT' } };

test('real Supabase SDK generates bounded PostgREST requests without opening count or inner join', async () => {
  const requests = [];
  const provider = createClient('https://example.invalid', 'local-test-not-a-secret', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (url, init) => {
      requests.push({ url: new URL(url), headers: new Headers(init.headers) });
      const rows = requests.length === 1 ? [{ id: 'page-id' }] : [{ id: 'page-id', question_versions: [{ id: 'latest', version_number: 7 }] }];
      return new Response(JSON.stringify(rows), { status: 200, headers: { 'content-type': 'application/json' } });
    } },
  });
  await loadQuestionPage(provider, options);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url.searchParams.get('offset'), '50');
  assert.equal(requests[0].url.searchParams.get('limit'), '26');
  assert.equal(requests[0].url.searchParams.get('grade'), 'eq.6');
  assert.equal(requests[1].url.searchParams.get('id'), 'in.(page-id)');
  assert.equal(requests[1].url.searchParams.get('question_versions.limit'), '1');
  assert.equal(requests[1].url.searchParams.get('question_versions.order'), 'version_number.desc');
  for (const request of requests) {
    assert.doesNotMatch(request.url.searchParams.get('select'), /!inner/);
    assert.doesNotMatch(request.headers.get('prefer') || '', /count=/);
  }
});

test('pagination has no join/count, deterministic order, filters, sentinel and bounded latest-version lookup', async () => {
  const rows = Array.from({ length: 26 }, (_, id) => ({ id: String(id), question_status: 'DRAFT' }));
  const provider = mock([{ data: rows }, { data: [{ id: '0', question_versions: [{ id: 'draft-v3', version_number: 3, is_current: false, question_text: 'latest draft' }] }] }]);
  const result = await loadQuestionPage(provider, options);
  assert.equal(result.rows.length, 25);
  assert.equal(result.hasNext, true);
  assert.equal(result.rows[0].question_versions[0].question_text, 'latest draft');
  assert.deepEqual(result.rows[1].question_versions, []);
  assert.deepEqual(provider.calls[0].find(c => c[0] === 'select'), ['select', QUESTION_PAGE_SELECT]);
  assert.doesNotMatch(QUESTION_PAGE_SELECT, /question_versions|\(|\*/);
  assert.deepEqual(provider.calls[0].find(c => c[0] === 'range'), ['range', 50, 75]);
  assert.ok(provider.calls[0].some(c => c[0] === 'eq' && c[1] === 'grade' && c[2] === 6));
  assert.equal(provider.calls[0].filter(c => c[0] === 'eq').length, 4);
  assert.deepEqual(provider.calls[0].filter(c => c[0] === 'order').map(c => c[1]), ['created_at', 'id']);
  const versions = provider.calls[1];
  assert.deepEqual(versions.find(c => c[0] === 'select'), ['select', PAGE_VERSION_SELECT]);
  assert.doesNotMatch(PAGE_VERSION_SELECT, /!inner|question_options|explanation/);
  assert.equal(versions.find(c => c[0] === 'in')[2].length, 25);
  assert.deepEqual(versions.find(c => c[0] === 'limit'), ['limit', 1, { referencedTable: 'question_versions' }]);
  assert.deepEqual(versions.find(c => c[0] === 'order'), ['order', 'version_number', { referencedTable: 'question_versions', ascending: false }]);
});

test('empty page skips revisions and a final page disables next', async () => {
  const empty = mock([{ data: [] }]);
  assert.deepEqual(await loadQuestionPage(empty, options), { rows: [], hasNext: false });
  assert.equal(empty.calls.length, 1);
  const last = mock([{ data: [{ id: 'x' }] }, { data: [] }]);
  assert.equal((await loadQuestionPage(last, options)).hasNext, false);
});

test('base and revision failures surface rather than showing empty success', async () => {
  for (const results of [[{ error: new Error('statement timeout') }], [{ data: [{ id: 'x' }] }, { error: new Error('RLS failure') }]]) {
    await assert.rejects(loadQuestionPage(mock(results), options), /timeout|RLS/);
  }
});

test('aborted queries never start revision lookup or return stale results', async () => {
  const controller = new AbortController();
  controller.abort();
  const before = mock([]);
  await assert.rejects(loadQuestionPage(before, { ...options, signal: controller.signal }), { name: 'AbortError' });
  const during = new AbortController();
  const provider = mock([() => { during.abort(); return { data: [{ id: 'x' }] }; }]);
  await assert.rejects(loadQuestionPage(provider, { ...options, signal: during.signal }), { name: 'AbortError' });
  assert.equal(provider.calls.length, 1);
});

test('explicit total uses head-only base table count with the same filters', async () => {
  const provider = mock([{ count: 42 }]);
  assert.equal(await countQuestions(provider, options.filters), 42);
  assert.deepEqual(provider.calls[0].find(c => c[0] === 'select'), ['select', 'id', { count: 'exact', head: true }]);
  assert.equal(provider.calls[0].filter(c => c[0] === 'eq').length, 4);
  await assert.rejects(countQuestions(mock([{ error: new Error('timeout') }]), {}), /timeout/);
});

test('catalog is lightweight, deduplicated across batches and cancellable; failures surface', async () => {
  const row = { education_level_id: 'SD', grade: 6, subject_name: 'IPA' };
  const provider = mock([{ data: Array.from({ length: 500 }, (_, id) => ({ ...row, id })) }, { data: [{ ...row, subject_name: 'Matematika' }] }]);
  assert.deepEqual(await loadQuestionCatalog(provider), [row, { ...row, subject_name: 'Matematika' }]);
  assert.deepEqual(provider.calls[1].find(c => c[0] === 'range'), ['range', 500, 999]);
  assert.doesNotMatch(provider.calls[0].find(c => c[0] === 'select')[1], /question_versions|question_text/);
  await assert.rejects(loadQuestionCatalog(mock([{ error: new Error('catalog timeout') }])), /catalog timeout/);
  const controller = new AbortController();
  const cancelled = mock([() => { controller.abort(); return { data: [] }; }]);
  await assert.rejects(loadQuestionCatalog(cancelled, controller.signal), { name: 'AbortError' });
});
