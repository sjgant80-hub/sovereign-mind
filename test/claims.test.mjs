// claims.test.mjs — every stage's claims side by side, and the page's receipts. Hand-made runs only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { STAGES, verdicts, receipts } from '../src/claims.mjs';
import { good, trend, edit } from './fixtures/stage-1.mjs';
import { good2, edit2, lesion } from './fixtures/stage-2.mjs';
import { good3 } from './fixtures/stage-3.mjs';

const IDS = ['L1', 'L2', 'L3', 'L4', 'F1', 'F2', 'F3', 'F4', 'P1', 'P2', 'P3', 'U1', 'U2', 'A1', 'A2', 'A3', 'A4', 'M1', 'M2', 'M3', 'Z1', 'Z2'];
const THREE = IDS.slice(13).map(() => null);
const ONE = IDS.slice(0, 8);

test('with no run every claim is pending, in stage order', () => {
  for (const runs of [null, undefined, 7, {}, { 1: null }, { 1: { stage: 2 } }, { 2: good() }]) {
    const v = verdicts(runs);
    assert.deepEqual(v.map((x) => x.id), IDS); for (const x of v) assert.equal(x.pass, null);
  }
  assert.equal(STAGES.length, 3); assert.equal(STAGES[0][0], 1); assert.equal(STAGES[1][0], 2); assert.equal(STAGES[2][0], 3);
  assert.ok('verdicts' in K && 'receipts' in K && 'STAGES' in K);
});

test('stage 1\'s run is read as stage 1', () => {
  assert.deepEqual(verdicts({ 1: good() }).map((x) => x.pass), [...ONE.map(() => true), null, null, null, null, null, ...THREE]);
  assert.deepEqual(verdicts({ 1: good(), 2: good2() }).map((x) => x.pass), [...IDS.slice(0, 13).map(() => true), ...THREE]);
  assert.deepEqual(verdicts({ 2: good2() }).map((x) => x.pass), [...ONE.map(() => null), true, true, true, true, true, ...THREE]);
  assert.deepEqual(verdicts({ 1: good(), 2: good2(), 3: good3() }).map((x) => x.pass), IDS.map(() => true));
  assert.equal(verdicts({ 1: edit((r) => { r.runs.r1.collapse.cousins.rounds[0].leaks = 1; }) }).find((x) => x.id === 'L3').pass, false);
  const trap = { get 1() { throw new Error('trap'); } };
  assert.deepEqual(verdicts(trap).map((x) => x.pass), IDS.map(() => null));
});

test('receipts: the four loudest true numbers, each with the run file it is read from', () => {
  const r = receipts({ 1: good(), 2: good2() });
  assert.deepEqual(r.map((x) => [x.was, x.now, x.src]), [['50.0%', '25.0%', 'data/run-1.json'], ['−25%', '−5.0%', 'data/run-1.json'], ['+20', '+20', 'data/run-2.json'], ['', '20 of 200', 'data/run-2.json']]);
  assert.equal(r[0].label, "wrong answers let into shared memory: gate off, then the estate's gate on (run 2)");
  assert.ok(r[2].label.endsWith('run 2 (it clears the bar)'));
  assert.match(r[3].label, /^wrong answers that entered memory/);
  assert.deepEqual(receipts(null), []); assert.deepEqual(receipts({ 1: { ...good(), stage: 2 }, 2: { ...good2(), stage: 1 } }), []);
  assert.equal(receipts({ 1: good() }).length, 2); assert.equal(receipts({ 2: good2() }).length, 2);
});

test('receipts: each number written the way it reads, and missing parts left out', () => {
  const one = (fn) => receipts({ 1: edit(fn) });
  assert.equal(one((r) => { r.runs.r2.collapse.gateOff.rounds = []; }).length, 1);
  assert.equal(one((r) => { r.runs.r2.collapse.cousins.rounds = []; }).length, 1);
  assert.equal(one((r) => { r.runs.p104.field.worldTrend.cousins = { ok: false }; }).length, 1);
  assert.equal(one((r) => { r.runs.p104.field.internalTrend.cousins = { ok: false }; }).length, 1);
  const up = one((r) => { r.runs.p104.field.internalTrend.cousins = trend(4, 5); r.runs.p104.field.worldTrend.cousins = trend(10, 9); })[1];
  assert.deepEqual([up.was, up.now], ['+25%', '−10.0%']);
  const flat = one((r) => { r.runs.p104.field.internalTrend.cousins = trend(4, 4); r.runs.p104.field.worldTrend.cousins = trend(10, 10); })[1];
  assert.deepEqual([flat.was, flat.now], ['−0%', '+0.0%']);
  const two = (fn) => receipts({ 2: edit2(fn) });
  const neg = two((r) => { r.runs.r1.phi = lesion(950, 960); r.runs.r2.phi = lesion(960, 960); })[0];
  assert.deepEqual([neg.was, neg.now], ['-10', '0']);
  assert.equal(two((r) => { r.runs.r1.phi = lesion(960, 960); })[0].was, '0');
  assert.ok(neg.label.endsWith("(the keystone fails)"));
  assert.match(two((r) => { r.runs.r2.phi = lesion(980, 970); })[0].label, /it clears the bar/);
  assert.match(two((r) => { r.runs.r2.phi = lesion(979, 970); })[0].label, /keystone fails/);
  assert.match(two((r) => { r.runs.r2.phi = lesion(990, 970, { p: 0.01 }); })[0].label, /keystone fails/);
  assert.match(two((r) => { r.runs.r2.phi = lesion(990, 970, { p: 0.0099 }); })[0].label, /it clears the bar/);
  assert.equal(two((r) => { r.runs.r1.phi.ok = false; }).length, 1);
  assert.equal(two((r) => { r.runs.r2.lock.cousins.ok = false; }).length, 1);
  assert.equal(two((r) => { r.runs.r1.lock.cousins = { ok: true, wrongFirst: 5, dissolved: 2 }; })[1].now, '12 of 105');
});
