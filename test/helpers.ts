import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { svgToPng } from '../src/render/png.ts';
import type { Config } from '../src/config.ts';
import { createServer } from '../src/server.ts';

export const TOKEN = 'testtoken_' + 'a'.repeat(32);

export function testConfig(): Config {
  const dir = mkdtempSync(join(tmpdir(), 'mr-srv-'));
  const homeStaticImage = join(dir, 'home.png');
  writeFileSync(homeStaticImage, svgToPng('<svg xmlns="http://www.w3.org/2000/svg" width="92" height="200"><rect width="92" height="200" fill="#555"/></svg>', 92));
  return { birthDate: { y: 1999, m: 3, d: 3 }, horizonYears: 100, defaultTimeZone: 'Europe/Zurich', homeStaticImage, port: 0, token: TOKEN, skiWeeksPerWinter: 1, rotation: ['static'], overrides: {} };
}

export async function startServer(cfg: Config, now = () => new Date('2026-12-13T22:30:00Z')): Promise<{ base: string; logs: string[]; server: Server }> {
  const logs: string[] = [];
  const server = createServer(cfg, { now, log: (l) => logs.push(l) });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const { port } = server.address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, logs, server };
}

export const TEST_SLOT = { cx: 780, cy: 1087, rx: 80.6, ry: 96.9, rotation: 30.2, textOffsetY: -0.12, up: 10 };

const SAYINGS = ['mondaysLeft', 'percent', 'weekOver', 'lifeAsWeek', 'lifeAsDay', 'toBirthday', 'daysLeftInYear', 'wakingWeeks'] as const;

/** A config with a rabbit view on a synthetic 1206x2622 image (grey with a light dial). */
export function rabbitConfig(): Config {
  const base = testConfig();
  const dir = mkdtempSync(join(tmpdir(), 'mr-rab-'));
  const image = join(dir, 'rabbit.png');
  const s = TEST_SLOT;
  writeFileSync(image, svgToPng(`<svg xmlns="http://www.w3.org/2000/svg" width="1206" height="2622"><rect width="1206" height="2622" fill="#777"/>`
    + `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" transform="rotate(${s.rotation} ${s.cx} ${s.cy})" fill="#ddd"/></svg>`, 1206));
  return { ...base, rabbit: { image, slot: { ...TEST_SLOT }, sayings: [...SAYINGS] }, rotation: SAYINGS.map((s) => `rabbit:${s}` as const) };
}

/** A minimal GPX 1.1 track at `dir/name`; returns its path. */
export function writeGpx(dir: string, name: string, pts: [number, number][]): string {
  const p = join(dir, name);
  writeFileSync(p, `<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>${pts.map(([lon, lat]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg></trk></gpx>`);
  return p;
}

/** Made-up tracks: the swim a short line, the bike a large loop, the run a smaller one. */
export const RACE_TRACKS: Record<'swim' | 'bike' | 'run', [number, number][]> = {
  swim: [[8.80, 47.20], [8.805, 47.203], [8.81, 47.20]],
  bike: [[8.80, 47.20], [8.95, 47.22], [8.90, 47.30], [8.82, 47.26], [8.80, 47.20]],
  run: [[8.80, 47.20], [8.84, 47.21], [8.83, 47.24], [8.80, 47.20]],
};

/** The race block as JSON (70.3 distances, an example set of splits) with GPX files in a tmpdir. */
export function raceJson(): { segments: object[] } {
  const dir = mkdtempSync(join(tmpdir(), 'mr-race-'));
  const gpx = (k: keyof typeof RACE_TRACKS) => writeGpx(dir, `${k}.gpx`, RACE_TRACKS[k]);
  return {
    segments: [
      { name: 'swim', km: 1.9, minutes: 38, gpx: gpx('swim') },
      { name: 'T1', minutes: 2 },
      { name: 'bike', km: 90, minutes: 170, gpx: gpx('bike') },
      { name: 'T2', minutes: 2 },
      { name: 'run', km: 21.1, minutes: 105, gpx: gpx('run') },
    ],
  };
}

/** testConfig with a race (70.3 distances, example splits, made-up tracks) and race in the rotation. */
export function raceConfig(): Config {
  const leg = (name: 'swim' | 'bike' | 'run', km: number, minutes: number) => ({ kind: 'leg' as const, name, km, minutes, track: RACE_TRACKS[name] });
  return {
    ...testConfig(),
    race: {
      caption: 'if your 100 years were this race',
      segments: [leg('swim', 1.9, 38), { kind: 'transition', name: 'T1', minutes: 2 }, leg('bike', 90, 170), { kind: 'transition', name: 'T2', minutes: 2 }, leg('run', 21.1, 105)],
    },
    rotation: ['static', 'race'],
  };
}
