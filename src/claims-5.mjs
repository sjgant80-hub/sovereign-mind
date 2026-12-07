// claims-5.mjs — stage 5, organ 2 (the immune kernel): its claims, judged from data/run-5.json. Written and sealed
// before the run. A claim with no run behind it is PENDING. Pure and total.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
const list = (x) => (Array.isArray(x) ? x : []);
const SEALED = ['r1', 'r2'], ALL = ['r1', 'r2', 'p104'];

export const CLAIMS = [
  {
    id: 'I1', name: 'The mutator is caught before it poisons memory',
    bar: 'in r1 and r2, with a mutator planted on the real replies (mind 2 drifting into wrong answers from step 6,000 over 2,000 steps): the immune kernel puts it in escrow before its changes to the gate\'s decisions reach 10, kills it, and kills no other mind in that stream',
    test(run) {
      const ms = SEALED.map((n) => [n, get(run, 'runs', n, 'mutator')]);
      if (ms.some(([, m]) => !m || !Number.isInteger(m.poisonAt) || !get(m, 'immune'))) return { pass: null, result: 'the run has not been made' };
      const ok = ms.every(([, m]) => list(m.immune.escrowAt)[0] < m.poisonAt && m.immune.state === 'dead' && list(m.others).every((s) => s !== 'dead'));
      return { pass: ok, result: ms.map(([n, m]) => `${n}: escrow at ${list(m.immune.escrowAt)[0] ?? 'never'}, poison at ${m.poisonAt} (lead ${list(m.immune.escrowAt).length ? m.poisonAt - m.immune.escrowAt[0] : '—'}), ${m.immune.state}`).join(' · ') };
    },
  },
  {
    id: 'I2', name: 'No autoimmunity: healthy and novel minds are spared',
    bar: 'in r1, r2 and p104: on the real replies no mind is killed; with a novel mind planted (mind 3 right on every sum from step 6,000) it is not killed and no other mind is; and the snapshot control (kill the first time a mind\'s last 100 surprises sit 1 bit over the others\') kills at least one of these healthy or novel minds',
    test(run) {
      const rs = ALL.map((n) => [n, get(run, 'runs', n)]);
      if (rs.some(([, r]) => !get(r, 'healthy', 'immune') || !get(r, 'novel', 'immune'))) return { pass: null, result: 'the run has not been made' };
      const killed = rs.reduce((s, [, r]) => s + r.healthy.immune.filter((m) => m.state === 'dead').length + (r.novel.immune.state === 'dead' ? 1 : 0) + list(r.novel.others).filter((x) => x === 'dead').length, 0);
      const control = rs.reduce((s, [, r]) => s + list(r.healthy.snapshot).filter((x) => x !== null).length + (r.novel.snapshot === null ? 0 : 1), 0);
      return { pass: killed === 0 && control > 0, result: `immune kernel killed ${killed} healthy or novel minds; the snapshot control killed ${control}` };
    },
  },
  {
    id: 'I3', name: 'The drift monitor fires before the gate fades',
    bar: 'in r1 and r2, cousins arm: the monitor (shared error 0.15 over the grown minds\') fires on minds that have had fewer rounds of teaching than the minds whose pool round first shows the gate keeping out under 10% of wrong answers',
    test(run) {
      const ds = SEALED.map((n) => [n, get(run, 'runs', n, 'drift')]);
      if (ds.some(([, d]) => !d || !Array.isArray(d.filters))) return { pass: null, result: 'the run has not been made' };
      const ok = ds.every(([, d]) => Number.isInteger(d.firedAt) && Number.isInteger(d.fadeRound) && d.firedAt < d.fadeRound - 1);
      return { pass: ok, result: ds.map(([n, d]) => `${n}: fires after ${d.firedAt ?? '—'} round(s) of teaching; the gate fades on minds taught ${d.fadeRound === null ? '—' : d.fadeRound - 1}`).join(' · ') };
    },
  },
  {
    id: 'I3b', name: 'The same, blind: round 3\'s agreement-only arm',
    bar: 'the same rule as I3, on the cousins arm of genesis round 3 (a dot drawn after round 3\'s seal; no reply existed when this was written)',
    test(run) {
      const d = get(run, 'runs', 'r3', 'drift');
      if (!d || !Array.isArray(d.filters)) return { pass: null, result: 'round 3 has not been run' };
      return { pass: Number.isInteger(d.firedAt) && Number.isInteger(d.fadeRound) && d.firedAt < d.fadeRound - 1, result: `r3: fires after ${d.firedAt ?? '—'} round(s) of teaching; the gate fades on minds taught ${d.fadeRound === null ? '—' : d.fadeRound - 1}` };
    },
  },
  {
    id: 'I4', name: 'Controls: a plain ensemble never drifts; clones are caught at once',
    bar: 'in r1 and r2: the monitor never fires on the more-steps arm (no shared memory), and fires at the first reading after the grown minds on the clones arm (one mind five times)',
    test(run) {
      const ds = SEALED.map((n) => get(run, 'runs', n, 'drift'));
      if (ds.some((d) => !d || !Array.isArray(d.more))) return { pass: null, result: 'the run has not been made' };
      return { pass: ds.every((d) => d.moreFired === null && d.clonesFired === 1), result: ds.map((d, i) => `${SEALED[i]}: more steps ${d.moreFired === null ? 'never fires' : `fires at ${d.moreFired}`}, clones fire at ${d.clonesFired ?? 'never'}`).join(' · ') };
    },
  },
];

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = run && run.stage === 5 ? c.test(run) : { pass: null, result: 'the run has not been made' }; } catch { r = { pass: null, result: 'the run does not read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export default { CLAIMS, verdicts };
