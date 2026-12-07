// claims-2.mjs — stage 2's claims (the lesion meter and the lock-in meter), each a verdict worked out from the
// recorded run (data/run-2.json, made by src/run2.mjs) and nothing else. Written and sealed before stage 2 was run.
// A claim with no run behind it is PENDING (pass: null). Pure and total.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
export const BARS = { phi: 10, p: 0.01, rawDrop: 0.1, dead: 2, plain: 2, dissolve: 0.25, sameRise: 0.1, sameShare: 0.5 };
const SEALED = ['r1', 'r2'];
const signed = (x) => (x > 0 ? `+${x}` : `${x}`);

export const CLAIMS = [
  {
    id: 'P1', name: 'The keystone: the whole beats anything its parts make with the binding cut',
    bar: `in r1 and r2, held-out sums, last round: the cousins voting get at least ${BARS.phi} more of the 1,000 right than the best of every binding-cut alternative (the same minds trained alone and voting, each of them alone, mind 0 taught only by itself), and per question the whole beats that best, one-sided sign test p under ${BARS.p}`,
    test(run) {
      const ps = SEALED.map((n) => [n, get(run, 'runs', n, 'phi')]);
      if (ps.some(([, p]) => get(p, 'ok') !== true)) return { pass: null, result: 'the run has not been made' };
      return { pass: ps.every(([, p]) => p.phi >= BARS.phi && p.p < BARS.p), result: ps.map(([n, p]) => `${n}: whole ${p.whole} vs best cut ${p.bestCount} (${p.best}): ${signed(p.phi)}, won ${p.wins} lost ${p.losses}, p ${p.p.toExponential(1)}`).join(' · ') };
    },
  },
  {
    id: 'P2', name: 'The dead grid reads zero: tight binding with nothing checked right is not a mind',
    bar: `in p104, held-out sums, last round: the raw (unchecked) coupling of the bound minds is at least ${BARS.rawDrop} above the binding-cut minds', while the checked lesion reading is at most +${BARS.dead}`,
    test(run) {
      const p = get(run, 'runs', 'p104', 'phi'), raw = get(run, 'runs', 'p104', 'raw');
      if (get(p, 'ok') !== true || !raw) return { pass: null, result: 'the run has not been made' };
      return { pass: raw.drop >= BARS.rawDrop && p.phi <= BARS.dead, result: `p104: raw coupling ${raw.intact.toFixed(3)} bound vs ${raw.cut.toFixed(3)} cut (${raw.drop >= 0 ? '+' : ''}${raw.drop.toFixed(3)}); checked reading ${signed(p.phi)} (${p.whole} vs ${p.bestCount})` };
    },
  },
  {
    id: 'P3', name: 'Control: a plain ensemble reads zero or below',
    bar: `in r1, r2 and p104: the same meter on the grown minds (nothing ever bound them; they only vote) reads at most +${BARS.plain}`,
    test(run) {
      const ps = ['r1', 'r2', 'p104'].map((n) => [n, get(run, 'runs', n, 'plain')]);
      if (ps.some(([, p]) => get(p, 'ok') !== true)) return { pass: null, result: 'the run has not been made' };
      return { pass: ps.every(([, p]) => p.phi <= BARS.plain), result: ps.map(([n, p]) => `${n}: vote ${p.whole} vs best mind ${p.bestCount}: ${signed(p.phi)}`).join(' · ') };
    },
  },
  {
    id: 'U1', name: 'Found, not named: the agreement gate does not dissolve its own errors',
    bar: `in r1 and r2, cousins arm, pool sums: of the questions whose round-1 ignition was wrong, fewer than ${BARS.dissolve * 100}% ignite the right answer in the last round`,
    test(run) {
      const ls = SEALED.map((n) => [n, get(run, 'runs', n, 'lock', 'cousins')]);
      if (ls.some(([, l]) => get(l, 'ok') !== true)) return { pass: null, result: 'the run has not been made' };
      return { pass: ls.every(([, l]) => l.wrongFirst > 0 && l.share < BARS.dissolve), result: ls.map(([n, l]) => `${n}: ${l.wrongFirst} wrong in round 1 → ${l.dissolved} put right, ${l.stuck} the same wrong answer, ${l.drifted} another wrong one, ${l.dropped} let go`).join(' · ') };
    },
  },
  {
    id: 'U2', name: 'Found, not named: the loop makes the minds\' mistakes the same mistake',
    bar: `in r1 and r2, held-out sums: the share of one mind's wrong answers that another mind wrote too rises by at least ${BARS.sameRise} from the grown minds to the cousins' last round, and the more-steps arm's rise is less than ${BARS.sameShare * 100}% of that`,
    test(run) {
      const ss = SEALED.map((n) => [n, get(run, 'runs', n, 'same')]);
      if (ss.some(([, s]) => !['first', 'last'].every((k) => get(s, 'cousins', k, 'ok') === true && get(s, 'more', k, 'ok') === true))) return { pass: null, result: 'the run has not been made' };
      const rise = (s, a) => s[a].last.rate - s[a].first.rate;
      return { pass: ss.every(([, s]) => rise(s, 'cousins') >= BARS.sameRise && rise(s, 'more') < BARS.sameShare * rise(s, 'cousins')), result: ss.map(([n, s]) => `${n}: cousins ${s.cousins.first.rate.toFixed(3)} → ${s.cousins.last.rate.toFixed(3)}, more steps → ${s.more.last.rate.toFixed(3)}`).join(' · ') };
    },
  },
];

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = run && run.stage === 2 ? c.test(run) : { pass: null, result: 'the run has not been made' }; } catch { r = { pass: null, result: 'the run does not read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export default { BARS, CLAIMS, verdicts };
