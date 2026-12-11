// Personal settings live outside the repo: a JSON file (path in
// MONDAYS_CONFIG) plus the secret URL token in the environment.
import { readFileSync } from 'node:fs';
import { civilFromDayNumber, dayNumber, mondayOf, type CivilDate } from './core/weeks.ts';
import { resolveZone } from './core/tz.ts';
import { SAYING_IDS, type SayingId } from './core/sayings.ts';
import { readGpx, trackKm, type RaceSegment } from './core/race.ts';
import type { Slot } from './render/rabbit.ts';
import { allViews, findView, knownIds, PICTURE_ORDER } from './views/registry.ts';

export type RabbitConfig = { image: string; slot: Slot; sayings: SayingId[] };
export type RaceConfig = { caption: string; segments: RaceSegment[] };
/** One home view per week, in order: an id from the view registry (src/views/registry.ts). */
export type ViewId = string;

export type Config = {
  birthDate: CivilDate;
  horizonYears: number;
  defaultTimeZone: string;
  homeStaticImage: string;
  port: number;
  token: string;
  rabbit?: RabbitConfig;
  race?: RaceConfig;
  sleepFile?: string;
  usableYears?: number;
  /** Weeks of skiing in a winter, for the winter view (default 1). */
  skiWeeksPerWinter: number;
  rotation: ViewId[];
  /** A view pinned to one week, keyed by that week's Monday (YYYY-MM-DD); wins over the rotation. */
  overrides: Record<string, ViewId>;
};

function fail(field: string, why: string): never {
  throw new Error(`config: ${field} ${why}`);
}

function parseDate(s: unknown): CivilDate {
  const m = typeof s === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) fail('birthDate', 'must be YYYY-MM-DD');
  const c = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  const back = civilFromDayNumber(dayNumber(c));
  if (back.y !== c.y || back.m !== c.m || back.d !== c.d) fail('birthDate', 'is not a real date');
  return c;
}

function parseRabbit(r: unknown, usableYears: number | undefined): RabbitConfig {
  if (r === null || typeof r !== 'object' || Array.isArray(r)) fail('rabbit', 'must be an object');
  const o = r as Record<string, unknown>;
  if (typeof o.image !== 'string' || o.image === '') fail('rabbit.image', 'must be a file path');
  const sl = o.slot;
  if (sl === null || typeof sl !== 'object' || Array.isArray(sl)) fail('rabbit.slot', 'must be an object with cx, cy, rx, ry, rotation, textOffsetY, up');
  const so = sl as Record<string, unknown>;
  const num = (k: string): number => {
    const v = so[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) fail(`rabbit.slot.${k}`, 'must be a number');
    return v;
  };
  const slot: Slot = { cx: num('cx'), cy: num('cy'), rx: num('rx'), ry: num('ry'), rotation: num('rotation'), textOffsetY: num('textOffsetY'), up: num('up') };
  if (slot.rx <= 0) fail('rabbit.slot.rx', 'must be a positive number');
  if (slot.ry <= 0) fail('rabbit.slot.ry', 'must be a positive number');
  // The 140x110 text box only fits inside the face circle for offsets up to about 0.16.
  if (slot.textOffsetY < -0.15 || slot.textOffsetY > 0.15) fail('rabbit.slot.textOffsetY', 'must be between -0.15 and 0.15');
  let sayings: SayingId[] = SAYING_IDS.filter((id) => id !== 'usableWeeks' || usableYears !== undefined);
  if (o.sayings !== undefined) {
    const list = o.sayings;
    const known = new Set<string>(SAYING_IDS);
    const ok = Array.isArray(list) && list.length >= 2 && list.every((x) => typeof x === 'string' && known.has(x)) && new Set(list).size === list.length;
    if (!ok) fail('rabbit.sayings', `must list at least 2 different known sayings (${SAYING_IDS.join(', ')})`);
    sayings = list as SayingId[];
    if (usableYears === undefined && sayings.includes('usableWeeks')) fail('rabbit.sayings', 'usableWeeks needs usableYears');
  }
  return { image: o.image, slot, sayings };
}

// A leg has a GPX track (and km); a transition only takes time.
function parseRace(r: unknown, horizonYears: number): RaceConfig {
  if (r === null || typeof r !== 'object' || Array.isArray(r)) fail('race', 'must be an object with segments');
  const o = r as Record<string, unknown>;
  let caption = `if your ${horizonYears} years were this race`;
  if (o.caption !== undefined) {
    if (typeof o.caption !== 'string' || o.caption === '') fail('race.caption', 'must be a non-empty string');
    caption = o.caption;
  }
  const list = Array.isArray(o.segments) ? o.segments : [];
  const segments = list.map((x: unknown, i: number): RaceSegment => {
    const at = `race.segments[${i}]`;
    if (x === null || typeof x !== 'object' || Array.isArray(x)) fail(at, 'must be an object');
    const so = x as Record<string, unknown>;
    if (typeof so.name !== 'string' || so.name === '') fail(`${at}.name`, 'must be a non-empty string');
    const positive = (k: string): number => {
      const v = so[k];
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) fail(`${at}.${k}`, 'must be a positive number');
      return v;
    };
    const minutes = positive('minutes');
    if (so.gpx === undefined) {
      // A forgotten or misspelt gpx must not quietly turn a leg into a transition.
      if (so.km !== undefined) fail(at, 'has km but no gpx (a leg needs both; a transition has neither)');
      return { kind: 'transition', name: so.name, minutes };
    }
    const km = positive('km');
    if (typeof so.gpx !== 'string' || so.gpx === '') fail(`${at}.gpx`, 'must be a file path');
    let xml: string;
    try {
      xml = readFileSync(so.gpx, 'utf8');
    } catch (e) {
      fail(`${at}.gpx`, `could not be read: ${(e as Error).message}`);
    }
    const track = readGpx(xml);
    if (track.length < 2) fail(`${at}.gpx`, 'needs a track of at least 2 points');
    if (!(trackKm(track) > 0)) fail(`${at}.gpx`, 'has a track of zero length');
    return { kind: 'leg', name: so.name, km, minutes, track };
  });
  if (!segments.some((s) => s.kind === 'leg')) fail('race.segments', 'must have at least one leg (a segment with km and gpx)');
  return { caption, segments };
}

/**
 * Every view this config can show, one per week: the rabbit's sayings (or the static image without
 * a rabbit) spread evenly among the pictures, which keep PICTURE_ORDER.
 */
function defaultRotation(cfg: Config): ViewId[] {
  const sayings: ViewId[] = cfg.rabbit ? cfg.rabbit.sayings.map((id) => `rabbit:${id}`) : ['static'];
  const rank = (id: string) => (PICTURE_ORDER.includes(id) ? PICTURE_ORDER.indexOf(id) : PICTURE_ORDER.length);
  const pictures = allViews().filter((v) => v.picture && v.id !== 'static' && v.unavailable(cfg) === null).map((v) => v.id).sort((a, b) => rank(a) - rank(b));
  const n = sayings.length + pictures.length, out: ViewId[] = [];
  // a Bresenham walk: entry i is a saying whenever the running share of sayings ticks over
  for (let i = 0, si = 0, pi = 0; i < n; i++) {
    const saying = Math.floor(((i + 1) * sayings.length) / n) > Math.floor((i * sayings.length) / n);
    out.push(saying ? sayings[si++] : pictures[pi++]);
  }
  return out;
}

function checkView(field: string, v: unknown, cfg: Config): ViewId {
  const view = typeof v === 'string' ? findView(v) : undefined;
  if (!view) fail(field, `has an unknown view ${JSON.stringify(v)} (${knownIds()})`);
  const why = view.unavailable(cfg);
  if (why) fail(field, `${view.id} ${why}`);
  return view.id;
}

function parseRotation(r: unknown, cfg: Config): ViewId[] {
  if (!Array.isArray(r) || r.length === 0) fail('rotation', `must be a non-empty list of views (${knownIds()})`);
  return r.map((v) => checkView('rotation', v, cfg));
}

function parseOverrides(o: unknown, cfg: Config): Record<string, ViewId> {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) fail('overrides', 'must be an object of Monday (YYYY-MM-DD) to view');
  const out: Record<string, ViewId> = {};
  for (const [day, v] of Object.entries(o)) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    const c = m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null;
    const n = c ? dayNumber(c) : NaN;
    const real = c !== null && (({ y, m: mo, d }) => y === c.y && mo === c.m && d === c.d)(civilFromDayNumber(n));
    if (!real || mondayOf(n) !== n) fail('overrides', `${day} must be a Monday (YYYY-MM-DD)`);
    out[day] = checkView(`overrides ${day}`, v, cfg);
  }
  return out;
}

export function loadConfig(path: string | undefined, env: NodeJS.ProcessEnv): Config {
  if (!path) fail('path', 'missing (set MONDAYS_CONFIG)');
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    fail('file', `could not be read as JSON: ${(e as Error).message}`);
  }
  const token = env.WEEKS_TOKEN ?? '';
  if (token.length < 32) fail('WEEKS_TOKEN', 'must be set in the environment and at least 32 characters');
  const horizonYears = raw.horizonYears ?? 100;
  if (!Number.isInteger(horizonYears) || (horizonYears as number) < 1 || (horizonYears as number) > 150) fail('horizonYears', 'must be an integer 1-150');
  // The server passes the default straight to Intl as an IANA id, so a fixed offset ("UTC+08:00"),
  // which a request's tz may use, is refused here; the canonical spelling is stored.
  const tzZone = typeof raw.defaultTimeZone === 'string' && raw.defaultTimeZone !== '' ? resolveZone(raw.defaultTimeZone, 'UTC') : null;
  if (tzZone === null || tzZone.usedFallback || tzZone.zone.kind !== 'iana') fail('defaultTimeZone', 'must be a valid IANA time zone');
  const defaultTimeZone = tzZone.zone.id;
  if (typeof raw.homeStaticImage !== 'string' || raw.homeStaticImage === '') fail('homeStaticImage', 'must be a file path');
  const port = raw.port;
  if (!Number.isInteger(port) || (port as number) < 1 || (port as number) > 65535) fail('port', 'must be an integer 1-65535');
  const cfg: Config = { birthDate: parseDate(raw.birthDate), horizonYears: horizonYears as number, defaultTimeZone, homeStaticImage: raw.homeStaticImage, port: port as number, token, skiWeeksPerWinter: 1, rotation: [], overrides: {} };
  if (raw.sleepFile !== undefined) {
    if (typeof raw.sleepFile !== 'string' || raw.sleepFile === '') fail('sleepFile', 'must be a file path');
    cfg.sleepFile = raw.sleepFile;
  }
  if (raw.usableYears !== undefined) {
    const u = raw.usableYears;
    if (!Number.isInteger(u) || (u as number) < 1 || (u as number) > 100) fail('usableYears', 'must be an integer 1-100');
    cfg.usableYears = u as number;
  }
  if (raw.skiWeeksPerWinter !== undefined) {
    const w = raw.skiWeeksPerWinter;
    if (!Number.isInteger(w) || (w as number) < 0 || (w as number) > 26) fail('skiWeeksPerWinter', 'must be an integer 0-26');
    cfg.skiWeeksPerWinter = w as number;
  }
  if (raw.rabbit !== undefined) cfg.rabbit = parseRabbit(raw.rabbit, cfg.usableYears);
  if (raw.race !== undefined) cfg.race = parseRace(raw.race, cfg.horizonYears);
  cfg.rotation = raw.rotation === undefined ? defaultRotation(cfg) : parseRotation(raw.rotation, cfg);
  if (raw.overrides !== undefined) cfg.overrides = parseOverrides(raw.overrides, cfg);
  return cfg;
}
