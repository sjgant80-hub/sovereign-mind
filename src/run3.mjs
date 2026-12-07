// run3.mjs — stage 3: the assembly proxy, the capability map and the closure check. Pure: what the run gathered (the
// commit graphs and gate runs fetched from GitHub, the code-search hits, the genesis records and sizing runs, this
// repository's file list and which files were made again) comes in; one run comes out.
//   assemblyPart(dags, subjects, controls)  every repository's verified steps, chain length and head
//   copyPart(hits, own, parts)              for each part this repository reuses: the other repositories with it, byte for byte
//   capabilityPart(records, sizing, genesis) the possibility map of "learn to add from N marked sums", four makers
//   closurePart(paths, remade)              every file sorted by the closure rules, and the ratio
//   stageThree(input)                       → the run the stage-3 claims are judged on
import { index, copies } from './assembly.mjs';
import { map, frontier } from './capability.mjs';
import { kind, closure } from './closure.mjs';
import { ARMS } from './run.mjs';
import { voted } from './run2.mjs';

export const SUBJECTS = ['genesis-seed', 'assertion-store', 'house-standard', 'one-way-seam', 'kar-cycleguard', 'sovereign-mind'];
export const PARTS = ['vendor/house/house.css', 'vendor/house/crystal.js', 'vendor/house/house.js', 'vendor/house/standard.mjs', 'vendor/genesis/genesis.mjs', 'vendor/sha256/sha256.mjs'];
export const MAKERS = ['one grown mind', 'five grown minds voting', 'five minds after the loop, voting', 'five minds with memory cut, voting'];
export const OF = 1000;
// the closure rules, first match wins; anything no rule names was written by a hand
export const RULES = [
  ['data/run-3.json', 'external'], ['vendor/fonts/', 'external'],
  ['index.html', 'made'], ['data/run-1.json', 'made'], ['data/run-2.json', 'made'], ['data/gates.json', 'made'],
  ['vendor/', 'copied'], ['data/genesis/', 'copied'], ['data/sizing/', 'copied'], ['data/run-3-inputs.json', 'copied'], ['costs/', 'copied'], ['icon.svg', 'copied'],
  ['genome/io.mjs', 'copied'], ['genome/judge.mjs', 'copied'], ['genome/lane.mjs', 'copied'], ['genome/health.mjs', 'copied'], ['genome/tombstone.mjs', 'copied'],
];

export function assemblyPart(dags, subjects, controls) {
  const one = (repo) => { const d = dags && dags[repo]; return d ? { head: d.head, ...index(d.commits, d.runs, d.head) } : { ok: false, why: 'not fetched' }; };
  return { subjects: Object.fromEntries(subjects.map((r) => [r, one(r)])), controls: Object.fromEntries(controls.map((r) => [r, one(r)])) };
}

export function copyPart(hits, own, parts) {
  return Object.fromEntries(parts.map((p) => { const h = hits && hits[p]; return [p, h ? { sha: h.sha, ...copies(h.hits, own, h.sha) } : { sha: null, repos: [], count: 0 }]; }));
}

const rightOf = (genesis, g, replies, set) => set.filter((p, k) => genesis.read(replies[k]) === genesis.want(g, p)).length;
const voteRight = (genesis, g, lists, set) => { const v = voted(genesis, lists); return set.filter((p, k) => v[k] !== null && v[k] === genesis.want(g, p)).length; };

export function capabilityPart(records, sizing, genesis) {
  const cells = new Map();
  const add = (maker, setting, run, dot, values) => { const k = `${maker}|${setting}`; if (!cells.has(k)) cells.set(k, { maker, setting, results: [] }); cells.get(k).results.push({ run, dot, values }); };
  for (const s of sizing) {
    const g = s.record.genome, held = genesis.problems(g).heldOut;
    add(MAKERS[0], g.skill.labelled, s.name, g.dot, s.record.grown.map((c) => rightOf(genesis, g, c.heldOut, held)));
  }
  for (const [name, rec] of Object.entries(records)) {
    const g = rec.genome, held = genesis.problems(g).heldOut, n = g.skill.labelled, last = rec.arms[ARMS.C].length - 1;
    add(MAKERS[0], n, name, g.dot, rec.grown.map((c) => rightOf(genesis, g, c.heldOut, held)));
    add(MAKERS[1], n, name, g.dot, [voteRight(genesis, g, rec.grown.map((c) => c.heldOut), held)]);
    add(MAKERS[2], n, name, g.dot, [voteRight(genesis, g, rec.arms[ARMS.C][last].heldOut, held)]);
    add(MAKERS[3], n, name, g.dot, [voteRight(genesis, g, rec.arms[ARMS.M][last].heldOut, held)]);
  }
  const rows = map([...cells.values()].sort((a, b) => MAKERS.indexOf(a.maker) - MAKERS.indexOf(b.maker) || a.setting - b.setting), OF);
  return { of: OF, rows, frontiers: MAKERS.map((m) => frontier(rows, m)) };
}

export function closurePart(paths, remade) {
  const files = (Array.isArray(paths) ? paths : []).map((path) => ({ path, kind: kind(path, RULES) }));
  return { ...closure(files, remade), files };
}

export function stageThree(input) {
  const { dags, controls, hits, records, sizing, paths, remade, genesis } = input || {};
  return {
    v: 'sovereign-mind/run/3', stage: 3,
    assembly: assemblyPart(dags, SUBJECTS, controls || []), copies: copyPart(hits, 'sovereign-mind', PARTS),
    capability: capabilityPart(records || {}, sizing || [], genesis), closure: closurePart(paths, remade),
  };
}

export default { SUBJECTS, PARTS, MAKERS, OF, RULES, assemblyPart, copyPart, capabilityPart, closurePart, stageThree };
