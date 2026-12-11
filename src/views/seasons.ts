// The four seasons, each counting down what is left of it: weeks of skiing, summers under 35 °C,
// years of the Rhône Glacier, springs with April blossom in Kyoto.
import type { View } from './registry.ts';
import type { SeasonInput } from '../render/seasons/common.ts';
import { renderWinterPng } from '../render/seasons/winter.ts';
import { renderSpringPng } from '../render/seasons/spring.ts';
import { renderSummerPng } from '../render/seasons/summer.ts';
import { renderAutumnPng } from '../render/seasons/autumn.ts';

const SEASONS: [string, string, (o: SeasonInput) => Buffer][] = [
  ['winter', 'Winter', renderWinterPng],
  ['spring', 'Spring', renderSpringPng],
  ['summer', 'Summer', renderSummerPng],
  ['autumn', 'Autumn', renderAutumnPng],
];

export function seasonViews(): View[] {
  return SEASONS.map(([id, title, render]): View => ({
    id, title, picture: true, unavailable: () => null,
    render: ({ width, height, cfg, today, fraction }) => render({ width, height, cfg, today, fraction }),
  }));
}
