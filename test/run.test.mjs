// run.test.mjs — stage 1's runner on a small made-up record shaped like genesis-seed's, built with the real gate.
// No real record is read here: the tests hold the plumbing, the sealed run is what the claims read.
import test from 'node:test';
import assert from 'node:assert/strict';
import R, { SPACE, ARMS, DEALS, DEAL_SEED, RUNS, truths, collapseArm, fieldArm, stageOne } from '../src/run.mjs';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { sha256 } from '../vendor/sha256/sha256.mjs';

import { G, make } from './fixtures/genesis-record.mjs';

test('the constants say what they are', () => {
  assert.equal(SPACE, 10 + 100 + 1000 + 10000 + 1);
  assert.deepEqual(ARMS, { C: 'cousins', K: 'clones', A: 'cousins+anchor', M: 'more steps, no new answers' });
  assert.equal(DEALS, 200); assert.equal(DEAL_SEED, 'sovereign-mind/stage-1/binding-cut'); assert.deepEqual(RUNS, ['r1', 'r2', 'p104']);
  for (const k of ['SPACE', 'ARMS', 'DEALS', 'DEAL_SEED', 'RUNS', 'truths', 'collapseArm', 'fieldArm', 'stageOne']) assert.ok(k in R, k);
});

test('truths: the checked answers, made again from the genome', () => {
  const rec = make(), t = truths(genesis, rec), p = genesis.problems(G);
  assert.equal(t.pool.length, 12); assert.equal(t.heldOut.length, 8);
  assert.deepEqual(t.pool, p.pool.map((x) => genesis.want(G, x)));
  assert.deepEqual(t.heldOut, p.heldOut.map((x) => genesis.want(G, x)));
});

test('collapseArm: one row per pool question per round, chained, the field coupling on every row', () => {
  const rec = make(), a = collapseArm(genesis, rec, 'cousins', sha256);
  assert.equal(a.arm, 'cousins'); assert.equal(a.quorum, 2);
  assert.equal(a.rows, 24); assert.equal(a.expected, 24);
  assert.equal(a.chain.ok, true); assert.equal(a.head, a.chain.head); assert.equal(a.head.length, 64);
  assert.equal(a.tamperRefused, true); assert.match(a.tamperWhy, /ordinary audit log/);
  assert.equal(a.rounds.length, 2); assert.deepEqual(a.rounds.map((x) => x.round), [1, 2]);
  for (const x of a.rounds) { assert.equal(x.questions, 12); assert.equal(x.leaks, 0); assert.equal(x.misses, 0); }
  assert.equal(a.stream.length, 24); assert.equal(a.stream[0].t, '1/0'); assert.equal(a.stream[23].t, '2/11');
  for (const r of a.stream) assert.ok(r.field_coupling_at_t >= 0 && r.field_coupling_at_t < 1);
  assert.equal(a.latency.questions, 12);
});

test('collapseArm: the gate decides ignition, its quorum can be turned down, and a planted leak shows', () => {
  const rec = make();
  const off = collapseArm(genesis, rec, 'cousins', sha256, { quorum: 1 });
  assert.equal(off.quorum, 1);
  const on = collapseArm(genesis, rec, 'cousins', sha256);
  assert.ok(off.rounds[0].ignited > on.rounds[0].ignited);
  assert.equal(off.rounds[0].ignited, 12);
  const leaky = make();
  const below = leaky.genome.skill.pool;
  const r1 = leaky.arms.cousins[0];
  const notKept = Array.from({ length: below }, (_, k) => k).find((k) => !r1.kept.includes(k));
  r1.kept.push(notKept);
  assert.equal(collapseArm(genesis, leaky, 'cousins', sha256).rounds[0].leaks, 1);
  const missed = make();
  missed.arms.cousins[1].kept.shift();
  assert.equal(collapseArm(genesis, missed, 'cousins', sha256).rounds[1].misses, 1);
});

test('collapseArm: the anchor arm counts what the code check refused as refused, not missed', () => {
  const a = collapseArm(genesis, make(), 'cousins+anchor', sha256);
  assert.ok(make().arms['cousins+anchor'][0].droppedByAnchor.length > 0);
  for (const x of a.rounds) { assert.equal(x.misses, 0); assert.equal(x.leaks, 0); }
});

test('collapseArm: the clones\' one list stands for every mind, as the trainer voted it', () => {
  const a = collapseArm(genesis, make(), 'clones', sha256);
  assert.equal(a.rows, 24);
  for (const x of a.rounds) { assert.equal(x.misses, 0); assert.equal(x.leaks, 0); assert.equal(x.ignitionRate, 1); assert.equal(x.meanMargin, 1); }
  assert.equal(a.stream[0].candidates_superposed, 1);
});

test('collapseArm: a short arm keeps its whole stream; a long one shows its first 40 rows', () => {
  const big = { ...G, skill: { ...G.skill, pool: 30 } };
  const a = collapseArm(genesis, make(big), 'cousins', sha256);
  assert.equal(a.rows, 60); assert.equal(a.stream.length, 40);
});

test('fieldArm: a reading at every round, grown minds first; one mind alone has no field', () => {
  const rec = make(), c = fieldArm(genesis, rec, 'cousins');
  assert.deepEqual(c.map((x) => x.round), [0, 1, 2]);
  for (const x of c) { assert.equal(x.ok, true); assert.equal(x.n, 3); assert.equal(x.q, 8); }
  assert.deepEqual(fieldArm(genesis, rec, 'clones').map((x) => x.round), [0]);
  assert.deepEqual(fieldArm(genesis, rec, 'more steps, no new answers').map((x) => x.round), [0, 1, 2]);
  const two = make({ ...G, loop: { ...G.loop, cousins: 2 } });
  assert.deepEqual(fieldArm(genesis, two, 'cousins').map((x) => x.n), [2, 2, 2]);
});

test('stageOne: every run in one record, nothing missing, the numbers the claims read', () => {
  const rec = make(), run = stageOne({ r1: rec, r2: rec, p104: make(G, () => false) }, genesis, sha256);
  assert.equal(run.v, 'sovereign-mind/run/1'); assert.equal(run.stage, 1); assert.equal(run.space, SPACE); assert.equal(run.deals, 200); assert.equal(run.dealSeed, DEAL_SEED);
  assert.deepEqual(Object.keys(run.runs), ['r1', 'r2', 'p104']);
  const r1 = run.runs.r1;
  assert.equal(r1.dot, 7); assert.equal(r1.labelled, 10); assert.equal(r1.quorum, 2);
  assert.deepEqual(Object.keys(r1.collapse), ['cousins', 'anchor', 'clones', 'gateOff']);
  assert.equal(r1.collapse.cousins.rows, 24); assert.equal(r1.collapse.anchor.arm, 'cousins+anchor'); assert.equal(r1.collapse.clones.arm, 'clones');
  assert.equal(r1.collapse.gateOff.rounds[0].ignited, 12);
  assert.equal(r1.deals.k, 200);
  assert.ok(r1.deals.maxIgnition >= r1.deals.meanIgnition);
  assert.ok(r1.deals.meanIgnition > 0 && r1.deals.meanIgnition <= 1);
  assert.equal(r1.field.cousins.length, 3); assert.equal(r1.field.more.length, 3);
  assert.equal('worldByQ' in r1.field.cousins[0], false); assert.equal('couplingByQ' in r1.field.cousins[0], false);
  assert.equal(r1.field.worldTrend.cousins.ok, true); assert.equal(r1.field.worldTrend.cousins.first, r1.field.cousins[0].world);
  assert.equal(r1.field.worldTrend.more.last, r1.field.more[2].world);
  assert.equal(r1.field.internalTrend.cousins.last, r1.field.cousins[2].internal);
  assert.equal(r1.field.internalTrend.more.first, r1.field.more[0].internal);
  assert.equal(r1.field.firstToLast.ok, true);
  assert.equal(r1.field.firstToLast.fell + r1.field.firstToLast.rose <= 8, true);
  // every mind right on every question: no surprise against the world can fall, and the cut binding still agrees
  const p = run.runs.p104;
  assert.equal(p.field.firstToLast.fell, 0); assert.equal(p.field.firstToLast.rose, 0);
  assert.deepEqual(Object.keys(stageOne({ r2: rec }, genesis, sha256).runs), ['r2']);
});

test('stageOne: the mean of the deals is a mean, and one round still gives a first-to-last', () => {
  const one = make({ ...G, loop: { ...G.loop, rounds: 1 } });
  const run = stageOne({ r1: one }, genesis, sha256), r = run.runs.r1;
  assert.equal(r.field.cousins.length, 2); assert.equal(r.field.firstToLast.ok, true);
  const again = stageOne({ r1: make() }, genesis, sha256).runs.r1.deals;
  assert.ok(again.meanIgnition <= again.maxIgnition);
  assert.ok(again.meanIgnition < 1);
});
