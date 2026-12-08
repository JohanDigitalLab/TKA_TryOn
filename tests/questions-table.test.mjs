import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/components/admin/questions-workspace.js', import.meta.url), 'utf8');
const queries = await readFile(new URL('../src/lib/admin/question-list.mjs', import.meta.url), 'utf8');

test('ukuran halaman 25/50/100 dipakai untuk range database dan total halaman', () => {
  assert.match(source, /const PAGE_SIZE_OPTIONS = \[25, 50, 100\]/);
  assert.match(source, /\[pageSize, setPageSize\] = useState\(25\)/);
  assert.match(queries, /const from = page \* pageSize/);
  assert.match(queries, /\.range\(from, from \+ pageSize\)/);
  assert.match(source, /Math.ceil\(\(totalCount \|\| 0\) \/ pageSize\)/);
  assert.match(source, /disabled=\{!hasNext \|\| loading\}/);
  assert.match(source, /setPageSize\(size\);\s+setPage\(0\)/);
  assert.match(source, /page,\s+pageSize,/);
});

test('tabel tunggal mempertahankan identitas dan menampilkan materi serta ringkasan pagination', () => {
  assert.equal((source.match(/<table\b/g) || []).length, 1);
  assert.doesNotMatch(source, /Total Bank Soal|filterType|setFilterType|>Tanggal<|formatDate/);
  for (const label of ['Kode Soal', 'Jenjang / Kelas', 'Mata Pelajaran', 'Materi / Topik', 'Detail / Telaah', 'soal pada halaman ini']) {
    assert.ok(source.includes(label), label);
  }
  assert.match(source, /question.material\?\.trim\(\) \|\| "—"/);
  assert.match(source, /question.sub_material\?\.trim\(\) \|\| "—"/);
  for (const field of ['education_level_id', 'grade', 'subject_name', 'question_status']) {
    assert.ok(source.includes(`${field}: filter`), field);
  }
  assert.match(source, /return searchable.includes\(keyword\)/);
});

test('aksi lama dipertahankan dan aksi baru tidak melewati backend atau permission', () => {
  assert.match(source, /target="tka-question-detail"/);
  assert.match(source, /encodeURIComponent\(question.id\)/);
  assert.match(source, /can\(PERMISSIONS.import\) \? \(\s+<Link\s+href="\/admin\/import"/);
  assert.match(source, /onClick=\{\(\) => openArchive\(question\)\}/);
  assert.match(source, /disabled=\{!can\(PERMISSIONS.archive\)/);
  assert.match(source, /id="question-archive-help"/);
  assert.doesNotMatch(source, /\.delete\(/);
});

test('filter master dimuat tanpa focus/full scan dan halaman usang dibatasi ulang', () => {
  assert.match(source, /await loadQuestionFilterReferences\(supabase/);
  assert.match(source, /rememberFilterRows\(previous, data \|\| \[\]\)/);
  assert.doesNotMatch(source + queries, /loadQuestionCatalog|catalogRequested|onFocus=|from \+ 499/);
  for (const label of ['Jenjang', 'Kelas', 'Mata Pelajaran']) {
    const select = source.slice(source.indexOf(`aria-label="${label}"`)).split('</select>')[0];
    assert.doesNotMatch(select, /disabled=|loading/);
  }
  assert.match(source, /if \(!data.length && page > 0\) \{\s+setPage\(0\)/);
  assert.match(source, /setSearch\(event.target.value\); setPage\(0\)/);
});

test('query daftar ringan tanpa mengurangi data editor dan detail metadata', () => {
  const listSelect = queries.match(/QUESTION_PAGE_SELECT = '([^']+)'/)?.[1] + queries.match(/PAGE_VERSION_SELECT = '([^']+)'/)?.[1];
  const detailSelect = source.match(/const QUESTION_SELECT = `([\s\S]*?)`;/)?.[1];
  assert.ok(listSelect);
  assert.ok(detailSelect);
  assert.match(source, /await loadQuestionPage\(supabase/);
  assert.doesNotMatch(queries.match(/export async function loadQuestionPage[\s\S]*?(?=export async function countQuestions)/)[0], /count:|!inner/);
  assert.match(source, /\.select\(QUESTION_SELECT\)\.eq\("id", questionId\)/);
  for (const field of ['question_code', 'theme', 'topic', 'question_text', 'version_number', 'version_status']) {
    assert.ok(listSelect.includes(field), field);
  }
  for (const field of ['question_stimuli', 'question_options', 'question_category_items', 'explanation', 'clue', 'estimate_minutes']) {
    assert.ok(!listSelect.includes(field), `daftar tidak memuat ${field}`);
    assert.ok(detailSelect.includes(field), `detail mempertahankan ${field}`);
  }
});

test('badge peran admin mempertahankan desain terbaru dan penanda dekoratif aksesibel', () => {
  assert.match(source, /border-slate-600\/70 bg-slate-800\/70/);
  assert.match(source, /bg-sky-400" aria-hidden="true"/);
  assert.match(source, /<span>\{userRole\}<\/span>/);
  assert.doesNotMatch(source, /^(?:<{7}|={7}|>{7})/m);
});

test('kondisi daftar dan scroll disimpan per tab tanpa menyimpan isi soal', () => {
  assert.match(source, /sessionStorage.getItem\(LIST_STATE_KEY\)/);
  assert.match(source, /sessionStorage.setItem\(LIST_STATE_KEY/);
  assert.match(source, /window.name = "tka-question-list"/);
  assert.match(source, /window.scrollTo/);
  assert.match(source, /if \(!detailOnly && !listReady\) return/);
});
