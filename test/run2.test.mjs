// run2.test.mjs — stage 2's runner on the small made-up record (no real record is read here).
import test from 'node:test';
import assert from 'node:assert/strict';
import R2, { CUT, CLONES, voted, phiRun, events, lockRun, stageTwo } from '../src/run2.mjs';
import { truths } from '../src/run.mjs';
import { reading } from '../src/field.mjs';
import { sameness } from '../src/lockin.mjs';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { G, make } from './fixtures/genesis-record.mjs';

const right = (answers, t) => answers.filter((a, k) => a !== null && a === t[k]).length;

test('voted: the most-written answer on each question, ties to the earliest mind', () => {
  assert.deepEqual(voted(genesis, [['1\n', '2\n', 'x'], ['1\n', '3\n', 'y'], ['4\n', '3\n', 'z']]), ['1', '3', null]);
  assert.deepEqual(voted(genesis, [['5\n'], ['6\n']]), ['5']);
  assert.equal(CUT, 'the same minds, trained alone, voting'); assert.equal(CLONES, 'mind 0 taught only by itself (the clones)');
  for (const k of ['CUT', 'CLONES', 'voted', 'phiRun', 'events', 'lockRun', 'stageTwo']) assert.ok(k in R2, k);
});

test('phiRun: the whole after the loop against every binding-cut alternative, worked again here', () => {
  const rec = make(), t = truths(genesis, rec).heldOut, p = phiRun(genesis, rec);
  const last = rec.arms.cousins[1], cut = rec.arms['more steps, no new answers'][1], clone = rec.arms.clones[1].heldOut[0];
  assert.equal(p.phi.ok, true); assert.equal(p.phi.n, 8);
  assert.equal(p.phi.whole, right(voted(genesis, last.heldOut), t));
  assert.deepEqual(Object.keys(p.phi.counts), [CUT, 'mind 0, trained alone', 'mind 1, trained alone', 'mind 2, trained alone', CLONES]);
  assert.equal(p.phi.counts[CUT], right(voted(genesis, cut.heldOut), t));
  assert.equal(p.phi.counts['mind 2, trained alone'], right(cut.heldOut[2].map(genesis.read), t));
  assert.equal(p.phi.counts[CLONES], right(clone.map(genesis.read), t));
  assert.equal(p.phi.phi, p.phi.whole - Math.max(...Object.values(p.phi.counts)));
  const grown = rec.grown.map((c) => c.heldOut);
  assert.deepEqual(Object.keys(p.plain.counts), ['grown mind 0', 'grown mind 1', 'grown mind 2']);
  assert.equal(p.plain.whole, right(voted(genesis, grown), t));
  const a = reading(last.heldOut.map((l) => l.map(genesis.read)), t, 11111), b = reading(cut.heldOut.map((l) => l.map(genesis.read)), t, 11111);
  assert.deepEqual(p.raw, { intact: a.coupling, cut: b.coupling, drop: a.coupling - b.coupling });
});

test('phiRun reads the last round, whatever the number of rounds', () => {
  const rec = make({ ...G, loop: { ...G.loop, rounds: 3 } }), t = truths(genesis, rec).heldOut;
  assert.equal(phiRun(genesis, rec).phi.whole, right(voted(genesis, rec.arms.cousins[2].heldOut), t));
});

test('events: the gate\'s decision on every pool question; a code check\'s refusal is not an ignition', () => {
  const rec = make();
  const c = events(genesis, rec, 'cousins', 1), pool = rec.arms.cousins[0].pool;
  assert.equal(c.length, 12);
  c.forEach((x, k) => { const v = genesis.vote(pool.map((l) => l[k]), 2); assert.deepEqual(x, { winner: v.answer, ignited: v.kept }); });
  const a = events(genesis, rec, 'cousins+anchor', 1), dropped = rec.arms['cousins+anchor'][0].droppedByAnchor;
  assert.ok(dropped.length > 0);
  for (const k of dropped) assert.equal(a[k].ignited, false);
  assert.ok(a.some((x, k) => x.ignited && !dropped.includes(k)));
  const k2 = events(genesis, rec, 'clones', 2);
  assert.ok(k2.every((x) => x.ignited === true));
  assert.equal(k2.length, 12);
});

test('lockRun: round 1 against the last round; the grown minds are the first reading for both arms', () => {
  const rec = make(), l = lockRun(genesis, rec), t = truths(genesis, rec);
  assert.equal(l.lock.cousins.ok, true); assert.equal(l.lock.anchor.ok, true);
  const first = events(genesis, rec, 'cousins', 1), wrong = first.filter((x, k) => x.ignited && x.winner !== t.pool[k]).length;
  assert.equal(l.lock.cousins.wrongFirst, wrong);
  assert.deepEqual(l.same.cousins.first, l.same.more.first);
  assert.deepEqual(l.same.cousins.first, sameness(rec.grown.map((c) => c.heldOut.map(genesis.read)), t.heldOut));
  assert.deepEqual(l.same.cousins.last, sameness(rec.arms.cousins[1].heldOut.map((x) => x.map(genesis.read)), t.heldOut));
  assert.deepEqual(l.same.more.last, sameness(rec.arms['more steps, no new answers'][1].heldOut.map((x) => x.map(genesis.read)), t.heldOut));
  const three = make({ ...G, loop: { ...G.loop, rounds: 3 } });
  assert.deepEqual(lockRun(genesis, three).same.cousins.last, sameness(three.arms.cousins[2].heldOut.map((x) => x.map(genesis.read)), truths(genesis, three).heldOut));
});

test('stageTwo: every run present, nothing invented for one missing', () => {
  const rec = make(), run = stageTwo({ r1: rec, r2: rec, p104: rec }, genesis);
  assert.equal(run.v, 'sovereign-mind/run/2'); assert.equal(run.stage, 2);
  assert.deepEqual(Object.keys(run.runs), ['r1', 'r2', 'p104']);
  assert.deepEqual(Object.keys(run.runs.r1), ['phi', 'plain', 'raw', 'lock', 'same']);
  assert.deepEqual(Object.keys(stageTwo({ p104: rec }, genesis).runs), ['p104']);
});
