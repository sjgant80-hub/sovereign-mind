// field.test.mjs — the one surprise function and its three readings, held to numbers worked out by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import F, { DECOUPLE_BITS, tally, surprise, cousinTerms, worldTerm, maxInternal, maxWorld, reading, trend, signTest, compare } from '../src/field.mjs';

const near = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const L = (x) => Math.log(x) / Math.LN2;

test('tally counts every answer, null among them, and an empty map for anything else', () => {
  const t = tally(['a', 'b', 'a', null, null, null]);
  assert.equal(t.get('a'), 2); assert.equal(t.get('b'), 1); assert.equal(t.get(null), 3); assert.equal(t.size, 3);
  assert.equal(tally('ab').size, 0); assert.equal(tally(undefined).size, 0);
});

test('surprise: -log2((count + 1/space) / (n + 1)), and NaN when the field cannot be read', () => {
  const c = tally(['a', 'a']);
  near(surprise(c, 2, 'a', 4), -L((2 + 0.25) / 3));
  near(surprise(c, 2, 'b', 4), L(12));
  near(surprise(c, 2, 'a', 1), -L(3 / 3));
  assert.equal(surprise(c, 2, 'a', 1), 0);
  near(surprise(new Map(), 0, 'x', 1), 0);
  near(surprise({ a: 2 }, 2, 'a', 4), L(12));
  assert.ok(Number.isNaN(surprise(c, 2, 'a', 0.5)));
  assert.ok(Number.isNaN(surprise(c, 2, 'a', 0)));
  assert.ok(Number.isNaN(surprise(c, 2, 'a', NaN)));
  assert.ok(Number.isNaN(surprise(c, 2, 'a', '4')));
  assert.ok(Number.isNaN(surprise(c, -1, 'a', 4)));
  assert.ok(Number.isNaN(surprise(c, 1.5, 'a', 4)));
  near(surprise(c, 0, 'b', 2), 1);
});

test('cousinTerms: each answer seen by the others only, and the field left as it was', () => {
  const ans = ['a', 'a', 'b'];
  const t = cousinTerms(ans, 4);
  near(t[0], -L(1.25 / 3)); near(t[1], -L(1.25 / 3)); near(t[2], L(12));
  assert.deepEqual(ans, ['a', 'a', 'b']);
  assert.deepEqual(cousinTerms('ab', 4), []);
  near(cousinTerms(['z'], 8)[0], 3);
  const same = cousinTerms(['q', 'q', 'q', 'q'], 1);
  assert.deepEqual(same, [0, 0, 0, 0]);
});

test('worldTerm: the checked answer seen by the whole field', () => {
  near(worldTerm(['a', 'a', 'b'], 'a', 4), -L(2.25 / 4));
  near(worldTerm(['a', 'a', 'b'], 'c', 4), L(16));
  assert.ok(Number.isNaN(worldTerm('aab', 'a', 4)));
  near(maxInternal(3, 4), L(12)); near(maxWorld(3, 4), 4);
});

test('reading: every number of one reading, worked by hand', () => {
  const r = reading([['a', 'b'], ['a', 'b'], ['b', 'b']], ['a', 'b'], 4);
  assert.equal(r.ok, true); assert.equal(r.n, 3); assert.equal(r.q, 2); assert.equal(r.space, 4);
  const one = -L(1.25 / 3), three = L(12), agree = -L(2.25 / 3);
  near(r.perCousin[0], (one + agree) / 2); near(r.perCousin[1], (one + agree) / 2); near(r.perCousin[2], (three + agree) / 2);
  near(r.internal, (2 * one + three + 3 * agree) / 6);
  near(r.world, (-L(2.25 / 4) + -L(3.25 / 4)) / 2);
  near(r.coupling, 1 - r.internal / L(12));
  assert.deepEqual(r.alarms, [2]);
  assert.deepEqual(r.right, [2, 2, 1]);
  near(r.worldByQ[0], -L(2.25 / 4)); near(r.worldByQ[1], -L(3.25 / 4));
  near(r.couplingByQ[0], 1 - (2 * one + three) / 3 / L(12)); near(r.couplingByQ[1], 1 - agree / L(12));
  assert.equal(r.worldByQ.length, 2); assert.equal(r.couplingByQ.length, 2); assert.equal(r.perCousin.length, 3);
  // the mean of the per-mind terms IS internal free energy: one number, not two
  near(r.perCousin.reduce((a, b) => a + b, 0) / 3, r.internal);
  // the round's coupling is the mean of its questions' couplings
  near((r.couplingByQ[0] + r.couplingByQ[1]) / 2, r.coupling);
});

test('reading: the alarm line is strict, and it compares each mind with the mean of the others', () => {
  const lists = [['a', 'b'], ['a', 'b'], ['b', 'b']], truths = ['a', 'b'];
  const r = reading(lists, truths, 4);
  const total = r.perCousin.reduce((a, b) => a + b, 0), excess = r.perCousin[2] - (total - r.perCousin[2]) / (3 - 1);
  assert.deepEqual(reading(lists, truths, 4, excess).alarms, []);
  assert.deepEqual(reading(lists, truths, 4, excess - 1e-9).alarms, [2]);
  // with the others' mean taken over n + 1 the excess would be larger: this line sits between the two
  const wrongOthers = r.perCousin[2] - (total - r.perCousin[2]) / (3 + 1);
  assert.deepEqual(reading(lists, truths, 4, (excess + wrongOthers) / 2).alarms, []);
  assert.equal(DECOUPLE_BITS, 1);
  assert.ok(excess > DECOUPLE_BITS);
  // two minds that always disagree are equally far from each other: no alarm
  assert.deepEqual(reading([['a'], ['b']], ['a'], 4).alarms, []);
});

test('reading: refuses what it cannot read, and never throws', () => {
  const bad = (x) => assert.equal(x.ok, false);
  bad(reading([['a']], ['a'], 4));
  bad(reading('ab', ['a'], 4));
  bad(reading([['a'], ['a']], [], 4));
  bad(reading([['a'], ['a']], 'a', 4));
  bad(reading([['a'], ['a']], ['a'], 0.5));
  bad(reading([['a'], ['a']], ['a'], '4'));
  bad(reading([['a'], ['a', 'b']], ['a'], 4));
  bad(reading([['a'], 'a'], ['a'], 4));
  assert.equal(reading([['a'], ['a']], ['a'], 1).ok, true);
  assert.equal(reading([['a'], ['b']], ['a'], 4).q, 1);
  const trap = new Proxy([], { get(t, k) { if (k === 'length') throw new Error('trap'); return Reflect.get(t, k); } });
  const r = reading([trap, trap], ['a'], 4);
  assert.equal(r.ok, false); assert.match(r.why, /could not be made/);
  assert.match(reading([['a']], ['a'], 4).why, /two or more lists/);
});

test('trend: first, last, drop, its share, and the least-squares slope', () => {
  const t = trend([3, 2, 1]);
  assert.deepEqual(t, { ok: true, first: 3, last: 1, drop: 2, dropShare: 2 / 3, slope: -1 });
  const u = trend([1, NaN, 'x', 3]);
  assert.equal(u.first, 1); assert.equal(u.last, 3); assert.equal(u.slope, 2); assert.equal(u.dropShare, -2);
  assert.equal(trend([0, 2]).dropShare, 0);
  near(trend([2, 4, 3, 5]).slope, 0.8);
  assert.equal(trend([5]).ok, false); assert.equal(trend('ab').ok, false); assert.equal(trend([5, 6]).ok, true);
});

test('signTest: the one-sided exact binomial tail', () => {
  assert.equal(signTest(0, 0), 1);
  near(signTest(3, 0), 1 / 8);
  near(signTest(2, 1), 0.5);
  near(signTest(0, 3), 1);
  near(signTest(10, 0), 1 / 1024);
  near(signTest(1, 1), 0.75);
  near(signTest(5, 2), (21 + 7 + 1) / 128);
  assert.ok(signTest(900, 100) < 1e-100);
  for (const [w, l] of [[-1, 2], [2, -1], [1.5, 2], [2, '3'], [NaN, 1]]) assert.ok(Number.isNaN(signTest(w, l)));
});

test('compare: where world surprise fell and where it rose, question by question', () => {
  const c = compare({ worldByQ: [2, 2, 2, 5] }, { worldByQ: [1, 3, 2, 4] });
  assert.deepEqual(c, { ok: true, fell: 2, rose: 1, p: 0.5 });
  assert.deepEqual(compare({ worldByQ: [1] }, { worldByQ: [1] }), { ok: true, fell: 0, rose: 0, p: 1 });
  assert.equal(compare({ worldByQ: [1, 2] }, { worldByQ: [1] }).ok, false);
  assert.equal(compare({ worldByQ: [] }, { worldByQ: [] }).ok, false);
  assert.equal(compare(null, { worldByQ: [1] }).ok, false);
  assert.equal(compare({ worldByQ: [1] }, {}).ok, false);
  assert.equal(compare({ worldByQ: [1] }, { worldByQ: [1] }).ok, true);
});

test('the default export carries every reader', () => {
  for (const k of ['DECOUPLE_BITS', 'tally', 'surprise', 'cousinTerms', 'worldTerm', 'maxInternal', 'maxWorld', 'reading', 'trend', 'signTest', 'compare']) assert.ok(k in F, k);
});
