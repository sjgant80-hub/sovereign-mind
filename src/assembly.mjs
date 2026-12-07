// assembly.mjs — a proxy for Assembly Theory's index, named as a proxy: how many VERIFIED build steps stand between a
// repository's first commit and its head. A step counts only when the repository's own gate ran on that commit and
// passed: an ungated or failed commit adds nothing. Copy number: how many other repositories carry a part byte for
// byte. Assembly Theory's index is the fewest joining steps with reuse; this counts steps along the history that was
// actually taken (first parents), so it can only be an upper bound on that, never the index itself.
//
//   verified(runs)                   the commits on which at least one gate workflow passed and none failed. A run of
//                                    GitHub's own Pages deployment is not a gate and is never counted.
//   chain(commits, head)             the first-parent chain from head back to its first commit: [head, ..., root]
//   index(commits, runs, head)       → { ok, steps, chain, verifiedHead }
//   copies(hits, own)                hits: [{ repo, sha }] from a search; own: this repository's name
//                                    → { repos: other repositories whose copy has the same blob sha, count }
// Pure and total: nothing here throws.

const isList = Array.isArray;
export const NOT_A_GATE = 'pages build and deployment';

export function verified(runs) {
  const pass = new Set(), fail = new Set();
  for (const r of isList(runs) ? runs : []) {
    if (!r || typeof r.head_sha !== 'string' || r.name === NOT_A_GATE) continue;
    if (r.conclusion === 'success') pass.add(r.head_sha);
    if (r.conclusion === 'failure') fail.add(r.head_sha);
  }
  return new Set([...pass].filter((s) => !fail.has(s)));
}

export function chain(commits, head) {
  const by = new Map();
  for (const c of isList(commits) ? commits : []) if (c && typeof c.sha === 'string') by.set(c.sha, c);
  const out = [], seen = new Set();
  let at = by.get(head);
  while (at && !seen.has(at.sha)) {
    seen.add(at.sha); out.push(at.sha);
    at = isList(at.parents) && at.parents.length ? by.get(at.parents[0]) : undefined;
  }
  return out;
}

export function index(commits, runs, head) {
  const c = chain(commits, head);
  if (!c.length) return { ok: false, why: 'the head is not among the commits' };
  const v = verified(runs);
  return { ok: true, steps: c.filter((s) => v.has(s)).length, chain: c.length, verifiedHead: v.has(head) };
}

export function copies(hits, own, sha) {
  const repos = new Set();
  for (const h of isList(hits) ? hits : []) if (h && h.repo !== own && h.sha === sha) repos.add(h.repo);
  return { repos: [...repos].sort(), count: repos.size };
}

export default { NOT_A_GATE, verified, chain, index, copies };
