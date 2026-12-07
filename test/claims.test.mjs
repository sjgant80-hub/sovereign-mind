// claims.test.mjs — every stage's claims side by side, and the page's receipts. Hand-made runs only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { STAGES, verdicts, receipts } from '../src/claims.mjs';
import { good, trend, edit } from './fixtures/stage-1.mjs';
import { good2 } from './fixtures/stage-2.mjs';

const IDS = ['L1', 'L2', 'L3', 'L4', 'F1', 'F2', 'F3', 'F4', 'P1', 'P2', 'P3', 'U1', 'U2'];
const ONE = IDS.slice(0, 8);

test('with no run every claim is pending, in stage order', () => {
  for (const runs of [null, undefined, 7, {}, { 1: null }, { 1: { stage: 2 } }, { 2: good() }]) {
    const v = verdicts(runs);
    assert.deepEqual(v.map((x) => x.id), IDS); for (const x of v) assert.equal(x.pass, null);
  }
  assert.equal(STAGES.length, 2); assert.equal(STAGES[0][0], 1); assert.equal(STAGES[1][0], 2);
  assert.ok('verdicts' in K && 'receipts' in K && 'STAGES' in K);
});

test('stage 1\'s run is read as stage 1', () => {
  assert.deepEqual(verdicts({ 1: good() }).map((x) => x.pass), [...ONE.map(() => true), null, null, null, null, null]);
  assert.deepEqual(verdicts({ 1: good(), 2: good2() }).map((x) => x.pass), IDS.map(() => true));
  assert.deepEqual(verdicts({ 2: good2() }).map((x) => x.pass), [...ONE.map(() => null), true, true, true, true, true]);
  assert.equal(verdicts({ 1: edit((r) => { r.runs.r1.collapse.cousins.rounds[0].leaks = 1; }) }).find((x) => x.id === 'L3').pass, false);
  const trap = { get 1() { throw new Error('trap'); } };
  assert.deepEqual(verdicts(trap).map((x) => x.pass), IDS.map(() => null));
});

test('receipts: the gate\'s cut in wrong answers, and the fall in surprise, both from the round 2 run', () => {
  assert.deepEqual(receipts({ 1: good() }), [
    { was: '50.0%', now: '25.0%', label: 'wrong answers in global memory: gate off, then the estate\'s gate on (round 2 run, first round)' },
    { was: '4.00', now: '3.00', label: 'bits of surprise against the checked answers: grown minds, then after the loop (round 2 run)' },
  ]);
  assert.deepEqual(receipts(null), []); assert.deepEqual(receipts({ 1: { ...good(), stage: 2 } }), []);
  assert.equal(receipts({ 1: edit((r) => { r.runs.r2.collapse.gateOff.rounds = []; }) }).length, 1);
  assert.equal(receipts({ 1: edit((r) => { r.runs.r2.collapse.cousins.rounds = []; }) })[0].was, '4.00');
  assert.equal(receipts({ 1: edit((r) => { r.runs.r2.field.worldTrend.cousins = { ok: false }; }) }).length, 1);
  assert.deepEqual(receipts({ 1: edit((r) => { delete r.runs.r2; }) }), []);
  assert.equal(receipts({ 1: edit((r) => { r.runs.r2.field.worldTrend.cousins = trend(5, 2.5); }) })[1].now, '2.50');
});
