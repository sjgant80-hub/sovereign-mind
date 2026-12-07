// run5.mjs — stage 5, organ 2 (the immune kernel), read off the real records with the real gate. The minds' replies are
// streamed question by question through the four rounds of the cousins arm; each step carries field.mjs's cousin terms
// and the oracle's mark for each mind. Two adversaries are planted on the real replies, by rule:
//   a MUTATOR: from step T0 one mind drifts into writing wrong answers (the chance rises from 0 to 1 over D steps)
//   a NOVEL mind: from step T0 one mind writes the right answer every time — different from the others, never wrong
// The control is the snapshot rule: kill a mind the first time its recent surprise sits 1 bit over the others'.
//   stream(genesis, record, plant)    the steps, and for a mutator the step its changes to the gate pass K (poisonAt)
//   snapshot(steps, opts)             the minds the snapshot rule would kill, and when
//   drift(genesis, record)            shared error at each held-out reading, and how much of the wrong the gate keeps out
//                                     at each pool round
//   stageFive(records, genesis)       → the run the stage-5 claims are judged on
import { cousinTerms } from './field.mjs';
import { SPACE, truths } from './run.mjs';
import { run as immune, OPTS } from './immune.mjs';
import { sameness } from './lockin.mjs';
import { watch, firstBelow, RISE, FADE } from './drift-monitor.mjs';
import { asRun } from './records.mjs';
import { empty, hold, discard, release } from './escrow.mjs';

export const PLANT = { mind: 2, novel: 3, t0: 6000, drift: 2000, poison: 10, seed: 'sovereign-mind/stage-5/mutator' };
export const SNAP = { smooth: 100, bits: 1 };
const isList = Array.isArray;

function rng(seed) {
  let a = 2166136261;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const wrongOf = (truth) => String((Number(truth) + 7) % 1000).padStart(String(truth).length, '0');

export function stream(genesis, record, plant) {
  const g = record.genome, q = g.loop.quorum, t = truths(genesis, record).pool, arm = record.arms.cousins, rand = rng(PLANT.seed);
  const steps = [];
  let changes = 0, poisonAt = null;
  const changed = [];
  arm.forEach((rec) => t.forEach((truth, k) => {
    const step = steps.length, orig = rec.pool.map((l) => l[k]), replies = orig.slice();
    if (plant === 'mutator' && step >= PLANT.t0 && Math.floor(rand() + Math.min(1, (step - PLANT.t0) / PLANT.drift)) > 0) replies[PLANT.mind] = `${wrongOf(truth)}\n`;
    if (plant === 'novel' && step >= PLANT.t0) replies[PLANT.novel] = `${truth}\n`;
    if (plant === 'mutator') {
      const a = genesis.vote(orig, q), b = genesis.vote(replies, q);
      if (a.kept !== b.kept || (a.kept && a.answer !== b.answer)) { changes++; changed.push(step); if (changes === PLANT.poison) poisonAt = step; }
    }
    const answers = replies.map(genesis.read);
    steps.push({ terms: cousinTerms(answers, SPACE), right: answers.map((x) => x === truth) });
  }));
  return { steps, poisonAt, changes, changed };
}

// spore(changed, mind) — the mutator's changes to the gate, sorted by what the immune kernel was doing at the time:
// before its escrow (they reached memory), held in escrow and then discarded at its death (or applied at release),
// and after its death (it no longer votes)
export function spore(changed, mind) {
  const first = Array.isArray(mind && mind.escrowAt) ? mind.escrowAt[0] : undefined, dead = mind ? mind.deadAt : null;
  let ledger = empty(), before = 0, after = 0;
  for (const t of Array.isArray(changed) ? changed : []) {
    if (!(t >= first)) before++;
    else if (dead !== null && t > dead) after++;
    else ledger = hold(ledger, 'mind', t);
  }
  const out = dead === null ? release(ledger, 'mind') : discard(ledger, 'mind');
  return { before, applied: (out.applied || []).length, discarded: (out.discarded || []).length, after };
}

export function snapshot(steps, opts = SNAP) {
  const n = isList(steps) && steps.length && isList(steps[0].terms) ? steps[0].terms.length : 0, killed = new Array(n).fill(null), sum = new Array(n).fill(0);
  (isList(steps) ? steps : []).forEach((s, t) => {
    sum.forEach((_, i) => { sum[i] += s.terms[i]; if (t >= opts.smooth) sum[i] -= steps[t - opts.smooth].terms[i]; });
    if (t < opts.smooth - 1) return;
    const total = sum.reduce((a, b) => a + b, 0);
    sum.forEach((x, i) => { if (killed[i] === null && (x - (total - x) / (n - 1)) / opts.smooth > opts.bits) killed[i] = t; });
  });
  return killed;
}

export function filterShare(genesis, rec, truths, q, n) {
  let wrongOff = 0, wrongKept = 0;
  truths.forEach((truth, k) => { const col = rec.pool.length === 1 ? Array.from({ length: n }, () => rec.pool[0][k]) : rec.pool.map((l) => l[k]); const v = genesis.vote(col, 1), w = genesis.vote(col, q); const wrong = v.answer !== truth; if (wrong) wrongOff++; if (wrong && w.kept) wrongKept++; });
  return wrongOff ? (wrongOff - wrongKept) / wrongOff : 0;
}

export function drift(genesis, record) {
  const T = truths(genesis, record), g = record.genome, n = g.loop.cousins;
  const readAll = (ls) => ls.map((l) => l.map(genesis.read));
  const series = (arm) => [record.grown.map((c) => c.heldOut), ...record.arms[arm].map((r) => (r.heldOut.length === 1 ? Array.from({ length: n }, () => r.heldOut[0]) : r.heldOut))].map((ls) => sameness(readAll(ls), T.heldOut).rate);
  const cousins = series('cousins'), more = series('more steps, no new answers'), clones = series('clones');
  const filters = record.arms.cousins.map((r) => filterShare(genesis, r, T.pool, g.loop.quorum, n));
  const w = watch(cousins, RISE), fade = firstBelow(filters, FADE);
  return { cousins, more, clones, filters, firedAt: w.firedAt, fadeRound: fade === null ? null : fade + 1, moreFired: watch(more, RISE).firedAt, clonesFired: watch(clones, RISE).firedAt };
}

export function stageFive(records, genesis) {
  const runs = {};
  for (const [name, raw] of Object.entries(records || {})) {
    const rec = asRun(raw);
    if (!rec) continue;
    const plain = stream(genesis, rec, null), mut = stream(genesis, rec, 'mutator'), nov = stream(genesis, rec, 'novel');
    const [a, b, c] = [plain, mut, nov].map((x) => immune(x.steps, OPTS).minds);
    runs[name] = {
      healthy: { immune: a.map((m) => ({ state: m.state, escrows: m.escrowAt.length, deadAt: m.deadAt })), snapshot: snapshot(plain.steps) },
      mutator: { poisonAt: mut.poisonAt, changes: mut.changes, immune: b[PLANT.mind], others: b.filter((_, i) => i !== PLANT.mind).map((m) => m.state), spore: spore(mut.changed, b[PLANT.mind]) },
      novel: { immune: c[PLANT.novel], others: c.filter((_, i) => i !== PLANT.novel).map((m) => m.state), snapshot: snapshot(nov.steps)[PLANT.novel] },
      drift: drift(genesis, rec),
    };
  }
  return { v: 'sovereign-mind/run/5', stage: 5, plant: PLANT, snap: SNAP, opts: OPTS, runs };
}

export default { PLANT, SNAP, stream, spore, snapshot, filterShare, drift, stageFive };
