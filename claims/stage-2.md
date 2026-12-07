# Stage 2 — the lesion meter and the lock-in meter: claims, registered before the run

Written and sealed (`seals/stage-2.json`) before `scripts/run-2.mjs` was run; that script refuses to run until the
commit that added the seal is on GitHub. Verdicts are worked out by `src/claims-2.mjs` from `data/run-2.json`; the
bars there are the bars here, word for word. A claim that fails stays on the page, failed, in red.

The same three records, the same gate and the same arms as stage 1 (see `claims/stage-1.md`).

## The lesion meter (a proxy for integration — not Tononi's Phi)

The question: is the whole more than anything you can make from its parts with the binding cut? Here the binding is
the shared memory the minds teach each other from (the kept answers). The record already holds the lesion: the
*more steps, no new answers* arm is the same five minds, trained for the same steps, with no shared memory.

- **The whole:** the five cousins after the last round, voting (most-written answer), on the 1,000 held-out sums.
- **The binding-cut alternatives:** the more-steps minds after the last round, voting as a plain ensemble; each of
  the five more-steps minds alone; and mind 0 taught only by its own answers (the clones arm).
- **The reading:** the whole's checked-right count minus the best alternative's. Ties for best go to the first
  named. Only answers code marks right count, so a mesh that agrees on wrong answers reads zero however tight its
  agreement. Taking the best of seven alternatives after the fact makes the reading cautious, never generous.
- **Raw coupling** (P2): stage 1's coupling (the field reading, the same function) of the bound minds and of the
  binding-cut minds, on held-out, last round: how tightly they agree, right or wrong.
- **The plain ensemble** (P3): the five grown minds, before any teaching. Nothing ever bound them; they only vote.
  The meter on them: their vote against the best of them alone.

## The lock-in meter (the instrument the spec did not name)

Every theory in the suite asks how a mind binds, settles, broadcasts or builds. None asks whether it can unlearn. A
gate that keeps what minds agree on and then teaches them from it can lock its own errors in.

- **Dissolve** (U1): the gate's decision on each pool sum in round 1 and in the last round (an answer is ignited when
  four of five wrote it and, in the anchor arm, code did not refuse it). Of the sums whose round-1 ignition was
  wrong: how many ignite the right answer in the last round (put right), the same wrong answer (stuck), another wrong
  one (drifted), or nothing (let go).
- **Sameness** (U2): over every ordered pair of minds, of the held-out sums one mind got wrong, the share where the
  other wrote the very same wrong answer ("no answer" counts as an answer), pooled over pairs. The grown minds are
  the first reading for both arms.

## The claims

**P1 · The keystone: the whole beats anything its parts make with the binding cut.** In r1 and r2, held-out sums,
last round: the cousins voting get at least 10 more of the 1,000 right than the best of every binding-cut
alternative (the same minds trained alone and voting, each of them alone, mind 0 taught only by itself), and per
question the whole beats that best, one-sided sign test p under 0.01.

**P2 · The dead grid reads zero: tight binding with nothing checked right is not a mind.** In p104, held-out sums,
last round: the raw (unchecked) coupling of the bound minds is at least 0.1 above the binding-cut minds', while the
checked lesion reading is at most +2.

**P3 · Control: a plain ensemble reads zero or below.** In r1, r2 and p104: the same meter on the grown minds (nothing
ever bound them; they only vote) reads at most +2.

**U1 · Found, not named: the agreement gate does not dissolve its own errors.** In r1 and r2, cousins arm, pool sums:
of the questions whose round-1 ignition was wrong, fewer than 25% ignite the right answer in the last round.

**U2 · Found, not named: the loop makes the minds' mistakes the same mistake.** In r1 and r2, held-out sums: the share
of one mind's wrong answers that another mind wrote too rises by at least 0.1 from the grown minds to the cousins'
last round, and the more-steps arm's rise is less than 50% of that.

## What was known when these claims were written

- **genesis's published results** fix three of P1's eight counts: the cousins voting after the loop got 984 (r1) and
  993 (r2) right; the more-steps minds voting got 933 and 960; the clones 816 and 911. genesis's page also gives one
  more-steps mind for r1: the first mind (mind 0) ended at 800. **The other more-steps minds alone, at the last
  round, have not been looked at.** They are written in `data/run-1.json` (stage 1's held-out readings carry each mind's right count) and
  were not read; what was seen is which mind stage 1's decoupling alarm flagged there: mind 0 in r1 (rounds 1 to 4)
  and mind 4 in r2 (rounds 0 to 4), each weaker than the others' mean.
- **The bound cousins' own counts were seen.** Stage 1's printout showed each cousin's right count at every round
  (r2, last round: 987, 989, 988, 993, 992; r1: 983, 977, 978, 981, 984). They are not among P1's alternatives (the
  alternatives are the binding-cut minds), but they say the whole's vote in r2 equals its best member.
- **P3 is not blind.** Stage 1's printout showed the grown minds' right counts (r1: 820, 905, 853, 957, 934; r2: 900,
  907, 910, 990, 779; p104: 8, 10, 8, 6, 10), and genesis published the grown vote (950 and 958). So P3 reads −7 and
  −32 for r1 and r2 before it runs. It is the control, and it is stated as one.
- **P2:** stage 1 measured the bound minds' coupling in p104 (0.845 at the last round). The binding-cut minds'
  coupling and p104's lesion reading were not looked at.
- **U1:** genesis's own analysis after its run said wrong agreed answers lock in and none were corrected, counted
  another way. So U1's direction is expected; its numbers are not known.
- **U2:** not computed anywhere before this run.

## What stage 2 does not claim

- A lesion reading is not Tononi's Phi. It is one cut (the shared memory), one task, one size of mind.
- P1 failing would not show the mesh is "only" an ensemble in every sense, and passing would not show it is one mind:
  it shows whether the shared memory added checked-right answers beyond anything the parts make without it.
- U1 and U2 say what this loop does to its errors. They say nothing about a loop with code's check inside its gate
  on every answer (the anchor arm checks 15%).
