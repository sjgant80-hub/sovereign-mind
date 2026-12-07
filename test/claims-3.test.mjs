// claims-3.test.mjs — every stage-3 bar, judged on hand-made runs set exactly at its edge. No real run is read here.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { BARS, CLAIMS, verdicts } from '../src/claims-3.mjs';
import { good3, edit3, subj, cell } from './fixtures/stage-3.mjs';

const v = (run, id) => verdicts(run).find((x) => x.id === id);
const PENDING = 'the run has not been made';

test('the good run passes every claim; no run, or another stage\'s, is pending', () => {
  const all = verdicts(good3());
  assert.deepEqual(all.map((x) => x.id), ['A1', 'A2', 'A3', 'A4', 'M1', 'M2', 'M3', 'Z1', 'Z2']);
  for (const x of all) assert.equal(x.pass, true, `${x.id}: ${x.result}`);
  for (const run of [null, { ...good3(), stage: 2 }, {}, { stage: 3 }]) for (const x of verdicts(run)) assert.deepEqual([x.pass, x.result], [null, PENDING], x.id);
  assert.deepEqual(v(edit3((r) => { r.capability.rows = 'x'; }), 'M3').result, PENDING);
  const broken = edit3((r) => { r.closure = { ok: true, made: 1, unmade: 0, get ratio() { throw new Error('x'); } }; });
  assert.deepEqual([v(broken, 'Z2').pass, v(broken, 'Z2').result], [null, 'the run does not read']);
  assert.deepEqual(BARS, { steps: 10, controlSteps: 1, copies: 2, partsShare: 0.5, closure: 0.5, controls: 8 });
  assert.equal(CLAIMS.length, 9); assert.ok('verdicts' in K && 'CLAIMS' in K && 'BARS' in K);
});

test('A1 and A2: ten verified steps, and a passing head, in every subject', () => {
  assert.equal(v(good3(), 'A1').result.split(' · ')[0], 'genesis-seed 12 of 40');
  assert.equal(v(edit3((r) => { r.assembly.subjects['kar-cycleguard'] = subj(10); }), 'A1').pass, true);
  assert.equal(v(edit3((r) => { r.assembly.subjects['kar-cycleguard'] = subj(9); }), 'A1').pass, false);
  assert.equal(v(edit3((r) => { delete r.assembly.subjects['one-way-seam']; }), 'A1').result, PENDING);
  assert.equal(v(edit3((r) => { r.assembly.subjects['one-way-seam'] = { ok: false }; }), 'A1').result, PENDING);
  assert.equal(v(good3(), 'A2').result, 'all six pass at the head');
  const red = edit3((r) => { r.assembly.subjects['house-standard'].verifiedHead = false; r.assembly.subjects['sovereign-mind'].verifiedHead = 'yes'; });
  assert.deepEqual([v(red, 'A2').pass, v(red, 'A2').result], [false, 'not passing at the head: house-standard, sovereign-mind']);
  assert.equal(v(edit3((r) => { r.assembly.subjects.x = subj(12); }), 'A2').result, PENDING);
  assert.equal(v(edit3((r) => { r.assembly.subjects['one-way-seam'] = { ok: false }; }), 'A2').result, PENDING);
});

test('A3: every bulk-made control has at most one verified step', () => {
  assert.equal(v(good3(), 'A3').result, 'verified steps: 0, 0, 0, 0, 0, 0, 0, 0 (of 1, 1, 1, 1, 1, 1, 1, 1 commits)');
  assert.equal(v(edit3((r) => { r.assembly.controls['minted-3'] = subj(1, 2); }), 'A3').pass, true);
  assert.equal(v(edit3((r) => { r.assembly.controls['minted-3'] = subj(2, 2); }), 'A3').pass, false);
  assert.equal(v(edit3((r) => { delete r.assembly.controls['minted-3']; }), 'A3').result, PENDING);
  assert.equal(v(edit3((r) => { r.assembly.controls['minted-3'] = { ok: false }; }), 'A3').result, PENDING);
});

test('A4: half the reused parts reused twice elsewhere', () => {
  assert.equal(v(good3(), 'A4').result, 'house.css ×2 · crystal.js ×2 · house.js ×2 · standard.mjs ×0 · genesis.mjs ×0 · sha256.mjs ×0');
  assert.equal(v(edit3((r) => { r.copies['vendor/house/house.js'].count = 1; }), 'A4').pass, false);
  assert.equal(v(edit3((r) => { r.copies['vendor/house/house.js'].count = 1; r.copies['vendor/genesis/genesis.mjs'].count = 3; }), 'A4').pass, true);
  assert.equal(v(edit3((r) => { r.copies['vendor/house/house.js'].sha = null; }), 'A4').result, PENDING);
  assert.equal(v(edit3((r) => { delete r.copies['vendor/house/house.js']; }), 'A4').result, PENDING);
});

test('M1, M2, M3: the map', () => {
  assert.equal(v(good3(), 'M1').result, 'reliable: 4 runs on 4 dots, 984 to 999 of 1,000');
  assert.equal(v(edit3((r) => { r.capability.rows[5].status = 'unsettled'; }), 'M1').pass, false);
  assert.equal(v(edit3((r) => { r.capability.rows.pop(); }), 'M1').result, PENDING);
  assert.equal(v(good3(), 'M2').result, '1,000: unsettled (982 to 994, 1 dot) · 2,000: unsettled (1000 to 1000, 1 dot)');
  assert.equal(v(edit3((r) => { r.capability.rows[3].status = 'reliable'; }), 'M2').pass, false);
  assert.equal(v(edit3((r) => { r.capability.rows[4].status = 'reliable'; }), 'M2').pass, false);
  assert.equal(v(edit3((r) => { r.capability.rows[3].dots = 2; }), 'M2').pass, false);
  assert.equal(v(edit3((r) => { r.capability.rows[4].dots = 2; }), 'M2').pass, false);
  assert.equal(v(edit3((r) => { r.capability.rows.splice(4, 1); }), 'M2').result, PENDING);
  assert.equal(v(edit3((r) => { r.capability.rows.splice(3, 1); }), 'M2').result, PENDING);
  assert.equal(v(good3(), 'M3').result, '50: impossible (best 17) · 400: impossible (best 10) · 500: impossible (best 220)');
  assert.equal(v(edit3((r) => { r.capability.rows[2].status = 'unsettled'; }), 'M3').pass, false);
  assert.equal(v(edit3((r) => { r.capability.rows.push(cell('one grown mind', 501, 'unsettled', 1, 600, 1, 1)); }), 'M3').pass, true);
  assert.equal(v(edit3((r) => { r.capability.rows.push(cell('five grown minds voting', 400, 'unsettled', 1, 600, 1, 1)); }), 'M3').pass, true);
  assert.equal(v(edit3((r) => { r.capability.rows = r.capability.rows.slice(3); }), 'M3').result, PENDING);
});

test('Z1 and Z2: made again, and the closure ratio', () => {
  assert.equal(v(good3(), 'Z1').result, '30 made again, 0 not');
  assert.equal(v(edit3((r) => { r.closure.unmade = 1; }), 'Z1').pass, false);
  assert.equal(v(edit3((r) => { r.closure.made = 0; }), 'Z1').pass, false);
  assert.equal(v(edit3((r) => { r.closure.made = 1; }), 'Z1').pass, true);
  assert.equal(v(edit3((r) => { r.closure.ok = false; }), 'Z1').result, PENDING);
  assert.equal(v(good3(), 'Z2').result, '50.0%: 30 made, 10 copied, 20 written by a hand, 5 not counted');
  assert.equal(v(edit3((r) => { r.closure.ratio = 0.4999; }), 'Z2').pass, false);
  assert.equal(v(edit3((r) => { r.closure.ok = 0; }), 'Z2').result, PENDING);
});
