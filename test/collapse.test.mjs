// collapse.test.mjs — the ledger and ignition, driven by the estate's own gate (genesis.mjs, vendored byte for byte).
import test from 'node:test';
import assert from 'node:assert/strict';
import C, { FIELDS, event, ledger, verifyLedger, readouts, latency, shuffled } from '../src/collapse.mjs';
import { vote, read } from '../vendor/genesis/genesis.mjs';
import { sha256 } from '../vendor/sha256/sha256.mjs';

const gate = { vote, read };
const ZERO = '0'.repeat(64);
const canon = (x) => (Array.isArray(x) ? `[${x.map(canon).join(',')}]` : x && typeof x === 'object' ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}` : JSON.stringify(x));
const row = (o) => event({ gate, quorum: 3, truth: '12', coupling: 0.5, t: [1, 0], replies: ['12\n', '12\n', '13\n', 'x', '12\n'], ...o }).row;

test('event: one collapse, every field, read off the gate itself', () => {
  const e = event({ replies: ['12\n', '12\n', '13\n', 'x', '12\n'], quorum: 3, truth: '12', coupling: 0.5, gate, t: [2, 7] });
  assert.equal(e.ok, true);
  assert.deepEqual(e.row, { round: 2, q: 7, t: '2/7', candidates_superposed: 2, winner: '12', support: 3, runner_up: 1, agreement_margin: 0.4, field_coupling_at_t: 0.5, verified: true, ignited: true });
  assert.equal(row({ quorum: 4 }).ignited, false);
  assert.equal(row({ quorum: 4 }).support, 3);
  assert.equal(row({ truth: '13' }).verified, false);
  assert.equal(row({ t: 'soon' }).t, '0/0');
});

test('event: the runner-up is the best of the rest, ties go the gate\'s way, and nothing at all is nothing', () => {
  const a = row({ replies: ['1', '2', '2', '3', '3', '3'], truth: '3' });
  assert.equal(a.winner, '3'); assert.equal(a.support, 3); assert.equal(a.runner_up, 2); assert.equal(a.candidates_superposed, 3);
  assert.equal(a.agreement_margin, 1 / 6);
  const b = row({ replies: ['5', '6'], quorum: 1, truth: '6' });
  assert.equal(b.winner, '5'); assert.equal(b.runner_up, 1); assert.equal(b.agreement_margin, 0); assert.equal(b.ignited, true); assert.equal(b.verified, false);
  const none = row({ replies: ['x', 'y'], truth: null, quorum: 1 });
  assert.deepEqual([none.winner, none.support, none.runner_up, none.candidates_superposed, none.agreement_margin, none.verified, none.ignited], [null, 0, 0, 0, 0, false, false]);
  const all = row({ replies: ['7', '7', '7'], truth: '7', quorum: 3 });
  assert.equal(all.agreement_margin, 1); assert.equal(all.runner_up, 0); assert.equal(all.ignited, true);
});

test('event: refuses a collapse with no field coupling, no gate, or no replies — and survives a gate that throws', () => {
  for (const coupling of [-0.01, 1.01, NaN, '0.5', undefined, Infinity]) assert.equal(event({ replies: ['1'], quorum: 1, truth: '1', coupling, gate }).ok, false);
  assert.match(event({ replies: ['1'], quorum: 1, truth: '1', gate }).why, /field coupling/);
  for (const coupling of [0, 1]) assert.equal(event({ replies: ['1'], quorum: 1, truth: '1', coupling, gate }).ok, true);
  const base = { replies: ['1'], quorum: 1, truth: '1', coupling: 0.2, gate };
  const refused = (x) => { assert.equal(x.ok, false); assert.equal(x.why, 'an event needs replies and the gate (vote and read)'); };
  refused(event({ ...base, replies: [] }));
  refused(event({ ...base, replies: '1' }));
  refused(event({ ...base, gate: null }));
  refused(event({ ...base, gate: { vote } }));
  refused(event({ ...base, gate: { read } }));
  refused(event({ ...base, gate: {} }));
  refused(event(null));
  const thrown = event({ ...base, gate: { vote() { throw new Error('down'); }, read } });
  assert.equal(thrown.ok, false); assert.match(thrown.why, /could not be read/);
});

const three = () => [row({ t: [1, 0] }), row({ t: [1, 1], truth: '13' }), row({ t: [2, 0], quorum: 4 })];

test('ledger: each row names the hash of the one before; the first names 64 zeros', () => {
  const l = ledger(three(), sha256);
  assert.equal(l.length, 3);
  assert.equal(l[0].prev, ZERO);
  assert.equal(l[1].prev, l[0].hash); assert.equal(l[2].prev, l[1].hash);
  const body = { ...l[1] }; delete body.hash;
  assert.equal(l[1].hash, sha256(canon(body)));
  // a hash already on a row is not trusted: it is made again
  const again = ledger([{ ...three()[0], hash: 'f'.repeat(64) }], sha256);
  assert.equal(again[0].hash, l[0].hash);
  // the hash reads the row, not the order its keys were written in
  assert.equal(ledger([{ b: 1, a: 2 }], sha256)[0].hash, ledger([{ a: 2, b: 1 }], sha256)[0].hash);
  assert.deepEqual(ledger('rows', sha256), []); assert.deepEqual(ledger(three(), 'sha'), []);
  assert.deepEqual(FIELDS, ['round', 'q', 't', 'candidates_superposed', 'winner', 'support', 'runner_up', 'agreement_margin', 'field_coupling_at_t', 'verified', 'ignited', 'prev', 'hash']);
});

test('verifyLedger: a whole ledger reads; the head is its last hash', () => {
  const l = ledger(three(), sha256);
  assert.deepEqual(verifyLedger(l, sha256), { ok: true, rows: 3, head: l[2].hash });
  assert.deepEqual(verifyLedger([], sha256), { ok: true, rows: 0, head: ZERO });
  assert.deepEqual(verifyLedger('l', sha256), { ok: false, bad: -1, why: 'a ledger and the hash are needed' });
  assert.equal(verifyLedger(l, null).bad, -1);
  // a row whose runner-up ties its winner is a real row (two answers, one each), and so is a margin of 0 or 1
  const tie = ledger([row({ replies: ['5', '6'], quorum: 1 }), row({ replies: ['7', '7'], truth: '7', quorum: 2 })], sha256);
  assert.equal(verifyLedger(tie, sha256).ok, true);
  const none = ledger([row({ replies: ['x'], quorum: 1 })], sha256);
  assert.equal(verifyLedger(none, sha256).ok, true);
});

test('verifyLedger: a row with no field coupling is an audit log, not a collapse ledger', () => {
  const l = ledger(three(), sha256);
  delete l[1].field_coupling_at_t;
  const v = verifyLedger(l, sha256);
  assert.equal(v.ok, false); assert.equal(v.bad, 1); assert.match(v.why, /ordinary audit log/);
});

test('verifyLedger: every field is required and typed', () => {
  const bad = (edit, why) => {
    const l = ledger(three(), sha256);
    edit(l[0]);
    const v = verifyLedger(l, sha256);
    assert.equal(v.ok, false, why); assert.equal(v.bad, 0); assert.match(v.why, why);
  };
  for (const f of FIELDS.filter((x) => x !== 'field_coupling_at_t')) bad((r) => { delete r[f]; }, new RegExp(`has no ${f}$`));
  bad((r) => { r.field_coupling_at_t = 1.5; }, /not a share/);
  bad((r) => { r.field_coupling_at_t = '0.5'; }, /not a share/);
  bad((r) => { r.round = -1; r.t = '-1/0'; }, /when it happened/);
  bad((r) => { r.q = 0.5; r.t = '1/0.5'; }, /when it happened/);
  bad((r) => { r.t = '9/9'; }, /when it happened/);
  bad((r) => { r.candidates_superposed = -1; }, /counts do not read/);
  bad((r) => { r.support = 1.5; }, /counts do not read/);
  bad((r) => { r.runner_up = 0.5; }, /counts do not read/);
  bad((r) => { r.runner_up = 4; }, /counts do not read/);
  bad((r) => { r.agreement_margin = 1.01; }, /margin/);
  bad((r) => { r.agreement_margin = -0.01; }, /margin/);
  bad((r) => { r.agreement_margin = '0.4'; }, /margin/);
  bad((r) => { r.verified = 'yes'; }, /yes or no/);
  bad((r) => { r.ignited = 1; }, /yes or no/);
  const l = ledger(three(), sha256); l[1] = null;
  assert.match(verifyLedger(l, sha256).why, /not a record/);
});

test('verifyLedger: a broken chain and a changed row are both caught', () => {
  const l = ledger(three(), sha256);
  l[2].prev = l[0].hash;
  assert.deepEqual(verifyLedger(l, sha256), { ok: false, bad: 2, why: 'the chain is broken here' });
  const m = ledger(three(), sha256);
  m[1].winner = '13';
  assert.deepEqual(verifyLedger(m, sha256), { ok: false, bad: 1, why: 'the row is not the row that was hashed' });
});

const rounds = () => {
  const mk = (r, q, ignited, verified) => ({ round: r, q, ignited, verified, agreement_margin: q / 8, candidates_superposed: q + 1 });
  return [mk(1, 0, true, true), mk(1, 1, true, false), mk(1, 2, false, false), mk(1, 3, true, true), mk(2, 0, true, true), null];
};

test('readouts: one round of the ledger, its global memory checked both ways', () => {
  const r = readouts(rounds(), 1, { kept: [0, 1, 2], dropped: [3] });
  assert.deepEqual(r, { round: 1, questions: 4, ignited: 3, ignitionRate: 0.75, meanMargin: 0.1875, meanCandidates: 2.5, verifiedIgnited: 2, precision: 2 / 3, leaks: 1, misses: 0 });
  assert.equal(readouts(rounds(), 1, { kept: [0], dropped: [] }).misses, 2);
  assert.equal(readouts(rounds(), 1, { kept: [0], dropped: [] }).leaks, 0);
  assert.equal(readouts(rounds(), 1, { kept: [0, 1, 3] }).misses, 0);
  assert.equal(readouts(rounds(), 1, { kept: [0, 1], dropped: [3, 2] }).leaks, 0);
  assert.equal(readouts(rounds(), 1, {}).misses, 3);
  assert.deepEqual(readouts(rounds(), 2, { kept: [0] }), { round: 2, questions: 1, ignited: 1, ignitionRate: 1, meanMargin: 0, meanCandidates: 1, verifiedIgnited: 1, precision: 1, leaks: 0, misses: 0 });
  assert.deepEqual(readouts(rounds(), 3), { round: 3, questions: 0, ignited: 0, ignitionRate: 0, meanMargin: 0, meanCandidates: 0, verifiedIgnited: 0, precision: 0, leaks: 0, misses: 0 });
  assert.equal(readouts('rows', 1).questions, 0);
  assert.equal(readouts([{ round: 1, q: 0, ignited: false, verified: false, agreement_margin: 0, candidates_superposed: 0 }], 1, { kept: [0] }).precision, 0);
});

test('latency: the first round each question ignites, in any order', () => {
  const rs = [{ round: 2, q: 0, ignited: true }, { round: 1, q: 0, ignited: true }, { round: 3, q: 0, ignited: true }, { round: 1, q: 1, ignited: false }, null, { round: 3, q: 2, ignited: true }];
  assert.deepEqual(latency(rs), { questions: 3, ignitedEver: 2, never: 1, meanFirstRound: 2 });
  assert.deepEqual(latency([{ round: 4, q: 5, ignited: true }, { round: 2, q: 5, ignited: true }]).meanFirstRound, 2);
  assert.deepEqual(latency('rows'), { questions: 0, ignitedEver: 0, never: 0, meanFirstRound: 0 });
});

const minds = [['1', '2', '3', '4', '5', '6'], ['1', '2', '3', '4', '5', '6'], ['1', '2', '3', '4', '9', '9']];

test('shuffled: the binding cut, dealt the same way every time from the same seed', () => {
  const a = shuffled(minds, { quorum: 2, gate, seed: 's', k: 4 });
  assert.equal(a.length, 4);
  assert.deepEqual(a, shuffled(minds, { quorum: 2, gate, seed: 's', k: 4 }));
  assert.notDeepEqual(a, shuffled(minds, { quorum: 2, gate, seed: 't', k: 4 }));
  for (const d of a) { assert.ok(d.ignitionRate >= 0 && d.ignitionRate <= 1); assert.ok(d.meanMargin >= 0 && d.meanMargin <= 1); }
  // the dealing, pinned: a change to how the cards are shuffled is a change to every null
  assert.deepEqual(a, SNAP);
  // minds that write one answer to everything agree however they are dealt
  const same = shuffled([['7', '7', '7'], ['7', '7', '7']], { quorum: 2, gate, seed: 's', k: 2 });
  assert.deepEqual(same, [{ ignitionRate: 1, meanMargin: 1 }, { ignitionRate: 1, meanMargin: 1 }]);
  assert.deepEqual(shuffled(minds, { quorum: 3, gate, seed: 's', k: 0 }), []);
});

test('shuffled: refuses what it cannot deal, and survives a gate that throws', () => {
  const base = { quorum: 3, gate, seed: 's', k: 2 };
  assert.deepEqual(shuffled('m', base), []);
  assert.deepEqual(shuffled([], base), []);
  assert.deepEqual(shuffled([['1'], '1'], base), []);
  assert.deepEqual(shuffled(minds, { ...base, gate: null }), []);
  assert.deepEqual(shuffled(minds, { ...base, gate: { read } }), []);
  assert.deepEqual(shuffled(minds, { ...base, k: -1 }), []);
  assert.deepEqual(shuffled(minds, { ...base, k: 1.5 }), []);
  assert.deepEqual(shuffled([['1', '2'], ['1']], base), []);
  assert.deepEqual(shuffled([[], []], base), []);
  assert.deepEqual(shuffled(minds, null), []);
  assert.deepEqual(shuffled(minds, { ...base, gate: { vote() { throw new Error('down'); }, read } }), []);
  assert.equal(shuffled([['1']], { ...base, k: 1 }).length, 1);
});

test('the default export carries every part', () => {
  for (const k of ['FIELDS', 'event', 'ledger', 'verifyLedger', 'readouts', 'latency', 'shuffled']) assert.ok(k in C, k);
});


const SNAP = [{ ignitionRate: 0.5, meanMargin: 1 / 6 }, { ignitionRate: 1 / 6, meanMargin: 1 / 18 }, { ignitionRate: 0.5, meanMargin: 1 / 6 }, { ignitionRate: 0.5, meanMargin: 1 / 6 }];
