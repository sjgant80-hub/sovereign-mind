// run4.test.mjs — the correction on the small made-up record: the sealed stage code, records read on their own dot.
import test from 'node:test';
import assert from 'node:assert/strict';
import R4, { same, corrected, untouched } from '../src/run4.mjs';
import { stageOne } from '../src/run.mjs';
import { stageTwo } from '../src/run2.mjs';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { sha256 } from '../vendor/sha256/sha256.mjs';
import { G, make } from './fixtures/genesis-record.mjs';

const inputs = { dags: {}, controls: [], hits: {}, paths: ['index.html'], remade: { 'index.html': true } };
// a practice record: made on dot 31, carrying the genome as sealed on dot 7
const practice = () => { const r = make({ ...G, dot: 31 }); return { ...r, dot: 31, genome: { ...G, practiceDots: [31] } }; };

test('same: written the same way', () => {
  assert.equal(same({ a: 1, b: [2] }, { a: 1, b: [2] }), true); assert.equal(same({ a: 1 }, { a: 2 }), false); assert.equal(same({ a: 1, b: 2 }, { b: 2, a: 1 }), false);
  for (const k of ['same', 'corrected', 'untouched']) assert.ok(k in R4, k);
});

test('corrected: a practice record is read on its own dot; a sealed one exactly as before', () => {
  const sealed = make(), p = practice();
  const fix = corrected({ records: { r1: sealed, r2: sealed, p104: p }, sizing: [], inputs, genesis, hash: sha256 });
  const before1 = stageOne({ r1: sealed, r2: sealed, p104: p }, genesis, sha256), before2 = stageTwo({ r1: sealed, r2: sealed, p104: p }, genesis);
  assert.ok(same(fix[1].runs.r1, before1.runs.r1)); assert.ok(same(fix[2].runs.r2, before2.runs.r2));
  assert.equal(same(fix[1].runs.p104, before1.runs.p104), false, 'read on the sealed dot, the practice record was checked against other sums');
  const right = stageOne({ p104: { ...p, genome: { ...p.genome, dot: 31 } } }, genesis, sha256).runs.p104;
  assert.ok(same(fix[1].runs.p104, right));
  assert.equal(fix[3].stage, 3); assert.equal(fix[3].capability.rows.length, 4);
  assert.deepEqual(fix[3].capability.rows.map((r) => r.dots), [2, 2, 2, 2]);
  const sz = corrected({ records: {}, sizing: [{ name: 's', record: { dot: 40, genome: { ...G, dot: 7, practiceDots: [40] }, grown: p.grown } }], inputs, genesis, hash: sha256 });
  assert.equal(sz[3].capability.rows[0].dots, 1);
  assert.equal(sz[3].capability.rows[0].runs, 1);
});

test('corrected: a record on a dot its genome does not know is left out, not guessed', () => {
  const odd = { ...make(), dot: 99 };
  const fix = corrected({ records: { r1: make(), p105: odd }, sizing: [], inputs, genesis, hash: sha256 });
  assert.deepEqual(Object.keys(fix[1].runs), ['r1']);
  assert.equal(fix[3].capability.rows[0].runs, 1);
});

test('untouched: r1 and r2 the same in stages 1 and 2; assembly, copies and closure the same in stage 3', () => {
  const s = { 1: { runs: { r1: { a: 1 }, r2: { b: 2 }, p104: { c: 3 } } }, 2: { runs: { r1: { a: 1 }, r2: { b: 2 } } }, 3: { assembly: 1, copies: 2, closure: 3, capability: 4 } };
  const f = JSON.parse(JSON.stringify(s)); f[1].runs.p104.c = 9; f[3].capability = 5;
  assert.deepEqual(untouched(s, f), { stage1: true, stage2: true, stage3: true });
  const g = JSON.parse(JSON.stringify(s)); g[1].runs.r2.b = 7; assert.equal(untouched(s, g).stage1, false);
  const h = JSON.parse(JSON.stringify(s)); h[2].runs.r1.a = 7; assert.equal(untouched(s, h).stage2, false);
  const i = JSON.parse(JSON.stringify(s)); i[3].copies = 7; assert.equal(untouched(s, i).stage3, false);
  const j = JSON.parse(JSON.stringify(s)); delete j[1].runs.r1; delete s[1].runs.r1; assert.equal(untouched(s, j).stage1, false);
  assert.deepEqual(untouched({}, {}), { stage1: false, stage2: false, stage3: false });
  assert.equal(untouched({ 3: { assembly: 1, copies: 2 } }, { 3: { assembly: 1, copies: 2 } }).stage3, false);
});
