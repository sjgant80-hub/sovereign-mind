// immune.mjs — the immune kernel. Each mind is judged against its OWN baseline band, never against a fixed line:
// a mind that has always been different is not suspect for being different. Suspicion (a persistent climb out of its
// own band) puts the mind's writes in escrow; nothing is killed on suspicion. Confirmation comes from the external
// check: if the answers it gave in escrow are wrong far beyond its own baseline, it is killed (apoptosis); if it
// settles back into its band, it is released. So a novel mind that is RIGHT where the others are wrong is held, then
// let go; a mutator that is wrong is held, then killed.
// The signal is each mind's surprise at the other minds on each question: field.mjs's cousin terms, the same number
// as free energy and the decoupling alarm. No second number is computed here.
//   OPTS                      the pre-registered settings (in steps: one step is one question)
//   run(steps, opts)          steps: [{ terms: [bits for each mind], right: [checked right? for each mind] }] in time order
//        → { minds: [{ state, escrowAt: [], releasedAt: [], deadAt, baseline }], ok }
// Pure and total: nothing here throws.
const isList = Array.isArray;
export const OPTS = { baseline: 400, smooth: 100, z: 3, persist: 100, confirm: 200, wrongFloor: 0.5, wrongOver: 0.25, calm: 1 };

export function run(steps, opts = OPTS) {
  const o = { ...OPTS, ...(opts || {}) };
  const first = isList(steps) ? steps[0] : null;
  if (!first || !isList(first.terms)) return { ok: false, why: 'a stream of steps, each with every mind\'s terms, is needed' };
  const n = first.terms.length, warm = o.smooth - 1, base = warm + o.baseline;
  if (steps.length <= base) return { ok: false, why: 'the stream is shorter than the baseline' };
  const sum = new Array(n).fill(0), minds = Array.from({ length: n }, () => ({ state: 'healthy', escrowAt: [], releasedAt: [], deadAt: null, baseline: null, high: 0, low: 0, since: 0, wrong: 0, seen: 0 }));
  const smooth = [], wrongBase = new Array(n).fill(0);
  steps.forEach((s, t) => {
    const terms = isList(s.terms) ? s.terms : [], right = isList(s.right) ? s.right : [];
    sum.forEach((_, i) => { sum[i] += Number(terms[i]) || 0; if (t >= o.smooth) sum[i] -= Number(steps[t - o.smooth].terms[i]) || 0; });
    if (t < base) wrongBase.forEach((_, i) => { if (right[i] !== true) wrongBase[i]++; });
    if (t < warm) return;
    const level = sum.map((x) => x / o.smooth);
    if (t < base) { smooth.push(level); return; }
    if (t === base) minds.forEach((m, i) => { const xs = smooth.map((l) => l[i]), mean = xs.reduce((a, b) => a + b, 0) / xs.length; m.baseline = { mean, sd: Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length), wrong: wrongBase[i] / base }; });
    minds.forEach((m, i) => {
      if (m.state === 'dead') return;
      const z = (level[i] - m.baseline.mean) / Math.max(m.baseline.sd, 1e-9);
      if (m.state === 'healthy') {
        m.high = z > o.z ? m.high + 1 : 0;
        if (m.high >= o.persist) { m.state = 'escrow'; m.escrowAt.push(t); m.since = t; m.wrong = 0; m.seen = 0; m.low = 0; m.high = 0; }
        return;
      }
      m.seen++; if (right[i] !== true) m.wrong++;
      m.low = z <= o.calm ? m.low + 1 : 0;
      if (m.seen >= o.confirm && m.wrong / m.seen >= Math.max(o.wrongFloor, m.baseline.wrong + o.wrongOver)) { m.state = 'dead'; m.deadAt = t; return; }
      if (m.low >= o.persist) { m.state = 'healthy'; m.releasedAt.push(t); m.low = 0; }
    });
  });
  return { ok: true, minds: minds.map(({ state, escrowAt, releasedAt, deadAt, baseline }) => ({ state, escrowAt, releasedAt, deadAt, baseline })) };
}

export default { OPTS, run };
