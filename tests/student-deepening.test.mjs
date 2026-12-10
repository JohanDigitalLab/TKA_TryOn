import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupDeepeningTopics, loadDeepeningTopics, startDeepeningExercise } from '../src/lib/student/deepening.mjs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const item = { subject: 'math-sd', theme: 'Bilangan & Operasi', topic: 'Pecahan / desimal', competency_level: 'KURANG' };
const subjects = [{ subject_code: 'math-sd', name: 'Matematika' }];

test('exact KURANG and subject code mapping, preserving theme/topic and deduplicating', () => {
  const groups = groupDeepeningTopics([item, item, { ...item, competency_level: 'NA' }, { ...item, competency_level: 'CUKUP' }, { ...item, subject: 'Matematika' }, { ...item, topic: '' }], subjects);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].name, 'Matematika');
  assert.deepEqual(groups[0].items, [item]);
  assert.deepEqual(groupDeepeningTopics([item], [{ subject_code: 'math-smp', name: 'Matematika' }]), []);
});

test('loader reads kompetensi via get_student_competency RPC and keeps only KURANG rows', async () => {
  const calls = [];
  const rows = [
    { ...item, subject_label: 'Matematika', correct_answers: 4 },
    { ...item, topic: 'Bangun Datar', competency_level: 'kuat' },
  ];
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'owner' } } }) },
    rpc: async name => { calls.push(name); assert.equal(name, 'get_student_competency'); return { data: rows }; },
    // Query tabel langsung tidak boleh dipakai lagi (otoritas ada di RPC).
    from: () => { throw new Error('akses tabel langsung tidak diharapkan'); },
  };
  const groups = await loadDeepeningTopics(client);
  assert.deepEqual(calls, ['get_student_competency']);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].name, 'Matematika');
  assert.equal(groups[0].items.length, 1, 'hanya baris KURANG yang didalami');
  assert.equal(groups[0].items[0].correct_answers, 4, 'kunci RPC diteruskan apa adanya ke UI');
  assert.ok(!('correct_anwers' in groups[0].items[0]), 'alias typo lama tidak boleh dibuat lagi');
  client.auth.getUser = async () => ({ data: {} });
  await assert.rejects(loadDeepeningTopics(client), /Sesi akun/);
});

function clientFor(data, subscribed = true) {
  const calls = [];
  return { calls, auth: { getUser: async () => ({ data: { user: { id: 'owner' } } }) }, from: () => ({ select() { return this; }, eq() { return this; }, single: async () => ({ data: { account_type: 'STUDENT', is_subscribed: subscribed, tryout_counter: 2 } }) }), rpc: async (name, args) => { calls.push([name, args]); return name === 'get_setting' ? { data: 2 } : { data }; } };
}

test('starts exact selected topic via existing RPC and resumes through challenge dispatcher', async () => {
  const client = clientFor({ attempt_id: 'abc', attempt_type: 'EXERCISE', resumed: false });
  assert.deepEqual(await startDeepeningExercise(client, item), { href: '/student/challenge?attemptId=abc' });
  assert.deepEqual(client.calls, [['start_student_exercise', { p_subject_code: item.subject, p_question_count: 10, p_theme: item.theme, p_topic: item.topic }]]);
  const challenge = read('src/app/student/challenge/page.js');
  assert.match(challenge, /resumeAttemptId\s*\? "resume_exam_attempt"/);
  assert.match(challenge, /<TryoutAccessGuard>/);
});

test('blocked access never creates attempt; resumed exercise is explicit, not new topic navigation', async () => {
  const blocked = clientFor({}, false);
  await assert.rejects(startDeepeningExercise(blocked, item), /melebihi batasan/);
  assert.ok(!blocked.calls.some(([name]) => name === 'start_student_exercise'));
  const resumed = await startDeepeningExercise(clientFor({ attempt_id: 'old', attempt_type: 'EXERCISE', resumed: true }), item);
  assert.equal(resumed.href, undefined);
  assert.equal(resumed.conflict.href, '/student/challenge?attemptId=old');
  const conflict = await startDeepeningExercise(clientFor({ status: 'SUBJECT_SESSION_ACTIVE', reason: 'GAME_SESSION_ACTIVE' }), item);
  assert.equal(conflict.conflict.href, null);
  await assert.rejects(startDeepeningExercise(clientFor(null), item), /tidak tersedia/);
});

test('dashboard order, justified accessible tabs, two-line row and states', () => {
  const page = read('src/app/student/page.js');
  assert.match(page, /<DeepeningTopics \/>\s*<section id="riwayat"/);
  const ui = read('src/components/student/deepening-topics.js');
  for (const text of ['id="topik"', 'Perlu Pendalaman Materi', 'role="tablist"', 'role="tab"', 'role="tabpanel"', 'aria-selected=', 'aria-controls=', 'aria-labelledby=', 'tabIndex={selected === index ? 0 : -1}', 'ArrowRight', 'ArrowLeft', "'Home'", "'End'", 'flex-1 basis-0', 'ml-auto shrink-0', 'text-sm text-slate-500', 'Memuat kompetensi', 'Coba lagi', 'Belum ada topik', 'if (busy.current) return']) assert.ok(ui.includes(text), text);
});
