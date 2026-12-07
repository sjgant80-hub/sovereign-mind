// records.test.mjs — a record is read on the dot it ran on.
import test from 'node:test';
import assert from 'node:assert/strict';
import R, { asRun } from '../src/records.mjs';

test('asRun: a practice record takes its own dot; an agreeing one is returned as is; anything else is refused', () => {
  const g = { dot: 9, practiceDots: [1, 2], skill: { max: 9 } };
  const rec = { dot: 2, genome: g, arms: {} };
  const fixed = asRun(rec);
  assert.deepEqual(fixed, { dot: 2, genome: { dot: 2, practiceDots: [1, 2], skill: { max: 9 } }, arms: {} });
  assert.equal(rec.genome.dot, 9, 'the record given is never changed');
  assert.notEqual(fixed.genome, g);
  const agree = { dot: 9, genome: g };
  assert.equal(asRun(agree), agree);
  assert.equal(asRun({ dot: 3, genome: g }), null);
  assert.equal(asRun({ dot: 2, genome: { dot: 9 } }), null);
  assert.equal(asRun({ dot: 2, genome: { dot: 9, practiceDots: '2' } }), null);
  for (const bad of [null, 7, [], { dot: 2 }, { dot: 2, genome: null }, { dot: 2, genome: [] }, { dot: '2', genome: g }, { dot: 2.5, genome: g }]) assert.equal(asRun(bad), null);
  assert.ok('asRun' in R);
});
