import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('all assignment primary buttons use consistent solid brand and interaction states', () => {
 const paths = ['app/school/assignments/page.js', 'components/school/assignment-row-dialog.js', 'components/school/assignment-student-dialog.js', 'components/school/assignment-tables.js'];
 const classes = paths.map(path => {
  const source = read(path);
  assert.doesNotMatch(source, /gradient|from-blue|to-indigo/, path);
  const primary = source.match(/const primaryClass = "([^"]+)";/)[1];
  for (const token of ['bg-blue-700', 'enabled:hover:bg-blue-800', 'focus-visible:outline-blue-600', 'disabled:cursor-not-allowed', 'disabled:opacity-40']) assert.ok(primary.includes(token), `${path}: ${token}`);
  return primary;
 });
 assert.equal(new Set(classes).size, 1);
});

test('workspace prevents inherited button images without changing shared portal styles', () => {
 const css = read('components/school/assignment-workspace.module.css');
 assert.match(css, /\.workspace button \{ background-image: none;/);
 assert.match(css, /\.workspace :is\(button, input, select, textarea, \[tabindex\]\):focus-visible/);
 assert.match(css, /\.selectedQuestions \.numberColumn \{ width: 3ch;/);
 assert.doesNotMatch(read('app/school/assignments/page.js'), /import.*buttonClass/);
 assert.doesNotMatch(read('components/portal-header.js'), /gradient/);
});
