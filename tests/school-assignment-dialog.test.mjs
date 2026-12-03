import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../src/app/school/assignments/page.js');
const dialog = read('../src/components/school/assignment-row-dialog.js');

test('responsive fields and balanced radios use exact requested labels', () => {
  assert.match(page, /grid grid-cols-1 gap-4 lg:grid-cols-3/);
  assert.match(page, /legend className="sr-only">Jenis Soal/);
  assert.match(page, /md:grid-cols-2/);
  for (const label of ['Pertanyaan random sesuai tema dan topik yang dipilih', 'Daftar pertanyaan spesifik yang dipilih']) assert.ok(page.includes(label));
});

test('both creation and DRAFT share popup outside parent form; read-only stays separate', () => {
  assert.equal((page.match(/>Tambah Baris<\/button>/g) || []).length, 1);
  assert.match(page, /data && showForm && !readOnly && addingRow && \(\s*<AssignmentRowDialog/);
  assert.ok(page.indexOf('<AssignmentRowDialog') > page.indexOf('</form>'));
  assert.doesNotMatch(page, /rows=\{data.questions\}|setConfig\(old => \[\.\.\.old, \{ theme: ""/);
  assert.match(page, /const readOnly = !creating && !canEditAssignment/);
  assert.match(page, /name === "type" \|\| name === "subject"\) setAddingRow\(false\)/);
  assert.match(page, /setAddingRow\(false\);\s*perform/);
});

test('search is explicit, gates results and invalidates stale responses on edits or unmount', () => {
  assert.match(dialog, /\[results, setResults\] = useState\(null\)/);
  assert.match(dialog, /results === null \? <p role="status">Tekan Cari/);
  assert.match(dialog, /if \(type === "SET"\) \{ search\(\); return; \}/);
  assert.match(dialog, /type="submit" disabled=\{busy\} className=\{primaryClass\}>Cari/);
  const change = dialog.slice(dialog.indexOf('function changeQuery'), dialog.indexOf('async function search'));
  assert.match(change, /request.current \+= 1/);
  assert.match(change, /setResults\(null\)/);
  assert.match(dialog, /token === request.current\) setResults\(result.questions\)/);
  const effect = dialog.slice(dialog.indexOf('useEffect(()'), dialog.indexOf('function changeQuery'));
  assert.doesNotMatch(effect, /rpc\(|search\(/);
  assert.match(effect, /request.current \+= 1/);
});

test('dialog provides modal keyboard lifecycle, isolated form and validated random rows', () => {
  for (const fragment of ['element.showModal()', 'element.close()', 'previous?.focus()', 'aria-labelledby="assignment-row-title"', 'onCancel=', 'event.preventDefault()', 'Number.isInteger(count)', 'count > remaining', 'topics.some', 'onRandom({ ...row, no_of_questions: count })']) assert.ok(dialog.includes(fragment), fragment);
  assert.equal((dialog.match(/<form /g) || []).length, 1);
  assert.match(page, /old.length < Number\(form.question_count\)/);
  assert.match(page, /old.some\(\(x\) => x.id === q.id\)\s*\? old/);
});
