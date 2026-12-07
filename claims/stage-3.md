# Stage 3 — the assembly proxy, the capability map and the closure check: claims, registered before the run

Written and sealed (`seals/stage-3.json`) before `scripts/run-3.mjs` gathered anything; that script refuses to run
until the seal's commit is on GitHub and no gate is still running on any subject's head. Verdicts are worked out by
`src/claims-3.mjs` from `data/run-3.json`; the bars there are the bars here, word for word. A claim that fails stays
on the page, in red.

## The assembly proxy (Assembly Theory, Cronin and Walker, as a frame)

- **A verified step** is a commit on which the repository's own gate ran and passed and no gate failed. GitHub's own
  Pages deployment is never counted as a gate. Runs still going are not counted either way.
- **The reading** is the number of verified steps on the first-parent chain from the head back to the first commit.
  Assembly Theory's index is the fewest joining steps with reuse; this counts the steps the history actually took, so
  it is at most an upper bound on such an index, never the index. A proxy, named as one.
- **Subjects** (fixed here): genesis-seed, assertion-store, house-standard, one-way-seam, kar-cycleguard and
  sovereign-mind itself, each read at its default branch's head when the run gathers.
- **Controls** (fixed by rule, not by hand): from the estate index, the 8 public repositories whose description
  contains "minted by mint-all", taking the 8 with the smallest SHA-256 of their name.
- **Copy number:** for each of the six parts this repository copies in (vendor/house: house.css, crystal.js,
  house.js, standard.mjs; the genesis gate; the SHA-256 kernel), GitHub code search for files of that name in the
  organisation, public repositories only, counting those whose blob hash equals this repository's copy. Code search
  covers default branches only and may be incomplete; the run records GitHub's own "incomplete" flag.

## The capability map (Constructor Theory, Deutsch and Marletto, as a frame)

- **The task:** add two numbers under 100, written units first, on 1,000 held-out sums, learned from N marked sums.
- **Four makers:** one grown mind; five grown minds voting; five minds after the loop, voting; five minds with shared
  memory cut, voting.
- **The runs:** sizing 202 (1,000 and 2,000 marked), 203 (50, 100, 200), 204 (300, 500, 700); practice 104 (400);
  practice 105, practice 106 and the two sealed runs (800). Sizing 201 and practices 101 to 103 ran before genesis
  fixed a trainer bug (commit 9bf2ea4) and are left out for that reason.
- **The rule:** a cell is *reliable* when it was tried on two or more different dots and every value is at least 95%;
  *impossible* when every value in every run is under 50%; otherwise *unsettled*, however high a single dot reads.

## The closure check (Maturana and Varela, as a frame)

Every tracked file is sorted by the first rule in `src/run3.mjs` that names it: **made** (the page, stage 1's and
stage 2's runs, the mutation record); **copied** byte for byte from elsewhere in the estate (vendor/, data/genesis/,
data/sizing/, the gathered inputs, costs/, the icon, the genome template); **external** (the fonts, and this run's own
output file); and **written** by a hand, which is everything else. A made file counts only when the run makes it again
byte for byte. **Kar is a rented frontier model: what Kar wrote counts as a hand**, as Simon's spec does. Closure ratio
= files made again ÷ every file that is not external.

## The claims

**A1 · Built in verified steps: every sealed build stands on at least ten passed gates.** Each of the six subject
repositories has at least 10 commits on its first-parent chain on which its own gate ran and passed.

**A2 · Reproducible where it stands: every subject's head passes its gate.** The head commit of each of the six
subjects, as fetched, is one on which its own gate ran and passed and none failed.

**A3 · Control: bulk-made repositories have no verified construction path.** Each of the 8 control repositories has
at most 1 verified step.

**A4 · Copy number: the parts this build reuses are reused elsewhere too.** Of the six parts this repository copies
in, at least 50% appear byte for byte in 2 or more other public estate repositories, by GitHub code search.

**M1 · A reliable constructor: the loop at 800 marked sums holds on every run that tried it.** The cell "five minds
after the loop, voting" at 800 marked sums reads reliable.

**M2 · One lucky run marks nothing possible.** The cells "one grown mind" at 1,000 and at 2,000 marked sums, each tried
on one dot only, read unsettled, however high.

**M3 · The impossible side of the frontier.** Every "one grown mind" cell at 500 marked sums or fewer reads impossible.

**Z1 · What the estate says it makes, it makes again.** Every file the closure rules call made is made again in the
run, byte for byte.

**Z2 · Self-producing: the estate makes most of this repository itself.** The closure ratio is at least 0.5.

## What was known when these claims were written

- **A1 cannot pass for sovereign-mind.** This repository has six commits at its stage-3 seal; it was written into the
  subject list before counting and is kept there, because dropping a subject once its count is known would be
  choosing the sample. **A2 is expected to fail for house-standard:** its last recorded CI (5 Dec) was not green — a
  mutation job killed by GitHub's runner — unless that has changed since. kar-cycleguard's CI was recorded green on 6
  Dec. No commit graph or gate run of any subject or control has been fetched for this claim.
- **M1, M2 and M3 re-read published numbers under a new rule.** genesis's own pages give the sizing results (about
  1–3% at 50 to 300 marked sums, 8–18% at 400, 22% at 500, 56% at 700, 99% at 1,000, 100% at 2,000) and the loop's
  results at 800 (practice 105 and 106 at 985 and 999; the sealed runs at 984 and 993). So these three are expected to
  pass. What is new is the rule that refuses one lucky run, and the map itself.
- **Z2 was written knowing that most of this repository was written by a hand** (Kar's kernels, tests, page and claims;
  Simon's spec behind them), so it is expected to fail. It is the bar a self-producing system has to clear, not one
  chosen to pass. **Z1** is expected to pass: CI already re-makes the page and both runs.
- **A4 and A3:** not looked at.

## What stage 3 does not claim

- That more verified steps means more value. The proxy counts gated work; it says nothing of whether the work was worth
  doing.
- That the capability map holds beyond this task, this size of model and this trainer.
- That a low closure ratio is a defect to hide. It says plainly how much of the estate is still made by a hand.
