// stage-3.mjs — a hand-made stage-3 run that passes every bar, for the tests and the seed's judge cases. Not a real run.
const subj = (steps, chain = 40, verifiedHead = true) => ({ head: 'h', ok: true, steps, chain, verifiedHead });
const cell = (maker, setting, status, low, high, runs = 2, dots = 2) => ({ maker, setting, status, runs, dots, low, high });
export function good3() {
  const subjects = Object.fromEntries(['genesis-seed', 'assertion-store', 'house-standard', 'one-way-seam', 'kar-cycleguard', 'sovereign-mind'].map((r) => [r, subj(12)]));
  const controls = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`minted-${i}`, subj(0, 1, false)]));
  const copies = Object.fromEntries(['vendor/house/house.css', 'vendor/house/crystal.js', 'vendor/house/house.js', 'vendor/house/standard.mjs', 'vendor/genesis/genesis.mjs', 'vendor/sha256/sha256.mjs'].map((p, i) => [p, { sha: `s${i}`, repos: [], count: i < 3 ? 2 : 0 }]));
  const rows = [
    cell('one grown mind', 50, 'impossible', 4, 17, 1, 1), cell('one grown mind', 400, 'impossible', 6, 10, 1, 1), cell('one grown mind', 500, 'impossible', 100, 220, 1, 1),
    cell('one grown mind', 1000, 'unsettled', 982, 994, 1, 1), cell('one grown mind', 2000, 'unsettled', 1000, 1000, 1, 1),
    cell('five minds after the loop, voting', 800, 'reliable', 984, 999, 4, 4),
  ];
  return { stage: 3, assembly: { subjects, controls }, copies, capability: { of: 1000, rows, frontiers: [] }, closure: { ok: true, made: 30, unmade: 0, copied: 10, written: 20, external: 5, ratio: 0.5, gaps: [] } };
}
export const edit3 = (fn) => { const r = good3(); fn(r); return r; };
export { subj, cell };
