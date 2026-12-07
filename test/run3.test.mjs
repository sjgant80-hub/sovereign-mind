// run3.test.mjs — stage 3's runner on hand-made graphs and the small made-up genesis record. No real data is read.
import test from 'node:test';
import assert from 'node:assert/strict';
import R3, { SUBJECTS, PARTS, MAKERS, OF, RULES, assemblyPart, copyPart, capabilityPart, closurePart, stageThree } from '../src/run3.mjs';
import { voted } from '../src/run2.mjs';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { G, make } from './fixtures/genesis-record.mjs';

const dag = (n, pass) => { const commits = Array.from({ length: n }, (_, i) => ({ sha: `c${i}`, parents: i ? [`c${i - 1}`] : [] })); return { head: `c${n - 1}`, commits, runs: commits.filter((_, i) => pass(i)).map((c) => ({ head_sha: c.sha, name: 'gate', conclusion: 'success' })) }; };

test('the constants: six subjects, six parts, four makers, the closure rules', () => {
  assert.deepEqual(SUBJECTS, ['genesis-seed', 'assertion-store', 'house-standard', 'one-way-seam', 'kar-cycleguard', 'sovereign-mind']);
  assert.equal(PARTS.length, 6); assert.equal(MAKERS.length, 4); assert.equal(OF, 1000);
  assert.deepEqual(RULES[0], ['data/run-3.json', 'external']);
  for (const k of ['SUBJECTS', 'PARTS', 'MAKERS', 'OF', 'RULES', 'assemblyPart', 'copyPart', 'capabilityPart', 'closurePart', 'stageThree']) assert.ok(k in R3, k);
});

test('assemblyPart: each repository\'s steps; a repository not fetched says so', () => {
  const a = assemblyPart({ x: dag(5, (i) => i % 2 === 0), y: dag(2, () => false) }, ['x', 'z'], ['y']);
  assert.deepEqual(a.subjects.x, { head: 'c4', ok: true, steps: 3, chain: 5, verifiedHead: true });
  assert.deepEqual(a.subjects.z, { ok: false, why: 'not fetched' });
  assert.deepEqual(a.controls.y, { head: 'c1', ok: true, steps: 0, chain: 2, verifiedHead: false });
  assert.deepEqual(assemblyPart(null, ['x'], []).subjects.x.ok, false);
});

test('copyPart: the other repositories with the same blob, part by part', () => {
  const c = copyPart({ p: { sha: 's', hits: [{ repo: 'a', sha: 's' }, { repo: 'me', sha: 's' }, { repo: 'b', sha: 'old' }] } }, 'me', ['p', 'q']);
  assert.deepEqual(c, { p: { sha: 's', repos: ['a'], count: 1 }, q: { sha: null, repos: [], count: 0 } });
  assert.deepEqual(copyPart(null, 'me', ['p']).p.count, 0);
});

test('capabilityPart: four makers, cells by marked sums, worked again here', () => {
  const rec = make(), sz = { name: 'sizing 1/10', record: { genome: { ...G, dot: 31 }, grown: make({ ...G, dot: 31 }).grown } };
  const c = capabilityPart({ a: rec, b: make({ ...G, dot: 9 }) }, [sz], genesis);
  assert.equal(c.of, 1000);
  const held = genesis.problems(G).heldOut, right = (lst) => held.filter((p, k) => genesis.read(lst[k]) === genesis.want(G, p)).length;
  const grownCell = c.rows.find((r) => r.maker === MAKERS[0] && r.setting === 10);
  assert.equal(grownCell.runs, 3); assert.equal(grownCell.dots, 3);
  assert.equal(grownCell.low, Math.min(...[rec, make({ ...G, dot: 9 })].flatMap((x) => x.grown.map((m) => held.length && genesis.problems(x.genome).heldOut.filter((p, k) => genesis.read(m.heldOut[k]) === genesis.want(x.genome, p)).length)), ...sz.record.grown.map((m) => genesis.problems(sz.record.genome).heldOut.filter((p, k) => genesis.read(m.heldOut[k]) === genesis.want(sz.record.genome, p)).length)));
  const loopCell = c.rows.find((r) => r.maker === MAKERS[2]);
  const v = voted(genesis, rec.arms.cousins[1].heldOut);
  const vr = held.filter((p, k) => v[k] !== null && v[k] === genesis.want(G, p)).length;
  assert.ok(loopCell.low <= vr && loopCell.high >= vr); assert.equal(loopCell.runs, 2);
  assert.equal(c.rows.filter((r) => r.maker === MAKERS[1]).length, 1); assert.equal(c.rows.filter((r) => r.maker === MAKERS[3]).length, 1);
  assert.deepEqual(c.rows.map((r) => r.maker), [MAKERS[0], MAKERS[1], MAKERS[2], MAKERS[3]]);
  assert.equal(c.frontiers.length, 4); assert.equal(c.frontiers[0].maker, MAKERS[0]);
  assert.equal(right(rec.grown[0].heldOut) >= 0, true);
  // cells are sorted by maker, then by marked sums
  const two = capabilityPart({ a: rec }, [{ name: 's', record: { genome: { ...G, dot: 40, skill: { ...G.skill, labelled: 5 } }, grown: rec.grown } }], genesis);
  assert.deepEqual(two.rows.filter((r) => r.maker === MAKERS[0]).map((r) => r.setting), [5, 10]);
  const late = capabilityPart({ a: rec }, [{ name: 's', record: { genome: { ...G, dot: 40, skill: { ...G.skill, labelled: 20 } }, grown: rec.grown } }], genesis);
  assert.deepEqual(late.rows.map((r) => [r.maker, r.setting]), [[MAKERS[0], 10], [MAKERS[0], 20], [MAKERS[1], 10], [MAKERS[2], 10], [MAKERS[3], 10]]);
  const three = capabilityPart({ a: make({ ...G, loop: { ...G.loop, rounds: 3 } }) }, [], genesis);
  assert.equal(three.rows.length, 4);
});

test('closurePart: every path sorted by the rules, and the ratio over what is not someone else\'s', () => {
  const c = closurePart(['index.html', 'data/run-1.json', 'data/run-3.json', 'vendor/fonts/x.woff2', 'vendor/genesis/genesis.mjs', 'src/a.mjs', 'genome/io.mjs', 'genome/cell.mjs'], { 'index.html': true });
  assert.deepEqual(c.files.map((f) => f.kind), ['made', 'made', 'external', 'external', 'copied', 'written', 'copied', 'written']);
  assert.deepEqual([c.made, c.unmade, c.copied, c.written, c.external], [1, 1, 2, 2, 2]);
  assert.equal(c.ratio, 1 / 6); assert.deepEqual(c.gaps, ['data/run-1.json', 'genome/cell.mjs', 'src/a.mjs']);
  assert.equal(closurePart(null, {}).ok, false);
});

test('stageThree: every part in one run', () => {
  const rec = make();
  const run = stageThree({ dags: { 'genesis-seed': dag(3, () => true) }, controls: ['y'], hits: {}, records: { a: rec }, sizing: [], paths: ['index.html'], remade: { 'index.html': true }, genesis });
  assert.equal(run.v, 'sovereign-mind/run/3'); assert.equal(run.stage, 3);
  assert.deepEqual(Object.keys(run.assembly.subjects), SUBJECTS); assert.deepEqual(Object.keys(run.assembly.controls), ['y']);
  assert.equal(run.assembly.subjects['genesis-seed'].steps, 3);
  assert.deepEqual(Object.keys(run.copies), PARTS);
  assert.equal(run.capability.rows.length, 4); assert.equal(run.closure.ratio, 1);
  const empty = stageThree({ genesis });
  assert.deepEqual(Object.keys(empty.assembly.controls), []); assert.equal(empty.capability.rows.length, 0); assert.equal(empty.closure.ok, false);
  assert.equal(stageThree(null).stage, 3);
});
