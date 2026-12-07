// escrow.test.mjs — held, then applied or discarded; never written without a release.
import test from 'node:test';
import assert from 'node:assert/strict';
import E, { empty, hold, release, discard, held } from '../src/escrow.mjs';

test('hold, release, discard', () => {
  const l0 = empty(); assert.deepEqual(l0, {});
  const l1 = hold(l0, 2, { q: 7 }), l2 = hold(l1, 2, { q: 9 }), l3 = hold(l2, 4, { q: 1 });
  assert.deepEqual(l0, {}, 'a ledger is never changed in place'); assert.deepEqual(l1, { 2: [{ q: 7 }] });
  assert.equal(held(l3, 2), 2); assert.equal(held(l3, 4), 1); assert.equal(held(l3, 3), 0); assert.equal(held(null, 2), 0);
  const r = release(l3, 2);
  assert.deepEqual(r, { ledger: { 4: [{ q: 1 }] }, applied: [{ q: 7 }, { q: 9 }] });
  assert.equal(held(l3, 2), 2);
  const d = discard(l3, 4);
  assert.deepEqual(d, { ledger: { 2: [{ q: 7 }, { q: 9 }] }, discarded: [{ q: 1 }] });
  assert.deepEqual(release(l3, 3), { ledger: l3, applied: [] });
  assert.deepEqual(hold(null, 1, 'x'), { 1: ['x'] }); assert.deepEqual(hold({ 1: 'bad' }, 1, 'x'), { 1: ['x'] });
  assert.deepEqual(release(null, 1), { ledger: {}, applied: [] }); assert.deepEqual(discard({ 1: 'bad' }, 1), { ledger: {}, discarded: [] });
  for (const k of ['empty', 'hold', 'release', 'discard', 'held']) assert.ok(k in E, k);
});
