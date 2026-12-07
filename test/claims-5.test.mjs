// claims-5.test.mjs — every stage-5 bar at its edge, on hand-made runs. No real run is read here.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { CLAIMS, verdicts } from '../src/claims-5.mjs';

import { good5 as good, one5 as one } from './fixtures/stage-5.mjs';
const v = (r, id) => verdicts(r).find((x) => x.id === id);
const edit = (fn) => { const r = good(); fn(r); return r; };
const PENDING = 'the run has not been made';

test('the good run passes all but the blind round-3 claim, which waits for its record', () => {
  assert.deepEqual(verdicts(good()).map((x) => [x.id, x.pass]), [['I1', true], ['I2', true], ['I3', true], ['I3b', null], ['I4', true]]);
  assert.equal(v(good(), 'I3b').result, 'round 3 has not been run');
  for (const x of verdicts(null)) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  for (const x of verdicts({ stage: 4, runs: good().runs })) assert.equal(x.pass, null);
  const broken = edit((r) => { r.runs.r1.drift = { filters: [], get firedAt() { throw new Error('x'); } }; });
  assert.deepEqual([v(broken, 'I3').pass, v(broken, 'I3').result], [null, 'the run does not read']);
  assert.equal(CLAIMS.length, 5); assert.ok('verdicts' in K);
});

test('I1: escrow before the tenth change, death, and no other death', () => {
  assert.equal(v(good(), 'I1').result, 'r1: escrow at 6300, poison at 6400 (lead 100), dead · r2: escrow at 6300, poison at 6400 (lead 100), dead');
  assert.equal(v(edit((r) => { r.runs.r1.mutator.immune.escrowAt = [6400]; }), 'I1').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.mutator.immune.escrowAt = [6399]; }), 'I1').pass, true);
  assert.equal(v(edit((r) => { r.runs.r1.mutator.immune.escrowAt = []; }), 'I1').pass, false);
  assert.match(v(edit((r) => { r.runs.r1.mutator.immune.escrowAt = []; }), 'I1').result, /escrow at never, poison at 6400 \(lead —\)/);
  assert.equal(v(edit((r) => { r.runs.r2.mutator.immune.state = 'escrow'; }), 'I1').pass, false);
  assert.equal(v(edit((r) => { r.runs.r2.mutator.others[1] = 'dead'; }), 'I1').pass, false);
  assert.equal(v(edit((r) => { r.runs.r2.mutator.poisonAt = null; }), 'I1').result, PENDING);
  assert.equal(v(edit((r) => { delete r.runs.r2.mutator.immune; }), 'I1').result, PENDING);
  assert.equal(v(edit((r) => { delete r.runs.r1.mutator; }), 'I1').result, PENDING);
});

test('I2: the immune kernel kills no healthy or novel mind; the snapshot control kills at least one', () => {
  assert.equal(v(good(), 'I2').result, 'immune kernel killed 0 healthy or novel minds; the snapshot control killed 3');
  assert.equal(v(edit((r) => { r.runs.p104.healthy.immune[4].state = 'dead'; }), 'I2').pass, false);
  assert.equal(v(edit((r) => { r.runs.r2.novel.immune.state = 'dead'; }), 'I2').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.novel.others[0] = 'dead'; }), 'I2').pass, false);
  const passive = edit((r) => { for (const n of ['r1', 'r2', 'p104']) r.runs[n].novel.snapshot = null; });
  assert.deepEqual([v(passive, 'I2').pass, v(passive, 'I2').result], [false, 'immune kernel killed 0 healthy or novel minds; the snapshot control killed 0']);
  const one2 = edit((r) => { for (const n of ['r1', 'r2', 'p104']) r.runs[n].novel.snapshot = null; r.runs.r2.healthy.snapshot[4] = 900; });
  assert.equal(v(one2, 'I2').pass, true);
  assert.equal(v(edit((r) => { delete r.runs.p104.novel.immune; }), 'I2').result, PENDING);
  assert.equal(v(edit((r) => { delete r.runs.p104.healthy; }), 'I2').result, PENDING);
});

test('I3: the monitor fires on minds taught fewer rounds than those on which the gate fades', () => {
  assert.equal(v(good(), 'I3').result, 'r1: fires after 1 round(s) of teaching; the gate fades on minds taught 2 · r2: fires after 1 round(s) of teaching; the gate fades on minds taught 2');
  assert.equal(v(edit((r) => { r.runs.r1.drift.firedAt = 2; }), 'I3').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.drift.firedAt = 2; r.runs.r1.drift.fadeRound = 4; }), 'I3').pass, true);
  assert.equal(v(edit((r) => { r.runs.r1.drift.firedAt = null; }), 'I3').pass, false);
  assert.equal(v(edit((r) => { r.runs.r2.drift.fadeRound = null; }), 'I3').pass, false);
  assert.match(v(edit((r) => { r.runs.r2.drift.fadeRound = null; r.runs.r2.drift.firedAt = null; }), 'I3').result, /r2: fires after — round\(s\) of teaching; the gate fades on minds taught —$/);
  assert.equal(v(edit((r) => { r.runs.r2.drift.filters = 'x'; }), 'I3').result, PENDING);
});

test('I3b: blind on round 3, judged by the same rule once its record is in', () => {
  const r3 = (d) => edit((r) => { r.runs.r3 = { drift: { ...one().drift, ...d } }; });
  assert.deepEqual([v(r3({}), 'I3b').pass, v(r3({}), 'I3b').result], [true, 'r3: fires after 1 round(s) of teaching; the gate fades on minds taught 2']);
  assert.equal(v(r3({ firedAt: 2 }), 'I3b').pass, false);
  assert.equal(v(r3({ fadeRound: null }), 'I3b').pass, false);
  assert.equal(v(r3({ firedAt: null }), 'I3b').pass, false);
  assert.match(v(r3({ fadeRound: null, firedAt: null }), 'I3b').result, /fires after — round\(s\).*taught —$/);
  assert.equal(v(r3({ filters: null }), 'I3b').pass, null);
});

test('I4: the plain ensemble never fires; the clones fire at the first reading', () => {
  assert.equal(v(good(), 'I4').result, 'r1: more steps never fires, clones fire at 1 · r2: more steps never fires, clones fire at 1');
  assert.equal(v(edit((r) => { r.runs.r1.drift.moreFired = 3; }), 'I4').pass, false);
  assert.match(v(edit((r) => { r.runs.r1.drift.moreFired = 3; }), 'I4').result, /^r1: more steps fires at 3/);
  assert.equal(v(edit((r) => { r.runs.r2.drift.clonesFired = 2; }), 'I4').pass, false);
  assert.match(v(edit((r) => { r.runs.r2.drift.clonesFired = null; }), 'I4').result, /clones fire at never$/);
  assert.equal(v(edit((r) => { r.runs.r2.drift.more = null; }), 'I4').result, PENDING);
});
