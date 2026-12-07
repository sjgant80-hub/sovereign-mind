// run-1.mjs — make stage 1's run from the sealed genesis-seed records and write data/run-1.json.
//   node scripts/run-1.mjs           make it: only when stage 1's seal holds AND the commit that added it is on GitHub,
//                                    so the claims are public before any instrument reads a record
//   node scripts/run-1.mjs --check   CI: make it again and compare with data/run-1.json byte for byte
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { sha256 } from '../vendor/sha256/sha256.mjs';
import { stageOne, RUNS } from '../src/run.mjs';
import { holds } from './seal.mjs';

const SEAL = 'seals/stage-1.json';
const stop = (why) => { console.error(`not run: ${why}`); process.exit(1); };
if (!existsSync(SEAL)) stop('stage 1 has no seal yet');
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
const records = Object.fromEntries(RUNS.map((n) => [n, JSON.parse(readFileSync(`data/genesis/${n}/record.json`, 'utf8'))]));
const run = { ...stageOne(records, genesis, sha256), seal: createHash('sha256').update(readFileSync(SEAL)).digest('hex') };
const text = JSON.stringify(run, null, 1) + '\n';
if (check) {
  const same = existsSync('data/run-1.json') && readFileSync('data/run-1.json', 'utf8') === text;
  console.log(same ? 'stage 1\'s run made again: byte for byte the committed data/run-1.json' : 'stage 1\'s run made again DIFFERS from data/run-1.json');
  process.exit(same ? 0 : 1);
}
writeFileSync('data/run-1.json', text);
console.log(`data/run-1.json written · seal ${run.seal.slice(0, 12)}`);
