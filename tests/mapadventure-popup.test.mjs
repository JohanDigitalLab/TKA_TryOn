import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMapadventureClient } from '../src/lib/student/mapadventure-client.js';

const ui = readFileSync(new URL('../src/components/student/mapadventure/MapAdventure.jsx', import.meta.url), 'utf8');
const quiz = ui.slice(ui.indexOf('function Quiz('), ui.indexOf('function AdventureResult('));

test('completed trail confirms replay for empty or finished attempt_id while unfinished sessions resume directly', () => {
  const trail = ui.slice(ui.indexOf('function TopicTrail('), ui.indexOf('export default function MapAdventure('));
  assert.match(trail, /Kamu sudah melewati ini\. Mau explore lagi\?/);
  assert.match(trail, /const attemptId = node\[`\$\{stage\}_attempt_id`\]/);
  assert.match(trail, /Boolean\(attemptId\)/);
  assert.match(trail, /COMPLETED[\s\S]{0,40}!unfinished/);
  assert.match(trail, /game.run\("bootstrap", \{ attempt_id: attemptId \}\)/);
  assert.doesNotMatch(trail, /replay: (true|false)/);
  assert.match(trail, /session.nodeId === node.id && session.stage === stage/);
});

test('modal header and bag balance stay outside the scrolling body', () => {
  const modal = ui.slice(ui.indexOf('function Modal('), ui.indexOf('function Feedback('));
  assert.match(modal, /flex-col overflow-hidden/);
  assert.match(modal, /header className="flex shrink-0/);
  assert.ok(modal.indexOf('{headerBadge}') < modal.indexOf('overflow-y-auto'));
  assert.match(ui, /title="Tas Alat"[\s\S]{0,48}headerBadge=/);
});

test('quiz has two-line attempt header without any question timer across all stages', () => {
  assert.match(quiz, /Soal \$\{view.index \+ 1\}\/\$\{view.total\}/);
  assert.match(quiz, /role="timer"/);
  assert.match(quiz, /useQuizPersistence\(\{[\s\S]{0,240}run: game\.run,[\s\S]{0,240}onToolUse: game\.setLocalTools,\s*\}\)/);
  assert.match(ui, /hideHeader=\{reviewing\}/);
  assert.match(ui, /flex flex-col gap-3 sm:flex-row sm:justify-end/);
  assert.match(quiz, /subtitle=\{STAGES.find/);
});

test('tool badges expose icon and stock only with keyboard accessible tooltip', () => {
  assert.match(quiz, /tabIndex=\{0\}[\s\S]{0,48}aria-label=\{description\}/);
  assert.match(quiz, /aria-describedby=\{`map-tool-\$\{tool\.id\}`\}/);
  assert.match(quiz, /role="tooltip"/);
  assert.match(quiz, /group-hover:block group-focus-within:block/);
  // Badge menampilkan stok EFEKTIF local session (server belum dikurangi sebelum submit).
  assert.match(quiz, /const stock = persistence\.inventory\[tool\.id\] \|\| 0;/);
  assert.match(quiz, /aria-hidden="true">\s*\{tool\.symbol\} \{stock\}/);
});

test('inline feedback precedes one-row controls with submit left and navigation right', () => {
  const status = quiz.indexOf('{readOnly && <p');
  const nav = quiz.search(/<nav[\s\S]{0,60}aria-label="Navigasi soal"/);
  assert.ok(status > 0 && nav > 0, 'feedback block and nav both found');
  assert.ok(status < nav, 'feedback rendered before the control row');
  assert.ok(status > quiz.indexOf('<BossFightChoices'));
  assert.match(quiz.slice(status, nav), /Jawaban tersimpan sudah dikunci/);
  const row = quiz.slice(nav, quiz.indexOf('</nav>', nav));
  assert.match(row, /flex flex-nowrap items-center gap-2/);
  assert.doesNotMatch(row, /onClick=\{answer\}|Kirim Jawaban/);
  const previous = row.indexOf('aria-label="Sebelumnya"');
  const next = row.indexOf('aria-label="Berikutnya"');
  assert.ok(previous >= 0 && next > previous);
  assert.match(row, /className="ml-auto flex flex-nowrap items-center gap-2"/);
  assert.match(row, /navigate\("next"/);
  assert.match(ui, /const message = game\.quizOpen \? "" : game\.error \|\| game\.notice/);
});

test('quiz body uses twenty pixel mobile and twenty eight pixel desktop padding and modal sits flush at mobile bottom', () => {
  const modal = ui.slice(ui.indexOf('function Modal('), ui.indexOf('function Feedback('));
  assert.match(quiz, /bodyClass="pt-1! px-5! pb-5! sm:pt-1! sm:px-7! sm:pb-7!"/);
  assert.match(modal, /bodyClass = ""/);
  assert.match(modal, /\$\{bodyClass\}/);
  assert.match(modal, /fixed inset-0 z-50 m-0! flex items-end justify-center/);
  const spaceYBlock = ui.slice(ui.indexOf('<div className="space-y-5">'), ui.indexOf('{state?.session &&'));
  assert.doesNotMatch(spaceYBlock, /<Quiz\b/, 'Quiz modal must not be a child of .space-y-5 (which adds margin-block-end in Tailwind v4)');
});

test('last question replaces Berikutnya with a responsive finish control', () => {
  assert.match(quiz, /\{hasNext \? \(/);
  assert.match(quiz, /aria-label="Selesaikan sesi"/);
  assert.match(quiz, /sm:hidden">Selesaikan</);
  assert.match(quiz, /hidden sm:inline">Selesaikan sesi</);
  assert.match(quiz, /disabled=\{game\.busy \|\| !q\}/);
  assert.doesNotMatch(quiz, /Selesaikan sesi dan lihat hasil/);
});

test('retired secondchance/skipreplace stay hidden and clue hides without question clue', () => {
  assert.match(quiz, /TOOLS\.filter\(\s*\(tool\) => !\(tool\.id === "clue" && q\?\.has_clue === false\),?\s*\)/);
  assert.doesNotMatch(quiz, /secondchance|skipreplace|lockedWrong|retryFeedback/);
  assert.match(quiz, /\{visibleTools\.length > 0 && \(/);
  assert.match(quiz, /\{visibleTools\.map\(\(tool\) => \{/);
  assert.doesNotMatch(quiz, /\{TOOLS\.map\(\(tool\) => \{/);
});

test('correct, incorrect and timeout server records survive navigation without regrading or mutation', async () => {
  for (const outcome of [{ correct: true }, { correct: false }, { correct: false, is_timeout: true }]) {
    const feedback = { question_id: 'q1', accepted: true, retry: false, ...outcome };
    const answer_payload = outcome.is_timeout ? {} : { option_codes: ['B'] };
    const saved = { attempt_id: 'attempt', question: { id: 'q1' }, feedback, answer_payload };
    const request = createMapadventureClient({
      getSession: async () => ({ data: { session: { access_token: 'token', user: { id: 'user' } } } }),
      fetcher: async () => ({ ok: true, json: async () => ({ userId: 'user' }) }),
      actions: Object.fromEntries(['answer', 'timeout', 'next', 'previous'].map(action => [action, async () => ({
        ok: true, userId: 'user', data: { session: action === 'next' ? { attempt_id: 'attempt', question: { id: 'q2' } } : structuredClone(saved) },
      })])),
    });
    const first = await request(outcome.is_timeout ? 'timeout' : 'answer', { attempt_id: 'attempt', question_id: 'q1', answer_payload });
    await request('next', { attempt_id: 'attempt', question_id: 'q1' });
    const back = await request('previous', { attempt_id: 'attempt', question_id: 'q2' });
    assert.deepEqual(first.session.feedback, feedback);
    assert.deepEqual(back.session.feedback, feedback);
    assert.deepEqual(back.session.answer_payload, answer_payload);
  }
});
