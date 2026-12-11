// Famous courses as one line each, plus 400 m on a standard track.
import { readFileSync } from 'node:fs';
import type { View } from './registry.ts';
import type { Course } from '../core/course.ts';
import { renderCoursePng, renderTrackPng } from '../render/course.ts';

export const COURSE_IDS = ['alpe-dhuez', 'suzuka', 'nordschleife', 'le-mans', 'streif', 'lauberhorn', 'nyc-marathon'] as const;
const TITLES: Record<string, string> = { 'alpe-dhuez': 'Alpe d’Huez', suzuka: 'Suzuka', nordschleife: 'Nordschleife', 'le-mans': 'Le Mans', streif: 'Streif', lauberhorn: 'Lauberhorn', 'nyc-marathon': 'NYC Marathon' };

const cache = new Map<string, Course>();
export function loadCourse(id: string): Course {
  if (!cache.has(id)) cache.set(id, JSON.parse(readFileSync(new URL(`../../data/courses/${id}.json`, import.meta.url), 'utf8')));
  return cache.get(id)!;
}

export function courseViews(): View[] {
  return [
    ...COURSE_IDS.map((id): View => ({
      id, title: TITLES[id], picture: true, unavailable: () => null,
      render: ({ width, height, fraction, cfg }) => renderCoursePng({ width, height, fraction, course: loadCourse(id), horizonYears: cfg.horizonYears }),
    })),
    { id: 'track', title: '400 m', picture: true, unavailable: () => null, render: ({ width, height, fraction, cfg }) => renderTrackPng({ width, height, fraction, horizonYears: cfg.horizonYears }) },
  ];
}
