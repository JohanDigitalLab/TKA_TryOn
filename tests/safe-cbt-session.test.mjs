import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { requireSafeCbtSession } from '../src/lib/student/safe-cbt-session.js';

const id = '11111111-1111-1111-1111-111111111111';
const candidate = { attempt_id: id, attempt_type: 'EXERCISE', resumed: true };
const session = { ...candidate, questions: [{ question_id: 'snapshot' }], answers: { snapshot: { option_codes: ['A'] } } };
test('canonical dispatcher validates ownership and legacy game links before accepting CBT', async () => {
  for (const attempt_type of ['TRYOUT', 'EXERCISE', 'ASSIGNMENT']) {
    const result = await requireSafeCbtSession({ rpc: async (name, args) => {
      assert.equal(name, 'resume_exam_attempt');
      assert.deepEqual(args, { p_attempt_id: id });
      return { data: { ...session, attempt_type } };
    } }, candidate);
    assert.equal(result.attempt_type, attempt_type);
    assert.deepEqual(result.questions, session.questions);
    assert.deepEqual(result.answers, session.answers);
    assert.equal(result.resumed, true);
  }
});
test('legacy game tagged as ordinary CBT, missing dispatcher and denied ownership fail closed without fallback', async () => {
  for (const message of ['Use BossFight endpoint', 'Use VirtualPet RPC', 'Use MapAdventure RPC', 'Use the game-specific RPC', 'Attempt unavailable', 'function not found']) {
    let calls = 0;
    await assert.rejects(requireSafeCbtSession({ rpc: async () => {
      calls++;
      return { error: { message } };
    } }, candidate), /belum dapat diverifikasi/);
    assert.equal(calls, 1);
  }
});
test('malformed or substituted dispatcher response cannot activate the CBT UI', async () => {
  for (const data of [null, {}, { ...session, attempt_type: 'GAMIFICATION' }, { ...session, attempt_id: 'other' }, { ...session, questions: [] }]) {
    await assert.rejects(requireSafeCbtSession({ rpc: async () => ({ data }) }, candidate), /CBT yang valid/);
  }
  await assert.rejects(requireSafeCbtSession({ rpc: () => assert.fail('invalid ID reached RPC') }, { attempt_id: 'bad' }), /tidak valid/);
});
test('every ordinary entry validates before navigation, storage or question activation', async () => {
  for (const [page, activation] of [['tryout', 'router.push('], ['exercise', 'sessionStorage.setItem('], ['challenge', 'setAttemptId(data.attempt_id)']]) {
    const source = await readFile(new URL(`../src/app/student/${page}/page.js`, import.meta.url), 'utf8');
    const check = source.indexOf('await requireSafeCbtSession(supabase,');
    assert.ok(check > 0, page);
    assert.ok(check < source.indexOf(activation, check), page);
  }
});
