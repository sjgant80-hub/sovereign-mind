// capability.mjs — the possibility map (Constructor Theory, Deutsch and Marletto, as a frame): for each way of making
// a skill, does it work reliably and repeatably on work it never saw? One lucky run never makes a cell reliable.
//
//   status(results, of)   results: [{ run, dot, values: [right counts] }] for one cell (one constructor, one setting);
//                         of: how many held-out problems each value is out of.
//        reliable   two or more different dots, and every value at least 95% of `of`
//        impossible every value under 50% of `of`, in every run
//        unsettled  anything else, a single dot however high among it
//   map(cells, of)        cells: [{ maker, setting, results }] → each with its status, runs, dots, lowest and highest
//   frontier(rows, maker) for one maker: the largest setting read impossible and the smallest read reliable
// Pure and total: nothing here throws.

const isList = Array.isArray;
export const RELIABLE = 0.95, IMPOSSIBLE = 0.5;

export function status(results, of) {
  const rs = isList(results) ? results.filter((r) => r && isList(r.values) && r.values.length) : [];
  if (!rs.length || !(of > 0)) return { status: 'unsettled', runs: 0, dots: 0, low: null, high: null };
  const all = rs.flatMap((r) => r.values), low = Math.min(...all), high = Math.max(...all), dots = new Set(rs.map((r) => r.dot)).size;
  const s = dots >= 2 && low >= RELIABLE * of ? 'reliable' : high < IMPOSSIBLE * of ? 'impossible' : 'unsettled';
  return { status: s, runs: rs.length, dots, low, high };
}

export function map(cells, of) {
  return (isList(cells) ? cells : []).filter((c) => c && typeof c.maker === 'string').map((c) => ({ maker: c.maker, setting: c.setting, ...status(c.results, of) }));
}

export function frontier(rows, maker) {
  const mine = (isList(rows) ? rows : []).filter((r) => r && r.maker === maker && typeof r.setting === 'number');
  const imp = mine.filter((r) => r.status === 'impossible').map((r) => r.setting), rel = mine.filter((r) => r.status === 'reliable').map((r) => r.setting);
  return { maker, impossibleUpTo: imp.length ? Math.max(...imp) : null, reliableFrom: rel.length ? Math.min(...rel) : null };
}

export default { RELIABLE, IMPOSSIBLE, status, map, frontier };
