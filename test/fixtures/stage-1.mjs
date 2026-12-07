// stage-1.mjs — a hand-made stage-1 run that passes every bar, for the tests and the seed's judge cases. Not a real run.
const clone = (x) => JSON.parse(JSON.stringify(x));
const roundset = () => [1, 2, 3, 4].map((round) => ({ round, questions: 4000, ignited: 3600, ignitionRate: 0.9, meanMargin: 0.8, verifiedIgnited: 3560, precision: 0.75, leaks: 0, misses: 0 }));
const arm = () => ({ rows: 16000, expected: 16000, chain: { ok: true }, tamperRefused: true, rounds: roundset() });
const reading = (round, over = {}) => ({ round, ok: true, internal: 1, world: 2, perCousin: [1, 1, 1, 1, 1], right: [900, 900, 900, 900, 900], alarms: [], ...over });
export const trend = (first, last) => ({ ok: true, first, last, drop: first - last, dropShare: (first - last) / first });
export function good() {
  const one = () => ({
    collapse: { cousins: arm(), anchor: arm(), clones: arm(), gateOff: { rounds: roundset().map((r) => ({ ...r, precision: 0.5 })) } },
    deals: { k: 200, maxIgnition: 0.05, maxMargin: 0.3 },
    field: {
      cousins: [0, 1, 2, 3, 4].map((r) => reading(r)), more: [0, 1, 2, 3, 4].map((r) => reading(r)),
      worldTrend: { cousins: trend(4, 3), more: trend(4, 3.6) }, internalTrend: { cousins: trend(4, 3), more: trend(4, 4) },
      firstToLast: { ok: true, fell: 60, rose: 20, p: 0.001 },
    },
  });
  const run = { stage: 1, runs: { r1: one(), r2: one(), p104: one() } };
  run.runs.p104.field.worldTrend.cousins = trend(10, 9.5);
  run.runs.r1.field.cousins[2].alarms = [0, 1, 2, 3]; run.runs.r1.field.cousins[2].right = [800, 800, 800, 800, 900];
  run.runs.r1.field.more[3].alarms = [4]; run.runs.r1.field.more[3].right = [900, 900, 900, 900, 950];
  return run;
}
export const edit = (fn) => { const r = good(); fn(r); return r; };
