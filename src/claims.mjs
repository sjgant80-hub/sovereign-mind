// claims.mjs — every stage's claims in one list for the page and the genome cell. Each stage's claims live in their
// own sealed file (claims-1.mjs, ...); this file only puts them side by side and picks the page's receipts.
//   verdicts(runs)   runs = { 1: stage 1's run, ... } → every stage's verdicts, in order; a stage with no run is PENDING
//   receipts(runs)   → the loudest true numbers, [{ was, now, label, src }] (was may be ''), or [] while nothing is
//                    measured; each names the run file it is read from
// Pure and total.
import { verdicts as one } from './claims-1.mjs';
import { verdicts as two } from './claims-2.mjs';
import { verdicts as three } from './claims-3.mjs';

const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
export const STAGES = [[1, one], [2, two], [3, three]];

export function verdicts(runs) {
  return STAGES.flatMap(([n, judge]) => judge(get(runs, n)));
}

export function receipts(runs) {
  const out = [];
  if (get(runs, 1, 'stage') === 1) {
    const on = get(runs, 1, 'runs', 'r2', 'collapse', 'cousins', 'rounds', 0), off = get(runs, 1, 'runs', 'r2', 'collapse', 'gateOff', 'rounds', 0);
    if (on && off) out.push({ was: `${(100 * (1 - off.precision)).toFixed(1)}%`, now: `${(100 * (1 - on.precision)).toFixed(1)}%`, label: "wrong answers let into shared memory: gate off, then the estate's gate on (run 2)", src: 'data/run-1.json' });
    const i = get(runs, 1, 'runs', 'p104', 'field', 'internalTrend', 'cousins'), w = get(runs, 1, 'runs', 'p104', 'field', 'worldTrend', 'cousins');
    if (get(i, 'ok') && get(w, 'ok')) out.push({ was: `${i.dropShare >= 0 ? '−' : '+'}${(100 * Math.abs(i.dropShare)).toFixed(0)}%`, now: `${w.dropShare > 0 ? '−' : '+'}${(100 * Math.abs(w.dropShare)).toFixed(1)}%`, label: "practice 104: surprise at itself, then at the right answers. Agreement grew; truth did not", src: 'data/run-1.json' });
  }
  if (get(runs, 2, 'stage') === 2) {
    const a1 = get(runs, 2, 'runs', 'r1', 'phi'), a2 = get(runs, 2, 'runs', 'r2', 'phi');
    if (get(a1, 'ok') && get(a2, 'ok')) out.push({ was: `${a1.phi > 0 ? '+' : ''}${a1.phi}`, now: `${a2.phi > 0 ? '+' : ''}${a2.phi}`, label: `the whole over its best part with memory cut, of 1,000: run 1, then run 2 (${a2.phi >= 10 && a2.p < 0.01 ? 'it clears the bar' : 'the keystone fails'})`, src: 'data/run-2.json' });
    const l1 = get(runs, 2, 'runs', 'r1', 'lock', 'cousins'), l2 = get(runs, 2, 'runs', 'r2', 'lock', 'cousins');
    if (get(l1, 'ok') && get(l2, 'ok')) out.push({ was: '', now: `${l1.dissolved + l2.dissolved} of ${l1.wrongFirst + l2.wrongFirst}`, label: 'wrong answers that entered memory, ever put right (both sealed runs)', src: 'data/run-2.json' });
  }
  return out;
}

export default { STAGES, verdicts, receipts };
