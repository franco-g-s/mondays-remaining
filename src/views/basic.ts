// The views from releases 1-4: a rabbit saying, the flight, the race, the static image.
import type { View } from './registry.ts';
import type { SayingId } from '../core/sayings.ts';
import { renderSaying } from '../core/sayings.ts';
import { renderRabbitPng } from '../render/rabbit.ts';
import { renderFlightPng } from '../render/flight.ts';
import { renderRacePng } from '../render/race.ts';
import { renderStaticHomePng } from '../render/home-static.ts';
import { readSleepHours } from '../sleep.ts';

export function rabbitView(id: SayingId): View {
  return {
    id: `rabbit:${id}`,
    title: `Rabbit: ${id}`,
    picture: false,
    logAs: `rabbit saying=${id}`,
    unavailable: (cfg) => (!cfg.rabbit ? 'needs a rabbit block' : id === 'usableWeeks' && cfg.usableYears === undefined ? 'needs usableYears' : null),
    render: ({ width, height, cfg, today }) => {
      const rabbit = cfg.rabbit!;
      const saying = renderSaying(id, { birth: cfg.birthDate, horizonYears: cfg.horizonYears, today, sleepHours: readSleepHours(cfg.sleepFile, today), usableYears: cfg.usableYears });
      return renderRabbitPng({ width, height, image: rabbit.image, slot: rabbit.slot, saying });
    },
  };
}

export function basicViews(): View[] {
  return [
    {
      id: 'flight', title: 'Flight', picture: true, unavailable: () => null,
      render: ({ width, height, fraction, cfg }) => renderFlightPng({ width, height, fraction, horizonYears: cfg.horizonYears }),
    },
    {
      id: 'race', title: 'Race', picture: true, unavailable: (cfg) => (cfg.race ? null : 'needs a race block'),
      render: ({ width, height, fraction, cfg }) => renderRacePng({ width, height, fraction, race: cfg.race! }),
    },
    {
      id: 'static', title: 'Static image', picture: true, unavailable: () => null,
      render: ({ width, height, cfg }) => renderStaticHomePng(cfg.homeStaticImage, width, height),
    },
  ];
}
