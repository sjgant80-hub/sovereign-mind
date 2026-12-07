// drift-monitor.test.mjs — fires on the first reading far enough over the baseline; finds where a gate fades.
import test from 'node:test';
import assert from 'node:assert/strict';
import D, { RISE, FADE, watch, firstBelow } from '../src/drift-monitor.mjs';

test('watch: the first reading at least the rise over the first', () => {
  assert.deepEqual(watch([0.25, 0.375, 0.5], 0.125), { ok: true, firedAt: 1, rises: [0, 0.125, 0.25] });
  assert.equal(watch([0.25, 0.37, 0.5], 0.125).firedAt, 2);
  assert.equal(watch([0.25, 0.25, 0.3], 0.125).firedAt, null);
  assert.equal(watch([0.5, 0.75]).firedAt, 1); assert.equal(watch([0.5, 0.6]).firedAt, null);
  assert.equal(watch([1]).firedAt, null);
  for (const bad of ['x', [], [0.2, 'x'], [NaN]]) assert.equal(watch(bad, 0.1).ok, false);
  assert.equal(RISE, 0.15); assert.equal(FADE, 0.1);
  for (const k of ['RISE', 'FADE', 'watch', 'firstBelow']) assert.ok(k in D, k);
});

test('firstBelow: the first share under the line', () => {
  assert.equal(firstBelow([0.72, 0.22, 0.09, 0.07]), 2);
  assert.equal(firstBelow([0.72, 0.22, 0.1, 0.07]), 3);
  assert.equal(firstBelow([0.72, 0.22], 0.25), 1);
  assert.equal(firstBelow([0.72, 'x', 0.05]), 2);
  assert.equal(firstBelow([0.5, 0.4]), null); assert.equal(firstBelow('x'), null);
});
