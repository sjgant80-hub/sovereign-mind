# Notes made after the seals (no bar moved by any of them)

- **7 Dec 2026 · stage 2's run script prints the wrong stage in one message.** `scripts/run-2.mjs --check` says
  "stage 1's run made again" when it checks stage 2's run. A slip when the script was made from run-1.mjs; the file
  is sealed, so the words stay. The check itself compares `data/run-2.json`, byte for byte.
- **7 Dec 2026 · practice records read on the wrong dot.** See `claims/stage-4.md`: found in stage 3, corrected in
  stage 4 with the same sealed code and bars. A standing step from now on: compare each first reading with the
  source's own published number before trusting it (stage 1 read 0.6% for practice 104; genesis publishes about 11%).
- **7 Dec 2026 · the gate's filter fades by round.** Stage 1's L4 was sealed on round 1. Read on every round, the
  gate kept out 72% / 75% of wrong answers in round 1, 22% / 21% in round 2, 9% / 11% in round 3 and 7% / 0% in
  round 4 (run 1 / run 2): the minds learn to agree on their wrong answers. Not a claim; on the page as a reading.
