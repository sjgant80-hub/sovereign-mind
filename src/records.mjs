// records.mjs — read a genesis record with the dot it ran on. A practice run's record carries the genome as it was
// sealed (so the genome's dot is the sealed run's) and its own dot beside it. genesis's own judge reads such a record
// as { ...genome, dot: record.dot }; stages 1 to 3 here read the genome's dot and so checked every practice record
// against the wrong sums. This is the fix, and nothing else.
//   asRun(record)  → the record with its genome's dot set to the dot it ran on, when that is the genome's own dot or
//                    one of its practice dots; the same record when they already agree; null for any other dot
// Pure and total: nothing here throws, and the record given is never changed.
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export function asRun(record) {
  if (!isObj(record) || !isObj(record.genome) || !Number.isInteger(record.dot)) return null;
  const g = record.genome;
  if (g.dot === record.dot) return record;
  if (!Array.isArray(g.practiceDots) || !g.practiceDots.includes(record.dot)) return null;
  return { ...record, genome: { ...g, dot: record.dot } };
}

export default { asRun };
