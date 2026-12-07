// drift-monitor.mjs — the clone-drift monitor: it fires when the minds' mistakes start to be the same mistakes (the
// share the Sovereign Mind measured rising 0.20 → 0.67 under the agreement-only loop), so the climb is seen while the
// gate still filters.
//   watch(series, rise)        series: the shared-error share at each reading, the first being the baseline
//        → { firedAt: the first reading at least `rise` above the baseline, or null; rises: each reading minus it }
//   firstBelow(series, line)   the first index whose value is under the line, or null
// Pure and total.
export const RISE = 0.15, FADE = 0.1;
const num = (x) => typeof x === 'number' && Number.isFinite(x);

export function watch(series, rise = RISE) {
  const xs = Array.isArray(series) ? series : [];
  if (!xs.length || !xs.every(num)) return { ok: false, why: 'a series of shares is needed' };
  const rises = xs.map((x) => x - xs[0]);
  const at = rises.findIndex((r) => r >= rise);
  return { ok: true, firedAt: at === -1 ? null : at, rises };
}

export function firstBelow(series, line = FADE) {
  const xs = Array.isArray(series) ? series : [];
  const at = xs.findIndex((x) => num(x) && x < line);
  return at === -1 ? null : at;
}

export default { RISE, FADE, watch, firstBelow };
