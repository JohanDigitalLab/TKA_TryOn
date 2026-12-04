import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseWyogapFull } from '../src/lib/import/wyogap-full.js';
import { prepareWyogapDraft, normalizeWyogapMapping, WYOGAP_SUBJECTS } from '../src/lib/import/wyogap-draft.js';
import { changeWyogapMapping, summarizeWyogapIssues } from '../src/lib/import/wyogap-issues.js';
import { createWyogapPost } from '../src/lib/server/wyogap-import.js';
const directory = 'storage/wyogap-original/';
const files = fs.readdirSync(directory).filter(n => n.endsWith('.xlsx'));
const subjects = ['BI-SD', 'MAT-SD', 'BI-SMP', 'MAT-SMP'];
const choose = code => changeWyogapMapping({}, 'subject_code', code, WYOGAP_SUBJECTS);
const source = () => parseWyogapFull(fs.readFileSync(directory + files[3]), 'no-hints.xlsx');
const question = result => result.entities.find(e => e.kind === 'question');

test('four real XLSX: missing academic is one completion group, subject chosen once completes all, archive unchanged', () => {
  files.forEach((name, index) => {
    const result = parseWyogapFull(fs.readFileSync(directory + name), 'arbitrary.xlsx');
    const before = JSON.stringify(result);
    const draft = prepareWyogapDraft(result);
    const groups = summarizeWyogapIssues(draft.issues);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].kind, 'completion');
    assert.equal(groups[0].affectedCount, index === 3 ? 720 : 520);
    assert.match(groups[0].sample, /baris 2–/);
    assert.ok(draft.issues.every(i => i.code === 'ACADEMIC_MISSING' && i.field && i.expected && i.source));
    const completed = prepareWyogapDraft(result, choose(subjects[index]));
    assert.equal(completed.issues.length, 0);
    assert.equal(completed.questions.length, index === 3 ? 720 : 520);
    assert.equal(JSON.stringify(result), before);
  });
});

test('catalog action resets dependencies, filters by level without guessing, explicit confirmation stays a UI responsibility', () => {
  const mapping = choose('MAT-SMP');
  assert.deepEqual(mapping, { subject_code: 'MAT-SMP', education_level_id: 'smp', grade: 9 });
  assert.deepEqual(changeWyogapMapping(mapping, 'subject_code', '', WYOGAP_SUBJECTS), { subject_code: '', education_level_id: '', grade: '' });
  assert.deepEqual(changeWyogapMapping(mapping, 'education_level_id', 'sd', WYOGAP_SUBJECTS), { subject_code: '', education_level_id: 'sd', grade: '' });
});

test('safe exact source level/class aliases; source conflicts precise and never overwritten', () => {
  for (const [alias, klass, code] of [['SD/MI', 'Kelas VI', 'MAT-SD'], ['MI', '6', 'MAT-SD'], ['SMP/MTs', 'Kelas 9', 'MAT-SMP'], ['MTs', 'IX', 'MAT-SMP']]) {
    const result = source();
    delete question(result).data.education_level_id;
    delete question(result).data.grade;
    Object.assign(question(result).data, { jenjang: alias, kelas: klass, subject_code: code });
    const draft = prepareWyogapDraft(result);
    assert.equal(draft.issues.filter(i => i.row === question(result).row && i.sheet === question(result).sheet).length, 0);
    assert.equal(draft.questions[0].grade, code === 'MAT-SD' ? 6 : 9);
  }
  assert.deepEqual(normalizeWyogapMapping({ education_level_id: 'SMP/MTs', grade: 'Kelas IX' }), { education_level_id: 'smp', grade: 9 });
  const result = source();
  Object.assign(question(result).data, { education_level_id: 'sd', grade: 6, kelas: 'Kelas 6', subject_code: 'MAT-SD' });
  const draft = prepareWyogapDraft(result, choose('MAT-SMP'));
  const conflict = draft.issues.find(i => i.code === 'ACADEMIC_CONFLICT' && i.field === 'grade');
  assert.equal(conflict.source, 6); assert.equal(conflict.chosen, 9); assert.equal(conflict.expected, 6);
  assert.equal(draft.questions[0].grade, 6); assert.equal(draft.questions[0].subject_code, 'MAT-SD');
  Object.assign(question(result).data, { jenjang: 'smp', kelas: 9 });
  assert.equal(prepareWyogapDraft(result).issues.filter(i => i.code === 'ACADEMIC_SOURCE_CONFLICT').length, 2);
});

test('mixed source metadata works per question, invalid nonempty source is not filled over', () => {
  const result = source();
  const all = result.entities.filter(e => e.kind === 'question');
  all.forEach((e, i) => {
    delete e.data.education_level_id; delete e.data.grade;
    Object.assign(e.data, { jenjang: i % 2 ? 'SD/MI' : 'SMP/MTs', kelas: i % 2 ? 'VI' : 'IX', subject_code: i % 2 ? 'MAT-SD' : 'MAT-SMP' });
  });
  assert.equal(prepareWyogapDraft(result).issues.length, 0);
  all[0].data.kelas = '9 mungkin';
  const draft = prepareWyogapDraft(result, choose('MAT-SMP'));
  assert.ok(draft.issues.some(i => i.code === 'ACADEMIC_INVALID'));
  assert.ok(Number.isNaN(draft.questions[0].grade));
});

test('optional fields absent remain empty, estimate default disclosed, malformed answers block independently of completion', () => {
  const result = source();
  for (const entity of result.entities) {
    for (const field of ['theme', 'topic', 'clue', 'explanation', 'pembahasan', 'estimate_minutes', 'media_url']) delete entity.data[field];
  }
  let draft = prepareWyogapDraft(result, choose('MAT-SMP'));
  assert.equal(draft.issues.length, 0);
  assert.equal(draft.questions[0].theme, null); assert.equal(draft.questions[0].topic, null);
  assert.equal(draft.questions[0].versions[0].clue, null);
  assert.equal(draft.questions[0].versions[0].estimate_minutes, 2);
  assert.equal(draft.notices.length, result.entities.filter(e => e.kind === 'version').length);
  const v = result.entities.find(e => e.kind === 'version' && result.entities.some(o => o.kind === 'option' && o.parentKey === e.key));
  result.entities.filter(e => e.kind === 'option' && e.parentKey === v.key).forEach(o => { o.data.is_correct = false; });
  draft = prepareWyogapDraft(result);
  const groups = summarizeWyogapIssues(draft.issues);
  assert.ok(groups.some(g => g.kind === 'completion'));
  assert.ok(groups.some(g => g.kind === 'error' && /kuncinya/.test(g.message)));
  assert.ok(prepareWyogapDraft(result, choose('MAT-SMP')).issues.length);
  const categoryVersion = result.entities.find(e => e.kind === 'version' && result.entities.some(c => c.kind === 'category' && c.parentKey === e.key));
  const category = result.entities.find(e => e.kind === 'category' && e.parentKey === categoryVersion.key);
  category.data.category_label = '[broken';
  assert.doesNotThrow(() => prepareWyogapDraft(result, choose('MAT-SMP')));
  assert.ok(prepareWyogapDraft(result, choose('MAT-SMP')).issues.some(i => i.code === 'ANSWERS_INVALID' && i.row === categoryVersion.row));
});

test('server same completion normalizer blocks before any RPC; no publication rights inferred', async () => {
  let calls = 0;
  const handler = createWyogapPost({ requireAdminPermission: async () => ({ allowed: true, supabase: { rpc: async () => { calls++; throw Error('must not write'); } } }) });
  const req = (mapping, mode = 'DRAFT') => new Request('http://localhost/api/import/wyogap?action=import-bank&fileName=neutral.xlsx', { method: 'POST', headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'x-import-confirmation': `IMPORT BANK ${mode}`, 'x-wyogap-mode': mode, 'x-wyogap-mapping': JSON.stringify(mapping) }, body: fs.readFileSync(directory + files[3]) });
  const response = await handler(req({}));
  assert.equal(response.status, 422);
  const body = await response.json();
  assert.equal(body.data.issueGroups.length, 1); assert.equal(body.data.issueGroups[0].affectedCount, 720);
  assert.equal((await handler(req(choose('MAT-SMP'), 'PUBLISH_ALL'))).status, 422);
  assert.equal(calls, 0);
});
