import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/app/school/assignments/page.js', import.meta.url), 'utf8');
const tables = readFileSync(new URL('../src/components/school/assignment-tables.js', import.meta.url), 'utf8');
const dialog = readFileSync(new URL('../src/components/school/assignment-row-dialog.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/components/school/assignment-workspace.module.css', import.meta.url), 'utf8');

test('only selected RANDOM/SET tables reserve a 3ch number column in fixed layout', () => {
  assert.match(tables, /compactNumber = false/);
  assert.match(tables, /compactNumber \? styles.selectedQuestions : ""/);
  assert.match(tables, /<AssignmentTable compactNumber caption="Soal RANDOM Terpilih"/);
  assert.match(tables, /<AssignmentTable compactNumber caption=\{caption\}/);
  assert.match(tables, /compactNumber && <colgroup>\{headers.map\(h =>/);
  assert.match(tables, /h === "Teks Pertanyaan" \? 2 : 1/);
  assert.match(tables, /h === "Aksi" \? "7rem"/);
  assert.match(tables, /max\(40rem, 100cqw\)/);
  assert.match(tables, /style=\{\{ width \}\}/);
  assert.match(tables, /table-fixed/);
  assert.match(css, /\.selectedQuestions \.numberColumn \{ width: 3ch; min-width: 0; max-width: 3ch; \}/);
  const numberCells = css.match(/\.selectedQuestions > :is\(thead, tbody\) > tr > :is\(th, td\):first-child:not\(\[colspan\]\) \{([^}]+)\}/)?.[1];
  assert.ok(numberCells, 'same scoped rule covers header and body, excluding empty spanning cells');
  for (const rule of ['box-sizing: border-box;', 'width: 3ch;', 'min-width: 0;', 'max-width: 3ch;', 'padding-inline: 0;', 'overflow-wrap: normal;', 'white-space: nowrap;', 'font-variant-numeric: tabular-nums;']) assert.ok(numberCells.includes(rule), rule);
  assert.match(tables, /min-w-0 max-w-full overflow-x-auto/);
  assert.match(tables, /min-w-\[40rem\]/);
  assert.match(tables, /whitespace-pre-wrap break-words p-3 \[overflow-wrap:anywhere\]/);
  assert.match(css, /\.workspace table \{ min-width: 40rem; \}/);
});

test('tables always render semantic headers, captions and visible empty rows', () => {
  for (const fragment of ['<table', '<caption', '<thead', '<tbody', 'scope="col"', 'colSpan={headers.length}', 'count ? children : <tr>']) assert.ok(tables.includes(fragment), fragment);
  for (const label of ['#', 'Tema', 'Topik', 'Jumlah Pertanyaan', 'Kode Pertanyaan', 'Teks Pertanyaan', 'Belum ada konfigurasi RANDOM.', 'Belum ada soal SET terpilih.', 'Tidak ada hasil bank soal.']) assert.ok(tables.includes(label), label);
});

test('form and detail use exclusive RANDOM/SET tables and bank search remains tabular', () => {
  assert.match(page, /form.type === "RANDOM" \? \(\s*<section[\s\S]*?<RandomTable\s+rows=\{config\}[\s\S]*?: \(\s*<section[\s\S]*?<QuestionsTable\s+caption="Soal SET Terpilih"/);
  assert.match(page, /onChange=\{readOnly \? undefined : setConfig\}/);
  assert.match(dialog, /QuestionsTable caption="Hasil Pencarian Bank Soal SET"/);
  assert.doesNotMatch(tables, /dangerouslySetInnerHTML/);
  const questionTable = tables.slice(tables.indexOf('export function QuestionsTable'));
  assert.doesNotMatch(questionTable, /<input|<select|<textarea/);
});

test('subject switches save and restore separate drafts; workspace load does not clear selection', () => {
  const change = page.slice(page.indexOf('async function changeSubject'), page.indexOf('async function mutate'));
  assert.match(change, /drafts.current\[form.subject\] = \{ config, questions \}/);
  assert.match(change, /drafts.current\[value\]/);
  assert.match(change, /setConfig\(draft.config\);\s*setQuestions\(draft.questions\)/);
  const load = page.slice(page.indexOf('async function load'), page.indexOf('async function perform'));
  assert.doesNotMatch(load, /setConfig|setQuestions/);
  assert.equal((load.match(/token === generation.current/g) || []).length, 2);
});

test('limits, duplicate prevention, removal and canonical RPC payload are retained', () => {
  assert.match(page, /total >= Number\(form.question_count\)/);
  assert.match(page, /total < 1 \|\| total > Number\(form.question_count\)/);
  assert.match(page, /old.some\(\(x\) => x.id === q.id\)\s*\? old/);
  assert.match(page, /old.filter\(\(x\) => x.id !== q.id\)/);
  assert.match(tables, /rows.filter\(\(_, i\) => i !== index\)/);
  assert.match(tables, /Number\(limit\) - rows.reduce/);
  assert.match(page, /school_assignments_create/);
  assert.match(page, /question_version_id:\s*q.question_version_id/);
});
