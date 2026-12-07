// closure.test.mjs — what the estate makes again, what was copied, what a hand wrote.
import test from 'node:test';
import assert from 'node:assert/strict';
import Z, { KINDS, matches, kind, closure } from '../src/closure.mjs';

test('matches: an exact path, a folder, or a file kind at any depth', () => {
  assert.equal(matches('a/b.js', 'a/b.js'), true); assert.equal(matches('a/b.js', 'a/'), true); assert.equal(matches('a/b.js', '*.js'), true);
  assert.equal(matches('a/b.js', 'a'), false); assert.equal(matches('ab/c', 'a/'), false); assert.equal(matches('a/b.mjs', '*.js'), false);
  assert.equal(matches('a', ''), false); assert.equal(matches(7, 'a'), false); assert.equal(matches('a', 7), false);
  assert.deepEqual(KINDS, ['made', 'copied', 'external', 'written']);
  for (const k of ['KINDS', 'matches', 'kind', 'closure']) assert.ok(k in Z, k);
});

test('kind: the first rule that matches, and written when none does', () => {
  const rules = [['data/x.json', 'external'], ['data/', 'made'], ['src/', 'nonsense'], ['*.md', 'copied']];
  assert.equal(kind('data/x.json', rules), 'external'); assert.equal(kind('data/y.json', rules), 'made');
  assert.equal(kind('src/a.mjs', rules), 'written'); assert.equal(kind('README.md', rules), 'copied'); assert.equal(kind('LICENSE', rules), 'written');
  assert.equal(kind('LICENSE', 'rules'), 'written');
});

test('closure: made counts only when made again; external is not counted; every gap listed', () => {
  const files = [{ path: 'page.html', kind: 'made' }, { path: 'run.json', kind: 'made' }, { path: 'vendor/x.js', kind: 'copied' }, { path: 'src/b.mjs', kind: 'written' }, { path: 'src/a.mjs', kind: 'written' }, { path: 'fonts/f.woff2', kind: 'external' }, { path: 'odd', kind: 'weird' }, null];
  const c = closure(files, { 'page.html': true, 'run.json': 'yes' });
  assert.deepEqual(c, { ok: true, made: 1, unmade: 1, copied: 1, written: 2, external: 1, ratio: 1 / 5, gaps: ['run.json', 'src/a.mjs', 'src/b.mjs'] });
  assert.equal(closure(files, null).made, 0);
  assert.equal(closure([{ path: 'f', kind: 'external' }], {}).ratio, 0);
  assert.deepEqual(closure([], {}), { ok: false, why: 'no files to count' }); assert.equal(closure('x', {}).ok, false);
  assert.equal(closure([{ path: 'a', kind: 'made' }], { a: true }).ratio, 1);
});
