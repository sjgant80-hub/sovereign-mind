// claims-1.test.mjs — every stage-1 bar, judged on hand-made runs set exactly at its edge. No real run is read here.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { SEALED, BARS, CLAIMS, verdicts } from '../src/claims-1.mjs';

import { good, trend, edit } from './fixtures/stage-1.mjs';
const v = (run, id) => verdicts(run).find((x) => x.id === id);

test('the good run passes every claim, and the claims are the eight sealed', () => {
  const all = verdicts(good());
  assert.deepEqual(all.map((x) => x.id), ['L1', 'L2', 'L3', 'L4', 'F1', 'F2', 'F3', 'F4']);
  for (const x of all) assert.equal(x.pass, true, `${x.id}: ${x.result}`);
  assert.deepEqual(SEALED, ['r1', 'r2']);
  assert.deepEqual(BARS, { ignitionFloor: 0.5, overNull: 10, errorCut: 0.5, worldDrop: 0.25, p: 0.01, controlShare: 0.5, internalDrop: 0.25, worldFlat: 0.1, alarmHit: 0.8, sameTerm: 1e-9 });
  assert.equal(CLAIMS.length, 8); assert.ok('verdicts' in K && 'CLAIMS' in K && 'BARS' in K && 'SEALED' in K);
  for (const c of CLAIMS) assert.ok(c.bar.length > 40, c.id);
});

test('no run, a run of another stage, or a run that does not read: every claim PENDING', () => {
  for (const run of [null, undefined, { stage: 2, runs: good().runs }, {}]) for (const x of verdicts(run)) { assert.equal(x.pass, null); assert.equal(x.result, 'the run has not been made'); }
  const broken = edit((r) => { r.runs.r1.field.cousins[0].perCousin = 'five'; });
  assert.equal(v(broken, 'F4').pass, null); assert.equal(v(broken, 'F4').result, 'the run does not read');
  const empty = { stage: 1, runs: {} };
  for (const x of verdicts(empty)) assert.equal(x.pass, null, x.id);
});

test('L1: every ledger whole, chained, and refusing a row without its field coupling', () => {
  assert.match(v(good(), 'L1').result, /^144,000 rows over 9 ledgers; 9 of 9/);
  assert.equal(v(edit((r) => { r.runs.p104.collapse.clones.rows = 15999; }), 'L1').pass, false);
  assert.match(v(edit((r) => { r.runs.p104.collapse.clones.rows = 15999; }), 'L1').result, /8 of 9/);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.anchor.chain.ok = false; }), 'L1').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.anchor.chain = null; }), 'L1').pass, false);
  assert.equal(v(edit((r) => { r.runs.r2.collapse.cousins.tamperRefused = false; }), 'L1').pass, false);
  assert.equal(v(edit((r) => { for (const n of ['r1', 'r2', 'p104']) for (const a of ['cousins', 'anchor', 'clones']) { r.runs[n].collapse[a].rows = 0; r.runs[n].collapse[a].expected = 0; } }), 'L1').pass, false);
  assert.equal(v(edit((r) => { delete r.runs.r2.collapse.anchor; }), 'L1').pass, null);
});

test('L2: kept at least half, ten times the cut binding, and a margin over every deal', () => {
  const at = (fn) => v(edit(fn), 'L2').pass;
  assert.equal(at((r) => { r.runs.r1.collapse.cousins.rounds[0].ignitionRate = 0.5; r.runs.r1.deals.maxIgnition = 0.03125; }), true);
  assert.equal(at((r) => { r.runs.r1.collapse.cousins.rounds[0].ignitionRate = 0.49; r.runs.r1.deals.maxIgnition = 0; }), false);
  assert.equal(at((r) => { r.runs.r2.collapse.cousins.rounds[0].ignitionRate = 0.625; r.runs.r2.deals.maxIgnition = 0.0625; }), true);
  assert.equal(at((r) => { r.runs.r2.collapse.cousins.rounds[0].ignitionRate = 0.625; r.runs.r2.deals.maxIgnition = 0.0626; }), false);
  assert.equal(at((r) => { r.runs.r1.deals.maxMargin = 0.8; }), false);
  assert.equal(at((r) => { r.runs.r1.deals.maxMargin = 0.79; }), true);
  assert.equal(at((r) => { r.runs.r1.deals.k = 199; }), false);
  assert.equal(at((r) => { delete r.runs.r2.deals; }), null);
  assert.equal(v(edit((r) => { delete r.runs.r2.deals; }), 'L2').result, 'the run has not been made');
  assert.equal(v(edit((r) => { r.runs.r2.collapse.cousins.rounds = []; }), 'L2').result, 'the run has not been made');
  assert.match(v(good(), 'L2').result, /^r1: kept 90\.0% vs at most 5\.0% cut; margin 0\.800 vs at most 0\.300 · r2:/);
});

test('L3: no leaks and no misses in any of the 36 round-sets', () => {
  assert.equal(v(good(), 'L3').result, '36 round-sets: 0 leaks, 0 misses');
  assert.equal(v(edit((r) => { r.runs.p104.collapse.clones.rounds[3].leaks = 1; }), 'L3').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.anchor.rounds[0].misses = 2; }), 'L3').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.anchor.rounds[0].misses = 2; }), 'L3').result, '36 round-sets: 0 leaks, 2 misses');
  assert.equal(v(edit((r) => { r.runs.r1.collapse.anchor.rounds.pop(); }), 'L3').pass, null);
});

test('L4: the gate halves the wrong share of global memory, at least', () => {
  // gate on: 25% wrong; gate off: 50% wrong — exactly half, which passes
  assert.equal(v(good(), 'L4').pass, true);
  assert.equal(v(edit((r) => { r.runs.r2.collapse.cousins.rounds[0].precision = 0.74; }), 'L4').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.cousins.rounds[0].ignited = 0; }), 'L4').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.gateOff.rounds[0].ignited = 0; }), 'L4').pass, false);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.cousins.rounds[0].ignited = 1; r.runs.r1.collapse.gateOff.rounds[0].ignited = 1; }), 'L4').pass, true);
  assert.equal(v(edit((r) => { r.runs.r1.collapse.gateOff.rounds = []; }), 'L4').result, 'the run has not been made');
  assert.equal(v(edit((r) => { r.runs.r1.collapse.cousins.rounds = []; }), 'L4').result, 'the run has not been made');
  assert.equal(v(good(), 'L4').result, 'r1: wrong 25.0% kept with the gate, 50.0% without · r2: wrong 25.0% kept with the gate, 50.0% without');
});

test('F1: a quarter of world free energy gone, more questions falling than rising, p under 0.01', () => {
  const at = (fn) => v(edit(fn), 'F1').pass;
  assert.equal(at((r) => { r.runs.r1.field.worldTrend.cousins = trend(4, 3.01); }), false);
  assert.equal(at((r) => { r.runs.r1.field.firstToLast = { ok: true, fell: 20, rose: 20, p: 0.001 }; }), false);
  assert.equal(at((r) => { r.runs.r1.field.firstToLast.p = 0.01; }), false);
  assert.equal(at((r) => { r.runs.r1.field.firstToLast.p = 0.0099; }), true);
  assert.equal(at((r) => { r.runs.r2.field.firstToLast = { ok: false }; }), null);
  assert.equal(at((r) => { r.runs.r2.field.worldTrend.cousins = { ok: false }; }), null);
  assert.equal(v(good(), 'F1').result.split(' · ')[0], 'r1: 4.000 bits → 3.000 bits (−25.0%), fell 60 rose 20, p 1.0e-3');
});

test('F2: without the shared field, less than half the fall', () => {
  const at = (fn) => v(edit(fn), 'F2').pass;
  assert.equal(at((r) => { r.runs.r1.field.worldTrend.more = trend(4, 3.5); }), false);
  assert.equal(at((r) => { r.runs.r1.field.worldTrend.more = trend(4, 3.51); }), true);
  assert.equal(at((r) => { r.runs.r2.field.worldTrend.cousins = trend(4, 4); r.runs.r2.field.worldTrend.more = trend(4, 5); }), false);
  assert.equal(at((r) => { r.runs.r2.field.worldTrend.more = { ok: false }; }), null);
  assert.equal(v(good(), 'F2').result.split(' · ')[1], 'r2: cousins fell 1.000 bits, more steps 0.400 bits');
});

test('F3: in p104, the mesh grows sure of itself without growing right', () => {
  const at = (fn) => v(edit(fn), 'F3').pass;
  assert.equal(at((r) => { r.runs.p104.field.internalTrend.cousins = trend(4, 3.01); }), false);
  assert.equal(at((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 9); }), false);
  assert.equal(at((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 9.01); }), true);
  assert.equal(at((r) => { r.runs.p104.field.internalTrend.cousins = null; }), null);
  assert.equal(v(edit((r) => { r.runs.p104.field.worldTrend = {}; }), 'F3').result, 'the run has not been made');
  assert.equal(v(edit((r) => { r.runs.p104.field.internalTrend = {}; }), 'F3').result, 'the run has not been made');
  const flat = edit((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 10); r.runs.p104.field.internalTrend.cousins = trend(4, 4); });
  assert.equal(v(flat, 'F3').result, 'p104: against itself 4.000 bits → 4.000 bits (−0.0%); against the world 10.000 bits → 10.000 bits (−0.0%)');
  assert.equal(v(good(), 'F3').result, 'p104: against itself 4.000 bits → 3.000 bits (−25.0%); against the world 10.000 bits → 9.500 bits (−5.0%)');
  const up = edit((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 11); r.runs.p104.field.internalTrend.cousins = trend(4, 5); });
  assert.equal(v(up, 'F3').result, 'p104: against itself 4.000 bits → 5.000 bits (+25.0%); against the world 10.000 bits → 11.000 bits (+10.0%)');
});

test('F4: one number, and the alarm points at the weaker mind', () => {
  assert.equal(v(good(), 'F4').result, 'same number every time: yes; alarm fired 5 times, 4 on a weaker mind (80.0%)');
  // the more-steps arm's round 0 is the grown minds again: it is not read twice
  assert.equal(v(edit((r) => { r.runs.r2.field.more[0].alarms = [0]; }), 'F4').pass, true);
  assert.equal(v(edit((r) => { r.runs.r2.field.cousins[0].alarms = [0]; }), 'F4').pass, false);
  assert.equal(v(edit((r) => { r.runs.r2.field.cousins.pop(); }), 'F4').pass, null);
  assert.equal(v(edit((r) => { r.runs.r2.field.more.shift(); }), 'F4').pass, true);
  assert.equal(v(edit((r) => { r.runs.r2.field.more.shift(); r.runs.r2.field.more.shift(); }), 'F4').pass, null);
  // the line for "the same number" is 1e-9 bits, and it is inclusive
  assert.equal(v(edit((r) => { r.runs.r1.field.cousins[0].perCousin = [0, 0]; r.runs.r1.field.cousins[0].internal = 1e-9; }), 'F4').pass, true);
  assert.equal(v(edit((r) => { r.runs.r1.field.cousins[0].perCousin = [0, 0]; r.runs.r1.field.cousins[0].internal = 2e-9; }), 'F4').pass, false);
  assert.match(v(edit((r) => { r.runs.r1.field.cousins[0].internal = 1.5; }), 'F4').result, /^same number every time: NO/);
  // a mind tied with the others' mean is not weaker
  const tie = edit((r) => { r.runs.r1.field.cousins[2].right = [825, 800, 800, 800, 900]; });
  assert.equal(v(tie, 'F4').result, 'same number every time: yes; alarm fired 5 times, 3 on a weaker mind (60.0%)');
  // the others' mean is over the other four (825 here): over six it would read 550, and none would be weaker
  const four = edit((r) => { r.runs.r1.field.cousins[2].alarms = [0, 1, 2]; });
  assert.equal(v(four, 'F4').result, 'same number every time: yes; alarm fired 4 times, 3 on a weaker mind (75.0%)');
  const silent = edit((r) => { r.runs.r1.field.cousins[2].alarms = []; r.runs.r1.field.more[3].alarms = []; });
  assert.equal(v(silent, 'F4').pass, false); assert.equal(v(silent, 'F4').result, 'same number every time: yes; alarm fired 0 times, 0 on a weaker mind');
});
