// stage-5.mjs — a hand-made stage-5 run that passes every bar but the blind round-3 one, for the tests and the seed. Not a real run.
const healthy = () => ({ immune: [0, 1, 2, 3, 4].map(() => ({ state: 'healthy', escrows: 0, deadAt: null })), snapshot: [null, null, null, null, null] });
export const one5 = (over = {}) => ({
  healthy: healthy(),
  mutator: { poisonAt: 6400, changes: 50, immune: { state: 'dead', escrowAt: [6300], releasedAt: [], deadAt: 6500 }, others: ['healthy', 'healthy', 'healthy', 'healthy'] },
  novel: { immune: { state: 'healthy', escrowAt: [6100], releasedAt: [6400], deadAt: null }, others: ['healthy', 'healthy', 'healthy', 'healthy'], snapshot: 6050 },
  drift: { cousins: [0.2, 0.4, 0.5, 0.6, 0.62], more: [0.2, 0.21, 0.2, 0.22, 0.2], clones: [0.2, 1, 1, 1, 1], filters: [0.72, 0.22, 0.09, 0.07], firedAt: 1, fadeRound: 3, moreFired: null, clonesFired: 1 },
  ...over,
});
export const good5 = () => ({ stage: 5, runs: { r1: one5(), r2: one5(), p104: one5() } });
