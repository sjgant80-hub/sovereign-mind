// claims-2.test.mjs — every stage-2 bar, judged on hand-made runs set exactly at its edge. No real run is read here.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { BARS, CLAIMS, verdicts } from '../src/claims-2.mjs';
import { good2, edit2, lesion, same } from './fixtures/stage-2.mjs';

const v = (run, id) => verdicts(run).find((x) => x.id === id);
const PENDING = 'the run has not been made';

test('the good run passes every claim; no run, or another stage\'s, is pending', () => {
  const all = verdicts(good2());
  assert.deepEqual(all.map((x) => x.id), ['P1', 'P2', 'P3', 'U1', 'U2']);
  for (const x of all) assert.equal(x.pass, true, `${x.id}: ${x.result}`);
  for (const run of [null, { stage: 1, runs: good2().runs }, {}]) for (const x of verdicts(run)) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  for (const x of verdicts({ stage: 2, runs: {} })) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  const broken = edit2((r) => { r.runs.r1.phi.p = 'small'; });
  assert.deepEqual([v(broken, 'P1').pass, v(broken, 'P1').result], [null, 'the run does not read']);
  assert.deepEqual(BARS, { phi: 10, p: 0.01, rawDrop: 0.1, dead: 2, plain: 2, dissolve: 0.25, sameRise: 0.1, sameShare: 0.5 });
  assert.equal(CLAIMS.length, 5); assert.ok('verdicts' in K && 'CLAIMS' in K && 'BARS' in K);
});

test('P1: at least +10, and the whole beats the best cut alternative per question', () => {
  assert.equal(v(good2(), 'P1').result.split(' · ')[0], 'r1: whole 990 vs best cut 970 (b): +20, won 30 lost 5, p 1.0e-4');
  assert.equal(v(edit2((r) => { r.runs.r2.phi = lesion(980, 970); }), 'P1').pass, true);
  assert.equal(v(edit2((r) => { r.runs.r2.phi = lesion(979, 970); }), 'P1').pass, false);
  assert.equal(v(edit2((r) => { r.runs.r1.phi.p = 0.01; }), 'P1').pass, false);
  assert.equal(v(edit2((r) => { r.runs.r1.phi.p = 0.0099; }), 'P1').pass, true);
  assert.equal(v(edit2((r) => { r.runs.r2.phi = lesion(960, 970); }), 'P1').result.split(' · ')[1], 'r2: whole 960 vs best cut 970 (b): -10, won 30 lost 5, p 1.0e-4');
  assert.equal(v(edit2((r) => { r.runs.r2.phi = lesion(970, 970); }), 'P1').result.split(' · ')[1].split(': ')[2], '0, won 30 lost 5, p 1.0e-4');
  assert.equal(v(edit2((r) => { r.runs.r2.phi.ok = false; }), 'P1').result, PENDING);
});

test('P2: tight binding, nothing checked right, reads zero', () => {
  assert.equal(v(good2(), 'P2').result, 'p104: raw coupling 0.850 bound vs 0.600 cut (+0.250); checked reading +1 (10 vs 9)');
  assert.equal(v(edit2((r) => { r.runs.p104.raw.drop = 0.1; }), 'P2').pass, true);
  assert.equal(v(edit2((r) => { r.runs.p104.raw.drop = 0.0999; }), 'P2').pass, false);
  assert.equal(v(edit2((r) => { r.runs.p104.phi = lesion(11, 9); }), 'P2').pass, true);
  assert.equal(v(edit2((r) => { r.runs.p104.phi = lesion(12, 9); }), 'P2').pass, false);
  assert.match(v(edit2((r) => { r.runs.p104.raw = { intact: 0.5, cut: 0.5, drop: 0 }; }), 'P2').result, /\(\+0\.000\)/);
  assert.match(v(edit2((r) => { r.runs.p104.raw = { intact: 0.5, cut: 0.55, drop: -0.05 }; }), 'P2').result, /\(-0\.050\)/);
  assert.equal(v(edit2((r) => { delete r.runs.p104.raw; }), 'P2').result, PENDING);
  assert.equal(v(edit2((r) => { r.runs.p104.phi.ok = 'yes'; }), 'P2').result, PENDING);
});

test('P3: the plain ensemble reads at most +2, in every run', () => {
  assert.equal(v(good2(), 'P3').result, 'r1: vote 950 vs best mind 957: -7 · r2: vote 950 vs best mind 957: -7 · p104: vote 950 vs best mind 957: -7');
  assert.equal(v(edit2((r) => { r.runs.p104.plain = lesion(959, 957); }), 'P3').pass, true);
  assert.equal(v(edit2((r) => { r.runs.p104.plain = lesion(960, 957); }), 'P3').pass, false);
  assert.equal(v(edit2((r) => { r.runs.r1.plain = lesion(960, 957); }), 'P3').pass, false);
  assert.equal(v(edit2((r) => { delete r.runs.r2.plain; }), 'P3').result, PENDING);
});

test('U1: fewer than a quarter of round 1\'s wrong ignitions are ever put right', () => {
  assert.equal(v(good2(), 'U1').result.split(' · ')[0], 'r1: 100 wrong in round 1 → 10 put right, 80 the same wrong answer, 5 another wrong one, 5 let go');
  assert.equal(v(edit2((r) => { r.runs.r1.lock.cousins.share = 0.25; }), 'U1').pass, false);
  assert.equal(v(edit2((r) => { r.runs.r1.lock.cousins.share = 0.2499; }), 'U1').pass, true);
  assert.equal(v(edit2((r) => { r.runs.r2.lock.cousins.wrongFirst = 0; r.runs.r2.lock.cousins.share = 0; }), 'U1').pass, false);
  assert.equal(v(edit2((r) => { r.runs.r2.lock.cousins.wrongFirst = 1; }), 'U1').pass, true);
  assert.equal(v(edit2((r) => { r.runs.r2.lock.cousins.ok = false; }), 'U1').result, PENDING);
});

test('U2: the cousins\' mistakes become the same mistake, the more-steps arm\'s do not as much', () => {
  assert.equal(v(good2(), 'U2').result, 'r1: cousins 0.250 → 0.750, more steps → 0.375 · r2: cousins 0.250 → 0.750, more steps → 0.375');
  const at = (fn) => v(edit2(fn), 'U2').pass;
  assert.equal(at((r) => { r.runs.r1.same.cousins = { first: same(0.1), last: same(0.2) }; r.runs.r1.same.more = { first: same(0.1), last: same(0.1) }; }), true);
  assert.equal(at((r) => { r.runs.r1.same.cousins = { first: same(0.1), last: same(0.19) }; r.runs.r1.same.more = { first: same(0.1), last: same(0.1) }; }), false);
  assert.equal(at((r) => { r.runs.r2.same.more.last = same(0.5); }), false);
  assert.equal(at((r) => { r.runs.r2.same.more.last = same(0.4999); }), true);
  for (const [arm, k] of [['cousins', 'first'], ['cousins', 'last'], ['more', 'first'], ['more', 'last']]) assert.equal(v(edit2((r) => { r.runs.r2.same[arm][k].ok = false; }), 'U2').result, PENDING, `${arm} ${k}`);
});
