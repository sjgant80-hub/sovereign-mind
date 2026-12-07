// claims-4.test.mjs — the correction's two claims, on hand-made runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { SEALED_ONLY, rejudge, CLAIMS, verdicts } from '../src/claims-4.mjs';
import { verdicts as one } from '../src/claims-1.mjs';
import { verdicts as two } from '../src/claims-2.mjs';
import { verdicts as three } from '../src/claims-3.mjs';
import { good, edit } from './fixtures/stage-1.mjs';
import { good2 } from './fixtures/stage-2.mjs';
import { good3 } from './fixtures/stage-3.mjs';

const run = (over = {}) => ({ stage: 4, corrected: { 1: good(), 2: good2(), 3: good3() }, untouched: { stage1: true, stage2: true, stage3: true }, sealedVerdicts: [...one(good()), ...two(good2()), ...three(good3())], ...over });
const v = (r, id) => verdicts(r).find((x) => x.id === id);

test('rejudge: stages 1 to 3, by their own sealed claims, on the corrected runs', () => {
  assert.deepEqual(rejudge(run()).map((x) => x.pass), [...one(good()), ...two(good2()), ...three(good3())].map((x) => x.pass));
  assert.equal(rejudge(run()).length, 22);
  assert.ok(rejudge(null).every((x) => x.pass === null));
  assert.deepEqual(SEALED_ONLY, ['L2', 'L4', 'F1', 'F2', 'P1', 'U1', 'U2', 'A1', 'A2', 'A3', 'A4', 'Z1', 'Z2']);
  assert.equal(CLAIMS.length, 2); assert.ok('rejudge' in K && 'verdicts' in K);
});

test('K1: nothing but the practice records moved', () => {
  assert.deepEqual([v(run(), 'K1').pass, v(run(), 'K1').result], [true, 'stage 1 same · stage 2 same · stage 3 same']);
  for (const k of ['stage1', 'stage2', 'stage3']) assert.equal(v(run({ untouched: { stage1: true, stage2: true, stage3: true, [k]: false } }), 'K1').pass, false, k);
  assert.match(v(run({ untouched: { stage1: false, stage2: true, stage3: true } }), 'K1').result, /^stage 1 CHANGED/);
  assert.match(v(run({ untouched: { stage1: true, stage2: false, stage3: true } }), 'K1').result, /stage 2 CHANGED/);
  assert.match(v(run({ untouched: { stage1: true, stage2: true, stage3: false } }), 'K1').result, /stage 3 CHANGED$/);
  assert.equal(v(run({ untouched: { stage1: true, stage2: 'yes', stage3: true } }), 'K1').pass, null);
  assert.equal(v(run({ untouched: null }), 'K1').pass, null);
});

test('K2: every verdict that reads only the sealed runs is kept', () => {
  assert.deepEqual([v(run(), 'K2').pass, v(run(), 'K2').result], [true, 'all 13 keep their verdict']);
  const moved = run({ corrected: { 1: edit((r) => { r.runs.r1.field.firstToLast.p = 0.5; }), 2: good2(), 3: good3() } });
  assert.deepEqual([v(moved, 'K2').pass, v(moved, 'K2').result], [false, 'changed: F1']);
  // a claim that reads a practice record may change: that is the correction's point
  const p104 = run({ corrected: { 1: edit((r) => { r.runs.p104.field.worldTrend.cousins.dropShare = 0.5; }), 2: good2(), 3: good3() } });
  assert.equal(v(p104, 'K2').pass, true);
  const missing = run({ sealedVerdicts: one(good()) });
  assert.match(v(missing, 'K2').result, /^changed: P1, U1, U2, A1/);
  assert.equal(v(run({ sealedVerdicts: 'x' }), 'K2').pass, null);
  assert.equal(v(run({ corrected: { 1: good(), 2: good2() } }), 'K2').pass, null);
  assert.deepEqual(v(run({ sealedVerdicts: [null, ...one(good())] }), 'K2').pass, false);
});

test('verdicts: pending without a stage-4 run; a run that does not read says so', () => {
  for (const r of [null, { ...run(), stage: 3 }]) for (const x of verdicts(r)) assert.deepEqual([x.pass, x.result], [null, 'the run has not been made']);
  const broken = run({ untouched: { get stage1() { throw new Error('x'); } } });
  assert.deepEqual([v(broken, 'K1').pass, v(broken, 'K1').result], [null, 'the run does not read']);
});
