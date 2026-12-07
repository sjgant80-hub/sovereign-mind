// run4.mjs — the correction: stages 1, 2 and 3 run again by their own sealed code, unchanged, on the same records read
// with the dot each ran on (records.mjs). Stage 3 reuses everything stage 3 gathered (the commit graphs, the search
// hits, the file list and what was made again): only the reading of the records changes.
//   corrected({ records, sizing, inputs, genesis, hash }) → { 1, 2, 3 }: each stage's run, made again
//   same(a, b)        the two values written the same way (key order and all)
//   untouched(sealed, fixed)  → { stage1, stage2, stage3 }: for stages 1 and 2, whether every r1 and r2 reading is the
//                    same; for stage 3, whether the assembly, copy and closure readings are the same
import { asRun } from './records.mjs';
import { stageOne } from './run.mjs';
import { stageTwo } from './run2.mjs';
import { stageThree } from './run3.mjs';

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function corrected(input) {
  const { records, sizing, inputs, genesis, hash } = input || {};
  const fix = Object.fromEntries(Object.entries(records || {}).map(([n, r]) => [n, asRun(r)]));
  const loops = Object.fromEntries(['p104', 'p105', 'p106', 'r1', 'r2'].filter((n) => fix[n]).map((n) => [n, fix[n]]));
  return {
    1: stageOne(fix, genesis, hash),
    2: stageTwo(fix, genesis),
    3: stageThree({ dags: inputs.dags, controls: inputs.controls, hits: inputs.hits, records: loops, sizing: (sizing || []).map((s) => ({ ...s, record: asRun(s.record) })), paths: inputs.paths, remade: inputs.remade, genesis }),
  };
}

export function untouched(sealed, fixed) {
  const at = (x, ...ks) => ks.reduce((o, k) => (o == null ? undefined : o[k]), x);
  const both = (n) => ['r1', 'r2'].every((r) => at(sealed, n, 'runs', r) !== undefined && same(at(sealed, n, 'runs', r), at(fixed, n, 'runs', r)));
  const s3 = ['assembly', 'copies', 'closure'].every((k) => at(sealed, 3, k) !== undefined && same(at(sealed, 3, k), at(fixed, 3, k)));
  return { stage1: both(1), stage2: both(2), stage3: s3 };
}

export default { same, corrected, untouched };
