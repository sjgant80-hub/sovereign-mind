// run2.mjs — stage 2: the lesion meter (a proxy for integration) and the lock-in meter, read off the same sealed
// genesis-seed records with the same gate as stage 1. Pure: records and the gate module in, one run out.
//
//   voted(genesis, lists)            per question, the five minds' most-written answer (the gate at quorum 1)
//   phiRun(genesis, record)          the whole (the cousins after the loop, voting) against every way of running the
//                                    same minds with the binding cut; the same meter on the grown minds (a plain
//                                    ensemble: nothing ever bound them); and the raw coupling of both, unchecked
//   events(genesis, record, arm, r)  the gate's decision on every pool question in round r: { winner, ignited }
//   lockRun(genesis, record)         what became of round 1's wrong ignitions by the last round; how often one
//                                    mind's error is another's, at the start and at the end
//   stageTwo(records, genesis)       → the run the stage-2 claims are judged on
import { truths, ARMS, RUNS, SPACE } from './run.mjs';
import { reading } from './field.mjs';
import { rightOf, lesion } from './phi.mjs';
import { dissolve, sameness } from './lockin.mjs';

export const CUT = 'the same minds, trained alone, voting';
export const CLONES = 'mind 0 taught only by itself (the clones)';

export function voted(genesis, lists) {
  const n = lists[0].length, out = [];
  for (let k = 0; k < n; k++) out.push(genesis.vote(lists.map((l) => l[k]), 1).answer);
  return out;
}
const readAll = (genesis, lists) => lists.map((l) => l.map(genesis.read));

export function phiRun(genesis, record) {
  const t = truths(genesis, record).heldOut, last = record.arms[ARMS.C].length - 1;
  const intact = record.arms[ARMS.C][last].heldOut, cut = record.arms[ARMS.M][last].heldOut, clone = record.arms[ARMS.K][last].heldOut[0];
  const grown = record.grown.map((c) => c.heldOut);
  const severed = [[CUT, rightOf(voted(genesis, cut), t)], ...cut.map((l, i) => [`mind ${i}, trained alone`, rightOf(l.map(genesis.read), t)]), [CLONES, rightOf(clone.map(genesis.read), t)]];
  const phi = lesion(rightOf(voted(genesis, intact), t), severed);
  const plain = lesion(rightOf(voted(genesis, grown), t), grown.map((l, i) => [`grown mind ${i}`, rightOf(l.map(genesis.read), t)]));
  const a = reading(readAll(genesis, intact), t, SPACE), b = reading(readAll(genesis, cut), t, SPACE);
  return { phi, plain, raw: { intact: a.coupling, cut: b.coupling, drop: a.coupling - b.coupling } };
}

export function events(genesis, record, arm, r) {
  const rec = record.arms[arm][r - 1], n = record.genome.loop.cousins, q = record.genome.loop.quorum;
  const pool = rec.pool.length === 1 ? Array.from({ length: n }, () => rec.pool[0]) : rec.pool;
  const refused = new Set(rec.droppedByAnchor || []);
  return pool[0].map((_, k) => { const v = genesis.vote(pool.map((l) => l[k]), q); return { winner: v.answer, ignited: v.kept === true && !refused.has(k) }; });
}

export function lockRun(genesis, record) {
  const t = truths(genesis, record), last = record.arms[ARMS.C].length;
  const lock = {};
  for (const [key, arm] of [['cousins', ARMS.C], ['anchor', ARMS.A]]) lock[key] = dissolve(events(genesis, record, arm, 1), events(genesis, record, arm, last), t.pool);
  const grown = sameness(readAll(genesis, record.grown.map((c) => c.heldOut)), t.heldOut);
  const same = {
    cousins: { first: grown, last: sameness(readAll(genesis, record.arms[ARMS.C][last - 1].heldOut), t.heldOut) },
    more: { first: grown, last: sameness(readAll(genesis, record.arms[ARMS.M][last - 1].heldOut), t.heldOut) },
  };
  return { lock, same };
}

export function stageTwo(records, genesis) {
  const runs = {};
  for (const name of RUNS) { const rec = records[name]; if (rec) runs[name] = { ...phiRun(genesis, rec), ...lockRun(genesis, rec) }; }
  return { v: 'sovereign-mind/run/2', stage: 2, runs };
}

export default { CUT, CLONES, voted, phiRun, events, lockRun, stageTwo };
