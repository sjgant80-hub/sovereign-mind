// run.mjs — stage 1: the collapse ledger, ignition and the field, read off the genesis-seed records with the gate the
// estate already runs (genesis.mjs: read, vote, want, problems — vendored byte for byte, its hash in the seal).
// Pure: the records, the gate module and the hash come in; one run comes out. scripts/run.mjs does the reading and
// writing; the page calls this same function in the visitor's browser and compares.
//
//   truths(genesis, record)         the checked answer to every pool and held-out sum, made again from the genome
//   collapseArm(genesis, record, arm, hash)  the ledger of one arm (every pool question, every round), its chain
//                                   checked, the tamper test, the readouts per round, the latency
//   fieldArm(genesis, record, arm)  the field reading of one arm's held-out answers at every round (0 = grown)
//   stageOne(records, genesis, hash) → the run the stage-1 claims are judged on
import { event, ledger, verifyLedger, readouts, latency, shuffled } from './collapse.mjs';
import { reading, trend, compare } from './field.mjs';

// every answer genesis's read() can return (1 to 4 digits: 10 + 100 + 1,000 + 10,000) and "no answer"
export const SPACE = 11111;
export const ARMS = { C: 'cousins', K: 'clones', A: 'cousins+anchor', M: 'more steps, no new answers' };
export const DEALS = 200;
export const DEAL_SEED = 'sovereign-mind/stage-1/binding-cut';
export const RUNS = ['r1', 'r2', 'p104'];
const isList = Array.isArray;

export function truths(genesis, record) {
  const g = record.genome, p = genesis.problems(g);
  return { pool: p.pool.map((x) => genesis.want(g, x)), heldOut: p.heldOut.map((x) => genesis.want(g, x)) };
}

// the pool replies of one round as the trainer voted on them: the clones' one list stands for five, by construction
const poolOf = (record, arm, round) => {
  const rec = record.arms[arm][round - 1], n = record.genome.loop.cousins;
  return rec.pool.length === 1 ? Array.from({ length: n }, () => rec.pool[0]) : rec.pool;
};

export function collapseArm(genesis, record, arm, hash, opts) {
  const { quorum: q0 } = opts || {};
  const t = truths(genesis, record), quorum = q0 === undefined ? record.genome.loop.quorum : q0, gate = { vote: genesis.vote, read: genesis.read };
  const rows = [], rounds = record.arms[arm].length;
  for (let r = 1; r <= rounds; r++) {
    const pool = poolOf(record, arm, r);
    const field = reading(pool.map((l) => l.map(genesis.read)), t.pool, SPACE);
    for (let k = 0; k < t.pool.length; k++) {
      const e = event({ replies: pool.map((l) => l[k]), quorum, truth: t.pool[k], coupling: Math.min(1, Math.max(0, field.couplingByQ[k])), gate, t: [r, k] });
      rows.push(e.row);
    }
  }
  const chained = ledger(rows, hash), check = verifyLedger(chained, hash);
  const tampered = chained.slice(0, 3).map((x) => ({ ...x }));
  if (tampered.length) delete tampered[0].field_coupling_at_t;
  const tamper = verifyLedger(tampered, hash);
  const per = [];
  for (let r = 1; r <= rounds; r++) { const rec = record.arms[arm][r - 1]; per.push(readouts(chained, r, { kept: rec.kept, dropped: rec.droppedByAnchor })); }
  return { arm, quorum, rows: chained.length, expected: rounds * t.pool.length, chain: check, tamperRefused: tamper.ok === false, tamperWhy: tamper.why || '', rounds: per, latency: latency(chained), head: check.ok ? check.head : '', stream: chained.slice(0, 40) };
}

export function fieldArm(genesis, record, arm) {
  const t = truths(genesis, record), out = [];
  const lists = [record.grown.map((c) => c.heldOut), ...record.arms[arm].map((rec) => rec.heldOut)];
  lists.forEach((ls, round) => { if (isList(ls) && ls.length >= 2) out.push({ round, ...reading(ls.map((l) => l.map(genesis.read)), t.heldOut, SPACE) }); });
  return out;
}

const slim = (x) => { const { worldByQ, couplingByQ, ...rest } = x; return rest; };

export function stageOne(records, genesis, hash) {
  const runs = {};
  for (const name of RUNS) {
    const rec = records[name];
    if (!rec) continue;
    const C = collapseArm(genesis, rec, ARMS.C, hash), A = collapseArm(genesis, rec, ARMS.A, hash), K = collapseArm(genesis, rec, ARMS.K, hash);
    const off = collapseArm(genesis, rec, ARMS.C, hash, { quorum: 1 });
    const first = rec.arms[ARMS.C][0].pool, gate = { vote: genesis.vote, read: genesis.read };
    const deals = shuffled(first, { quorum: rec.genome.loop.quorum, gate, seed: `${DEAL_SEED}/${name}`, k: DEALS });
    const fc = fieldArm(genesis, rec, ARMS.C), fm = fieldArm(genesis, rec, ARMS.M);
    const cmp = fc.length >= 2 ? compare(fc[0], fc[fc.length - 1]) : { ok: false };
    runs[name] = {
      dot: rec.dot, labelled: rec.genome.skill.labelled, quorum: rec.genome.loop.quorum,
      collapse: { cousins: C, anchor: A, clones: K, gateOff: { rounds: off.rounds } },
      deals: { k: deals.length, maxIgnition: Math.max(...deals.map((d) => d.ignitionRate)), maxMargin: Math.max(...deals.map((d) => d.meanMargin)), meanIgnition: deals.reduce((a, d) => a + d.ignitionRate, 0) / (deals.length || 1) },
      field: {
        cousins: fc.map(slim), more: fm.map(slim),
        worldTrend: { cousins: trend(fc.map((x) => x.world)), more: trend(fm.map((x) => x.world)) },
        internalTrend: { cousins: trend(fc.map((x) => x.internal)), more: trend(fm.map((x) => x.internal)) },
        firstToLast: cmp,
      },
    };
  }
  return { v: 'sovereign-mind/run/1', stage: 1, space: SPACE, deals: DEALS, dealSeed: DEAL_SEED, runs };
}

export default { SPACE, ARMS, DEALS, DEAL_SEED, RUNS, truths, collapseArm, fieldArm, stageOne };
