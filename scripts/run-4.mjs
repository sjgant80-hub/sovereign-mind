// run-4.mjs — make stage 4's run: stages 1 to 3 made again by their own sealed code, each record read on the dot it ran
// on, and written to data/run-4.json with what that changed and the verdicts as first sealed.
//   node scripts/run-4.mjs           only when stage 4's seal holds and its commit is on GitHub
//   node scripts/run-4.mjs --check   CI: make it again and compare with data/run-4.json byte for byte
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { sha256 } from '../vendor/sha256/sha256.mjs';
import { corrected, untouched } from '../src/run4.mjs';
import { verdicts as one } from '../src/claims-1.mjs';
import { verdicts as two } from '../src/claims-2.mjs';
import { verdicts as three } from '../src/claims-3.mjs';
import { holds } from './seal.mjs';

const SEAL = 'seals/stage-4.json', OUT = 'data/run-4.json';
const stop = (why) => { console.error(`not run: ${why}`); process.exit(1); };
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
if (!existsSync(SEAL)) stop('stage 4 has no seal yet');
const broken = holds(SEAL);
if (broken.length) stop(`changed after the seal: ${broken.join(', ')}`);
const check = process.argv.includes('--check');
if (!check) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
  const sealCommit = git('log', '--diff-filter=A', '--format=%H', '--', SEAL).split('\n').pop();
  if (!sealCommit) stop('the seal is not committed');
  git('fetch', '--quiet', 'origin');
  try { git('merge-base', '--is-ancestor', sealCommit, 'origin/main'); } catch { stop(`the seal commit ${sealCommit.slice(0, 7)} is not on GitHub yet: push it first`); }
}
const records = Object.fromEntries(['r1', 'r2', 'p104', 'p105', 'p106'].map((n) => [n, read(`data/genesis/${n}/record.json`)]));
const sizing = [];
for (const run of readdirSync('data/sizing').sort()) for (const n of readdirSync(`data/sizing/${run}`).sort((a, b) => a - b)) sizing.push({ name: `sizing ${run}/${n}`, record: read(`data/sizing/${run}/${n}/sizing.json`) });
// stages 1 and 2 read only r1, r2 and p104, as they did when sealed; stage 3 reads all five
const fixed = corrected({ records, sizing, inputs: read('data/run-3-inputs.json'), genesis, hash: sha256 });
const sealed = { 1: read('data/run-1.json'), 2: read('data/run-2.json'), 3: read('data/run-3.json') };
const run = {
  v: 'sovereign-mind/run/4', stage: 4, corrected: fixed, untouched: untouched(sealed, fixed),
  sealedVerdicts: [...one(sealed[1]), ...two(sealed[2]), ...three(sealed[3])].map(({ id, pass, result }) => ({ id, pass, result })),
  seal: createHash('sha256').update(readFileSync(SEAL)).digest('hex'),
};
const text = JSON.stringify(run, null, 1) + '\n';
if (check) {
  const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === text;
  console.log(same ? 'stage 4\'s run made again: byte for byte the committed data/run-4.json' : 'stage 4\'s run made again DIFFERS from data/run-4.json');
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, text);
console.log(`${OUT} written · seal ${run.seal.slice(0, 12)}`);
