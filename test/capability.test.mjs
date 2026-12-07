// capability.test.mjs — the possibility map on hand-made results.
import test from 'node:test';
import assert from 'node:assert/strict';
import C, { RELIABLE, IMPOSSIBLE, status, map, frontier } from '../src/capability.mjs';

const r = (dot, ...values) => ({ run: `run ${dot}`, dot, values });

test('status: two dots and every value at least 95% is reliable; one dot never is', () => {
  assert.deepEqual(status([r(1, 950, 990), r(2, 999)], 1000), { status: 'reliable', runs: 2, dots: 2, low: 950, high: 999 });
  assert.equal(status([r(1, 949), r(2, 999)], 1000).status, 'unsettled');
  assert.deepEqual(status([r(1, 1000), r(1, 1000)], 1000), { status: 'unsettled', runs: 2, dots: 1, low: 1000, high: 1000 });
  assert.equal(status([r(1, 999), r(2, 999), r(3, 999)], 1000).status, 'reliable');
  assert.equal(RELIABLE, 0.95); assert.equal(IMPOSSIBLE, 0.5);
  for (const k of ['RELIABLE', 'IMPOSSIBLE', 'status', 'map', 'frontier']) assert.ok(k in C, k);
});

test('status: every value under half is impossible; half is not', () => {
  assert.deepEqual(status([r(1, 10, 499)], 1000), { status: 'impossible', runs: 1, dots: 1, low: 10, high: 499 });
  assert.equal(status([r(1, 10, 500)], 1000).status, 'unsettled');
  assert.equal(status([r(1, 10), r(2, 600)], 1000).status, 'unsettled');
});

test('status: nothing to read is unsettled, with nothing counted', () => {
  const none = { status: 'unsettled', runs: 0, dots: 0, low: null, high: null };
  for (const x of [[], 'x', [null], [{ dot: 1, values: [] }], [{ dot: 1, values: 'x' }]]) assert.deepEqual(status(x, 1000), none);
  assert.deepEqual(status([r(1, 999)], 0), none); assert.deepEqual(status([r(1, 999)], 'x'), none);
});

test('map and frontier: each cell ruled; the largest impossible and the smallest reliable setting', () => {
  const rows = map([{ maker: 'm', setting: 100, results: [r(1, 5)] }, { maker: 'm', setting: 300, results: [r(1, 40)] }, { maker: 'm', setting: 800, results: [r(1, 990), r(2, 995)] }, { maker: 'm', setting: 2000, results: [r(1, 1000), r(3, 1000)] }, { maker: 'n', setting: 50, results: [r(1, 1)] }, { setting: 1 }, null], 1000);
  assert.deepEqual(rows.map((x) => [x.maker, x.setting, x.status]), [['m', 100, 'impossible'], ['m', 300, 'impossible'], ['m', 800, 'reliable'], ['m', 2000, 'reliable'], ['n', 50, 'impossible']]);
  assert.deepEqual(frontier(rows, 'm'), { maker: 'm', impossibleUpTo: 300, reliableFrom: 800 });
  assert.deepEqual(frontier(rows, 'x'), { maker: 'x', impossibleUpTo: null, reliableFrom: null });
  assert.deepEqual(frontier([{ maker: 'm', setting: '9', status: 'reliable' }, null], 'm'), { maker: 'm', impossibleUpTo: null, reliableFrom: null });
  assert.deepEqual(map('x', 1000), []); assert.deepEqual(frontier('x', 'm').reliableFrom, null);
});
