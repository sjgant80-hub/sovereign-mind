// field.mjs — the field reading. ONE surprise function, read three ways, so free energy and the immune signal can
// never drift into two numbers: they are the same terms, summed differently.
//
//   surprise(counts, n, obs, space)  the bits it costs a field of n answers to see obs:
//                                    -log2((count(obs) + 1/space) / (n + 1)). One pseudo-answer is spread evenly over
//                                    the whole answer space, so an answer nobody gave costs log2((n + 1) * space) bits
//                                    and nothing ever costs infinity.
//   cousinTerms(answers, space)      each mind's answer seen by the field of the OTHERS (leave one out): the decoupling
//                                    term. A spike on one mind IS its decoupling alarm.
//   worldTerm(answers, truth, space) the checked answer seen by the whole field: surprise against the world.
//   reading(lists, truths, space, decouple)  one reading of a mesh over a set of questions:
//                                    internal  mean of every cousin term (free energy against itself)
//                                    world     mean world term (free energy against the checked answers)
//                                    perCousin each mind's mean term; their mean IS internal (same terms, same order)
//                                    coupling  1 - internal / the most an internal term can cost
//                                    alarms    minds whose own term beats the mean of the others' by DECOUPLE_BITS
//                                    right     how many checked answers each mind gave
//   trend(series)                    first, last, drop, share of the first that was dropped, least-squares slope
//   compare(a, b)                    per question: where world surprise fell from a to b, where it rose, sign-test p
//   signTest(w, l)                   one-sided exact binomial tail P(X >= w | w + l, 1/2)
// Proxies, named as proxies: "free energy" here is surprise under the mesh's own field, a stand-in for variational
// free energy (an upper bound on surprise), not Friston's full formalism. Pure and total: nothing here throws.

export const DECOUPLE_BITS = 1.0;
const isList = Array.isArray;
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const log2 = (x) => Math.log(x) / Math.LN2;

export function tally(answers) {
  const counts = new Map();
  if (isList(answers)) for (const a of answers) counts.set(a, (counts.get(a) || 0) + 1);
  return counts;
}

export function surprise(counts, n, obs, space) {
  const c = counts instanceof Map ? counts.get(obs) || 0 : 0;
  if (!num(space) || space < 1 || !Number.isInteger(n) || n < 0) return NaN;
  return 0 - log2((c + 1 / space) / (n + 1));
}

export function cousinTerms(answers, space) {
  if (!isList(answers)) return [];
  const all = tally(answers), n = answers.length;
  return answers.map((a) => {
    all.set(a, all.get(a) - 1);
    const s = surprise(all, n - 1, a, space);
    all.set(a, all.get(a) + 1);
    return s;
  });
}

export function worldTerm(answers, truth, space) {
  if (!isList(answers)) return NaN;
  return surprise(tally(answers), answers.length, truth, space);
}

export const maxInternal = (n, space) => log2(n * space);
export const maxWorld = (n, space) => log2((n + 1) * space);

export function reading(lists, truths, space, decouple = DECOUPLE_BITS) {
  try {
    const n = isList(lists) ? lists.length : 0;
    const q = isList(truths) ? truths.length : 0;
    if (n < 2 || q < 1 || !num(space) || space < 1 || !lists.every((l) => isList(l) && l.length === q)) return { ok: false, why: 'a reading needs two or more lists of answers, each as long as the checked answers, and an answer space of 1 or more' };
    const sums = new Array(n).fill(0), right = new Array(n).fill(0), worldByQ = new Array(q), couplingByQ = new Array(q);
    let world = 0;
    const top = maxInternal(n, space);
    for (let k = 0; k < q; k++) {
      const answers = lists.map((l) => l[k]);
      const terms = cousinTerms(answers, space);
      let mean = 0;
      for (let i = 0; i < n; i++) { sums[i] += terms[i]; mean += terms[i]; if (answers[i] === truths[k]) right[i]++; }
      couplingByQ[k] = 1 - mean / n / top;
      worldByQ[k] = worldTerm(answers, truths[k], space);
      world += worldByQ[k];
    }
    const perCousin = sums.map((s) => s / q);
    const internal = sums.reduce((a, b) => a + b, 0) / (n * q);
    const alarms = [], total = perCousin.reduce((a, b) => a + b, 0);
    perCousin.forEach((mine, i) => { if (mine - (total - mine) / (n - 1) > decouple) alarms.push(i); });
    return { ok: true, n, q, space, internal, world: world / q, perCousin, coupling: 1 - internal / top, alarms, right, worldByQ, couplingByQ };
  } catch {
    return { ok: false, why: 'the reading could not be made from what was given' };
  }
}

export function trend(series) {
  const xs = isList(series) ? series.filter(num) : [];
  if (xs.length < 2) return { ok: false, why: 'a trend needs two or more numbers' };
  const m = xs.length, mx = (m - 1) / 2, my = xs.reduce((a, b) => a + b, 0) / m;
  let sxy = 0, sxx = 0;
  xs.forEach((y, i) => { sxy += (i - mx) * (y - my); sxx += (i - mx) * (i - mx); });
  const first = xs[0], last = xs[m - 1];
  return { ok: true, first, last, drop: first - last, dropShare: first === 0 ? 0 : (first - last) / first, slope: sxy / sxx };
}

const logFact = [0];
function lf(n) { for (let i = logFact.length; i <= n; i++) logFact[i] = logFact[i - 1] + Math.log(i); return logFact[n]; }
export function signTest(w, l) {
  if (!Number.isInteger(w) || !Number.isInteger(l) || w < 0 || l < 0) return NaN;
  const n = w + l;
  if (n === 0) return 1;
  let p = 0;
  for (let k = w; k <= n; k++) p += Math.exp(lf(n) - lf(k) - lf(n - k) - n * Math.LN2);
  return Math.min(1, p);
}

export function compare(a, b) {
  const x = a && a.worldByQ, y = b && b.worldByQ;
  if (!isList(x) || !isList(y) || x.length !== y.length || x.length === 0) return { ok: false, why: 'two readings over the same questions are needed' };
  let fell = 0, rose = 0;
  x.forEach((was, k) => { if (y[k] < was) fell++; else if (y[k] > was) rose++; });
  return { ok: true, fell, rose, p: signTest(fell, rose) };
}

export default { DECOUPLE_BITS, tally, surprise, cousinTerms, worldTerm, maxInternal, maxWorld, reading, trend, signTest, compare };
