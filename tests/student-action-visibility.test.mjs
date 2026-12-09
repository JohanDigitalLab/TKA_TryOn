import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/components/student/action-tables.js', import.meta.url), 'utf8');

test('visibility handlers passed to child effects are stable callbacks', () => {
  assert.match(source, /const updateVisibility = useCallback\(/);
  assert.match(source, /const assignmentVisibility = useCallback\(/);
  assert.match(source, /const tryoutVisibility = useCallback\(/);
  assert.match(source, /onHasData=\{assignmentVisibility\}/);
  assert.match(source, /onHasData=\{tryoutVisibility\}/);
  assert.doesNotMatch(source, /onHasData=\{\(visible\) =>/);
});

test('repeated visibility reports preserve state identity once loaded', () => {
  const expression = source.match(/setLoaded\(\(previous\) => (previous\[key\] \? previous : \{ \.\.\.previous, \[key\]: true \})\)/);
  assert.ok(expression);
  const update = new Function('previous', 'key', `return (${expression[1]});`);
  const initial = { assignment: false, tryout: false };
  const assignment = update(initial, 'assignment');
  assert.deepEqual(assignment, { assignment: true, tryout: false });
  assert.equal(update(assignment, 'assignment'), assignment);
  const complete = update(assignment, 'tryout');
  assert.deepEqual(complete, { assignment: true, tryout: true });
  assert.equal(update(complete, 'tryout'), complete);
  assert.equal(update(complete, 'assignment'), complete);
});
