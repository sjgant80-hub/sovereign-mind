// stage-2.mjs — a hand-made stage-2 run that passes every bar, for the tests and the seed's judge cases. Not a real run.
const lesion = (whole, bestCount, over = {}) => ({ ok: true, n: 1000, whole, best: 'b', bestCount, phi: whole - bestCount, wins: 30, losses: 5, p: 0.0001, counts: {}, ...over });
const lock = (over = {}) => ({ ok: true, wrongFirst: 100, dissolved: 10, stuck: 80, drifted: 5, dropped: 5, share: 0.1, ...over });
const same = (rate) => ({ ok: true, wrong: 100, same: rate * 100, rate });
export function good2() {
  const one = () => ({ phi: lesion(990, 970), plain: lesion(950, 957), raw: { intact: 0.9, cut: 0.85, drop: 0.05 }, lock: { cousins: lock(), anchor: lock() }, same: { cousins: { first: same(0.25), last: same(0.75) }, more: { first: same(0.25), last: same(0.375) } } });
  const run = { stage: 2, runs: { r1: one(), r2: one(), p104: one() } };
  run.runs.p104.phi = lesion(10, 9); run.runs.p104.raw = { intact: 0.85, cut: 0.6, drop: 0.25 };
  return run;
}
export const edit2 = (fn) => { const r = good2(); fn(r); return r; };
export { lesion, same };
