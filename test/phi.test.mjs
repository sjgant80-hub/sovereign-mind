// phi.test.mjs — the lesion meter on hand-made answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import P, { rightOf, lesion, signTest } from '../src/phi.mjs';

const T = true, F = false;

test('rightOf: an answer is right only when it is the checked one, and no answer is never right', () => {
  assert.deepEqual(rightOf(['1', '2', null], ['1', '3', null]), [T, F, F]);
  assert.deepEqual(rightOf(['1'], ['1', '2']), []); assert.deepEqual(rightOf('1', ['1']), []); assert.deepEqual(rightOf(['1'], '1'), []);
  assert.deepEqual(rightOf([], []), []);
  for (const k of ['rightOf', 'lesion', 'signTest']) assert.ok(k in P, k);
});

test('lesion: the whole against the best way of running its parts with the binding cut', () => {
  const r = lesion([T, T, F, T], [['a', [T, F, F, T]], ['b', [T, T, F, F]], ['c', [F, F, F, F]]]);
  assert.deepEqual({ ...r, p: undefined }, { ok: true, n: 4, whole: 3, best: 'a', bestCount: 2, phi: 1, wins: 1, losses: 0, p: undefined, counts: { a: 2, b: 2, c: 0 } });
  assert.ok(Math.abs(r.p - 0.5) < 1e-12);
  // the best is the one with the most right; a later one has to be strictly better to take its place
  const s = lesion([F, F, T], [['x', [F, F, F]], ['y', [T, T, F]], ['z', [T, T, F]]]);
  assert.equal(s.best, 'y'); assert.equal(s.phi, -1); assert.equal(s.wins, 1); assert.equal(s.losses, 2); assert.equal(s.p, signTest(1, 2));
  // only true is right, on either side
  const u = lesion(['yes', T, 1], [['a', ['yes', F, T]]]);
  assert.deepEqual([u.whole, u.bestCount, u.wins, u.losses], [1, 1, 1, 1]);
});

test('lesion: refuses what is not a lesion, and says why', () => {
  const why1 = 'a lesion needs the whole and at least one way of running its parts with the binding cut', why2 = 'every cut alternative needs a name and an answer for every question';
  for (const [w, s] of [[[], [['a', []]]], ['TT', [['a', [T, T]]]], [[T], []], [[T], 'a']]) assert.deepEqual(lesion(w, s), { ok: false, why: why1 });
  for (const s of [[['a', [T, T]]], [[7, [T]]], [['a', 'T']], ['a'], [['a', [T]], ['b']]]) assert.deepEqual(lesion([T], s), { ok: false, why: why2 });
});

test('signTest: the one-sided exact binomial tail', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} is not ${b}`);
  assert.equal(signTest(0, 0), 1); near(signTest(3, 0), 1 / 8); near(signTest(2, 1), 0.5);
  near(signTest(5, 2), 29 / 128); near(signTest(0, 3), 1);
  for (const [w, l] of [[-1, 2], [2, -1], [1.5, 2], [2, '3']]) assert.ok(Number.isNaN(signTest(w, l)));
});
