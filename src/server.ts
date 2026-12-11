// Renders the wallpapers on request. Bound to localhost; the tunnel exposes it.
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import type { Config, ViewId } from './config.ts';
import { findView } from './views/registry.ts';
import { resolveZone, localToday, zoneLabel } from './core/tz.ts';
import { renderLockSvg } from './render/lock.ts';
import { svgToPng } from './render/png.ts';
import { lifeStats, civilFromDayNumber, mondayOf, dayNumber } from './core/weeks.ts';
import type { CivilDate } from './core/weeks.ts';

const DEFAULT = { width: 1179, height: 2556 };
const LIMITS = { width: [100, 4000], height: [100, 6000] } as const;
// The area is capped too: each side alone allowed a 24 MP render (seconds of CPU, ~96 MB raster).
// 6 MP covers the largest phones (1320x2868) and a 13-inch iPad (2064x2752).
const MAX_PIXELS = 6_000_000;

function iso(c: CivilDate): string {
  return `${c.y}-${String(c.m).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
}

function tokenMatches(given: string, token: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

function size(q: URLSearchParams, key: 'width' | 'height'): number | null {
  const v = q.get(key);
  if (v === null) return DEFAULT[key];
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return n >= LIMITS[key][0] && n <= LIMITS[key][1] ? n : null;
}

// iOS Shortcuts report the screen in points (402x874 on a 3x iPhone). No phone is under 600 px
// wide, so a width below that is taken as points and multiplied by 3 unless `scale` says otherwise.
const POINTS_BELOW = 600;
function pixelSize(q: URLSearchParams): { width: number; height: number } | null {
  let w = size(q, 'width');
  let h = size(q, 'height');
  if (w === null || h === null) return null;
  // Portrait only: a phone held sideways can report its screen the other way round, and resvg aborts
  // the whole process on some very wide images (no try/catch stops that). Swap a landscape size.
  if (w > h) [w, h] = [h, w];
  const rawScale = q.get('scale');
  if (rawScale !== null && !/^[1-4]$/.test(rawScale)) return null;
  const scale = rawScale !== null ? Number(rawScale) : q.has('width') && w < POINTS_BELOW ? 3 : 1;
  const width = w * scale;
  const height = h * scale;
  const ok = width >= LIMITS.width[0] && width <= LIMITS.width[1] && height >= LIMITS.height[0] && height <= LIMITS.height[1] && width * height <= MAX_PIXELS;
  return ok ? { width, height } : null;
}

export function createServer(cfg: Config, deps: { now?: () => Date; log?: (line: string) => void } = {}): http.Server {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? ((l: string) => console.log(l));
  return http.createServer((req, res) => {
    const started = Date.now();
    // A malformed request target (e.g. `//:99999/x`) makes `new URL` throw; that must be a 404, not a crash.
    const url = URL.parse(req.url ?? '/', 'http://localhost') ?? new URL('http://localhost/<malformed>');
    const safePath = url.pathname.split(cfg.token).join('<token>');
    const send = (status: number, type: string, body: string | Buffer, extra = '') => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(body);
      log(`${req.method} ${safePath} ${extra}${status} ${Date.now() - started}ms`);
    };
    if (req.method !== 'GET') return send(404, 'text/plain', 'not found');
    if (url.pathname === '/healthz') return send(200, 'text/plain', 'ok');
    const [, token = '', file = '', ...rest] = url.pathname.split('/');
    if (rest.length > 0 || !tokenMatches(token, cfg.token) || (file !== 'lock.png' && file !== 'home.png')) {
      return send(404, 'text/plain', 'not found');
    }
    const px = pixelSize(url.searchParams);
    if (px === null) return send(400, 'text/plain', 'bad size');
    const { width, height } = px;
    const rawTz = url.searchParams.get('tz');
    const { zone, usedFallback } = resolveZone(rawTz, cfg.defaultTimeZone);
    const today = localToday(now(), zone);
    const tzShown = rawTz === null ? '-' : JSON.stringify(rawTz.slice(0, 64)); // JSON-escaped: no log injection
    const extra = `${width}x${height} today=${iso(today)} zone=${zoneLabel(zone)} usedFallback=${usedFallback} tz=${tzShown} `;
    let shown = extra;
    try {
      let body: Buffer;
      if (file === 'lock.png') {
        body = svgToPng(renderLockSvg({ width, height, birth: cfg.birthDate, today, usableYears: cfg.usableYears, stamp: `${iso(today)} ${zoneLabel(zone)}` }), width);
      } else {
        const stats = lifeStats(cfg.birthDate, cfg.horizonYears, today);
        const asked = url.searchParams.get('view');
        if (asked !== null && !(cfg.rotation as string[]).includes(asked)) return send(400, 'text/plain', 'unknown view', extra);
        // view= previews a view from the rotation; otherwise this week's override or rotation entry
        const monday = iso(civilFromDayNumber(mondayOf(dayNumber(today))));
        const view = asked !== null ? (asked as ViewId) : cfg.overrides[monday] ?? cfg.rotation[stats.weeksLived % cfg.rotation.length];
        const v = findView(view)!; // loadConfig only lets known, available views into the rotation and overrides
        shown = `${extra}view=${v.logAs ?? v.id} `;
        body = v.render({ width, height, cfg, today, fraction: stats.fraction, weeksLived: stats.weeksLived });
      }
      return send(200, 'image/png', body, shown);
    } catch (e) {
      log(`render error: ${(e as Error).message}`);
      return send(500, 'text/plain', 'render failed', shown);
    }
  });
}
