// claims-3.mjs — stage 3's claims (the assembly proxy, the capability map, the closure check), each a verdict worked
// out from the recorded run (data/run-3.json, made by src/run3.mjs) and nothing else. Written and sealed before the
// run fetched anything. A claim with no run behind it is PENDING (pass: null). Pure and total.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
export const BARS = { steps: 10, controlSteps: 1, copies: 2, partsShare: 0.5, closure: 0.5, controls: 8 };
const list = (x) => (Array.isArray(x) ? x : []);
const vals = (o) => Object.entries(o ?? {});
const row = (run, maker, setting) => list(get(run, 'capability', 'rows')).find((r) => r && r.maker === maker && r.setting === setting);

export const CLAIMS = [
  {
    id: 'A1', name: 'Built in verified steps: every sealed build stands on at least ten passed gates',
    bar: `each of the six subject repositories (genesis-seed, assertion-store, house-standard, one-way-seam, kar-cycleguard, sovereign-mind) has at least ${BARS.steps} commits on its first-parent chain on which its own gate ran and passed`,
    test(run) {
      const s = vals(get(run, 'assembly', 'subjects'));
      if (s.length !== 6 || s.some(([, x]) => !get(x, 'ok'))) return { pass: null, result: 'the run has not been made' };
      return { pass: s.every(([, x]) => x.steps >= BARS.steps), result: s.map(([r, x]) => `${r} ${x.steps} of ${x.chain}`).join(' · ') };
    },
  },
  {
    id: 'A2', name: 'Reproducible where it stands: every subject\'s head passes its gate',
    bar: 'the head commit of each of the six subject repositories, as fetched, is one on which its own gate ran and passed and none failed',
    test(run) {
      const s = vals(get(run, 'assembly', 'subjects'));
      if (s.length !== 6 || s.some(([, x]) => !get(x, 'ok'))) return { pass: null, result: 'the run has not been made' };
      const bad = s.filter(([, x]) => x.verifiedHead !== true).map(([r]) => r);
      return { pass: bad.length === 0, result: bad.length ? `not passing at the head: ${bad.join(', ')}` : 'all six pass at the head' };
    },
  },
  {
    id: 'A3', name: 'Control: bulk-made repositories have no verified construction path',
    bar: `each of the ${BARS.controls} control repositories (public, described as "minted by mint-all", the ${BARS.controls} with the smallest SHA-256 of their name) has at most ${BARS.controlSteps} verified step`,
    test(run) {
      const c = vals(get(run, 'assembly', 'controls'));
      if (c.length !== BARS.controls || c.some(([, x]) => !get(x, 'ok'))) return { pass: null, result: 'the run has not been made' };
      return { pass: c.every(([, x]) => x.steps <= BARS.controlSteps), result: `verified steps: ${c.map(([, x]) => x.steps).join(', ')} (of ${c.map(([, x]) => x.chain).join(', ')} commits)` };
    },
  },
  {
    id: 'A4', name: 'Copy number: the parts this build reuses are reused elsewhere too',
    bar: `of the six parts this repository copies in (the four house-kit files, the genesis gate, the SHA-256 kernel), at least ${BARS.partsShare * 100}% appear byte for byte in ${BARS.copies} or more other public estate repositories, by GitHub code search`,
    test(run) {
      const p = vals(get(run, 'copies'));
      if (p.length !== 6 || p.some(([, x]) => typeof get(x, 'sha') !== 'string')) return { pass: null, result: 'the run has not been made' };
      const reused = p.filter(([, x]) => x.count >= BARS.copies).length;
      return { pass: reused >= BARS.partsShare * p.length, result: p.map(([f, x]) => `${f.split('/').pop()} ×${x.count}`).join(' · ') };
    },
  },
  {
    id: 'M1', name: 'A reliable constructor: the loop at 800 marked sums holds on every run that tried it',
    bar: 'the cell "five minds after the loop, voting" at 800 marked sums reads reliable: two or more different dots, every run at least 95% of the 1,000 held-out sums',
    test(run) {
      const r = row(run, 'five minds after the loop, voting', 800);
      if (!r) return { pass: null, result: 'the run has not been made' };
      return { pass: r.status === 'reliable', result: `${r.status}: ${r.runs} runs on ${r.dots} dots, ${r.low} to ${r.high} of 1,000` };
    },
  },
  {
    id: 'M2', name: 'One lucky run marks nothing possible',
    bar: 'the cells "one grown mind" at 1,000 and at 2,000 marked sums, each tried on one dot only, read unsettled, however high',
    test(run) {
      const a = row(run, 'one grown mind', 1000), b = row(run, 'one grown mind', 2000);
      if (!a || !b) return { pass: null, result: 'the run has not been made' };
      return { pass: a.status === 'unsettled' && b.status === 'unsettled' && a.dots === 1 && b.dots === 1, result: `1,000: ${a.status} (${a.low} to ${a.high}, ${a.dots} dot) · 2,000: ${b.status} (${b.low} to ${b.high}, ${b.dots} dot)` };
    },
  },
  {
    id: 'M3', name: 'The impossible side of the frontier: one grown mind cannot learn to add from 500 sums or fewer',
    bar: 'every "one grown mind" cell at 500 marked sums or fewer reads impossible: every mind in every run under 50% of the held-out sums',
    test(run) {
      const rs = list(get(run, 'capability', 'rows')).filter((r) => r && r.maker === 'one grown mind' && r.setting <= 500);
      if (!rs.length) return { pass: null, result: 'the run has not been made' };
      return { pass: rs.every((r) => r.status === 'impossible'), result: rs.map((r) => `${r.setting}: ${r.status} (best ${r.high})`).join(' · ') };
    },
  },
  {
    id: 'Z1', name: 'What the estate says it makes, it makes again',
    bar: 'every file the closure rules call made is made again in the run, byte for byte: the page, stage 1\'s run, stage 2\'s run and the mutation record',
    test(run) {
      const c = get(run, 'closure');
      if (!get(c, 'ok')) return { pass: null, result: 'the run has not been made' };
      return { pass: c.unmade === 0 && c.made > 0, result: `${c.made} made again, ${c.unmade} not` };
    },
  },
  {
    id: 'Z2', name: 'Self-producing: the estate makes most of this repository itself',
    bar: `the closure ratio (files made again by the estate's own scripts, over every file that is not someone else's) is at least ${BARS.closure}`,
    test(run) {
      const c = get(run, 'closure');
      if (!get(c, 'ok')) return { pass: null, result: 'the run has not been made' };
      return { pass: c.ratio >= BARS.closure, result: `${(100 * c.ratio).toFixed(1)}%: ${c.made} made, ${c.copied} copied, ${c.written} written by a hand, ${c.external} not counted` };
    },
  },
];

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = run && run.stage === 3 ? c.test(run) : { pass: null, result: 'the run has not been made' }; } catch { r = { pass: null, result: 'the run does not read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export default { BARS, CLAIMS, verdicts };
