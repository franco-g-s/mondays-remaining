// The 2026 Tour de France, 21 stages.
import { readFileSync } from 'node:fs';
import type { View } from './registry.ts';
import type { Stage } from '../core/tour.ts';
import { renderTourPng } from '../render/tour.ts';
import { yearsCaption } from '../render/stage.ts';

let stages: Stage[] | null = null;
export function tourStages(): Stage[] {
  stages ??= JSON.parse(readFileSync(new URL('../../data/tour-2026.json', import.meta.url), 'utf8')).stages;
  return stages!;
}

export function tourViews(): View[] {
  return [{
    id: 'tour', title: 'Tour de France', picture: true, unavailable: () => null,
    render: ({ width, height, fraction, cfg }) => renderTourPng({ width, height, fraction, stages: tourStages(), caption: yearsCaption(cfg.horizonYears, 'the Tour') }),
  }];
}
