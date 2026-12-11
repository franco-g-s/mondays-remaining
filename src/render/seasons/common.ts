// Shared by the four season pictures: a seeded random sequence, smooth value noise, the
// group that scales a scene drawn in design pixels, and the singular/plural of a count.
import type { Stage } from '../stage.ts';
import type { Config } from '../../config.ts';
import type { CivilDate } from '../../core/weeks.ts';

/** A linear congruential generator; the same seed always gives the same sequence. */
export function lcg(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

// The noise table takes the first 512 draws from seed 11; the winter scene continues the same
// sequence (WINTER_SEED is the state after those draws), as in the approved sketches.
const SEED = 11, PERM_LEN = 512;
const perm: number[] = [];
let state = SEED;
for (let i = 0; i < PERM_LEN; i++) { state = (state * 1664525 + 1013904223) % 4294967296; perm.push(state / 4294967296); }
export const WINTER_SEED = state;

const hash = (i: number, j: number) => perm[((i * 73856093) ^ (j * 19349663)) & 511];
const sm = (t: number) => t * t * (3 - 2 * t);

/** Smooth 2-D value noise in 0-1. */
export function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Three octaves of `noise`. */
export const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(2 * x + 5, 2 * y + 9) * 0.28 + noise(4 * x + 1, 4 * y + 3) * 0.17;

/**
 * Wraps a scene drawn at 1179 x 2556 so it scales by k and keeps its distance to the text block,
 * whose headline sits at design y `y0`. At 1179 x 2556 the transform is the identity.
 */
export function scene(st: Stage, y0: number, body: string): string {
  const k = st.k, ty = st.y(y0) - y0 * k;
  return `<g transform="translate(0 ${ty.toFixed(3)}) scale(${k.toFixed(6)})">${body}</g>`;
}

/** "1 week", "2 weeks". */
export const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** What every season picture needs: the screen, the config's dates, today and the share lived. */
export type SeasonInput = { width: number; height: number; cfg: Config; today: CivilDate; fraction: number };
