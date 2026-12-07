// app.js — the page. The kernels above it are this build's gated code (and the gate and hash it reads with), inlined
// byte for byte; the house kit draws. Every number it writes is worked out here from the stages' recorded runs
// (data/run-1.json, data/run-2.json) by the kernels. With no run, a tile says "sealing now".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const PROXY = '<span class="tag off">proxy</span>';
const NAMES = { r1: 'sealed run 1', r2: 'sealed run 2', p104: 'practice 104' };
const S = { run: null, view: null, verdicts: [], crystal: null, sel: 'r2', gates: null, wage: null, tick: 0 };
const pct = (x, d = 1) => `${(100 * x).toFixed(d)}%`;
const f3 = (x) => Number(x).toFixed(3);
const signed = (x) => (x > 0 ? `+${x}` : `${x}`);
const STAGE_OF = (id) => (/^[LF]/.test(id) ? 1 : /^[PU]/.test(id) ? 2 : /^K/.test(id) ? 4 : /^I/.test(id) ? 5 : 3);
const at = (o, ...ks) => ks.reduce((x, k) => (x == null ? undefined : x[k]), o);

// a small line chart: each series a list of numbers over the rounds, drawn in the same box
function spark(series, colours) {
  const all = series.flat().filter((x) => Number.isFinite(x));
  if (!all.length) return '';
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const line = (xs) => xs.map((y, i) => `${((i / Math.max(1, xs.length - 1)) * 96 + 2).toFixed(1)},${(38 - ((y - lo) / span) * 34).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${series.map((xs, i) => `<polyline points="${line(xs)}" fill="none" stroke="${colours[i]}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`;
}
const tile = (title, big, text, extra = '', cls = '') => `<div class="tile"><h4>${title}</h4><div class="big ${cls}">${big}</div>${extra}<p>${text}</p></div>`;
const sealing = (title, text) => tile(`${esc(title)} ${SEALING}`, '—', esc(text), '', 'gold');

function stage3() {
  const c = at(S.view, 3);
  if (!c || c.stage !== 3) return [sealing('Assembly index', 'Stage 3.'), sealing('Capability frontier', 'Stage 3.'), sealing('Closure ratio', 'Stage 3.')];
  const subj = Object.values(c.assembly.subjects).filter((x) => x.ok), ctl = Object.values(c.assembly.controls).filter((x) => x.ok);
  const steps = subj.map((x) => x.steps), loop = c.capability.rows.find((r) => r.maker === 'five minds after the loop, voting' && r.setting === 800);
  const one = c.capability.frontiers.find((f) => f.maker === 'one grown mind') || {};
  return [
    tile(`Assembly index ${PROXY}`, `${Math.min(...steps)}–${Math.max(...steps)}`, `verified steps in six sealed builds. Bulk-made controls: ${Math.max(...ctl.map((x) => x.steps))} at most.`, '', Math.min(...steps) < 10 ? 'red' : ''),
    tile('Capability frontier', loop ? esc(loop.status) : '—', `the loop at 800 sums, on ${loop ? loop.dots : 0} dots. One mind alone: impossible to ${one.impossibleUpTo ?? '—'}.`),
    tile('Closure ratio', pct(c.closure.ratio, 0), `of this repository made again by the estate itself; ${c.closure.written} files written by a hand.`, '', c.closure.ratio < 0.5 ? 'red' : ''),
  ];
}
function tiles(name) {
  const a = at(S.view, 1, 'runs', name), b = at(S.view, 2, 'runs', name);
  const later = stage3();
  if (!a) return [sealing('The panel', 'Stage 1 has not been run.'), ...later].join('');
  const on = a.collapse.cousins.rounds, off = a.collapse.gateOff.rounds[0], first = on[0];
  const fc = a.field.cousins, fm = a.field.more, wt = a.field.worldTrend.cousins, it = a.field.internalTrend.cousins;
  const alarms = fc.flatMap((x) => x.alarms.map((i) => `mind ${i} at round ${x.round}`)).concat(fm.filter((x) => x.round > 0).flatMap((x) => x.alarms.map((i) => `mind ${i} (more steps) at round ${x.round}`)));
  const bad = first.precision < 0.5;
  const out = [
    tile('Ignition · round 1', pct(first.ignitionRate), `of 4,000 sums let in; ${pct(first.precision)} right.`, spark([on.map((x) => x.ignitionRate), on.map((x) => x.precision)], ['#49e8c8', '#ffcf6a']), bad ? 'red' : ''),
    tile('Wrong in memory', pct(1 - first.precision), `of what got in. Gate off: ${pct(1 - off.precision)}.`, '', bad ? 'red' : ''),
    tile(`Collapse margin ${PROXY}`, f3(first.meanMargin), `the winner's lead. Binding cut: ${f3(a.deals.maxMargin)} at most.`),
    tile(`Free energy · world ${PROXY}`, `${wt.first.toFixed(2)} → ${wt.last.toFixed(2)}`, `bits at the right answers. Memory cut: → ${fm[fm.length - 1].world.toFixed(2)}.`, spark([fc.map((x) => x.world), fm.map((x) => x.world)], ['#49e8c8', '#6f8698']), wt.dropShare < 0.1 ? 'red' : ''),
    tile(`Free energy · itself ${PROXY}`, `${it.first.toFixed(2)} → ${it.last.toFixed(2)}`, `bits at each other. Coupling → ${f3(fc[fc.length - 1].coupling)}.`, spark([fc.map((x) => x.internal)], ['#ffcf6a'])),
    tile('Immune alarm', String(alarms.length), alarms.length ? `fires; first on ${esc(alarms[0])}. Free energy, per mind.` : 'silent: no mind sat 1 bit above the rest.'),
    tile('Latency', `${a.collapse.cousins.latency.meanFirstRound.toFixed(2)}`, `rounds to first entry; ${a.collapse.cousins.latency.never.toLocaleString('en-GB')} never.`),
  ];
  if (b) {
    const p = b.phi, l = b.lock.cousins, s = b.same;
    const red = name !== 'p104' && (p.phi < 10 || !(p.p < 0.01));
    out.push(
      tile(`Lesion reading ${PROXY}`, signed(p.phi), name === 'p104' ? `${p.whole} right bound, ${p.bestCount} cut; coupling ${f3(b.raw.intact)} vs ${f3(b.raw.cut)}.` : `of 1,000: ${p.whole} vs best cut ${p.bestCount}, p ${p.p.toExponential(1)}${p.p < 0.01 ? '' : ', not significant'}.`, '', red ? 'red' : ''),
      tile('Lock-in', `${l.dissolved} of ${l.wrongFirst.toLocaleString('en-GB')}`, `wrong in memory put right.`, '', l.wrongFirst && l.dissolved / l.wrongFirst < 0.25 ? 'red' : ''),
      tile('Same mistakes', `${f3(s.cousins.first.rate)} → ${f3(s.cousins.last.rate)}`, `mistakes shared. Memory cut: ${f3(s.more.last.rate)}.`, '', s.cousins.last.rate - s.cousins.first.rate >= 0.1 ? 'red' : ''),
    );
  } else out.push(sealing('Lesion reading', 'Stage 2 has not been run.'));
  return out.concat(later).join('');
}

function stream(name) {
  const rows = at(S.view, 1, 'runs', name, 'collapse', 'cousins', 'stream');
  if (!Array.isArray(rows) || !rows.length) return 'The ledger has no rows yet.';
  const show = Array.from({ length: Math.min(3, rows.length) }, (_, i) => rows[(S.tick + i) % rows.length]);
  return `<span class="no">ledger · ${esc(NAMES[name])} · row · held · winner · votes · margin · coupling · gate · code · hash</span><br>` + show.map((r) => `<span class="${r.ignited ? (r.verified ? 'ig' : 'bad') : 'no'}">${esc(r.t.padEnd(5))} · ${r.candidates_superposed} · ${esc(String(r.winner ?? '—').padStart(4))} · ${r.support}/5 · ${r.agreement_margin.toFixed(2)} · ${r.field_coupling_at_t.toFixed(3)} · ${r.ignited ? 'IGNITED' : 'held'} · ${r.verified ? 'right' : 'WRONG'} · ${esc(r.hash.slice(0, 10))}</span>`).join('<br>');
}

// the blueprint: each stage's organs on one row, with each kernel's mutation count
const GROUPS = [
  ['stage 1', 'The collapse ledger, ignition and the field', ['src/field.mjs', 'src/collapse.mjs', 'src/run.mjs', 'src/claims-1.mjs']],
  ['stage 2', 'The lesion meter and the lock-in meter', ['src/phi.mjs', 'src/lockin.mjs', 'src/run2.mjs', 'src/claims-2.mjs']],
  ['stage 3', 'Assembly, capability and closure', ['src/assembly.mjs', 'src/capability.mjs', 'src/closure.mjs', 'src/run3.mjs', 'src/claims-3.mjs']],
  ['page', "The buyer's numbers, the receipts, the birth check", ['src/cost.mjs', 'src/claims.mjs', 'genome/cell.mjs']],
];
function organs() {
  const files = at(S.gates, 'files');
  if (!files) return `<div class="srow gold"><div class="d">—</div><div class="nm"><b>The gate record</b>${SEALING}</div></div>`;
  return GROUPS.map(([d, name, fs]) => { const gs = fs.map((f) => [f, files[f]]).filter(([, g]) => g); const clean = gs.length === fs.length && gs.every(([, g]) => g.clean); return `<div class="srow"><div class="d">${d}</div><div class="nm"><b>${esc(name)}</b><span>${gs.map(([f, g]) => `${esc(f.split('/').pop())} ${g.killed}/${g.total}`).join(' · ')}</span>${clean ? '<span class="tag cy">clean</span>' : '<span class="tag rd">not clean</span>'}</div></div>`; }).join('')
    + `<div class="srow"><div class="d">gate</div><div class="nm"><b>The estate's own gate, read, never re-written</b><span class="tag off">from genesis-seed</span></div></div>`;
}

function axes() {
  const one = at(S.view, 1, 'runs'), two = at(S.view, 2, 'runs');
  if (!one || !two) return 'Sealing now.';
  const r = (b, m, s, tag) => `<div class="axis"><div><b>${b}</b></div><div class="m">${m}</div><div><span>${s}</span> ${tag}</div></div>`;
  const off = (one.r2.collapse.gateOff.rounds[0]), on = one.r2.collapse.cousins.rounds[0];
  const fires = ['r1', 'r2', 'p104'].reduce((n, k) => n + one[k].field.cousins.reduce((a, x) => a + x.alarms.length, 0) + one[k].field.more.filter((x) => x.round > 0).reduce((a, x) => a + x.alarms.length, 0), 0);
  const stuck = two.r1.lock.cousins.stuck + two.r2.lock.cousins.stuck, wrong = two.r1.lock.cousins.wrongFirst + two.r2.lock.cousins.wrongFirst;
  const red = S.verdicts.filter((v) => v.pass === false).length, all = S.verdicts.filter((v) => v.pass !== null).length;
  return [
    r('Diversity of error', `same mistakes ${f3(two.r2.same.cousins.first.rate)} → ${f3(two.r2.same.cousins.last.rate)} (run 2)`, 'The loop spent the diversity a vote needs.', '<span class="tag rd">refuted here</span>'),
    r('Never confidently wrong', `alarm ${fires} fires; ${wrong - stuck} of ${wrong} put right`, 'The alarm finds the weak mind; agreed errors stay.', '<span class="tag gd">half</span>'),
    r('Data sovereignty', 'not measured by this suite', 'The one-way seam is its own organ, unmeasured.', '<span class="tag off">not measured</span>'),
    r('Compounding memory', `${stuck} of ${wrong} wrong answers stuck`, 'Memory compounds the wrong answers too.', '<span class="tag rd">refuted here</span>'),
    ...(at(S.view, 3, 'closure', 'ok') ? [r('Provider-independent', `closure ${pct(S.view[3].closure.ratio)}`, 'Most of the code was written by a rented frontier model.', '<span class="tag rd">refuted here</span>')] : []),
    r('Economics', `whole over best part +${two.r1.phi.phi}, then ${signed(two.r2.phi.phi)}`, 'Significant once; not on the dot nobody chose.', '<span class="tag gd">half</span>'),
    r('Provable trust', `${all} sealed first, ${red} failed and kept`, 'The process wins this, not the intelligence.', '<span class="tag cy">shown</span>'),
  ].join('');
}

function costOut() {
  const minds = Number($('minds').value), spend = Number($('spend').value), minutes = Number($('minutes').value);
  const o = COST.others({ spend, minds }), k = COST.keptWrong(at(S.view, 1), 'r2'), lead = at(S.view, 2, 'runs');
  if (!o || !k || !lead) return 'Sealing now.';
  const rv = S.wage ? COST.review({ avoided: k.avoided, minutes, wage: S.wage }) : null;
  return `${minds - 1} of your ${minds} models cost ${Math.round(o.amount).toLocaleString('en-GB')} a month, for ${signed(lead.r1.phi.phi)} and ${signed(lead.r2.phi.phi)} of 1,000 over the best one. In memory, ${k.wrongOn} of 10,000 answers are wrong with the gate, ${k.wrongOff} without`
    + (rv ? `: the extra ${k.avoided} take ${rv.hours.toFixed(1)} hours, $${Math.round(rv.dollars).toLocaleString('en-GB')}, to find by hand (BLS wage).` : '.');
}

// the fixing layer: each organ's verdicts read live from its own repository's published record (same site, nothing else)
const ORGANS = [
  ['1', 'The external grounder', 'genesis round 3: code checks every agreed answer', 'https://sjgant80-hub.github.io/genesis-seed/'],
  ['2', 'The immune kernel', 'stage 5 on this page: escrow, then the external check', '#claims'],
  ['3', 'Differentiation', 'genesis round 4: own diet, own slice of memory', 'https://sjgant80-hub.github.io/genesis-seed/'],
  ['4', 'The roll engine', 'house-standard: the tiny seed, rolled for real', 'https://sjgant80-hub.github.io/house-standard/'],
  ['5', 'The quantum audit', 'quantum-exposure: the map and the standing gate', 'https://sjgant80-hub.github.io/quantum-exposure/'],
];
const tally = (vs) => { const v = Array.isArray(vs) ? vs : []; const p = v.filter((x) => x.pass === true).length, f = v.filter((x) => x.pass === false), n = v.filter((x) => x.pass === null || x.pass === undefined).length; return n === v.length && v.length ? `${v.length} claims sealed; waiting for the run` : v.length ? `${p} of ${v.length} pass${f.length ? `; ${f.map((x) => x.id).join(', ')} red` : ''}${n ? `; ${n} waiting for the run` : ''}` : 'waiting'; };
async function renderOrgans() {
  const box = $('organsLive');   // taken before the wait, so a bake that ends first never reaches for a page that has gone
  const [gs, ts, qe] = await Promise.all(['../genesis-seed/data/state.json', '../house-standard/data/tiny-seed-2.json', '../quantum-exposure/data/published.json'].map(getJSON));
  const tiny = ts && ts.roll ? `v1 → ${esc(ts.roll.baseline)}, stopped on its ${esc(ts.roll.stopped)}; ledger ${ts.verify && ts.verify.ok ? 'verified' : 'NOT verified'}; gate ${ts.pinsSame ? 'untouched' : 'MOVED'}; ${(ts.rollbacks || []).filter((x) => x.named && x.bytes && x.score).length} rollbacks exact` : 'waiting';
  const said = [tally(gs && gs.round3 && gs.round3.verdicts), tally(S.verdicts.filter((v) => /^I/.test(v.id))), tally(gs && gs.round4 && gs.round4.verdicts), tiny, tally(qe && qe.verdicts)];
  box.innerHTML = ORGANS.map(([d, name, where, href], i) => `<div class="srow ${/red/.test(said[i]) ? 'red' : /waiting/.test(said[i]) ? 'gold' : ''}"><div class="d">organ ${d}</div><div class="nm"><b>${esc(name)}</b><span>${esc(where)} · ${esc(said[i])}</span><a class="tag off" href="${href}">open</a></div></div>`).join('');
}
function render() {
  S.view = CLAIMS.view(S.run);
  S.verdicts = CLAIMS.verdicts(S.run);
  const rc = CLAIMS.receipts(S.run);
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n">${r.was ? `<span class="was">${esc(r.was)}</span><span class="arrow">→</span>` : ''}<span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="${esc(r.src)}">receipt: the recorded run ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sealed run. ${SEALING}</div></div>`;
  // the stack: one row a stage; every failed claim named on it in red; every claim in full one click below
  $('claimStack').innerHTML = CLAIMS.STAGES.map(([n]) => {
    const vs = S.verdicts.filter((v) => STAGE_OF(v.id) === n), passed = vs.filter((v) => v.pass === true).length, failed = vs.filter((v) => v.pass === false);
    if (vs.every((v) => v.pass === null)) return `<div class="srow gold"><div class="d">stage ${n}</div><div class="nm"><b>${vs.length} claims, sealed before the run</b>${SEALING}</div></div>`;
    return `<div class="srow ${failed.length ? 'red' : ''}"><div class="d">stage ${n}</div><div class="nm"><b>${passed} of ${vs.length} pass</b>${failed.map((v) => `<span><b>${v.id}</b> ${esc(v.name)}</span><span class="tag rd">fail · kept</span>`).join('')}${failed.length ? '' : '<span class="tag cy">all pass</span>'}${vs.some((v) => v.first && v.first.pass !== v.pass) ? `<span>Verdict corrected in stage 4: ${vs.filter((v) => v.first && v.first.pass !== v.pass).map((v) => `${v.id} (first ${v.first.pass === true ? 'pass' : v.first.pass === false ? 'fail' : 'pending'})`).join(', ')}.</span>` : ''}</div></div>`;
  }).join('');
  const n = (p) => S.verdicts.filter((v) => v.pass === p).length;
  $('facet').innerHTML = S.run ? `${n(true)} claims passed · ${n(false)} failed and kept · ${n(null)} sealing · point at a face` : 'Sealing now · the gold faces are its claims';
  $('tiles').innerHTML = tiles(S.sel);
  $('stream').innerHTML = stream(S.sel);
  $('organs').innerHTML = organs();
  $('fullResults').innerHTML = S.verdicts.map((v) => `<p><b>${v.id} · ${esc(v.name)}.</b> Bar: ${esc(v.bar)}. Result: ${esc(v.result)}.${v.first ? ` First sealed (practice records read on the wrong dot): ${esc(v.first.result)}.` : ''}</p>`).join('');
  $('axes').innerHTML = axes();
  $('costOut').innerHTML = esc(costOut());
  for (const [id, k] of [['pickR1', 'r1'], ['pickR2', 'r2'], ['pickP104', 'p104']]) $(id).setAttribute?.('aria-pressed', String(S.sel === k));
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (S.verdicts[i] ? (S.verdicts[i].pass === true ? 1 : S.verdicts[i].pass === false ? 3 : 2) : 0)));
}
function pick(k) { S.sel = k; S.tick = 0; render(); }
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rederiveOut').innerHTML = S.run ? `<span class="pass">Judged again here.</span> ${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'pending'}`).join(', ')}` : 'There is no recorded run yet: every claim is pending.';
}

// rederive: a worker imports this site's own gated files (the same bytes CI ran), downloads the three sealed records,
// makes every stage's run again (1 to 5) and compares each with the committed file, byte for byte
function rederive() {
  const out = $('rederiveOut');
  if (typeof Worker !== 'function' || typeof Blob !== 'function') { out.textContent = 'This browser cannot run a worker. On a computer: node scripts/run-1.mjs --check.'; return; }
  const base = new URL('.', location.href).href;
  const src = `import { stageOne, RUNS } from '${base}src/run.mjs'; import { stageTwo } from '${base}src/run2.mjs'; import * as genesis from '${base}vendor/genesis/genesis.mjs'; import { sha256 } from '${base}vendor/sha256/sha256.mjs';
const text = async (p) => { const r = await fetch('${base}' + p, { cache: 'no-store' }); if (!r.ok) throw new Error(p + ' answered ' + r.status); return r.text(); };
onmessage = async () => { try {
  postMessage({ say: 'Reading the three sealed records (7 MB)…' }); const recs = {}; for (const n of RUNS) recs[n] = JSON.parse(await text('data/genesis/' + n + '/record.json'));
  postMessage({ say: 'Stage 1: 144,000 ledger rows, 600 binding-cut deals, the field…' }); const one = { ...stageOne(recs, genesis, sha256), seal: sha256(await text('seals/stage-1.json')) };
  postMessage({ say: 'Stage 2: the lesion and lock-in meters…' }); const two = { ...stageTwo(recs, genesis), seal: sha256(await text('seals/stage-2.json')) };
  postMessage({ say: 'Stage 3: commit graphs, the possibility map, closure…' });
  const { stageThree } = await import('${base}src/run3.mjs'); const inputs = JSON.parse(await text('data/run-3-inputs.json'));
  const loops = {}; for (const n of ['p104', 'p105', 'p106', 'r1', 'r2']) loops[n] = n in recs ? recs[n] : JSON.parse(await text('data/genesis/' + n + '/record.json'));
  const sizing = []; for (const d of ['202/1000', '202/2000', '203/50', '203/100', '203/200', '204/300', '204/500', '204/700']) sizing.push({ name: 'sizing ' + d, record: JSON.parse(await text('data/sizing/' + d + '/sizing.json')) });
  const three = { ...stageThree({ dags: inputs.dags, controls: inputs.controls, hits: inputs.hits, records: loops, sizing, paths: inputs.paths, remade: inputs.remade, genesis }), seal: sha256(await text('seals/stage-3.json')) };
  postMessage({ done: true, one: JSON.stringify(one, null, 1) + '\\n' === await text('data/run-1.json'), two: JSON.stringify(two, null, 1) + '\\n' === await text('data/run-2.json'), three: JSON.stringify(three, null, 1) + '\\n' === await text('data/run-3.json'), four: await (async () => { const { corrected, untouched } = await import('${base}src/run4.mjs'); const c1 = await import('${base}src/claims-1.mjs'), c2 = await import('${base}src/claims-2.mjs'), c3 = await import('${base}src/claims-3.mjs'); const fixed = corrected({ records: loops, sizing, inputs, genesis, hash: sha256 }); const sealed = { 1: JSON.parse(await text('data/run-1.json')), 2: JSON.parse(await text('data/run-2.json')), 3: JSON.parse(await text('data/run-3.json')) }; const four = { v: 'sovereign-mind/run/4', stage: 4, corrected: fixed, untouched: untouched(sealed, fixed), sealedVerdicts: [...c1.verdicts(sealed[1]), ...c2.verdicts(sealed[2]), ...c3.verdicts(sealed[3])].map(({ id, pass, result }) => ({ id, pass, result })), seal: sha256(await text('seals/stage-4.json')) }; return JSON.stringify(four, null, 1) + '\\n' === await text('data/run-4.json'); })(), five: await (async () => { postMessage({ say: 'Stage 5: the immune kernel on every record its run read…' }); const { stageFive } = await import('${base}src/run5.mjs'); const want = Object.keys(JSON.parse(await text('data/run-5.json')).runs); const r5 = {}; for (const n of want) r5[n] = recs[n] || loops[n] || JSON.parse(await text('data/genesis/' + n + '/record.json')); const five = { ...stageFive(r5, genesis), seal: sha256(await text('seals/stage-5.json')) }; return JSON.stringify(five, null, 1) + '\\n' === await text('data/run-5.json'); })() });
} catch (e) { postMessage({ error: String((e && e.message) || e) }); } };`;
  const started = Date.now();
  let w;
  try { w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), { type: 'module' }); } catch (e) { out.textContent = `The worker would not start: ${e.message}`; return; }
  $('rederive').disabled = true;
  w.onmessage = (m) => {
    const d = m.data || {};
    if (d.say) { out.textContent = d.say; return; }
    $('rederive').disabled = false; w.terminate();
    if (d.error) { out.innerHTML = `<span class="bad">Stopped:</span> ${esc(d.error)}`; return; }
    const secs = Math.round((Date.now() - started) / 1000);
    out.innerHTML = `${d.one ? '<span class="pass">Stage 1 made again here: byte for byte the published run.</span>' : '<span class="bad">Stage 1 made again here DIFFERS from the published run.</span>'} ${d.two ? '<span class="pass">Stage 2 too.</span>' : '<span class="bad">Stage 2 DIFFERS.</span>'} ${d.three ? '<span class="pass">Stage 3 too.</span>' : '<span class="bad">Stage 3 DIFFERS.</span>'} ${d.four ? '<span class="pass">The correction too.</span>' : '<span class="bad">The correction DIFFERS.</span>'} ${d.five ? '<span class="pass">Stage 5 too.</span>' : '<span class="bad">Stage 5 DIFFERS.</span>'} (${secs} s, on your machine)`;
  };
  w.onerror = (e) => { $('rederive').disabled = false; out.textContent = `The worker failed: ${e.message || 'this browser may not run module workers'}.`; };
  w.postMessage('go');
}

// trace: one real row of round 1, made again from the raw replies with the inlined kernels, checked against the ledger
async function trace() {
  const out = $('traceOut'), q = Number($('traceQ').value), name = S.sel;
  const rows = at(S.view, 1, 'runs', name, 'collapse', 'cousins', 'stream');
  if (!Number.isInteger(q) || q < 0 || q > 39) { out.textContent = 'Pick a question from 0 to 39: the page carries the first 40 rows of round 1.'; return; }
  if (!Array.isArray(rows) || !rows[q]) { out.textContent = 'The ledger has no rows yet.'; return; }
  out.textContent = `Fetching the ${NAMES[name]} record…`;
  const rec = RECORDS.asRun(await getJSON(`data/genesis/${name}/record.json`));
  if (!rec) { out.textContent = 'The record did not load.'; return; }
  const t = RUN.truths(GENESIS, rec), pool = rec.arms.cousins[0].pool, replies = pool.map((l) => l[q]), answers = replies.map(GENESIS.read);
  const field = FIELD.reading(pool.map((l) => l.map(GENESIS.read)), t.pool, RUN.SPACE);
  const e = COLLAPSE.event({ replies, quorum: rec.genome.loop.quorum, truth: t.pool[q], coupling: Math.min(1, Math.max(0, field.couplingByQ[q])), gate: { vote: GENESIS.vote, read: GENESIS.read }, t: [1, q] });
  const terms = FIELD.cousinTerms(answers, RUN.SPACE);
  const chain = COLLAPSE.ledger(rows.slice(0, q + 1).map(({ prev, hash, ...r }) => r), SHA.sha256);
  const row = rows[q], same = COLLAPSE.FIELDS.filter((f) => f !== 'prev' && f !== 'hash').every((f) => e.row[f] === row[f]);
  const [x, y] = GENESIS.problems(rec.genome).pool[q];
  out.textContent = [
    `${NAMES[name]}, loop round 1, pool question ${q}: ${x} + ${y} = ${x + y}, written units first as ${t.pool[q]}`,
    `the five replies: ${replies.map((r) => JSON.stringify(String(r).split('\n')[0])).join('  ')}`,
    `the gate (most-written, kept at ${rec.genome.loop.quorum} of 5): winner ${e.row.winner ?? 'none'}, support ${e.row.support}, runner-up ${e.row.runner_up}, margin ${e.row.agreement_margin.toFixed(2)}`,
    `ignited into memory: ${e.row.ignited ? 'yes' : 'no'} (the record's kept list says ${rec.arms.cousins[0].kept.includes(q) ? 'kept' : 'not kept'}); code's check: ${e.row.verified ? 'right' : 'WRONG'}`,
    `each mind's surprise at the other four (bits): ${terms.map((b) => b.toFixed(2)).join(', ')} → coupling at this instant ${e.row.field_coupling_at_t.toFixed(3)}`,
    `this row made again here ${same ? 'matches the ledger field for field' : 'DIFFERS from the ledger'}; its hash, chained from row 0, ${chain[q].hash === row.hash ? 'matches' : 'DIFFERS'}: ${row.hash.slice(0, 24)}…`,
  ].join('\n');
}

const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.run = published && Array.isArray(published.runs) && published.runs.length ? Object.fromEntries(await Promise.all(published.runs.map(async (n) => [n, await getJSON(`data/run-${n}.json`)]))) : null;   // asked for only when on file
  S.gates = await getJSON('data/gates.json');
  S.wage = COST.wage(await getJSON('costs/bls-oews-compliance-officers.json'));
  render();
  $('pickR1').addEventListener('click', () => pick('r1'));
  $('pickR2').addEventListener('click', () => pick('r2'));
  $('pickP104').addEventListener('click', () => pick('p104'));
  $('rederive').addEventListener('click', rederive);
  $('rejudge').addEventListener('click', rejudge);
  $('trace').addEventListener('click', trace);
  $('cost').addEventListener('click', () => { $('costOut').innerHTML = esc(costOut()); });
  renderOrgans();
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = S.verdicts[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
  // the ledger scrolls by, a row at a time, unless the visitor asked for less motion
  if (typeof window.matchMedia === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { S.tick++; $('stream').innerHTML = stream(S.sel); }, 1400);
})();
window.__build = { ready, S, render, rejudge, pick, trace, costOut };
