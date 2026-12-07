// lockin.test.mjs — does the mesh let go of a wrong answer, and are its minds' errors still their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import L, { dissolve, sameness } from '../src/lockin.mjs';

const e = (winner, ignited) => ({ winner, ignited });

test('dissolve: what became of each wrong ignition', () => {
  const first = [e('5', true), e('7', true), e('9', true), e('1', true), e('0', false), e('3', true), null];
  const last = [e('4', true), e('7', true), e('9', true), e('2', true), e('0', true), e('3', false), e('1', true)];
  const truths = ['4', '7', '8', '6', '0', '2', '1'];
  assert.deepEqual(dissolve(first, last, truths), { ok: true, wrongFirst: 4, dissolved: 1, stuck: 1, drifted: 1, dropped: 1, share: 0.25 });
  // a missing event in the last round counts as let go; 'yes' is not ignited
  assert.deepEqual(dissolve([e('5', true), e('5', 'yes')], [undefined, e('4', true)], ['4', '4']), { ok: true, wrongFirst: 1, dissolved: 0, stuck: 0, drifted: 0, dropped: 1, share: 0 });
  assert.equal(dissolve([e('4', true)], [e('4', true)], ['4']).share, 0);
  assert.equal(dissolve([e('5', true)], [e('4', 'yes')], ['4']).dropped, 1);
  // two stuck on their wrong answer, one drifted to another
  assert.deepEqual(dissolve([e('5', true), e('6', true), e('7', true)], [e('5', true), e('6', true), e('8', true)], ['1', '1', '1']), { ok: true, wrongFirst: 3, dissolved: 0, stuck: 2, drifted: 1, dropped: 0, share: 0 });
  for (const k of ['dissolve', 'sameness']) assert.ok(k in L, k);
});

test('dissolve: refuses rounds that do not line up', () => {
  const why = 'two rounds of events and the checked answers, all over the same questions, are needed';
  const one = [e('1', true)];
  for (const args of [['x', one, ['1']], [one, 'x', ['1']], [one, one, 'x'], [one, [], ['1']], [[], one, ['1']]]) assert.deepEqual(dissolve(...args), { ok: false, why });
  assert.equal(dissolve([], [], []).ok, true);
});

test('sameness: of one mind\'s wrong answers, how many another mind wrote too', () => {
  assert.deepEqual(sameness([['1', '2', '3'], ['1', '9', '3'], ['5', '9', '3']], ['1', '2', '3']), { ok: true, wrong: 6, same: 2, rate: 1 / 3 });
  assert.deepEqual(sameness([[null], [null]], ['1']), { ok: true, wrong: 2, same: 2, rate: 1 });
  assert.deepEqual(sameness([['1'], ['1']], ['1']), { ok: true, wrong: 0, same: 0, rate: 0 });
  assert.deepEqual(sameness([['2'], ['1']], ['1']), { ok: true, wrong: 1, same: 0, rate: 0 });
});

test('sameness: refuses fewer than two minds, or answers that do not line up', () => {
  const why = 'two or more minds, each with an answer to every checked question, are needed';
  for (const args of [[[['1']], ['1']], ['ab', ['1']], [[['1'], ['1']], '1'], [[['1'], ['1', '2']], ['1']], [[['1'], '1'], ['1']]]) assert.deepEqual(sameness(...args), { ok: false, why });
});
