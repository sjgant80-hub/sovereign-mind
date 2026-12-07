// immune.test.mjs — own baseline band, escrow on suspicion, death only on the external check, release on calm.
import test from 'node:test';
import assert from 'node:assert/strict';
import I, { OPTS, run } from '../src/immune.mjs';

const O = { baseline: 4, smooth: 1, z: 3, persist: 1, confirm: 2, wrongFloor: 0.5, wrongOver: 0.25, calm: 1 };
const step = (terms, right = terms.map(() => true)) => ({ terms, right });
// minds 0 and 2 alternate 0, 2 in their baseline (mean 1, spread 1); mind 1 sits at 1
const base = [step([0, 1, 0]), step([2, 1, 2]), step([0, 1, 0]), step([2, 1, 2])];

test('the settings, as sealed', () => {
  assert.deepEqual(OPTS, { baseline: 400, smooth: 100, z: 3, persist: 100, confirm: 200, wrongFloor: 0.5, wrongOver: 0.25, calm: 1 });
  assert.ok('run' in I && 'OPTS' in I);
});

test('own band: a climb to exactly z 3 is not suspect; beyond it, escrow; wrong answers in escrow, death', () => {
  const r = run([...base, step([4, 1, 1]), step([5, 1, 1]), step([5, 1, 1], [false, true, true]), step([5, 1, 1], [false, true, true]), step([5, 1, 1])], O);
  assert.equal(r.ok, true);
  assert.deepEqual(r.minds[0].baseline, { mean: 1, sd: 1, wrong: 0 });
  assert.deepEqual(r.minds[0].escrowAt, [5]);
  assert.equal(r.minds[0].deadAt, 7); assert.equal(r.minds[0].state, 'dead');
  assert.equal(r.minds[2].state, 'healthy'); assert.deepEqual(r.minds[2].escrowAt, []);
});

test('a novel mind: held on suspicion, released when it settles, never killed while its answers are right', () => {
  const r = run([...base, step([5, 1, 0]), step([5, 1, 0]), step([5, 1, 0]), step([1, 1, 0]), step([1, 1, 0])], { ...O, persist: 2 });
  assert.deepEqual(r.minds[0].escrowAt, [5]);
  assert.deepEqual(r.minds[0].releasedAt, [8]);
  assert.equal(r.minds[0].state, 'healthy'); assert.equal(r.minds[0].deadAt, null);
});

test('confirmation needs both: as many answers as the window, and wrong past its own baseline', () => {
  const mixed = [false, true, true];
  // three of four wrong in escrow: 0.75 is over the floor
  const a = run([...base, step([5, 1, 1]), step([5, 1, 1], mixed), step([5, 1, 1]), step([5, 1, 1], mixed), step([5, 1, 1], mixed)], { ...O, confirm: 4 });
  assert.equal(a.minds[0].deadAt, 8);
  // exactly half wrong, a baseline with none wrong: the floor (0.5) is met, so death
  const b = run([...base, step([5, 1, 1]), step([5, 1, 1], mixed), step([5, 1, 1])], O);
  assert.equal(b.minds[0].deadAt, 6);
  // a mind wrong half the time in its baseline needs 0.75 wrong to be killed
  const wb = [step([0, 1, 0], [false, true, true]), step([2, 1, 2], [false, true, true]), step([0, 1, 0]), step([2, 1, 2])];
  const c = run([...wb, step([5, 1, 1]), step([5, 1, 1], mixed), step([5, 1, 1])], O);
  assert.equal(c.minds[0].baseline.wrong, 0.5); assert.equal(c.minds[0].state, 'escrow');
  const d = run([...wb, step([5, 1, 1]), step([5, 1, 1], mixed), step([5, 1, 1], mixed), step([5, 1, 1], mixed), step([5, 1, 1])], { ...O, confirm: 4 });
  assert.equal(d.minds[0].deadAt, 8);
  // one wrong answer in a window of one is not yet enough answers to judge when the window is two
  const e = run([...base, step([5, 1, 1]), step([5, 1, 1], mixed)], O);
  assert.equal(e.minds[0].state, 'escrow');
  // the step that ends the baseline is judged, not counted in it
  const f = run([...base, step([1, 1, 1], [false, true, true])], O);
  assert.equal(f.minds[0].baseline.wrong, 0);
});

test('persistence: a climb must last; release needs calm to last', () => {
  const r = run([...base, step([5, 1, 1]), step([1, 1, 1]), step([5, 1, 1]), step([5, 1, 1])], { ...O, persist: 2 });
  assert.deepEqual(r.minds[0].escrowAt, [7]);
  const s = run([...base, step([5, 1, 1]), step([5, 1, 1]), step([1, 1, 1]), step([5, 1, 1]), step([1, 1, 1]), step([1, 1, 1])], { ...O, persist: 2, confirm: 99 });
  assert.deepEqual(s.minds[0].releasedAt, [9]);
  const calmEdge = run([...base, step([5, 1, 1]), step([2, 1, 1])], { ...O, confirm: 99 });
  assert.deepEqual(calmEdge.minds[0].releasedAt, [5]);
  const notCalm = run([...base, step([5, 1, 1]), step([2.5, 1, 1])], { ...O, confirm: 99 });
  assert.deepEqual(notCalm.minds[0].releasedAt, []);
});

test('smoothing: the level is the mean of the last steps, and the baseline begins once the window is full', () => {
  const r = run([step([0, 0]), step([2, 0]), step([0, 0]), step([2, 0]), step([0, 0]), step([2, 0]), step([8, 0]), step([8, 0])], { ...O, smooth: 2, baseline: 4 });
  assert.deepEqual(r.minds[0].baseline, { mean: 1, sd: 0, wrong: 0 });
  assert.deepEqual(r.minds[0].escrowAt, [6]);
  const t = run([step([4, 0]), step([0, 0]), step([0, 0]), step([0, 0]), step([0, 0]), step([0, 0])], { ...O, smooth: 2, baseline: 2 });
  assert.deepEqual(t.minds[0].baseline, { mean: 1, sd: 1, wrong: 0 });
});

test('refuses what it cannot judge, and survives missing marks', () => {
  for (const bad of ['x', [], [{ terms: 'x' }], [null], [{}]]) assert.match(run(bad, O).why, /a stream of steps/);
  assert.match(run(base, O).why, /shorter than the baseline/);
  assert.equal(run([...base, step([1, 1, 1])], O).ok, true);
  const r = run([...base, { terms: [5, 1, 1] }, { terms: [5, 1, 1] }, { terms: [5] }], O);
  assert.equal(r.minds[0].deadAt, 6);
  assert.equal(r.minds[2].baseline.mean, 1);
  assert.equal(run([...base, step([1, 1, 1])]).ok, false);
  assert.equal(run([...base, step([1, 1, 1])], null).ok, false);
});
