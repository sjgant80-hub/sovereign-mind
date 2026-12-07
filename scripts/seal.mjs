// seal.mjs — freeze, stage by stage, every file that can change a result, before that stage's run is made. A seal is
// written once and never remade: seals/stage-N.json holds the SHA-256 of each file's bytes.
//   node scripts/seal.mjs --stage N   seal stage N (refused if its seal exists, or a file has a carriage return)
//   node scripts/seal.mjs --check     CI: every file every seal froze still has the bytes it froze
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const sha = (b) => createHash('sha256').update(b).digest('hex');
export const STAGES = {
  1: [
    'claims/stage-1.md', 'src/field.mjs', 'src/collapse.mjs', 'src/run.mjs', 'src/claims-1.mjs', 'scripts/run-1.mjs',
    'vendor/genesis/genesis.mjs', 'vendor/sha256/sha256.mjs', 'data/genesis/PROVENANCE.json',
    'data/genesis/r1/record.json', 'data/genesis/r2/record.json', 'data/genesis/p104/record.json',
  ],
  2: [
    'claims/stage-2.md', 'src/phi.mjs', 'src/lockin.mjs', 'src/run2.mjs', 'src/claims-2.mjs', 'scripts/run-2.mjs',
    'src/run.mjs', 'src/field.mjs', 'vendor/genesis/genesis.mjs',
    'data/genesis/r1/record.json', 'data/genesis/r2/record.json', 'data/genesis/p104/record.json',
  ],
  3: [
    'claims/stage-3.md', 'src/assembly.mjs', 'src/capability.mjs', 'src/closure.mjs', 'src/run3.mjs', 'src/claims-3.mjs', 'scripts/run-3.mjs',
    'src/run.mjs', 'src/run2.mjs', 'src/field.mjs', 'src/phi.mjs', 'src/lockin.mjs', 'vendor/genesis/genesis.mjs', 'data/genesis/PROVENANCE-3.json',
    'data/genesis/p104/record.json', 'data/genesis/p105/record.json', 'data/genesis/p106/record.json', 'data/genesis/r1/record.json', 'data/genesis/r2/record.json',
    'data/sizing/202/1000/sizing.json',
    'data/sizing/202/2000/sizing.json',
    'data/sizing/203/50/sizing.json',
    'data/sizing/203/100/sizing.json',
    'data/sizing/203/200/sizing.json',
    'data/sizing/204/300/sizing.json',
    'data/sizing/204/500/sizing.json',
    'data/sizing/204/700/sizing.json',
  ],
  4: [
    'claims/stage-4.md', 'src/records.mjs', 'src/run4.mjs', 'src/claims-4.mjs', 'scripts/run-4.mjs',
    'src/run.mjs', 'src/run2.mjs', 'src/run3.mjs', 'src/claims-1.mjs', 'src/claims-2.mjs', 'src/claims-3.mjs', 'data/run-3-inputs.json',
    'data/run-1.json', 'data/run-2.json', 'data/run-3.json',
  ],
  5: [
    'claims/stage-5.md', 'src/immune.mjs', 'src/escrow.mjs', 'src/drift-monitor.mjs', 'src/run5.mjs', 'src/claims-5.mjs', 'scripts/run-5.mjs',
    'src/field.mjs', 'src/lockin.mjs', 'src/run.mjs', 'src/records.mjs', 'vendor/genesis/genesis.mjs',
    'data/genesis/r1/record.json', 'data/genesis/r2/record.json', 'data/genesis/p104/record.json',
  ],
};
// holds(sealFile) → the files that no longer have the bytes the seal froze (an empty list when it holds)
export function holds(file) {
  const seal = JSON.parse(readFileSync(file, 'utf8'));
  return Object.entries(seal.files).filter(([f, h]) => !existsSync(f) || sha(readFileSync(f)) !== h).map(([f]) => f);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === '--check') {
    const seals = existsSync('seals') ? readdirSync('seals').filter((f) => /^stage-\d+\.json$/.test(f)).sort() : [];
    if (!seals.length) { console.log('no seal yet: nothing sealed can have changed'); process.exit(0); }
    let bad = 0;
    for (const s of seals) { const changed = holds(`seals/${s}`); bad += changed.length; console.log(changed.length ? `${s}: changed after the seal: ${changed.join(', ')}` : `${s}: every sealed file has the bytes it froze`); }
    process.exit(bad ? 1 : 0);
  }
  const n = args[0] === '--stage' ? Number(args[1]) : NaN;
  if (!STAGES[n]) { console.error('usage: node scripts/seal.mjs --stage N | --check'); process.exit(2); }
  const out = `seals/stage-${n}.json`;
  if (existsSync(out)) { console.error(`${out} exists: a seal is never remade`); process.exit(1); }
  const files = Object.fromEntries(STAGES[n].map((f) => { const b = readFileSync(f); if (b.includes(13)) throw new Error(`${f} has a carriage return: the seal hashes LF bytes only`); return [f, sha(b)]; }));
  writeFileSync(out, JSON.stringify({ v: 'sovereign-mind-seal/1', stage: n, note: 'every file that can change this stage\'s result, frozen before its run', files }, null, 1) + '\n');
  console.log(`${out}: ${Object.keys(files).length} files · sha256 ${sha(readFileSync(out)).slice(0, 12)}`);
}
