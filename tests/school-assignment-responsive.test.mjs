import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const page = read('app/school/assignments/page.js');
const tables = read('components/school/assignment-tables.js');
const portal = read('components/school/portal.js');
test('detail tables constrain overflow internally and wrap question text and controls', () => {
 assert.match(tables, /min-w-0 max-w-full overflow-x-auto/);
 assert.match(tables, /role="region" aria-label=\{caption\} tabIndex=\{0\}/);
 assert.match(tables, /table-fixed/);
 assert.match(tables, /overflow-wrap:anywhere/);
 assert.match(tables, /\[&_input\]:min-w-0/);
 assert.doesNotMatch(tables, /min-w-64/);
});
test('list heading stays accessible behind left create CTA; selected caption behavior is retained', () => {
 assert.match(page, /<h2 id="assignment-list-title" className="sr-only">Daftar Tugas<\/h2>/);
 assert.match(page, /htmlFor="assignment-search"/);
 assert.match(portal, /titleAction \? "sr-only"/);
 assert.match(tables, /captionAction \? "sr-only"/);
 assert.equal((page.match(/captionAction=\{addRowAction\}/g) || []).length, 2);
 assert.match(page, /const addRowAction = !readOnly/);
 assert.equal((page.match(/>Tambah Baris<\/button>/g) || []).length, 1);
});
test('top close and footer cancel share cancellation without writes', () => {
 assert.equal((page.match(/onClick=\{cancelEditor\}/g) || []).length, 2);
 const cancel = page.slice(page.indexOf('  function cancelEditor'), page.indexOf('  const total'));
 assert.match(cancel, /await load\(\)/);
 assert.match(cancel, /drafts.current = \{\}/);
 assert.doesNotMatch(cancel, /school_assignments_(create|update|mutate)/);
});
test('action columns retain accessible labels and right aligned actions', () => {
 for (const text of [page, tables, read('components/school/assignment-student-dialog.js')]) {
  assert.match(text, /<span className="sr-only">Aksi<\/span>/);
  assert.match(text, /text-right/);
 }
 assert.match(page, /flex flex-col items-end justify-end gap-2 sm:flex-row/);
});

test('workspace styles are scoped, touch friendly and keyboard accessible', () => {
 const css = read('components/school/assignment-workspace.module.css');
 assert.match(page, /styles.workspace/);
 assert.match(css, /min-height: 44px/);
 assert.match(css, /:focus-visible/);
 assert.match(css, /cursor: not-allowed/);
 assert.match(css, /flex-direction: row-reverse/);
 assert.match(css, /prefers-reduced-motion/);
 for (const path of ['components/school/assignment-row-dialog.js', 'components/school/assignment-student-dialog.js']) {
  const source = read(path);
  assert.match(source, /flex items-start justify-between/);
  assert.match(source, /className=\{primaryClass\}/);
 }
 for (const status of ['ACTIVE', 'DRAFT', 'EXPIRED']) assert.ok(page.includes('a.effective_status === "' + status + '"'));
 assert.match(page, /border-emerald-200/); assert.match(page, /border-amber-200/);
});
