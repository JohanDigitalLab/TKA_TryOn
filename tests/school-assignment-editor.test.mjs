import test from 'node:test';
import assert from 'node:assert/strict';
import { assignmentEditor, canEditAssignment } from '../src/lib/school/assignment-editor.mjs';

const now = Date.parse('2026-12-03T00:00:00Z');
test('helper tidak membaca jam dan mengunci tanpa waktu eksplisit', () => {
  const input = workspace();
  const original = Date.now;
  Date.now = () => { throw new Error('clock read during render'); };
  try {
    assert.equal(canEditAssignment(undefined, {}), false);
    for (const time of [undefined, null, NaN, Infinity]) {
      assert.equal(canEditAssignment(input.assignments[0], input, time), false);
      assert.equal(assignmentEditor(input, 'a', time).editing, null);
    }
    assert.equal(canEditAssignment(input.assignments[0], input, now), true);
  } finally { Date.now = original; }
});
function workspace(type = 'RANDOM') {
  return {
    assignments: [{ assignment_id: 'a', title: 'Tugas tersimpan', subject: 'M', subject_name: 'Matematika', question_count: 5, due_at: '2099-01-01T12:00:00', type, status: 'DRAFT', effective_status: 'DRAFT', updated_at: 'version-1' }],
    subjects: [], topics: [{ theme: 'Bilangan', topic: 'Pecahan' }], students: [],
    config: [{ theme: 'Bilangan', topic: 'Pecahan', no_of_questions: 3 }],
    selected_questions: [{ id: 'q', question_version_id: 'v', question_text: 'Soal tersimpan' }],
  };
}
for (const type of ['RANDOM', 'SET']) test(`Detail ${type} mengisi header dan detail tanpa mengubah snapshot workspace`, () => {
  const input = workspace(type);
  const editor = assignmentEditor(input, 'a', now);
  assert.deepEqual(editor.editing, { id: 'a', updated_at: 'version-1' });
  assert.deepEqual(editor.form, { title: 'Tugas tersimpan', subject: 'M', question_count: 5, due_at: '2099-01-01T12:00:00', type });
  assert.deepEqual(editor.config, input.config);
  assert.deepEqual(editor.questions, input.selected_questions);
  assert.deepEqual(editor.data.subjects, [{ code: 'M', name: 'Matematika' }]);
  assert.deepEqual(editor.data.topics, input.topics);
  editor.config[0].no_of_questions = 1;
  editor.questions[0].question_text = 'Diubah';
  assert.equal(input.config[0].no_of_questions, 3);
  assert.equal(input.selected_questions[0].question_text, 'Soal tersimpan');
  assert.deepEqual(input.subjects, []);
});
test('workspace lama tanpa raw status tetap membuka DRAFT efektif, tanpa melonggarkan veto', () => {
  const input = workspace();
  delete input.assignments[0].status;
  assert.ok(assignmentEditor(input, 'a', now).editing);
  for (const status of ['ACTIVE', 'EXPIRED', 'ARCHIVED']) {
    input.assignments[0].status = status;
    assert.equal(assignmentEditor(input, 'a', now).editing, null);
  }
});
test('effective status, penerima dan deadline masing-masing mengunci form', () => {
  for (const status of ['ACTIVE', 'EXPIRED', 'ARCHIVED', undefined]) {
    const input = workspace(); input.assignments[0].effective_status = status;
    assert.equal(assignmentEditor(input, 'a', now).editing, null);
  }
  const input = workspace();
  input.students = [{ assigned: true }];
  assert.equal(canEditAssignment(input.assignments[0], input, now), false);
  input.students = [{ assigned: false }];
  for (const due_at of ['invalid', '2026-12-03T07:00:00', '2026-12-03T06:59:59']) {
    input.assignments[0].due_at = due_at;
    assert.equal(canEditAssignment(input.assignments[0], input, now), false);
  }
  input.assignments[0].due_at = '2026-12-03T07:00:01';
  assert.equal(canEditAssignment(input.assignments[0], input, now), true);
});
test('tugas hilang ditolak; current subject tidak diduplikasi', () => {
  const input = workspace(); input.subjects = [{ code: 'M', name: 'Math' }];
  assert.equal(assignmentEditor(input, 'a', now).data.subjects.length, 1);
  assert.throws(() => assignmentEditor(input, 'missing', now), /tidak ditemukan/);
});
