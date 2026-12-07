// collapse.mjs — the collapse ledger and the ignition gate: ONE event, seen twice. Several minds hold candidate
// answers to one question; the estate's own gate resolves them to one. Seen as a collapse it is a ledger row; seen as
// a broadcast it is ignition (did the answer cross the line into global memory). There is no second gate here: the
// row's `ignited` IS the gate's own decision, read off the same call.
//
//   event({ replies, quorum, truth, coupling, gate, t })  one row. gate = { vote(replies, quorum) → { answer, count,
//        kept }, read(reply) → answer | null } — the gate the estate already runs, passed in, never re-written here.
//   ledger(events, hash)        rows chained: each row names the hash of the one before (the first names 64 zeros)
//   verifyLedger(rows, hash)    every field present and typed, the chain linked, every hash re-made; a row with no
//                               field coupling is refused: without it this is an ordinary audit log
//   readouts(rows, round, { kept, dropped })  one round: questions, ignited, ignition rate, mean agreement margin,
//                               candidates, verified ignitions, precision of global memory, leaks (kept below the
//                               line), misses (over the line but not kept, and not refused by a checker)
//   latency(rows)               the first round each question ignites: mean, and how many never did
//   shuffled(lists, { quorum, gate, seed, k })  the binding cut: each mind's replies dealt across the questions by a
//                               seeded stream, k times; the ignition rate and mean margin of each deal
// Pure and total: nothing here throws.

const isList = Array.isArray;
const ZERO = '0'.repeat(64);
export const FIELDS = ['round', 'q', 't', 'candidates_superposed', 'winner', 'support', 'runner_up', 'agreement_margin', 'field_coupling_at_t', 'verified', 'ignited', 'prev', 'hash'];

const canon = (x) => (isList(x) ? `[${x.map(canon).join(',')}]` : x && typeof x === 'object' ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}` : JSON.stringify(x));
const unit = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1;
const whole = (x) => Number.isInteger(x) && x >= 0;

export function event(input) {
  try {
    const { replies, quorum, truth, coupling, gate, t } = input || {};
    if (!isList(replies) || replies.length === 0 || !gate || typeof gate.vote !== 'function' || typeof gate.read !== 'function') return { ok: false, why: 'an event needs replies and the gate (vote and read)' };
    if (!unit(coupling)) return { ok: false, why: 'an event needs the field coupling at that instant, from 0 to 1' };
    const v = gate.vote(replies, quorum);
    const counts = new Map();
    for (const r of replies) { const a = gate.read(r); if (a !== null) counts.set(a, (counts.get(a) || 0) + 1); }
    let runner = 0;
    for (const [a, c] of counts) if (a !== v.answer) runner = Math.max(runner, c);
    const support = v.answer === null ? 0 : v.count;
    const [round, q] = isList(t) ? t : [0, 0];
    return {
      ok: true,
      row: {
        round, q, t: `${round}/${q}`,
        candidates_superposed: counts.size, winner: v.answer, support, runner_up: runner,
        agreement_margin: (support - runner) / replies.length,
        field_coupling_at_t: coupling,
        verified: v.answer !== null && v.answer === truth,
        ignited: v.kept === true,
      },
    };
  } catch {
    return { ok: false, why: 'the gate could not be read' };
  }
}

export function ledger(rows, hash) {
  if (!isList(rows) || typeof hash !== 'function') return [];
  let prev = ZERO;
  return rows.map((r) => {
    const body = { ...r, prev };
    delete body.hash;
    const h = hash(canon(body));
    prev = h;
    return { ...body, hash: h };
  });
}

function shapeWrong(r) {
  if (!r || typeof r !== 'object') return 'the row is not a record';
  for (const f of FIELDS) if (!(f in r)) return f === 'field_coupling_at_t' ? 'the row has no field coupling: that is an ordinary audit log, not a collapse ledger' : `the row has no ${f}`;
  if (!unit(r.field_coupling_at_t)) return 'the field coupling is not a share from 0 to 1';
  if (!whole(r.round) || !whole(r.q) || r.t !== `${r.round}/${r.q}`) return 'the row does not say when it happened';
  if (!whole(r.candidates_superposed) || !whole(r.support) || !whole(r.runner_up) || r.runner_up > r.support) return 'the counts do not read';
  if (typeof r.agreement_margin !== 'number' || !(r.agreement_margin >= 0 && r.agreement_margin <= 1)) return 'the margin is not a share from 0 to 1';
  if (typeof r.verified !== 'boolean' || typeof r.ignited !== 'boolean') return 'verified and ignited must be yes or no';
  return null;
}

export function verifyLedger(rows, hash) {
  if (!isList(rows) || typeof hash !== 'function') return { ok: false, bad: -1, why: 'a ledger and the hash are needed' };
  let prev = ZERO;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], wrong = shapeWrong(r);
    if (wrong) return { ok: false, bad: i, why: wrong };
    if (r.prev !== prev) return { ok: false, bad: i, why: 'the chain is broken here' };
    const body = { ...r };
    delete body.hash;
    if (hash(canon(body)) !== r.hash) return { ok: false, bad: i, why: 'the row is not the row that was hashed' };
    prev = r.hash;
  }
  return { ok: true, rows: rows.length, head: prev };
}

export function readouts(rows, round, opts) {
  const { kept, dropped } = opts || {};
  const mine = isList(rows) ? rows.filter((r) => r && r.round === round) : [];
  const keptSet = new Set(isList(kept) ? kept : []), droppedSet = new Set(isList(dropped) ? dropped : []);
  let ignited = 0, verifiedIgnited = 0, margin = 0, candidates = 0, leaks = 0, misses = 0;
  for (const r of mine) {
    margin += r.agreement_margin;
    candidates += r.candidates_superposed;
    if (r.ignited) { ignited++; if (r.verified) verifiedIgnited++; if (!keptSet.has(r.q) && !droppedSet.has(r.q)) misses++; }
    if (keptSet.has(r.q) && !r.ignited) leaks++;
  }
  const n = mine.length;
  return {
    round, questions: n, ignited, ignitionRate: n ? ignited / n : 0, meanMargin: n ? margin / n : 0, meanCandidates: n ? candidates / n : 0,
    verifiedIgnited, precision: ignited ? verifiedIgnited / ignited : 0, leaks, misses,
  };
}

export function latency(rows) {
  const first = new Map(), seen = new Set();
  for (const r of isList(rows) ? rows : []) {
    if (!r) continue;
    seen.add(r.q);
    if (r.ignited) first.set(r.q, first.has(r.q) ? Math.min(first.get(r.q), r.round) : r.round);
  }
  const rounds = [...first.values()];
  return { questions: seen.size, ignitedEver: rounds.length, never: seen.size - rounds.length, meanFirstRound: rounds.length ? rounds.reduce((a, b) => a + b, 0) / rounds.length : 0 };
}

function stream(seed) {
  let a = 2166136261;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(lists, opts) {
  const { quorum, gate, seed, k } = opts || {};
  if (!isList(lists) || lists.length === 0 || !lists.every(isList) || !gate || typeof gate.vote !== 'function' || !whole(k)) return [];
  const q = lists[0].length;
  if (!lists.every((l) => l.length === q) || q === 0) return [];
  const rand = stream(seed), out = [];
  for (let d = 0; d < k; d++) {
    const dealt = lists.map((l) => { const c = l.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const x = c[i]; c[i] = c[j]; c[j] = x; } return c; });
    let ignited = 0, margin = 0, broken = false;
    dealt[0].forEach((_, i) => {
      const e = event({ replies: dealt.map((l) => l[i]), quorum, truth: null, coupling: 0, gate, t: [0, i] });
      if (!e.ok) { broken = true; return; }
      if (e.row.ignited) ignited++;
      margin += e.row.agreement_margin;
    });
    if (broken) return [];
    out.push({ ignitionRate: ignited / q, meanMargin: margin / q });
  }
  return out;
}

export default { FIELDS, event, ledger, verifyLedger, readouts, latency, shuffled };
