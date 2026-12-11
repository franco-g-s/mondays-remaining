import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import type { Config } from '../src/config.ts';
import type { CivilDate } from '../src/core/weeks.ts';
import { findView } from '../src/views/registry.ts';
import { seasonViews } from '../src/views/seasons.ts';
import { renderWinterSvg, MAX_FLAKES } from '../src/render/seasons/winter.ts';
import { renderSummerSvg } from '../src/render/seasons/summer.ts';
import { renderAutumnSvg, rhoneMap } from '../src/render/seasons/autumn.ts';
import { renderSpringSvg, marchYear } from '../src/render/seasons/spring.ts';
import { seasonTables } from '../src/core/seasons.ts';
import { escapeXml } from '../src/render/lock.ts';
import { pngSize } from '../src/render/png.ts';
import type { SeasonInput } from '../src/render/seasons/common.ts';

// A made-up person.
const cfg = (over: Partial<Config> = {}): Config => ({
  birthDate: { y: 1999, m: 3, d: 3 }, horizonYears: 100, usableYears: 75, skiWeeksPerWinter: 2,
  defaultTimeZone: 'Europe/Zurich', homeStaticImage: '/x.png', port: 0, token: 'x', rotation: [], overrides: {}, ...over,
});
const TODAY: CivilDate = { y: 2026, m: 12, d: 8 };
const input = (o: Partial<SeasonInput> = {}): SeasonInput => ({ width: 1179, height: 2556, cfg: cfg(), today: TODAY, fraction: 0.28, ...o });
const RENDER = { winter: renderWinterSvg, summer: renderSummerSvg, autumn: renderAutumnSvg, spring: renderSpringSvg };
const has = (svg: string, s: string) => assert.ok(svg.includes(`>${escapeXml(s)}</text>`), `missing "${s}"`);

test('the four season views are registered, in order, as pictures', () => {
  assert.deepEqual(seasonViews().map((v) => [v.id, v.title]), [['winter', 'Winter'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn']]);
  for (const id of ['winter', 'spring', 'summer', 'autumn']) {
    const v = findView(id)!;
    assert.equal(v.picture, true);
    assert.equal(v.unavailable(cfg()), null);
  }
});

test('the text of each season for an ordinary day', () => {
  const svg = (k: keyof typeof RENDER) => RENDER[k](input());
  for (const s of ['96 weeks', 'of skiing left', 'your last winter: 2098–99', 'if your winters were a snow globe']) has(svg('winter'), s);
  for (const s of ['16 summers', 'left under 35 °C', 'your last summer: 2099', 'if your summers were an ice cream']) has(svg('summer'), s);
  for (const s of ['65 years', 'of Rhône Glacier left', 'gone around 2091, when you are 92', 'if your autumns were a glacier']) has(svg('autumn'), s);
  for (const s of ['33 springs', 'left with April blossom', 'Kyoto cherry trees · your last spring: 2099', 'if your springs were cherry blossoms']) has(svg('spring'), s);
});

test('nothing left: zero counts, and the glacier only "projected gone"', () => {
  const far = input({ today: { y: 2150, m: 6, d: 1 }, fraction: 1 });
  has(renderWinterSvg(far), '0 weeks');
  has(renderSummerSvg(far), '0 summers');
  has(renderSpringSvg(far), '0 springs');
  const a = renderAutumnSvg(far);
  has(a, '0 years');
  has(a, 'projected gone around 2091');
  assert.ok(!a.includes('when you are'));
  has(renderWinterSvg(input({ cfg: cfg({ skiWeeksPerWinter: 0 }) })), '0 weeks');
});

test('singular counts', () => {
  has(renderWinterSvg(input({ cfg: cfg({ skiWeeksPerWinter: 1 }), today: { y: 2073, m: 12, d: 1 } })), '1 week');
  const a = renderAutumnSvg(input({ today: { y: 2090, m: 3, d: 1 } }));
  has(a, '1 year');
  has(a, 'gone around 2091, when you are 92');
});

test('no NaN, at ordinary, zero-left and far-past days, on three phone sizes', () => {
  const days: [CivilDate, number][] = [[TODAY, 0.28], [{ y: 2073, m: 12, d: 1 }, 0.75], [{ y: 2099, m: 9, d: 1 }, 1], [{ y: 2150, m: 6, d: 1 }, 1], [{ y: 1999, m: 3, d: 3 }, 0]];
  for (const [name, render] of Object.entries(RENDER)) for (const [today, fraction] of days) for (const [width, height] of [[1179, 2556], [750, 1334], [1290, 2796]]) {
    const svg = render(input({ width, height, today, fraction }));
    assert.ok(!svg.includes('NaN') && !svg.includes('Infinity') && !svg.includes('undefined') && !svg.includes('"null"'), `${name} ${today.y} ${width}`);
    assert.ok(svg.includes(`width="${width}" height="${height}"`));
  }
});

test('the scene is drawn at design size on a 1179-wide screen and scaled on others', () => {
  assert.match(renderSummerSvg(input()), /<g transform="translate\(0 0\.000\) scale\(1\.000000\)">/);
  const m = /<g transform="translate\(0 (-?[\d.]+)\) scale\(([\d.]+)\)">/.exec(renderSummerSvg(input({ width: 750, height: 1334 })))!;
  assert.ok(Math.abs(Number(m[2]) - 750 / 1179) < 1e-6);
  // the headline's centre (design y 1370) maps to the text block's y
  assert.ok(Math.abs(Number(m[1]) + 1370 * Number(m[2]) - 1370 * 1334 / 2556) < 0.01);
});

test('winter: one flake per week left, capped, and the same picture every time', () => {
  const flakes = (svg: string) => (svg.match(/class="flake"/g) ?? []).length;
  assert.equal(flakes(renderWinterSvg(input())), 96);
  assert.equal(flakes(renderWinterSvg(input({ cfg: cfg({ skiWeeksPerWinter: 0 }) }))), 0);
  assert.equal(flakes(renderWinterSvg(input({ today: { y: 2150, m: 1, d: 1 } }))), 0);
  assert.equal(flakes(renderWinterSvg(input({ cfg: cfg({ skiWeeksPerWinter: 26 }) }))), MAX_FLAKES);
  assert.equal(renderWinterSvg(input()), renderWinterSvg(input()));
});

test('summer: the scoop slumps with the share lived', () => {
  assert.notEqual(renderSummerSvg(input({ fraction: 0.1 })), renderSummerSvg(input({ fraction: 0.9 })));
  assert.equal(renderSummerSvg(input({ fraction: 1.5 })), renderSummerSvg(input({ fraction: 1 })));
});

test('autumn draws the precomputed Rhône map', () => {
  assert.ok(existsSync(new URL('../data/seasons/rhone-map.json', import.meta.url)));
  const m = rhoneMap(), svg = renderAutumnSvg(input());
  for (const y of ['1850', '2023', '2050', '2070'] as const) assert.ok(m.outlines[y].length > 100 && svg.includes(`d="${m.outlines[y]}"`), y);
  assert.ok(m.terrain.length > 10 && m.terrain.every((c) => svg.includes(`d="${c.d}"`)));
  for (const s of ['1850', 'today', '2050', '2070']) has(svg, s);
});

test('spring: the March crossing and the earliest bloom are computed from the tables', () => {
  const t = seasonTables().spring;
  assert.equal(marchYear(t.projection), 2055);
  const svg = renderSpringSvg(input());
  has(svg, '~2055: March');
  has(svg, '2023: earliest');
  has(svg, 'since 812');
  has(svg, '2099'); // the axis ends at your last spring
  // a horizon before the crossing has no marker; one past the table's end still draws
  assert.ok(!renderSpringSvg(input({ cfg: cfg({ horizonYears: 40 }) })).includes('March<'));
  has(renderSpringSvg(input({ cfg: cfg({ horizonYears: 150 }) })), '2149');
  // after the crossing has passed, no marker either
  assert.ok(!renderSpringSvg(input({ today: { y: 2070, m: 1, d: 1 } })).includes('March<'));
});

test('each season view renders a PNG of the asked size', () => {
  for (const id of ['winter', 'spring', 'summer', 'autumn']) {
    const png = findView(id)!.render({ width: 750, height: 1334, cfg: cfg(), today: TODAY, fraction: 0.28, weeksLived: 1450 });
    assert.deepEqual(pngSize(png), { width: 750, height: 1334 });
  }
});
