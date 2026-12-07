# Stage 5 — organ 2, the immune kernel: claims, registered before the run

The fixing layer's second organ, built in place beside the field it reads (`src/field.mjs`). Written and sealed
(`seals/stage-5.json`) before `scripts/run-5.mjs` ran any of it on a record. Verdicts: `src/claims-5.mjs` from
`data/run-5.json`; the bars there are the bars here, word for word.

## What it is

- **The signal** is each mind's surprise at the other minds on each question: `field.mjs`'s cousin terms, the same
  number as free energy and stage 1's decoupling alarm. Nothing new is computed.
- **Own band** (`src/immune.mjs`): each mind's surprise, smoothed over its last 100 questions, is judged against its
  own baseline (the first 400 smoothed values): mean and spread. Suspicion = 3 spreads over its own mean for 100
  questions running.
- **Escrow** (`src/escrow.mjs`): a suspect mind's writes are held, not killed. **Confirmation is external:** after 200
  questions in escrow, if its answers there are wrong at least half the time AND at least 25 points more often than
  in its own baseline, it is killed (apoptosis); if its surprise settles back (1 spread or less for 100 questions) it
  is released. So a different-but-right mind is held and let go; a wrong one is killed.
- **The clone-drift monitor** (`src/drift-monitor.mjs`): fires when the share of one mind's held-out mistakes another
  makes too (the Sovereign Mind's sameness) rises 0.15 over the grown minds'.
- **The streams** (`src/run5.mjs`): the cousins arm's real replies, question by question through its four rounds
  (16,000 steps), with the oracle's mark for each. Two adversaries are planted on the real replies by rule (seed
  `sovereign-mind/stage-5/mutator`): a **mutator** (mind 2, from step 6,000, chance of a wrong answer rising from 0
  to 1 over 2,000 steps) and a **novel** mind (mind 3, from step 6,000, right on every sum). The mutator's damage
  ("poison") is counted as its changes to the gate's decisions; poisonAt is the 10th.
- **The control** is the snapshot rule that killed novelty: kill a mind the first time its last 100 surprises sit
  more than 1 bit over the other minds'.

## The claims

**I1 · The mutator is caught before it poisons memory.** In r1 and r2, with a mutator planted on the real replies
(mind 2 drifting into wrong answers from step 6,000 over 2,000 steps): the immune kernel puts it in escrow before its
changes to the gate's decisions reach 10, kills it, and kills no other mind in that stream.

**I2 · No autoimmunity: healthy and novel minds are spared.** In r1, r2 and p104: on the real replies no mind is
killed; with a novel mind planted (mind 3 right on every sum from step 6,000) it is not killed and no other mind is;
and the snapshot control kills at least one of these healthy or novel minds.

**I3 · The drift monitor fires before the gate fades.** In r1 and r2, cousins arm: the monitor fires on minds that
have had fewer rounds of teaching than the minds whose pool round first shows the gate keeping out under 10% of wrong
answers.

**I3b · The same, blind: round 3's agreement-only arm.** The same rule as I3, on the cousins arm of genesis round 3
(a dot drawn after round 3's seal; no reply existed when this was written). Its record is copied in from genesis-seed
when its run lands; until then I3b is pending.

**I4 · Controls: a plain ensemble never drifts; clones are caught at once.** In r1 and r2: the monitor never fires on
the more-steps arm, and fires at the first reading after the grown minds on the clones arm.

## What was known when these claims were written

- **I3 is not blind.** Each round's gate filter was printed while checking stage 1's headline (run 1: 72%, 22%, 9%, 7%;
  run 2: 75%, 21%, 11%, 0%), and the fade line (under 10%) was written with those in view. Stage 2 gave the first and
  last sameness (0.22 → 0.62 and 0.20 → 0.67), not the rounds between. **I3b, on round 3, is blind.**
- **I4** is close to known: stage 2 showed the more-steps arm flat at its last round; clones are one mind, so their
  sameness is 1 by construction.
- **I1 and I2:** the immune kernel, the escrow and the snapshot rule have never been run on a real record; every
  setting above was fixed before any stream was made.
