// run-3.mjs — make stage 3's run and write data/run-3-inputs.json (what was gathered) and data/run-3.json (the run).
//   node scripts/run-3.mjs --witness <witness.mjs>   gather and make it: only when stage 3's seal holds, the commit that
//        added it is on GitHub, and no gate is still running on any subject's head. Gathers: the commit graph and gate
//        runs of every subject and control (GitHub's API), code-search hits for every part this repository copies in
//        (public repositories only: a private name is never written here), this repository's file list, and which of
//        its made files are made again byte for byte (the page, stage 1's and stage 2's runs, the mutation record).
//   node scripts/run-3.mjs --check                   CI: make the run again from data/run-3-inputs.json, byte for byte
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { stageThree, SUBJECTS, PARTS } from '../src/run3.mjs';
import { holds } from './seal.mjs';

const SEAL = 'seals/stage-3.json', INPUTS = 'data/run-3-inputs.json', OUT = 'data/run-3.json', ORG = 'sjgant80-hub';
const CONTROLS = 8, INDEX = 'C:/Users/sjgan/.claude/projects/C--Users-sjgan--claude/memory/estate-index.json';
const LOOPS = ['p104', 'p105', 'p106', 'r1', 'r2'];
const stop = (why) => { console.error(`not run: ${why}`); process.exit(1); };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const args = process.argv.slice(2), check = args.includes('--check');
if (!existsSync(SEAL)) stop('stage 3 has no seal yet');
const broken = holds(SEAL);
if (broken.length) stop(`changed after the seal: ${broken.join(', ')}`);

const records = Object.fromEntries(LOOPS.map((n) => [n, JSON.parse(readFileSync(`data/genesis/${n}/record.json`, 'utf8'))]));
const sizing = [];
for (const run of readdirSync('data/sizing').sort()) for (const n of readdirSync(`data/sizing/${run}`).sort((a, b) => a - b)) sizing.push({ name: `sizing ${run}/${n}`, record: JSON.parse(readFileSync(`data/sizing/${run}/${n}/sizing.json`, 'utf8')) });

let inputs;
if (check) {
  if (!existsSync(INPUTS)) stop(`${INPUTS} is missing`);
  inputs = JSON.parse(readFileSync(INPUTS, 'utf8'));
} else {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
  const gh = (path) => JSON.parse(execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github+json', path], { encoding: 'utf8', maxBuffer: 256 << 20 }));
  const sealCommit = git('log', '--diff-filter=A', '--format=%H', '--', SEAL).split('\n').pop();
  if (!sealCommit) stop('the seal is not committed');
  git('fetch', '--quiet', 'origin');
  try { git('merge-base', '--is-ancestor', sealCommit, 'origin/main'); } catch { stop(`the seal commit ${sealCommit.slice(0, 7)} is not on GitHub yet: push it first`); }
  const witness = args[args.indexOf('--witness') + 1];
  if (!args.includes('--witness') || !existsSync(witness)) stop('give --witness <path to witness.mjs (v0.6)>: the mutation record is made again in the run');
  // the controls, chosen by rule from the estate index: public, "minted by mint-all", the smallest SHA-256 of the name
  const idx = JSON.parse(readFileSync(INDEX, 'utf8'));
  const controls = idx.nodes.filter((r) => r && r.private === false && /minted by mint-all/i.test(r.desc || '')).map((r) => r.name).sort((a, b) => (sha(a) < sha(b) ? -1 : 1)).slice(0, CONTROLS);
  const pages = (path, key) => { const out = []; for (let p = 1; p <= 20; p++) { const j = gh(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${p}`); const xs = key ? j[key] : j; out.push(...xs); if (xs.length < 100) break; } return out; };
  const dags = {};
  for (const repo of [...SUBJECTS, ...controls]) {
    const meta = gh(`repos/${ORG}/${repo}`);
    if (meta.private !== false) stop(`${repo} is not public`);
    const head = gh(`repos/${ORG}/${repo}/commits/${meta.default_branch}`).sha;
    const live = gh(`repos/${ORG}/${repo}/actions/runs?head_sha=${head}&per_page=100`).workflow_runs.filter((r) => r.status !== 'completed');
    if (live.length) stop(`${repo}: a gate is still running on its head ${head.slice(0, 7)} (${live.map((r) => r.name).join(', ')}): wait for it`);
    const commits = pages(`repos/${ORG}/${repo}/commits?sha=${meta.default_branch}`).map((c) => ({ sha: c.sha, parents: c.parents.map((p) => p.sha) }));
    const runs = pages(`repos/${ORG}/${repo}/actions/runs`, 'workflow_runs').filter((r) => r.status === 'completed').map((r) => ({ head_sha: r.head_sha, name: r.name, conclusion: r.conclusion }));
    dags[repo] = { head, commits, runs };
    console.error(`${repo}: ${commits.length} commits, ${runs.length} finished runs`);
  }
  // code search: every public file in the org with the part's name, and its blob hash; this repository's own blob hash
  const hits = {};
  for (const part of PARTS) {
    const name = part.split('/').pop();
    const j = gh(`search/code?q=${encodeURIComponent(`filename:${name} org:${ORG}`)}&per_page=100`);
    hits[part] = { sha: git('hash-object', part), hits: j.items.filter((i) => i.repository && i.repository.private === false && i.path.split('/').pop() === name).map((i) => ({ repo: i.repository.name, sha: i.sha })), total: j.total_count, incomplete: j.incomplete_results === true };
  }
  // this repository's files, and which made files are made again byte for byte
  const paths = [...new Set([...git('ls-files').split('\n').filter(Boolean), INPUTS, OUT])].sort();
  const ok = (cmd) => spawnSync(process.execPath, cmd, { encoding: 'utf8', maxBuffer: 64 << 20 }).status === 0;
  const { page } = await import('./make-page.mjs');
  const remade = {
    'index.html': (await page('.')) === readFileSync('index.html', 'utf8'),
    'data/run-1.json': ok(['scripts/run-1.mjs', '--check']),
    'data/run-2.json': ok(['scripts/run-2.mjs', '--check']),
    'data/gates.json': ok(['scripts/gates.mjs', '--witness', witness, '--check']),
  };
  inputs = { v: 'sovereign-mind/run-3-inputs/1', fetchedAt: new Date().toISOString(), controls, dags, hits, paths, remade };
  writeFileSync(INPUTS, JSON.stringify(inputs, null, 1) + '\n');
}
const run = { ...stageThree({ dags: inputs.dags, controls: inputs.controls, hits: inputs.hits, records, sizing, paths: inputs.paths, remade: inputs.remade, genesis }), seal: sha(readFileSync(SEAL)) };
const text = JSON.stringify(run, null, 1) + '\n';
if (check) {
  const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === text;
  console.log(same ? 'stage 3\'s run made again from its gathered inputs: byte for byte the committed data/run-3.json' : 'stage 3\'s run made again DIFFERS from data/run-3.json');
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, text);
console.log(`${OUT} written · seal ${run.seal.slice(0, 12)}`);
