import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.ts';
import { writeGpx, raceJson, RACE_TRACKS } from './helpers.ts';

const TOKEN = 'tok_' + 'x'.repeat(40);
function cfgFile(obj: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'mr-'));
  const p = join(dir, 'config.json');
  writeFileSync(p, JSON.stringify(obj));
  return p;
}
const good = { birthDate: '1999-03-03', horizonYears: 100, defaultTimeZone: 'Europe/Zurich', homeStaticImage: '/tmp/home.png', port: 8080 };

test('loads a valid config with the token from the environment', () => {
  const c = loadConfig(cfgFile(good), { WEEKS_TOKEN: TOKEN });
  assert.deepEqual(c.birthDate, { y: 1999, m: 3, d: 3 });
  assert.equal(c.token, TOKEN);
  assert.equal(c.port, 8080);
});

test('rejects bad fields by name, never echoing the token', () => {
  const cases: [unknown, NodeJS.ProcessEnv, RegExp][] = [
    [good, {}, /WEEKS_TOKEN/],
    [good, { WEEKS_TOKEN: 'short' }, /WEEKS_TOKEN/],
    [{ ...good, birthDate: '1999-13-40' }, { WEEKS_TOKEN: TOKEN }, /birthDate/],
    [{ ...good, defaultTimeZone: 'Mars/Olympus' }, { WEEKS_TOKEN: TOKEN }, /defaultTimeZone/],
    // The default is used as an IANA id; a fixed offset parses as a zone but would crash a request.
    [{ ...good, defaultTimeZone: 'UTC+08:00' }, { WEEKS_TOKEN: TOKEN }, /defaultTimeZone/],
    [{ ...good, defaultTimeZone: '+01:00' }, { WEEKS_TOKEN: TOKEN }, /defaultTimeZone/],
    [{ ...good, port: 'x' }, { WEEKS_TOKEN: TOKEN }, /port/],
    [{ ...good, homeStaticImage: '' }, { WEEKS_TOKEN: TOKEN }, /homeStaticImage/],
  ];
  for (const [obj, env, re] of cases) {
    assert.throws(() => loadConfig(cfgFile(obj), env), (e: Error) => re.test(e.message) && !e.message.includes(TOKEN));
  }
  assert.throws(() => loadConfig('/nonexistent/config.json', { WEEKS_TOKEN: TOKEN }), /config/);
});

const slot = { cx: 780, cy: 1087, rx: 80.6, ry: 96.9, rotation: 30.2, textOffsetY: -0.12, up: 10 };

test('a rabbit block loads, sayings default to all that apply', () => {
  const c = loadConfig(cfgFile({ ...good, rabbit: { image: '/tmp/r.png', slot }, sleepFile: '/tmp/sleep.json' }), { WEEKS_TOKEN: TOKEN });
  assert.equal(c.rabbit?.image, '/tmp/r.png');
  assert.deepEqual(c.rabbit?.slot, slot);
  assert.deepEqual(c.rabbit?.sayings, ['mondaysLeft', 'percent', 'weekOver', 'lifeAsWeek', 'lifeAsDay', 'toBirthday', 'daysLeftInYear', 'wakingWeeks', 'wakingYears']);
  assert.equal(c.sleepFile, '/tmp/sleep.json');
  assert.equal(loadConfig(cfgFile(good), { WEEKS_TOKEN: TOKEN }).rabbit, undefined);
  const two = loadConfig(cfgFile({ ...good, rabbit: { image: '/tmp/r.png', slot, sayings: ['percent', 'weekOver'] } }), { WEEKS_TOKEN: TOKEN });
  assert.deepEqual(two.rabbit?.sayings, ['percent', 'weekOver']);
  for (const o of [-0.15, 0.15]) assert.equal(loadConfig(cfgFile({ ...good, rabbit: { image: '/tmp/r.png', slot: { ...slot, textOffsetY: o } } }), { WEEKS_TOKEN: TOKEN }).rabbit?.slot.textOffsetY, o);
});

test('bad rabbit blocks are rejected by name', () => {
  const env = { WEEKS_TOKEN: TOKEN };
  const cases: [unknown, RegExp][] = [
    [{ image: '/tmp/r.png', slot: { ...slot, rx: 0 } }, /rabbit\.slot\.rx must be a positive number/],
    [{ image: '/tmp/r.png', slot: { ...slot, up: 'x' } }, /rabbit\.slot\.up must be a number/],
    [{ image: '/tmp/r.png', slot: { ...slot, textOffsetY: 3 } }, /rabbit\.slot\.textOffsetY/],
    [{ image: '/tmp/r.png', slot: { ...slot, textOffsetY: 0.16 } }, /rabbit\.slot\.textOffsetY must be between -0\.15 and 0\.15/],
    [{ image: '/tmp/r.png', slot: { ...slot, textOffsetY: -0.16 } }, /rabbit\.slot\.textOffsetY/],
    [{ image: '/tmp/r.png' }, /rabbit\.slot/],
    [{ image: '/tmp/r.png', slot, sayings: ['percent', 'nonsense'] }, /rabbit\.sayings must list at least 2 different known sayings/],
    [{ image: '/tmp/r.png', slot, sayings: ['percent'] }, /rabbit\.sayings must list at least 2 different known sayings/],
    [{ image: '/tmp/r.png', slot, sayings: ['percent', 'percent'] }, /rabbit\.sayings must list at least 2 different known sayings/],
    [{ image: 42, slot }, /rabbit\.image must be a file path/],
  ];
  for (const [rabbit, re] of cases) assert.throws(() => loadConfig(cfgFile({ ...good, rabbit }), env), re, JSON.stringify(rabbit));
  assert.throws(() => loadConfig(cfgFile({ ...good, sleepFile: 7 }), env), /sleepFile must be a file path/);
});

test('usableYears is optional and must be an integer 1-100', () => {
  assert.equal(loadConfig(cfgFile({ ...good, usableYears: 75 }), { WEEKS_TOKEN: TOKEN }).usableYears, 75);
  assert.equal(loadConfig(cfgFile(good), { WEEKS_TOKEN: TOKEN }).usableYears, undefined);
  for (const bad of [0, 101, 7.5, '75']) assert.throws(() => loadConfig(cfgFile({ ...good, usableYears: bad }), { WEEKS_TOKEN: TOKEN }), /config: usableYears must be an integer 1-100/);
});

test('usableWeeks joins the default sayings only when usableYears is set', () => {
  const env = { WEEKS_TOKEN: TOKEN };
  const rabbit = { image: '/tmp/r.png', slot };
  assert.ok(!loadConfig(cfgFile({ ...good, rabbit }), env).rabbit!.sayings.includes('usableWeeks'));
  assert.equal(loadConfig(cfgFile({ ...good, usableYears: 75, rabbit }), env).rabbit!.sayings.at(-1), 'usableWeeks');
  assert.throws(() => loadConfig(cfgFile({ ...good, rabbit: { ...rabbit, sayings: ['percent', 'usableWeeks'] } }), env), /config: rabbit.sayings usableWeeks needs usableYears/);
});

const PICTURES = ['flight', 'tour', 'winter', 'alpe-dhuez', 'spring', 'suzuka', 'nyc-marathon', 'summer', 'nordschleife', 'streif', 'autumn', 'le-mans', 'track', 'lauberhorn'];

/** Gaps (in entries) between consecutive occurrences of the matching entries, wrapping round. */
function gaps(rot: string[], match: (v: string) => boolean): number[] {
  const at = rot.map((v, i) => (match(v) ? i : -1)).filter((i) => i >= 0);
  return at.map((i, n) => ((at[(n + 1) % at.length] - i + rot.length) % rot.length) || rot.length);
}

test('rotation defaults to every view: the sayings spread evenly among the pictures', () => {
  const env = { WEEKS_TOKEN: TOKEN };
  const sayings = ['percent', 'weekOver', 'lifeAsDay', 'toBirthday'];
  const c = loadConfig(cfgFile({ ...good, rabbit: { image: '/tmp/r.png', slot, sayings } }), env);
  assert.deepEqual([...c.rotation].sort(), [...sayings.map((x) => `rabbit:${x}`), ...PICTURES].sort());
  assert.deepEqual(c.rotation.filter((v) => !v.startsWith('rabbit:')), PICTURES); // pictures keep their order
  const g = gaps(c.rotation, (v) => v.startsWith('rabbit:'));
  assert.ok(Math.max(...g) - Math.min(...g) <= 1, JSON.stringify(c.rotation));
  // without a rabbit, the static image takes the sayings' place
  const plain = loadConfig(cfgFile(good), env).rotation;
  assert.deepEqual([...plain].sort(), ['static', ...PICTURES].sort());
});

test('an explicit rotation is checked entry by entry', () => {
  const env = { WEEKS_TOKEN: TOKEN };
  const rabbit = { image: '/tmp/r.png', slot };
  assert.deepEqual(loadConfig(cfgFile({ ...good, rabbit, rotation: ['flight', 'rabbit:percent', 'static'] }), env).rotation, ['flight', 'rabbit:percent', 'static']);
  for (const bad of [[], ['bogus'], ['rabbit:nope'], 'flight'] as unknown[]) {
    assert.throws(() => loadConfig(cfgFile({ ...good, rabbit, rotation: bad }), env), /config: rotation /, JSON.stringify(bad));
  }
  assert.throws(() => loadConfig(cfgFile({ ...good, rotation: ['rabbit:percent'] }), env), /config: rotation rabbit:percent needs a rabbit block/);
  assert.throws(() => loadConfig(cfgFile({ ...good, rabbit, rotation: ['rabbit:usableWeeks'] }), env), /config: rotation rabbit:usableWeeks needs usableYears/);
});

test('overrides pin a view to a week, keyed by its Monday', () => {
  const env = { WEEKS_TOKEN: TOKEN };
  const rabbit = { image: '/tmp/r.png', slot };
  assert.deepEqual(loadConfig(cfgFile({ ...good, rabbit, overrides: { '2026-12-07': 'flight' } }), env).overrides, { '2026-12-07': 'flight' });
  assert.deepEqual(loadConfig(cfgFile(good), env).overrides, {});
  assert.throws(() => loadConfig(cfgFile({ ...good, overrides: { '2026-12-08': 'flight' } }), env), /config: overrides 2026-12-08 must be a Monday/);
  assert.throws(() => loadConfig(cfgFile({ ...good, overrides: { 'soon': 'flight' } }), env), /config: overrides soon must be a Monday/);
  assert.throws(() => loadConfig(cfgFile({ ...good, overrides: { '2026-12-07': 'bogus' } }), env), /config: overrides 2026-12-07 has an unknown view/);
  assert.throws(() => loadConfig(cfgFile({ ...good, overrides: ['flight'] }), env), /config: overrides must be an object/);
});

const env = { WEEKS_TOKEN: TOKEN };

test('race block: legs read their GPX, transitions do not', () => {
  const c = loadConfig(cfgFile({ ...good, race: raceJson() }), env);
  const segs = c.race!.segments;
  assert.equal(segs.length, 5);
  assert.equal(segs[0].kind, 'leg');
  assert.deepEqual(segs[0].kind === 'leg' && segs[0].track, RACE_TRACKS.swim);
  assert.deepEqual(segs[1], { kind: 'transition', name: 'T1', minutes: 2 });
  assert.equal(segs[2].kind === 'leg' && segs[2].km, 90);
});

test('race caption defaults from horizonYears', () => {
  assert.equal(loadConfig(cfgFile({ ...good, race: raceJson() }), env).race!.caption, 'if your 100 years were this race');
  assert.equal(loadConfig(cfgFile({ ...good, horizonYears: 90, race: raceJson() }), env).race!.caption, 'if your 90 years were this race');
  assert.equal(loadConfig(cfgFile({ ...good, race: { ...raceJson(), caption: 'my race' } }), env).race!.caption, 'my race');
});

test('default rotation has the race only when a race is configured, as the last picture', () => {
  const rabbit = { image: '/tmp/r.png', slot, sayings: ['percent', 'weekOver', 'lifeAsDay', 'toBirthday'] };
  const rot = loadConfig(cfgFile({ ...good, rabbit, race: raceJson() }), env).rotation;
  assert.equal(rot.filter((v) => !v.startsWith('rabbit:')).at(-1), 'race');
  assert.equal(rot.filter((v) => v === 'race').length, 1);
  assert.ok(!loadConfig(cfgFile({ ...good, rabbit }), env).rotation.includes('race'));
});

test('race errors are clear at load', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mr-bad-'));
  const one = writeGpx(dir, 'one.gpx', [[8.8, 47.2]]);
  const flat = writeGpx(dir, 'flat.gpx', [[8.8, 47.2], [8.8, 47.2]]);
  const withSeg = (i: number, patch: object) => {
    const r = raceJson();
    r.segments[i] = { ...r.segments[i], ...patch };
    return { ...good, race: r };
  };
  const cases: [unknown, RegExp][] = [
    [withSeg(0, { gpx: join(dir, 'missing.gpx') }), /config: race\.segments\[0\]\.gpx could not be read/],
    [withSeg(0, { gpx: one }), /config: race\.segments\[0\]\.gpx needs a track of at least 2 points/],
    [withSeg(2, { gpx: flat }), /config: race\.segments\[2\]\.gpx has a track of zero length/],
    [withSeg(0, { km: 0 }), /config: race\.segments\[0\]\.km must be a positive number/],
    [withSeg(2, { km: undefined }), /config: race\.segments\[2\]\.km must be a positive number/],
    [withSeg(1, { minutes: -2 }), /config: race\.segments\[1\]\.minutes must be a positive number/],
    [withSeg(3, { name: '' }), /config: race\.segments\[3\]\.name must be a non-empty string/],
    [withSeg(0, { gpx: undefined }), /config: race\.segments\[0\] has km but no gpx/],
    [{ ...good, race: { segments: [{ name: 'T1', minutes: 2 }] } }, /config: race\.segments must have at least one leg/],
    [{ ...good, race: { segments: [] } }, /config: race\.segments must have at least one leg/],
    [{ ...good, race: [] }, /config: race must be an object/],
    [{ ...good, race: { ...raceJson(), caption: 7 } }, /config: race\.caption must be a non-empty string/],
  ];
  for (const [obj, re] of cases) assert.throws(() => loadConfig(cfgFile(obj), env), re, re.source);
});

test('race views need a race block', () => {
  assert.throws(() => loadConfig(cfgFile({ ...good, rotation: ['race'] }), env), /config: rotation race needs a race block/);
  assert.throws(() => loadConfig(cfgFile({ ...good, overrides: { '2026-12-07': 'race' } }), env), /config: overrides 2026-12-07 race needs a race block/);
  assert.deepEqual(loadConfig(cfgFile({ ...good, race: raceJson(), rotation: ['race', 'static'] }), env).rotation, ['race', 'static']);
});

test('skiWeeksPerWinter defaults to 1 and is checked', () => {
  assert.equal(loadConfig(cfgFile(good), env).skiWeeksPerWinter, 1);
  assert.equal(loadConfig(cfgFile({ ...good, skiWeeksPerWinter: 2 }), env).skiWeeksPerWinter, 2);
  for (const bad of [-1, 1.5, '2', 27]) assert.throws(() => loadConfig(cfgFile({ ...good, skiWeeksPerWinter: bad }), env), /config: skiWeeksPerWinter must be an integer 0-26/, String(bad));
});
