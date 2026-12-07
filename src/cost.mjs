// cost.mjs — what the readings are worth to a buyer: worked from the sealed runs, one sourced wage and the visitor's
// own numbers. No price of ours appears anywhere.
//   wage(snapshot)                      the median hourly wage in the BLS OEWS snapshot (costs/), or null
//   keptWrong(run1, name)               of every 10,000 answers let into memory in round 1: wrong ones with the gate
//                                       off (quorum 1) and on (the estate's quorum), and how many the gate kept out
//   review({ avoided, minutes, wage })  the hours and dollars it would take a person to find those by hand later
//   others({ spend, minds })            what all but one mind of a mesh cost out of the visitor's spend
// Pure and total: what does not read gives null.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
const pos = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
export const PER = 10000;

export function wage(snapshot) {
  const rows = get(snapshot, 'Results', 'series', 0, 'data');
  const latest = Array.isArray(rows) ? rows.find((d) => d && d.latest === 'true') : undefined;
  const v = Number(get(latest, 'value'));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function keptWrong(run1, name) {
  const on = get(run1, 'runs', name, 'collapse', 'cousins', 'rounds', 0), off = get(run1, 'runs', name, 'collapse', 'gateOff', 'rounds', 0);
  if (!pos(get(on, 'precision')) || !pos(get(off, 'precision'))) return null;
  const wrongOn = Math.round(PER * (1 - on.precision)), wrongOff = Math.round(PER * (1 - off.precision));
  return { wrongOff, wrongOn, avoided: wrongOff - wrongOn };
}

export function review(input) {
  const { avoided, minutes, wage: w } = input || {};
  if (!pos(avoided) || !pos(minutes) || !pos(w)) return null;
  const hours = (avoided * minutes) / 60;
  return { hours, dollars: hours * w };
}

export function others(input) {
  const { spend, minds } = input || {};
  if (!pos(spend) || !Number.isInteger(minds) || minds < 2) return null;
  return { share: (minds - 1) / minds, amount: (spend * (minds - 1)) / minds };
}

export default { PER, wage, keptWrong, review, others };
