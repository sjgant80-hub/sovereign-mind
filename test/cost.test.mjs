// cost.test.mjs — the buyer's numbers: the sealed run, one sourced wage, the visitor's inputs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import C, { PER, wage, keptWrong, review, others } from '../src/cost.mjs';
import { good, edit } from './fixtures/stage-1.mjs';

test('wage: the latest annual median in the BLS snapshot, as committed', () => {
  assert.equal(wage(JSON.parse(readFileSync(new URL('../costs/bls-oews-compliance-officers.json', import.meta.url), 'utf8'))), 38.81);
  const snap = (data) => ({ Results: { series: [{ data }] } });
  assert.equal(wage(snap([{ latest: 'false', value: '10' }, { latest: 'true', value: '12.5' }])), 12.5);
  for (const bad of [null, {}, snap('x'), snap([]), snap([{ latest: true, value: '9' }]), snap([{ latest: 'true', value: 'n/a' }]), snap([{ latest: 'true', value: '0' }]), snap([{ latest: 'true', value: '-3' }]), snap([null])]) assert.equal(wage(bad), null);
  for (const k of ['PER', 'wage', 'keptWrong', 'review', 'others']) assert.ok(k in C, k);
});

test('keptWrong: of every 10,000 answers let into memory, the wrong ones with the gate off and on', () => {
  // the hand-made run: 25% wrong with the gate, 50% without
  assert.deepEqual(keptWrong(good(), 'r2'), { wrongOff: 5000, wrongOn: 2500, avoided: 2500 });
  assert.equal(PER, 10000);
  assert.deepEqual(keptWrong(edit((r) => { r.runs.r1.collapse.cousins.rounds[0].precision = 1; r.runs.r1.collapse.gateOff.rounds[0].precision = 0; }), 'r1'), { wrongOff: 10000, wrongOn: 0, avoided: 10000 });
  assert.deepEqual(keptWrong(edit((r) => { r.runs.r1.collapse.cousins.rounds[0].precision = 0.98; r.runs.r1.collapse.gateOff.rounds[0].precision = 0.95; }), 'r1'), { wrongOff: 500, wrongOn: 200, avoided: 300 });
  assert.equal(keptWrong(good(), 'r9'), null);
  assert.equal(keptWrong(edit((r) => { r.runs.r1.collapse.gateOff.rounds = []; }), 'r1'), null);
  assert.equal(keptWrong(edit((r) => { r.runs.r1.collapse.cousins.rounds[0].precision = 'high'; }), 'r1'), null);
  assert.equal(keptWrong(edit((r) => { r.runs.r1.collapse.gateOff.rounds[0].precision = -0.1; }), 'r1'), null);
  assert.equal(keptWrong(null, 'r1'), null);
});

test('review: hours and dollars to find the kept-out errors by hand', () => {
  assert.deepEqual(review({ avoided: 300, minutes: 5, wage: 38.81 }), { hours: 25, dollars: 25 * 38.81 });
  assert.deepEqual(review({ avoided: 0, minutes: 5, wage: 10 }), { hours: 0, dollars: 0 });
  assert.deepEqual(review({ avoided: 6, minutes: 0, wage: 10 }), { hours: 0, dollars: 0 });
  assert.deepEqual(review({ avoided: 6, minutes: 10, wage: 0 }), { hours: 1, dollars: 0 });
  for (const bad of [null, { avoided: -1, minutes: 5, wage: 1 }, { avoided: 1, minutes: -5, wage: 1 }, { avoided: 1, minutes: 5, wage: -1 }, { avoided: '3', minutes: 5, wage: 1 }, { avoided: 1, minutes: NaN, wage: 1 }, { avoided: 1, minutes: 5, wage: Infinity }]) assert.equal(review(bad), null);
});

test('others: what all but one mind cost out of the visitor\'s spend', () => {
  assert.deepEqual(others({ spend: 1000, minds: 5 }), { share: 0.8, amount: 800 });
  assert.deepEqual(others({ spend: 1000, minds: 2 }), { share: 0.5, amount: 500 });
  assert.deepEqual(others({ spend: 0, minds: 4 }), { share: 0.75, amount: 0 });
  for (const bad of [null, { spend: 1000, minds: 1 }, { spend: 1000, minds: 2.5 }, { spend: -1, minds: 5 }, { spend: 'x', minds: 5 }, { spend: 10 }]) assert.equal(others(bad), null);
});
