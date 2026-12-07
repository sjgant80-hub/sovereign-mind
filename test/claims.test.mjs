// claims.test.mjs — every stage's claims side by side, and the page's receipts. Hand-made runs only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { STAGES, view, verdicts, receipts } from '../src/claims.mjs';
import { good, trend, edit } from './fixtures/stage-1.mjs';
import { good2, edit2, lesion } from './fixtures/stage-2.mjs';
import { good3 } from './fixtures/stage-3.mjs';

const IDS = ['L1', 'L2', 'L3', 'L4', 'F1', 'F2', 'F3', 'F4', 'P1', 'P2', 'P3', 'U1', 'U2', 'A1', 'A2', 'A3', 'A4', 'M1', 'M2', 'M3', 'Z1', 'Z2', 'K1', 'K2', 'I1', 'I2', 'I3', 'I3b', 'I4'];
const THREE = IDS.slice(13, 22).map(() => null), FOUR = [null, null, null, null, null, null, null];
const ONE = IDS.slice(0, 8);

test('with no run every claim is pending, in stage order', () => {
  for (const runs of [null, undefined, 7, {}, { 1: null }, { 1: { stage: 2 } }, { 2: good() }]) {
    const v = verdicts(runs);
    assert.deepEqual(v.map((x) => x.id), IDS); for (const x of v) assert.equal(x.pass, null);
  }
  assert.deepEqual(STAGES.map((s) => s[0]), [1, 2, 3, 4, 5]);
  assert.ok('verdicts' in K && 'receipts' in K && 'STAGES' in K);
});

test('stage 1\'s run is read as stage 1', () => {
  assert.deepEqual(verdicts({ 1: good() }).map((x) => x.pass), [...ONE.map(() => true), null, null, null, null, null, ...THREE, ...FOUR]);
  assert.deepEqual(verdicts({ 1: good(), 2: good2() }).map((x) => x.pass), [...IDS.slice(0, 13).map(() => true), ...THREE, ...FOUR]);
  assert.deepEqual(verdicts({ 2: good2() }).map((x) => x.pass), [...ONE.map(() => null), true, true, true, true, true, ...THREE, ...FOUR]);
  assert.deepEqual(verdicts({ 1: good(), 2: good2(), 3: good3() }).map((x) => x.pass), [...IDS.slice(0, 22).map(() => true), ...FOUR]);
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

const four = (corrected, over = {}) => ({ stage: 4, corrected, untouched: { stage1: true, stage2: true, stage3: true }, sealedVerdicts: [], ...over });

test("view: stage 4's corrected runs once stage 4 has run, the sealed runs before", () => {
  const sealed = { 1: good(), 2: good2(), 3: good3() };
  assert.equal(view(sealed), sealed); assert.equal(view(null), null);
  const fixed = { 1: edit((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 5); }), 2: good2(), 3: good3() };
  const v = view({ ...sealed, 4: four(fixed) });
  assert.equal(v[1], fixed[1]); assert.equal(v[2], fixed[2]); assert.equal(v[3], fixed[3]); assert.equal(v[4].stage, 4);
  assert.equal(view({ ...sealed, 4: { ...four(fixed), stage: 3 } })[1], sealed[1]);
  assert.equal(view({ ...sealed, 4: { stage: 4 } })[1], sealed[1]);
});

test('verdicts after the correction: the corrected verdict is live, the first sealed one rides beside it when it differs', () => {
  const sealed = { 1: edit((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 5); }), 2: good2(), 3: good3() };
  const fixed = { 1: good(), 2: good2(), 3: good3() };
  const v = verdicts({ ...sealed, 4: four(fixed) });
  const f3 = v.find((x) => x.id === 'F3');
  assert.equal(f3.pass, true); assert.equal(f3.first.pass, false); assert.match(f3.first.result, /10.000 bits → 5.000 bits/);
  assert.equal('first' in v.find((x) => x.id === 'L1'), false);
  assert.equal(v.find((x) => x.id === 'K1').pass, true);
  // a result that changes while the verdict stays is shown too
  const s2 = { 1: edit((r) => { r.runs.p104.field.worldTrend.cousins = trend(10, 9.6); }), 2: good2(), 3: good3() };
  const w = verdicts({ ...s2, 4: four(fixed) }).find((x) => x.id === 'F3');
  assert.equal(w.pass, true); assert.equal(w.first.pass, true); assert.notEqual(w.first.result, w.result);
  assert.equal(verdicts({ ...sealed }).find((x) => x.id === 'F3').first, undefined);
});

test('receipts read the corrected runs once stage 4 has run', () => {
  const sealed = { 1: edit((r) => { r.runs.p104.field.internalTrend.cousins = trend(4, 1); }), 2: good2() };
  assert.equal(receipts(sealed)[1].was, '−75%');
  assert.equal(receipts({ ...sealed, 4: four({ 1: good(), 2: good2(), 3: good3() }) })[1].was, '−25%');
});

test('view keeps every later stage beside the corrected ones', () => {
  const later = { stage: 5, runs: {} };
  const v = view({ 1: good(), 2: good2(), 3: good3(), 4: { stage: 4, corrected: { 1: good(), 2: good2(), 3: good3() } }, 5: later });
  assert.equal(v[5], later); assert.equal(v[4].stage, 4);
});
