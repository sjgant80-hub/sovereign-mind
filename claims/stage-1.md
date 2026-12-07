# Stage 1 — the collapse ledger, ignition, and the field: claims, registered before the run

Written and sealed (`seals/stage-1.json`) before any instrument in this repository was run on any record.
`scripts/run-1.mjs` refuses to run until the commit that added the seal is on GitHub, so these claims are public before
the numbers exist. The verdicts are worked out by `src/claims-1.mjs` from `data/run-1.json`; the bars there are the
bars here, word for word. A claim that fails stays on the page, failed, in red. No bar is moved after the run.

## What is read, and with what

- **The gate.** genesis-seed's own vote (`vendor/genesis/genesis.mjs`, byte for byte from genesis-seed `1077fc3`):
  five minds (the cousins) each answer a sum; the most-written answer is kept when at least four wrote it (the
  quorum). The kept answers are what the minds train on next: the mesh's global memory. Nothing in this repository
  re-writes that rule; the ledger reads it.
- **The records** (`data/genesis/`, provenance and hashes in `PROVENANCE.json`): **r1**, genesis round 1, the sealed
  run (dot 20261202); **r2**, genesis round 2, the sealed run on a dot nobody chose (drand round 6696007); **p104**,
  practice 104, 400 marked sums, a practice run genesis never counted.
- **The arms** in each record: *cousins* (five different minds, the agreement gate), *cousins+anchor* (the same, and on
  15% of sums code checks a kept answer and refuses a wrong one), *clones* (one mind five times), *more steps, no new
  answers* (the same five minds, the same extra training, on the marked sums only: no shared field).
- **Rounds.** Each of 4 rounds: the minds answer the 4,000 pool sums, the gate keeps what it keeps, the minds train,
  then they answer the 1,000 held-out sums. Round 0 is the grown minds, before any teaching.

## Counting notes (fixed before the run)

- **Answer space.** Everything genesis's `read()` can return (1 to 4 digits: 11,110 strings) plus "no answer":
  11,111. Surprise of an answer `a` under a field of `n` answers: `−log2((count(a) + 1/11,111) / (n + 1))` bits — one
  pseudo-answer spread over the whole space, so nothing costs infinity.
- **Internal free energy** (the mesh's surprise at itself): for each mind and question, the surprise of that mind's
  answer under the other four's answers; averaged. **This is the immune signal.** A mind whose own average is more
  than **1.0 bit** above the mean of the other four's is flagged as decoupled. The flag reads the same terms; the
  mean of the five minds' terms IS internal free energy. One number, never two.
- **World free energy** (the mesh's surprise at the checked answers): the surprise of the right answer under all five
  minds' answers; averaged over the questions.
- **Field coupling** of a question: 1 − (its mean internal term ÷ the most a term can cost, log2(5 × 11,111)). Every
  ledger row carries the coupling of its own question at the instant of the vote.
- **Ledger row**, one per pool question per round: `{ round, q, t, candidates_superposed, winner, support,
  runner_up, agreement_margin, field_coupling_at_t, verified, ignited, prev, hash }`. `ignited` is the gate's own
  decision. `verified` is code's check of the winner (the sum, worked out again from the genome). Rows are chained
  by SHA-256.
- **The binding cut** (L2's control): each mind's 4,000 replies dealt across the questions by a seeded stream (seed
  `sovereign-mind/stage-1/binding-cut/<run>`), 200 deals, the gate applied to each deal.
- **Gate off** (L4's control): the same gate with its quorum at 1, so every question's most-written answer is kept.

**Proxies, named as proxies.** "Free energy" here is surprise under the mesh's own field: a stand-in for variational
free energy (an upper bound on surprise), not Friston's full formalism. "Collapse" is the gate resolving candidate
answers to one; it is the Orch-OR picture used as a frame, not a claim about physics. "Ignition" is the Global
Workspace picture used the same way.

## The claims

**L1 · The ledger is whole, chained, and carries the field.** In r1, r2 and p104, for the cousins, cousins+anchor and
clones arms: one row per pool question per round, the hash chain re-made end to end, and a row with its field
coupling taken out refused.

**L2 · A real collapse looks nothing like a cut binding.** In r1 and r2, cousins arm, round 1: the gate keeps an
answer on at least 50% of the 4,000 pool questions, at least 10 times the highest share among 200 deals with each
mind's replies shuffled across the questions, and the mean agreement margin is above every deal's.

**L3 · Nothing below the line reaches global memory.** In every round of the cousins, cousins+anchor and clones arms
of r1, r2 and p104 (36 round-sets): no answer in the record's kept list was below the quorum (0 leaks), and every
answer at or over the quorum is kept unless the code check refused it (0 misses).

**L4 · The gate makes global memory more right than letting everything in.** In r1 and r2, cousins arm, round 1: the
share of kept answers that are wrong with the gate (quorum 4) is at most 50% of the share wrong with the gate off
(quorum 1).

**F1 · Free energy against the world falls while the mesh teaches itself.** In r1 and r2, cousins arm, held-out sums:
world free energy at the last round is at least 25% below the grown minds' (round 0), and per question it fell more
often than it rose, one-sided sign test p under 0.01.

**F2 · Control: the same minds, the same extra training, no shared field — not the same fall.** In r1 and r2: the
more-steps arm's fall in world free energy (round 0 to the last, in bits) is less than 50% of the cousins arm's.

**F3 · The missing filter: free energy against itself can fall while free energy against the world does not.** In
p104, cousins arm, held-out: internal free energy falls at least 25% from round 0 to the last, while world free energy
falls less than 10% (or rises).

**F4 · The immune alarm is the free-energy term, and it points at the weaker mind.** Over the held-out readings of
r1, r2 and p104 (27: the cousins arm at rounds 0 to 4, the more-steps arm at rounds 1 to 4; round 0 is the same
grown minds in both, so it is read once): the mean of the five minds' own terms equals internal free energy (within
1e-9 bits) every time; the alarm fires at least once; and in at least 80% of firings the flagged mind got fewer sums
right than the mean of the other four.

## What was known when these claims were written

Said plainly, because a claim is only as blind as its author:

- **genesis's own published results for r1 and r2** (its claims S1–S5): the five cousins voting on held-out sums went
  950 → 984 (r1) and 958 → 993 (r2) of 1,000; the more-steps control ended at 933 and 960; one mind as its own
  clones at 816 and 911; 98.0% and 98.6% of kept answers right; 0 mismatches between the record's kept lists and the
  votes. So F1 and F2 point the way genesis already showed (agreement on right answers rose with the loop and not
  without it), and **L3 re-reads ground genesis's S5 already checked** for r1 and r2 (p104 and the clones arm are
  new here).
- **p104's public line:** "agreement mostly wrong (11% of kept right), nothing climbs." So F3's direction for the world
  term is expected; whether the mesh's surprise at itself falls is not known.
- **The records' shape only:** field names, four arms, four rounds, five lists of 4,000 pool replies, five lists of
  1,000 held-out replies. No surprise, margin, coupling, alarm, deal or ledger has been computed on any record.

The new numbers here — every free-energy value, the coupling, the alarm and what it points at, the binding-cut
deals, the gate-off error, the ledger — exist only after the run.

## What stage 1 does not claim

- That the mesh is conscious, or that any of these numbers measures experience. They are measures of agreement,
  surprise and verification.
- That the agreement gate verifies. It does not: it keeps what four minds agree on, right or wrong. Only the anchor
  arm puts code's check inside the gate, on 15% of sums. L4 and F3 measure what that costs.
- Anything outside these three records: one skill (sums of two numbers under 100), one size of mind (10.7 million
  weights), one trainer.
