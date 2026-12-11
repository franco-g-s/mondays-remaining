// Every home-screen view, in one list. The server, the config checks, the default rotation and
// the gallery all read it, so a new view is one module and one line in VIEW_MODULES below.
// See docs/making-a-view.md.
import type { Config } from '../config.ts';
import type { CivilDate } from '../core/weeks.ts';
import { SAYING_IDS } from '../core/sayings.ts';
import { basicViews, rabbitView } from './basic.ts';
import { courseViews } from './courses.ts';
import { tourViews } from './tour.ts';
import { seasonViews } from './seasons.ts';

export type ViewContext = {
  width: number;
  height: number;
  cfg: Config;
  today: CivilDate;
  /** Share of the horizon lived, 0-1 (whole weeks; 1 from the horizon week on). */
  fraction: number;
  weeksLived: number;
};

export type View = {
  /** What a config's `rotation`, `overrides` and `?view=` use. */
  id: string;
  /** A short human name, for the README and the gallery. */
  title: string;
  /** Whether it is a picture (true) or a rabbit saying (false); the default rotation interleaves them. */
  picture: boolean;
  /** null when this config can show the view, otherwise why not (it ends up in a `config:` error). */
  unavailable(cfg: Config): string | null;
  render(ctx: ViewContext): Buffer;
  /** What the request log says after `view=` (default: the id). */
  logAs?: string;
};

const VIEW_MODULES: (() => View[])[] = [basicViews, tourViews, courseViews, seasonViews];

let cache: View[] | null = null;
/** All views in display order: rabbit sayings first, then the pictures. */
export function allViews(): View[] {
  cache ??= [...SAYING_IDS.map(rabbitView), ...VIEW_MODULES.flatMap((m) => m())];
  return cache;
}

export function findView(id: string): View | undefined {
  return allViews().find((v) => v.id === id);
}

/**
 * The order pictures take in the default rotation: families alternate, so two courses or two
 * seasons rarely follow each other. Pictures not listed here (a new view) come after these.
 */
export const PICTURE_ORDER = ['flight', 'tour', 'winter', 'alpe-dhuez', 'spring', 'suzuka', 'nyc-marathon', 'summer', 'nordschleife', 'streif', 'autumn', 'le-mans', 'track', 'lauberhorn', 'race'];

/** The ids a config can use, for error messages. */
export function knownIds(): string {
  return ['rabbit:<saying>', ...allViews().filter((v) => v.picture).map((v) => v.id)].join(', ');
}
