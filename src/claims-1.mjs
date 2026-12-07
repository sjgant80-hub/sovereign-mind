// claims-1.mjs — stage 1's claims (the collapse ledger, ignition, the field), each a verdict worked out from the
// recorded run (data/run-1.json, made by src/run.mjs) and nothing else. Written and sealed before any of these
// instruments was run on any record. A claim with no run behind it is PENDING (pass: null).
//   CLAIMS            [{ id, name, bar, test(run) → { pass, result } }]
//   verdicts(run)     → [{ id, name, bar, pass, result }]
// Pure and total: a run that does not read gives PENDING, never a throw.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
const list = (x) => (Array.isArray(x) ? x : []);
const pct = (x) => `${(100 * x).toFixed(1)}%`;
const bits = (x) => `${Number(x).toFixed(3)} bits`;
export const SEALED = ['r1', 'r2'];
export const BARS = { ignitionFloor: 0.5, overNull: 10, errorCut: 0.5, worldDrop: 0.25, p: 0.01, controlShare: 0.5, internalDrop: 0.25, worldFlat: 0.1, alarmHit: 0.8, sameTerm: 1e-9 };

const ROUNDSETS = (run) => {
  const out = [];
  for (const name of ['r1', 'r2', 'p104']) for (const arm of ['cousins', 'anchor', 'clones']) for (const r of list(get(run, 'runs', name, 'collapse', arm, 'rounds'))) out.push({ name, arm, r });
  return out;
};

export const CLAIMS = [
  {
    id: 'L1', name: 'The ledger is whole, chained, and carries the field',
    bar: 'in r1, r2 and p104, for the cousins, cousins+anchor and clones arms: one row per pool question per round, the hash chain re-made end to end, and a row with its field coupling taken out refused',
    test(run) {
      const arms = [];
      for (const name of ['r1', 'r2', 'p104']) for (const arm of ['cousins', 'anchor', 'clones']) arms.push(get(run, 'runs', name, 'collapse', arm));
      if (arms.some((a) => !a)) return { pass: null, result: 'the run has not been made' };
      const bad = arms.filter((a) => !(a.rows === a.expected && a.rows > 0 && get(a, 'chain', 'ok') === true && a.tamperRefused === true));
      const rows = arms.reduce((s, a) => s + a.rows, 0);
      return { pass: bad.length === 0, result: `${rows.toLocaleString('en-GB')} rows over 9 ledgers; ${9 - bad.length} of 9 whole, chained, and refused when the field coupling was taken out` };
    },
  },
  {
    id: 'L2', name: 'A real collapse looks nothing like a cut binding',
    bar: `in r1 and r2, cousins arm, round 1: the gate keeps an answer on at least ${BARS.ignitionFloor * 100}% of the 4,000 pool questions, at least ${BARS.overNull} times the highest share among 200 deals with each mind's replies shuffled across the questions, and the mean agreement margin is above every deal's`,
    test(run) {
      const parts = SEALED.map((n) => ({ n, r: get(run, 'runs', n, 'collapse', 'cousins', 'rounds', 0), d: get(run, 'runs', n, 'deals') }));
      if (parts.some((p) => !p.r || !p.d)) return { pass: null, result: 'the run has not been made' };
      const ok = parts.every((p) => p.d.k === 200 && p.r.ignitionRate >= BARS.ignitionFloor && p.r.ignitionRate >= BARS.overNull * p.d.maxIgnition && p.r.meanMargin > p.d.maxMargin);
      return { pass: ok, result: parts.map((p) => `${p.n}: kept ${pct(p.r.ignitionRate)} vs at most ${pct(p.d.maxIgnition)} cut; margin ${p.r.meanMargin.toFixed(3)} vs at most ${p.d.maxMargin.toFixed(3)}`).join(' · ') };
    },
  },
  {
    id: 'L3', name: 'Nothing below the line reaches global memory',
    bar: 'in every round of the cousins, cousins+anchor and clones arms of r1, r2 and p104 (36 round-sets): no answer in the record\'s kept list was below the quorum (0 leaks), and every answer at or over the quorum is kept unless the code check refused it (0 misses)',
    test(run) {
      const sets = ROUNDSETS(run);
      if (sets.length !== 36) return { pass: null, result: 'the run has not been made' };
      const leaks = sets.reduce((s, x) => s + x.r.leaks, 0), misses = sets.reduce((s, x) => s + x.r.misses, 0);
      return { pass: leaks === 0 && misses === 0, result: `${sets.length} round-sets: ${leaks} leaks, ${misses} misses` };
    },
  },
  {
    id: 'L4', name: 'The gate makes global memory more right than letting everything in',
    bar: `in r1 and r2, cousins arm, round 1: the share of kept answers that are wrong with the gate (quorum 4) is at most ${BARS.errorCut * 100}% of the share wrong with the gate off (quorum 1: every question's most-written answer kept)`,
    test(run) {
      const parts = SEALED.map((n) => ({ n, on: get(run, 'runs', n, 'collapse', 'cousins', 'rounds', 0), off: get(run, 'runs', n, 'collapse', 'gateOff', 'rounds', 0) }));
      if (parts.some((p) => !p.on || !p.off)) return { pass: null, result: 'the run has not been made' };
      const ok = parts.every((p) => p.on.ignited > 0 && p.off.ignited > 0 && 1 - p.on.precision <= BARS.errorCut * (1 - p.off.precision));
      return { pass: ok, result: parts.map((p) => `${p.n}: wrong ${pct(1 - p.on.precision)} kept with the gate, ${pct(1 - p.off.precision)} without`).join(' · ') };
    },
  },
  {
    id: 'F1', name: 'Free energy against the world falls while the mesh teaches itself',
    bar: `in r1 and r2, cousins arm, held-out sums: world free energy at the last round is at least ${BARS.worldDrop * 100}% below the grown minds' (round 0), and per question it fell more often than it rose, sign test p under ${BARS.p}`,
    test(run) {
      const parts = SEALED.map((n) => ({ n, t: get(run, 'runs', n, 'field', 'worldTrend', 'cousins'), c: get(run, 'runs', n, 'field', 'firstToLast') }));
      if (parts.some((p) => !get(p, 't', 'ok') || !get(p, 'c', 'ok'))) return { pass: null, result: 'the run has not been made' };
      const ok = parts.every((p) => p.t.dropShare >= BARS.worldDrop && p.c.fell > p.c.rose && p.c.p < BARS.p);
      return { pass: ok, result: parts.map((p) => `${p.n}: ${bits(p.t.first)} → ${bits(p.t.last)} (−${pct(p.t.dropShare)}), fell ${p.c.fell} rose ${p.c.rose}, p ${p.c.p.toExponential(1)}`).join(' · ') };
    },
  },
  {
    id: 'F2', name: 'Control: the same minds, the same extra training, no shared field — not the same fall',
    bar: `in r1 and r2: the more-steps arm's fall in world free energy (round 0 to the last, in bits) is less than ${BARS.controlShare * 100}% of the cousins arm's`,
    test(run) {
      const parts = SEALED.map((n) => ({ n, c: get(run, 'runs', n, 'field', 'worldTrend', 'cousins'), m: get(run, 'runs', n, 'field', 'worldTrend', 'more') }));
      if (parts.some((p) => !get(p, 'c', 'ok') || !get(p, 'm', 'ok'))) return { pass: null, result: 'the run has not been made' };
      const ok = parts.every((p) => p.c.drop > 0 && p.m.drop < BARS.controlShare * p.c.drop);
      return { pass: ok, result: parts.map((p) => `${p.n}: cousins fell ${bits(p.c.drop)}, more steps ${bits(p.m.drop)}`).join(' · ') };
    },
  },
  {
    id: 'F3', name: 'The missing filter: free energy against itself can fall while free energy against the world does not',
    bar: `in p104 (a practice run, 400 marked sums, never counted by genesis), cousins arm, held-out: internal free energy falls at least ${BARS.internalDrop * 100}% from round 0 to the last, while world free energy falls less than ${BARS.worldFlat * 100}% (or rises)`,
    test(run) {
      const i = get(run, 'runs', 'p104', 'field', 'internalTrend', 'cousins'), w = get(run, 'runs', 'p104', 'field', 'worldTrend', 'cousins');
      if (!get(i, 'ok') || !get(w, 'ok')) return { pass: null, result: 'the run has not been made' };
      return { pass: i.dropShare >= BARS.internalDrop && w.dropShare < BARS.worldFlat, result: `p104: against itself ${bits(i.first)} → ${bits(i.last)} (${i.dropShare >= 0 ? '−' : '+'}${pct(Math.abs(i.dropShare))}); against the world ${bits(w.first)} → ${bits(w.last)} (${w.dropShare >= 0 ? '−' : '+'}${pct(Math.abs(w.dropShare))})` };
    },
  },
  {
    id: 'F4', name: 'The immune alarm is the free-energy term, and it points at the weaker mind',
    bar: `over the held-out readings of r1, r2 and p104 (27: the cousins arm at rounds 0 to 4, the more-steps arm at rounds 1 to 4; round 0 is the same grown minds in both, so it is read once): the mean of the five minds' own terms equals internal free energy (within ${BARS.sameTerm} bits) every time; the alarm (a mind's own term more than 1.0 bit over the mean of the other four's) fires at least once; and in at least ${BARS.alarmHit * 100}% of firings the flagged mind got fewer sums right than the mean of the other four`,
    test(run) {
      const rs = [];
      for (const n of ['r1', 'r2', 'p104']) for (const arm of ['cousins', 'more']) for (const x of list(get(run, 'runs', n, 'field', arm))) if (arm === 'cousins' || x.round > 0) rs.push(x);
      if (rs.length !== 27) return { pass: null, result: 'the run has not been made' };
      const same = rs.every((x) => Math.abs(x.perCousin.reduce((a, b) => a + b, 0) / x.perCousin.length - x.internal) <= BARS.sameTerm);
      // no firing at all gives 0 / 0, which passes no bar: a silent alarm is not a working alarm
      let fires = 0, hits = 0;
      for (const x of rs) for (const i of x.alarms) { fires++; const others = (x.right.reduce((a, b) => a + b, 0) - x.right[i]) / (x.right.length - 1); if (x.right[i] < others) hits++; }
      return { pass: same && hits / fires >= BARS.alarmHit, result: `same number every time: ${same ? 'yes' : 'NO'}; alarm fired ${fires} times, ${hits} on a weaker mind${fires ? ` (${pct(hits / fires)})` : ''}` };
    },
  },
];

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = run && run.stage === 1 ? c.test(run) : { pass: null, result: 'the run has not been made' }; } catch { r = { pass: null, result: 'the run does not read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export default { SEALED, BARS, CLAIMS, verdicts };
