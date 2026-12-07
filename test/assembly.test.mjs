// assembly.test.mjs — verified steps on the first-parent chain, and copy number, on hand-made graphs.
import test from 'node:test';
import assert from 'node:assert/strict';
import A, { NOT_A_GATE, verified, chain, index, copies } from '../src/assembly.mjs';

const run = (head_sha, name, conclusion) => ({ head_sha, name, conclusion });

test('verified: a gate passed and none failed; the Pages deployment is never a gate', () => {
  const v = verified([run('a', 'gate', 'success'), run('a', NOT_A_GATE, 'failure'), run('b', 'gate', 'success'), run('b', 'lint', 'failure'), run('c', NOT_A_GATE, 'success'), run('d', 'gate', 'cancelled'), null, { head_sha: 5, name: 'gate', conclusion: 'success' }, run('e', 'gate', 'failure'), run('e', 'gate', 'success')]);
  assert.deepEqual([...v].sort(), ['a']);
  assert.equal(verified('runs').size, 0);
  assert.equal(NOT_A_GATE, 'pages build and deployment');
  for (const k of ['NOT_A_GATE', 'verified', 'chain', 'index', 'copies']) assert.ok(k in A, k);
});

test('chain: first parents from the head back to the first commit, safe from loops', () => {
  const c = [{ sha: 'h', parents: ['g', 'x'] }, { sha: 'g', parents: ['f'] }, { sha: 'f', parents: [] }, { sha: 'x', parents: ['f'] }, null, { sha: 7 }];
  assert.deepEqual(chain(c, 'h'), ['h', 'g', 'f']);
  assert.deepEqual(chain(c, 'x'), ['x', 'f']);
  assert.deepEqual(chain([{ sha: 'p', parents: ['q'] }, { sha: 'q', parents: ['p'] }], 'p'), ['p', 'q']);
  assert.deepEqual(chain([{ sha: 'p', parents: 'q' }, { sha: 'q', parents: [] }], 'p'), ['p']);
  assert.deepEqual(chain([{ sha: 'p', parents: ['gone'] }], 'p'), ['p']);
  assert.deepEqual(chain(c, 'nope'), []); assert.deepEqual(chain('c', 'h'), []);
});

test('index: verified commits counted along the chain, and whether the head itself passes', () => {
  const c = [{ sha: 'h', parents: ['g'] }, { sha: 'g', parents: ['f'] }, { sha: 'f', parents: [] }, { sha: 'z', parents: [] }];
  assert.deepEqual(index(c, [run('h', 'gate', 'success'), run('f', 'gate', 'success'), run('z', 'gate', 'success')], 'h'), { ok: true, steps: 2, chain: 3, verifiedHead: true });
  assert.deepEqual(index(c, [run('g', 'gate', 'success')], 'h'), { ok: true, steps: 1, chain: 3, verifiedHead: false });
  assert.deepEqual(index(c, [], 'nope'), { ok: false, why: 'the head is not among the commits' });
});

test('copies: other repositories holding the very same blob, each once', () => {
  const hits = [{ repo: 'a', sha: 's' }, { repo: 'a', sha: 's' }, { repo: 'b', sha: 't' }, { repo: 'own', sha: 's' }, { repo: 'c', sha: 's' }, null];
  assert.deepEqual(copies(hits, 'own', 's'), { repos: ['a', 'c'], count: 2 });
  assert.deepEqual(copies(hits, 'own', 'none'), { repos: [], count: 0 });
  assert.deepEqual(copies('x', 'own', 's'), { repos: [], count: 0 });
});
