// claims.mjs — every stage's claims in one list for the page and the genome cell. Each stage's claims live in their
// own sealed file (claims-1.mjs, ...); this file only puts them side by side and picks the page's receipts.
//   verdicts(runs)   runs = { 1: stage 1's run, ... } → every stage's verdicts, in order; a stage with no run is PENDING
//   receipts(runs)   → the loudest true numbers, [{ was, now, label }], or [] while nothing is measured
// Pure and total.
import { verdicts as one } from './claims-1.mjs';
import { verdicts as two } from './claims-2.mjs';

const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
export const STAGES = [[1, one], [2, two]];

export function verdicts(runs) {
  return STAGES.flatMap(([n, judge]) => judge(get(runs, n)));
}

export function receipts(runs) {
  const r1 = get(runs, 1, 'runs', 'r2');
  if (get(runs, 1, 'stage') !== 1) return [];
  const on = get(r1, 'collapse', 'cousins', 'rounds', 0), off = get(r1, 'collapse', 'gateOff', 'rounds', 0), w = get(r1, 'field', 'worldTrend', 'cousins');
  const out = [];
  if (on && off) out.push({ was: `${(100 * (1 - off.precision)).toFixed(1)}%`, now: `${(100 * (1 - on.precision)).toFixed(1)}%`, label: 'wrong answers in global memory: gate off, then the estate\'s gate on (round 2 run, first round)' });
  if (get(w, 'ok')) out.push({ was: w.first.toFixed(2), now: w.last.toFixed(2), label: 'bits of surprise against the checked answers: grown minds, then after the loop (round 2 run)' });
  return out;
}

export default { STAGES, verdicts, receipts };
