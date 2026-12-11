// A stage race as one long ride: which stage you are on after a share of your life, and how far in.
export type Stage = { n: number; name: string; km: number; coords: [number, number][] };

/** Stage index (0-based), km into it, and that stage's own share done; distances are the official ones. */
export function tourAt(stages: Stage[], fraction: number): { index: number; into: number; share: number } {
  const total = stages.reduce((a, s) => a + s.km, 0), pos = Math.min(1, Math.max(0, fraction)) * total;
  let acc = 0, i = 0;
  while (i < stages.length - 1 && acc + stages[i].km <= pos) acc += stages[i++].km;
  const into = Math.min(stages[i].km, pos - acc);
  return { index: i, into, share: into / stages[i].km };
}

export function tourText(stages: Stage[], fraction: number): { head: string; sub: string; last: string } {
  const { index, into } = tourAt(stages, fraction), s = stages[index], left = stages.length - 1 - index;
  return { head: `stage ${s.n}`, sub: `km ${Math.floor(into + 1e-9)} of ${s.km} · ${left} ${left === 1 ? 'stage' : 'stages'} to go`, last: s.name };
}
