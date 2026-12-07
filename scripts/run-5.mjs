// run-5.mjs — make stage 5's run (organ 2, the immune kernel) and write data/run-5.json.
//   node scripts/run-5.mjs           only when stage 5's seal holds and its commit is on GitHub; reads r1, r2 and p104,
//                                    and round 3's record (data/genesis/r3/record.json) once it is on file
//   node scripts/run-5.mjs --check   CI: make it again and compare with data/run-5.json byte for byte
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as genesis from '../vendor/genesis/genesis.mjs';
import { stageFive } from '../src/run5.mjs';
import { holds } from './seal.mjs';

const SEAL = 'seals/stage-5.json', OUT = 'data/run-5.json';
const stop = (why) => { console.error(`not run: ${why}`); process.exit(1); };
if (!existsSync(SEAL)) stop('stage 5 has no seal yet');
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
const names = ['r1', 'r2', 'p104', ...(existsSync('data/genesis/r3/record.json') ? ['r3'] : [])];
const records = Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync(`data/genesis/${n}/record.json`, 'utf8'))]));
const run = { ...stageFive(records, genesis), seal: createHash('sha256').update(readFileSync(SEAL)).digest('hex') };
const text = JSON.stringify(run, null, 1) + '\n';
if (check) {
  const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === text;
  console.log(same ? 'stage 5\'s run made again: byte for byte the committed data/run-5.json' : 'stage 5\'s run made again DIFFERS from data/run-5.json');
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, text);
console.log(`${OUT} written (${names.join(', ')}) · seal ${run.seal.slice(0, 12)}`);
