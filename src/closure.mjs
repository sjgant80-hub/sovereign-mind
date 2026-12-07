// closure.mjs — the autopoietic closure check (Maturana and Varela, as a frame): how much of this repository does the
// estate's own machinery make, and how much needed a hand? A file counts as made only when a script here makes it
// again, byte for byte, in the run. Kar is a rented frontier model: what Kar wrote is a hand, not the estate's
// machinery, exactly as Simon's spec is.
//
//   kind(path, rules)        the first rule whose pattern matches the path: 'made', 'copied', 'external' or 'written'
//   closure(files, remade)   files: [{ path, kind }]; remade: { path: true when made again byte for byte }
//        → { ok, made (made AND remade), unmade (said made, NOT remade), copied, written, external, ratio, gaps }
//        ratio = made / (every file that is not external); gaps = every written or unmade file
// Pure and total: nothing here throws.

const isList = Array.isArray;
export const KINDS = ['made', 'copied', 'external', 'written'];

// a pattern: an exact path, or a folder ending in '/' (everything under it), or '*.ext' at any depth
export function matches(path, pattern) {
  if (typeof path !== 'string' || typeof pattern !== 'string' || !pattern) return false;
  if (pattern.endsWith('/')) return path.startsWith(pattern);
  if (pattern.startsWith('*.')) return path.endsWith(pattern.slice(1));
  return path === pattern;
}

export function kind(path, rules) {
  for (const [pattern, k] of isList(rules) ? rules : []) if (KINDS.includes(k) && matches(path, pattern)) return k;
  return 'written';
}

export function closure(files, remade) {
  const fs = isList(files) ? files.filter((f) => f && typeof f.path === 'string' && KINDS.includes(f.kind)) : [];
  if (!fs.length) return { ok: false, why: 'no files to count' };
  const r = remade && typeof remade === 'object' ? remade : {};
  const made = fs.filter((f) => f.kind === 'made' && r[f.path] === true), unmade = fs.filter((f) => f.kind === 'made' && r[f.path] !== true);
  const copied = fs.filter((f) => f.kind === 'copied'), written = fs.filter((f) => f.kind === 'written'), external = fs.filter((f) => f.kind === 'external');
  const counted = fs.length - external.length;
  return {
    ok: true, made: made.length, unmade: unmade.length, copied: copied.length, written: written.length, external: external.length,
    ratio: counted ? made.length / counted : 0, gaps: [...unmade, ...written].map((f) => f.path).sort(),
  };
}

export default { KINDS, matches, kind, closure };
