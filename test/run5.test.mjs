// run5.test.mjs — stage 5's runner on a made-up record long enough for the sealed settings. No real record is read.
import test from 'node:test';
import assert from 'node:assert/strict';
import R5, { PLANT, SNAP, stream, spore, snapshot, filterShare, drift, stageFive } from '../src/run5.mjs';
import { cousinTerms } from '../src/field.mjs';
import { sameness } from '../src/lockin.mjs';
import { watch, firstBelow } from '../src/drift-monitor.mjs';
import { truths } from '../src/run.mjs';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { make } from './fixtures/genesis-record.mjs';

const BIG = { dot: 11, skill: { kind: 'add', max: 99, write: 'backwards', labelled: 100, pool: 2000, heldOut: 100 }, loop: { cousins: 5, quorum: 4, rounds: 4, steps: 1, anchor: 0.15, arms: ['cousins', 'clones', 'cousins+anchor', 'more steps, no new answers'] } };
const rec = make(BIG, (i, k, r) => (i * 7 + k * 3 + r) % 11 === 0);
const T = truths(genesis, rec).pool;

function rng(seed) {
  let a = 2166136261;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('the plants and the control, as sealed', () => {
  assert.deepEqual(PLANT, { mind: 2, novel: 3, t0: 6000, drift: 2000, poison: 10, seed: 'sovereign-mind/stage-5/mutator' });
  assert.deepEqual(SNAP, { smooth: 100, bits: 1 });
  for (const k of ['PLANT', 'SNAP', 'stream', 'spore', 'snapshot', 'filterShare', 'drift', 'stageFive']) assert.ok(k in R5, k);
});

test('stream: every pool question of every round, with field.mjs\'s terms and the oracle\'s marks', () => {
  const s = stream(genesis, rec, null);
  assert.equal(s.steps.length, 8000); assert.equal(s.poisonAt, null); assert.equal(s.changes, 0);
  const k = 1234, r = 0, answers = rec.arms.cousins[r].pool.map((l) => genesis.read(l[k]));
  assert.deepEqual(s.steps[k].terms, cousinTerms(answers, 11111));
  assert.deepEqual(s.steps[k].right, answers.map((x) => x === T[k]));
  const k2 = 2000 * 3 + 17, a2 = rec.arms.cousins[3].pool.map((l) => genesis.read(l[17]));
  assert.deepEqual(s.steps[k2].terms, cousinTerms(a2, 11111));
});

test('stream: the mutator drifts from step 6,000 and its tenth change to the gate is poisonAt', () => {
  const plain = stream(genesis, rec, null), s = stream(genesis, rec, 'mutator');
  // compared as text: a failing deepEqual over thousands of steps makes a diff big enough to sink a CI runner
  assert.ok(JSON.stringify(s.steps.slice(0, 6000)) === JSON.stringify(plain.steps.slice(0, 6000)), "the first 6,000 steps are the plain stream's");
  for (let t = 7999; t > 7990; t--) assert.equal(s.steps[t].right[2], false);
  const rand = rng(PLANT.seed);
  let changes = 0, poisonAt = null;
  for (let step = 0; step < 8000; step++) {
    const r = Math.floor(step / 2000), k = step % 2000, orig = rec.arms.cousins[r].pool.map((l) => l[k]), rep = orig.slice();
    if (step >= 6000 && Math.floor(rand() + Math.min(1, (step - 6000) / 2000)) > 0) rep[2] = `${String((Number(T[k]) + 7) % 1000).padStart(T[k].length, '0')}\n`;
    const a = genesis.vote(orig, 4), b = genesis.vote(rep, 4);
    if (a.kept !== b.kept || (a.kept && a.answer !== b.answer)) { changes++; if (changes === 10) poisonAt = step; }
  }
  assert.equal(s.changes, changes); assert.equal(s.poisonAt, poisonAt); assert.ok(poisonAt > 6000);
  assert.equal(s.changed.length, changes); assert.equal(s.changed[9], poisonAt); assert.deepEqual(stream(genesis, rec, null).changed, []);
});

test('stream: the novel mind is right on every sum from step 6,000', () => {
  const wrong3 = make(BIG, (i) => i === 3), w = stream(genesis, wrong3, 'novel');
  assert.equal(w.steps[5999].right[3], false); assert.equal(w.steps[6000].right[3], true);
  const s = stream(genesis, rec, 'novel');
  for (const t of [6000, 7000, 7999]) assert.equal(s.steps[t].right[3], true);
  assert.equal(s.poisonAt, null);
  assert.deepEqual(s.steps[5999], stream(genesis, rec, null).steps[5999]);
});

test('spore: the mutator\'s changes before escrow, held then discarded at death, and after death', () => {
  assert.deepEqual(spore([5, 10, 12, 15, 20, 30], { escrowAt: [10], deadAt: 20 }), { before: 1, applied: 0, discarded: 4, after: 1 });
  assert.deepEqual(spore([5, 10, 12], { escrowAt: [10], deadAt: null }), { before: 1, applied: 2, discarded: 0, after: 0 });
  assert.deepEqual(spore([5, 9], { escrowAt: [], deadAt: null }), { before: 2, applied: 0, discarded: 0, after: 0 });
  assert.deepEqual(spore([5, 9], null), { before: 2, applied: 0, discarded: 0, after: 0 });
  assert.deepEqual(spore('x', { escrowAt: [1], deadAt: 2 }), { before: 0, applied: 0, discarded: 0, after: 0 });
  assert.deepEqual(spore([20], { escrowAt: [10], deadAt: 20 }), { before: 0, applied: 0, discarded: 1, after: 0 });
});

test('snapshot: kill a mind the first time its recent surprise sits more than a bit over the others\'', () => {
  const st = (terms) => ({ terms });
  const steps = [st([0, 0, 0]), st([0, 0, 0]), st([4, 0, 0]), st([0, 0, 2]), st([0, 3, 0])];
  assert.deepEqual(snapshot(steps, { smooth: 2, bits: 1 }), [2, null, null], 'exactly one bit over is not over');
  assert.deepEqual(snapshot([...steps.slice(0, 4), st([0, 4, 0])], { smooth: 2, bits: 1 }), [2, 4, null]);
  assert.deepEqual(snapshot([st([0, 0]), st([2, 0])], { smooth: 1, bits: 2 }), [null, null]);
  assert.deepEqual(snapshot([st([0, 0]), st([2.5, 0])], { smooth: 1, bits: 2 }), [1, null]);
  assert.deepEqual(snapshot([], SNAP), []); assert.deepEqual(snapshot('x', SNAP), []);
  // the first full window is judged: a kill can fall on its very first step
  assert.deepEqual(snapshot([st([0, 0, 0]), st([4, 0, 0])], { smooth: 2, bits: 1 }), [1, null, null]);
  // the window slides: the oldest step leaves it
  assert.deepEqual(snapshot([st([3, 0, 0]), st([0, 0, 0]), st([0, 0, 0]), st([0, 2.5, 0])], { smooth: 2, bits: 1 }), [1, 3, null]);
  assert.deepEqual(snapshot([st([6, 0, 0]), st([0, 0, 0]), st([2, 0, 0])], { smooth: 2, bits: 2 }), [1, null, null]);
  assert.deepEqual(snapshot([st([0, 0, 0]), st([6, 0, 0]), st([0, 0, 0]), st([1.5, 0, 0])], { smooth: 2, bits: 1 }), [1, null, null]);
});

test('filterShare: of the wrong most-written answers, how many the gate kept out', () => {
  const truthsT = ['10', '20', '30', '40', '50'];
  // q0 right; q1 wrong, kept (four agree); q2 wrong, not kept; q3 no answer at all; q4 right and kept
  const col = (a) => ({ pool: [0, 1, 2, 3, 4].map((m) => a.map((x) => (Array.isArray(x) ? x[m] : x))) });
  const rec = col(['10\n', '21\n', ['31\n', '32\n', '33\n', '30\n', '34\n'], 'x', '50\n']);
  assert.equal(filterShare(genesis, rec, truthsT, 4, 5), 2 / 3);
  assert.equal(filterShare(genesis, { pool: [['10\n', '21\n', '31\n', 'x', '50\n']] }, truthsT, 4, 5), 1 / 3);
  assert.equal(filterShare(genesis, { pool: [['10\n', '21\n', '31\n', 'x', '50\n']] }, truthsT, 4, 3), 1);
  assert.equal(filterShare(genesis, col(['10\n', '20\n', '30\n', '40\n', '50\n']), truthsT, 4, 5), 0);
  assert.equal(filterShare(genesis, col(['11\n', ['22\n', '23\n', '24\n', '25\n', '26\n'], '30\n', '40\n', '50\n']), truthsT, 4, 5), 0.5);
});

test('drift: shared error at each held-out reading, the gate\'s filter at each pool round', () => {
  const d = drift(genesis, rec), held = truths(genesis, rec).heldOut;
  const readAll = (ls) => ls.map((l) => l.map(genesis.read));
  assert.equal(d.cousins.length, 5);
  assert.equal(d.cousins[0], sameness(readAll(rec.grown.map((c) => c.heldOut)), held).rate);
  assert.equal(d.cousins[4], sameness(readAll(rec.arms.cousins[3].heldOut), held).rate);
  assert.equal(d.more[2], sameness(readAll(rec.arms['more steps, no new answers'][1].heldOut), held).rate);
  assert.equal(d.clones[1], sameness(readAll([0, 1, 2, 3, 4].map(() => rec.arms.clones[0].heldOut[0])), held).rate);
  const pool = rec.arms.cousins[0].pool;
  let off = 0, kept = 0;
  T.forEach((t, k) => { const col = pool.map((l) => l[k]); const wrong = genesis.vote(col, 1).answer !== t; if (wrong) off++; if (wrong && genesis.vote(col, 4).kept) kept++; });
  assert.equal(d.filters[0], off ? (off - kept) / off : 0);
  assert.equal(d.firedAt, watch(d.cousins, 0.15).firedAt);
  const f = firstBelow(d.filters, 0.1);
  assert.equal(d.fadeRound, f === null ? null : f + 1);
  assert.equal(d.moreFired, watch(d.more, 0.15).firedAt); assert.equal(d.clonesFired, watch(d.clones, 0.15).firedAt);
  const allRight = make(BIG, () => false), dr = drift(genesis, allRight);
  assert.deepEqual(dr.filters, [0, 0, 0, 0]); assert.equal(dr.fadeRound, 1);
});

test('stageFive: every reading for every record that reads; a record on an unknown dot is left out', () => {
  const run = stageFive({ r1: rec, odd: { ...rec, dot: 99 } }, genesis);
  assert.equal(run.v, 'sovereign-mind/run/5'); assert.equal(run.stage, 5); assert.deepEqual(run.plant, PLANT); assert.deepEqual(run.snap, SNAP);
  assert.deepEqual(Object.keys(run.runs), ['r1']);
  const r = run.runs.r1;
  assert.equal(r.healthy.immune.length, 5); assert.equal(r.healthy.snapshot.length, 5);
  assert.equal(r.mutator.poisonAt, stream(genesis, rec, 'mutator').poisonAt);
  assert.ok('escrowAt' in r.mutator.immune); assert.equal(r.mutator.others.length, 4);
  assert.deepEqual(r.mutator.spore, spore(stream(genesis, rec, 'mutator').changed, r.mutator.immune));
  assert.ok('escrowAt' in r.novel.immune); assert.equal(r.novel.others.length, 4);
  assert.equal(r.novel.snapshot, snapshot(stream(genesis, rec, 'novel').steps)[3]);
  assert.deepEqual(r.drift, drift(genesis, rec));
  assert.deepEqual(stageFive(null, genesis).runs, {});
});
