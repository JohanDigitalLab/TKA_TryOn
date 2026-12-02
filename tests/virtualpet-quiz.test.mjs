import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildAnswers, missingVirtualpetAnswers, isVirtualpetAnswerComplete } from '../src/lib/student/virtualpet-client.js';

const questions = [
  { id: 's', type: 'PG_TUNGGAL', options: [{ option_code: 'A' }, { option_code: 'B' }] },
  { id: 'm', type: 'PGK_MA', options: [{ option_code: 'A' }, { option_code: 'B' }] },
  { id: 'c', type: 'PGK_KATEGORI', category_items: [{ item_number: 1, category_label: 'Ya/Tidak' }, { item_number: 2, category_label: 'Benar/Salah' }] },
];
const session = { attempt_id: 'attempt', questions };
const complete = () => ({ s: { option_codes: ['A'] }, m: { option_codes: ['B'] }, c: { category_answers: { 1: 'Ya', 2: 'Salah' } } });

test('completeness validates selected codes, cardinality, duplicates and every category value', () => {
  for (const q of questions) assert.equal(isVirtualpetAnswerComplete(q, complete()[q.id]), true);
  for (const codes of [[], ['Z'], ['A', 'B'], ['A', 'A'], 'A', null]) assert.equal(isVirtualpetAnswerComplete(questions[0], { option_codes: codes }), false);
  for (const codes of [[], ['Z'], ['A', 'A'], true]) assert.equal(isVirtualpetAnswerComplete(questions[1], { option_codes: codes }), false);
  assert.equal(isVirtualpetAnswerComplete(questions[1], { option_codes: ['A', 'B'] }), true);
  for (const categories of [{}, { 1: 'Ya' }, { 1: true, 2: 'Salah' }, { 1: 'unknown', 2: 'Salah' }, { 1: 'Ya', 2: 'Salah', 3: 'Ya' }]) assert.equal(isVirtualpetAnswerComplete(questions[2], { category_answers: categories }), false);
  assert.deepEqual(missingVirtualpetAnswers(session, {}), [0, 1, 2]);
  assert.throws(() => buildAnswers(session, {}), /soal 1, 2, 3/);
});

// Execute the actual component's pre-JSX handlers with a minimal state/ref harness.
// This tests navigation and submission logic without adding a DOM dependency.
const source = readFileSync(new URL('../src/components/student/virtualpet/VirtualpetQuiz.jsx', import.meta.url), 'utf8');
function harness(onFinish = async () => ({})) {
  const states = []; const refs = []; const notices = [];
  let cursor; let refCursor;
  const useState = initial => { const i = cursor++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; };
  const useRef = initial => { const i = refCursor++; return refs[i] ||= { current: initial }; };
  const media = source.slice(source.indexOf('function mediaUrl'), source.indexOf('export function VirtualpetAnswerReview'));
  const body = media + source.slice(source.indexOf('  const [drafts'), source.indexOf('  return <div className="fixed'));
  const renderHandlers = new Function('useState', 'useRef', 'buildAnswers', 'missingVirtualpetAnswers', 'session', 'busy', 'onFinish', 'onNotify', `${body}\nreturn { selectOption, navigate, finish, drafts, index, frozen, last };`);
  return { notices, render(busy = false) { cursor = 0; refCursor = 0; return renderHandlers(useState, useRef, buildAnswers, missingVirtualpetAnswers, session, busy, onFinish, message => notices.push(message)); }, states };
}

test('unanswered next/previous allowed; selection remains editable after navigation', () => {
  const h = harness();
  h.render().navigate(1);
  assert.equal(h.render().index, 1);
  h.render().selectOption('A');
  h.render().navigate(0);
  h.render().selectOption('A');
  h.render().selectOption('B');
  assert.deepEqual(h.render().drafts.s.option_codes, ['B']);
  h.render().navigate(1);
  h.render().selectOption('B');
  h.render().selectOption('A');
  assert.deepEqual(h.render().drafts.m.option_codes, ['B']);
  assert.equal(h.render().frozen, false);
});

test('finish only on last; multiple missing notify and return to first missing without API or freeze', async () => {
  let calls = 0; const h = harness(async () => { calls++; });
  await h.render().finish(); assert.equal(h.notices.length, 0);
  h.render().navigate(2); await h.render().finish();
  assert.equal(calls, 0); assert.match(h.notices[0], /soal 1, 2, 3/);
  assert.equal(h.render().index, 0); assert.equal(h.render().frozen, false);
});

test('complete final submit once while pending; busy blocks finish; retry retains exact final payload', async () => {
  let release; const calls = [];
  const h = harness(payload => { calls.push(payload); return new Promise(resolve => { release = resolve; }); });
  h.render(); h.states[0] = complete(); h.render().navigate(2);
  await h.render(true).finish(); assert.equal(calls.length, 0);
  const first = h.render().finish(); const second = h.render().finish();
  assert.equal(calls.length, 1); assert.equal(h.render().frozen, true);
  release(null); await Promise.all([first, second]);
  const retry = h.render().finish(); assert.equal(calls.length, 2); assert.equal(calls[0], calls[1]);
  release({}); await retry;
});

test('active quiz has no per-question grading/confirmation and finish is not disabled for missing answers', () => {
  const active = source.slice(source.indexOf('export default function'));
  assert.doesNotMatch(active, /gradeVirtualpetAnswer|confirmed|allConfirmed|Kirim Jawaban|Jawaban benar|Jawaban salah|function confirm/);
  assert.match(active, /last \? <button[^>]*disabled=\{busy\}/);
  assert.match(active, /onNotify\(/);
});
