// claims-4.mjs — stage 4, the correction. No new bar is set for any instrument: stages 1 to 3 are judged again, by their
// own sealed claims, on their runs made again with each record read on the dot it ran on. Stage 4's own two claims say
// the correction changed nothing it should not. Written and sealed before the corrected run was made. Pure and total.
//   rejudge(run)    → every stage 1 to 3 verdict on the corrected runs (the sealed bars, word for word)
//   CLAIMS, verdicts(run)
import { verdicts as one } from './claims-1.mjs';
import { verdicts as two } from './claims-2.mjs';
import { verdicts as three } from './claims-3.mjs';

const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
// the claims that read only the two sealed runs, or nothing a record's dot could change
export const SEALED_ONLY = ['L2', 'L4', 'F1', 'F2', 'P1', 'U1', 'U2', 'A1', 'A2', 'A3', 'A4', 'Z1', 'Z2'];

export function rejudge(run) {
  return [...one(get(run, 'corrected', 1)), ...two(get(run, 'corrected', 2)), ...three(get(run, 'corrected', 3))];
}

export const CLAIMS = [
  {
    id: 'K1', name: 'The correction touches only the practice records',
    bar: 'made again with each record read on the dot it ran on, every r1 and r2 reading of stages 1 and 2 is the same as in the sealed runs, and stage 3\'s assembly, copy and closure readings are the same',
    test(run) {
      const u = get(run, 'untouched');
      if (!u || !['stage1', 'stage2', 'stage3'].every((k) => typeof u[k] === 'boolean')) return { pass: null, result: 'the run has not been made' };
      return { pass: u.stage1 && u.stage2 && u.stage3, result: `stage 1 ${u.stage1 ? 'same' : 'CHANGED'} · stage 2 ${u.stage2 ? 'same' : 'CHANGED'} · stage 3 ${u.stage3 ? 'same' : 'CHANGED'}` };
    },
  },
  {
    id: 'K2', name: 'No verdict that reads only the sealed runs changes',
    bar: `judged again on the corrected runs, each of ${SEALED_ONLY.join(', ')} keeps the verdict it had`,
    test(run) {
      const was = get(run, 'sealedVerdicts');
      if (!Array.isArray(was) || !get(run, 'corrected', 3)) return { pass: null, result: 'the run has not been made' };
      const now = rejudge(run), changed = SEALED_ONLY.filter((id) => { const a = was.find((v) => v && v.id === id), b = now.find((v) => v.id === id); return !a || a.pass !== b.pass; });
      return { pass: changed.length === 0, result: changed.length ? `changed: ${changed.join(', ')}` : `all ${SEALED_ONLY.length} keep their verdict` };
    },
  },
];

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = run && run.stage === 4 ? c.test(run) : { pass: null, result: 'the run has not been made' }; } catch { r = { pass: null, result: 'the run does not read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export default { SEALED_ONLY, rejudge, CLAIMS, verdicts };
