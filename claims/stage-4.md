# Stage 4 — the correction: claims, registered before the corrected run

## What went wrong

Stages 1 to 3 checked every **practice** record (p104, and in stage 3 p105 and p106) against the wrong sums. A
practice run's record carries the genome as it was sealed, so the genome's dot is the sealed run's (20261202), while
the record's own dot (104, 105, 106) is the dot it actually ran on. genesis-seed's own judge reads such a record as
`{ ...genome, dot: record.dot }` (kernel/judge.mjs, line 43). This repository's runners read the genome's dot. The
sealed runs r1 and r2 are not affected: their genome's dot is their own.

It was caught in stage 3, where the loop at 800 marked sums read as two dots with a run scoring 3 of 1,000. It should
have been caught in stage 1: genesis publishes about 11% of practice 104's kept answers as right, and stage 1 read
0.6%. That check (compare with the source's own published number) was not made. It is now a standing step.

## What the correction is, and is not

- **One new kernel**, `src/records.mjs`: `asRun(record)` gives the record with its genome's dot set to the dot it ran
  on (when that dot is the genome's own or one of its practice dots), and refuses any other dot.
- **Nothing sealed is changed.** `src/run4.mjs` runs stages 1, 2 and 3 again with their own sealed code
  (`stageOne`, `stageTwo`, `stageThree`) on the records read through `asRun`. Stage 3 reuses everything stage 3
  gathered: the commit graphs, the search hits, the file list and what was made again.
- **No bar is set or moved.** Every stage 1 to 3 claim is judged again by its own sealed claims file, word for word,
  on the corrected runs. The page shows the corrected verdict as the live one and the first sealed verdict beside
  every claim whose verdict or result changed. The sealed runs (`data/run-1.json` to `data/run-3.json`) stay as
  they are.

## The claims

**K1 · The correction touches only the practice records.** Made again with each record read on the dot it ran on,
every r1 and r2 reading of stages 1 and 2 is the same as in the sealed runs, and stage 3's assembly, copy and closure
readings are the same.

**K2 · No verdict that reads only the sealed runs changes.** Judged again on the corrected runs, each of L2, L4, F1,
F2, P1, U1, U2, A1, A2, A3, A4, Z1 and Z2 keeps the verdict it had.

## What was known when this was written

genesis's published line for practice 104 (about 11% of kept answers right; nothing climbs), and its practice 105
and 106 results at 800 marked sums (985 and 999 after the loop). No corrected number has been computed: the claims
that read a practice record (L1, L3, F3, F4, P2, P3, M1, M2, M3) will be judged on the corrected runs by the bars they
were sealed with, whatever they read.
