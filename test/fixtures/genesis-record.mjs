// genesis-record.mjs — a small made-up record shaped like genesis-seed's, built with the real gate. Not a real run.
import * as genesis from '../../vendor/genesis/genesis.mjs';

export const G = { dot: 7, skill: { kind: 'add', max: 9, write: 'backwards', labelled: 10, pool: 12, heldOut: 8 }, loop: { cousins: 3, quorum: 2, rounds: 2, steps: 1, anchor: 0.15, arms: ['cousins', 'clones', 'cousins+anchor', 'more steps, no new answers'] } };

// mind i gets question k wrong when wrong(i, k, round) says so; a wrong reply is a different well-formed answer
export function make(g = G, wrong = (i, k, r) => (i + 2 * k + r) % 5 < 2) {
  const p = genesis.problems(g), want = (x) => genesis.want(g, x);
  const reply = (i, k, r, x) => (wrong(i, k, r) ? `${String((Number(want(x)) + 1 + i) % 100).padStart(2, '0')}\n` : `${want(x)}\n`);
  const minds = g.loop.cousins;
  const grown = Array.from({ length: minds }, (_, i) => ({ cousin: i, heldOut: p.heldOut.map((x, k) => reply(i, k, 0, x)) }));
  const keptOf = (pool) => p.pool.map((_, k) => k).filter((k) => genesis.vote(pool.map((l) => l[k]), g.loop.quorum).kept);
  const arm = (n, opts = {}) => Array.from({ length: g.loop.rounds }, (_, j) => {
    const r = j + 1, pool = Array.from({ length: n }, (_, i) => p.pool.map((x, k) => reply(i, k, r, x)));
    const full = n === 1 ? Array.from({ length: minds }, () => pool[0]) : pool;
    const kept = keptOf(full), dropped = opts.anchor ? kept.filter((k) => k % 5 === 0) : [];
    return { round: r, pool, kept: kept.filter((k) => !dropped.includes(k)), droppedByAnchor: dropped, heldOut: Array.from({ length: n }, (_, i) => p.heldOut.map((x, k) => reply(i, k, r + 10, x))) };
  });
  const more = Array.from({ length: g.loop.rounds }, (_, j) => ({ round: j + 1, heldOut: Array.from({ length: minds }, (_, i) => p.heldOut.map((x, k) => reply(i, k, j + 20, x))) }));
  return { dot: g.dot, genome: g, grown, arms: { cousins: arm(minds), clones: arm(1), 'cousins+anchor': arm(minds, { anchor: true }), 'more steps, no new answers': more } };
}

