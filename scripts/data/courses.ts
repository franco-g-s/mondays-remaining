// Builds data/courses/<id>.json from a raw lines file ({ id: [lon, lat][] }), as fetched from
// OpenStreetMap (Overpass) and bacinger/f1-circuits; see data/courses/README.md for the ids.
// It orients each course (laps clockwise from a chosen start, climbs bottom-to-top, downhills
// top-to-bottom) and works out the screen rotation once, so the server never searches for it.
//   node scripts/data/courses.ts raw-courses.json nyc-marathon.gpx
import { readFileSync, writeFileSync } from 'node:fs';
import { geoLength, geoMercator } from 'd3-geo';
import { cutLine, lineKm, type LonLat } from '../../src/core/course.ts';
import { readGpx } from '../../src/core/race.ts';

const raw: Record<string, LonLat[]> = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const r6 = (c: LonLat[]) => c.map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6] as LonLat);
const signedArea = (c: LonLat[]) => c.reduce((s, p, i) => { const n = c[(i + 1) % c.length]; return s + (p[0] * n[1] - n[0] * p[1]); }, 0) / 2;
const clockwise = (c: LonLat[]) => (signedArea(c) > 0 ? [...c].reverse() : c);
const startAtSouth = (c: LonLat[]) => {
  const open = c.slice(0, -1);
  const bi = open.reduce((b, p, i) => (p[1] < open[b][1] ? i : b), 0);
  return [...open.slice(bi), ...open.slice(0, bi), open[bi]];
};
/** Metres m1..m2 of a line. */
const slice = (c: LonLat[], m1: number, m2: number) => {
  const L = lineKm(c) * 1000;
  const tail = cutLine(c, m1 / L).rest;
  return cutLine(tail, (Math.min(m2, L) - m1) / (L - m1)).done;
};
/** The screen rotation (degrees) that turns the line to run straight up (climb) or down (downhill). */
function angleFor(c: LonLat[], dir: 'up' | 'down'): number {
  const ls = { type: 'LineString' as const, coordinates: c };
  let best = Infinity, bestAng = 0;
  for (let ang = 0; ang < 360; ang++) {
    const pr = geoMercator().angle(ang).fitExtent([[0, 0], [1000, 1000]], ls);
    const s0 = pr(c[0])!, s1 = pr(c[c.length - 1])!, dy = s1[1] - s0[1];
    if ((dir === 'up' && dy >= 0) || (dir === 'down' && dy <= 0)) continue;
    let score = Math.abs(s1[0] - s0[0]) / Math.abs(dy);
    if (dir === 'down') {
      // the start must be the highest point on screen; then the finish as low as it can go
      const minY = Math.min(...c.map((p) => pr(p)![1]));
      if (s0[1] - minY > 20) continue;
      score = -dy;
    }
    if (score < best) { best = score; bestAng = ang; }
  }
  return bestAng;
}

// Alpe d'Huez: bends detected on the OSRM route (metres from the route start), 20 of the official 21.
const ALPE_BENDS = [2685, 3375, 3570, 3840, 4200, 5070, 5430, 6180, 6645, 7140, 7740, 8280, 8880, 9855, 10515, 11295, 12135, 12585, 13110, 13995];
const a0 = ALPE_BENDS[0] - 300;
const alpe = slice(raw.alpe, a0, ALPE_BENDS[ALPE_BENDS.length - 1] + 250);

const OSM = { source: 'OpenStreetMap contributors', licence: 'ODbL 1.0' };
const courses: any[] = [
  { id: 'alpe-dhuez', name: 'Alpe d’Huez', caption: 'Alpe d’Huez', kind: 'climb', coords: alpe, angle: angleFor(alpe, 'up'), bends: { at: ALPE_BENDS.map((m) => m - a0), official: 21 }, source: 'OSRM route over OpenStreetMap roads', licence: 'ODbL 1.0' },
  { id: 'suzuka', name: 'Suzuka', caption: 'a lap of Suzuka', kind: 'lap', coords: raw.suzuka, officialKm: 5.807, overpass: true, source: 'bacinger/f1-circuits', licence: 'MIT' },
  { id: 'nordschleife', name: 'Nürburgring Nordschleife', caption: 'the Nordschleife', kind: 'lap', coords: clockwise(startAtSouth(raw.nords)), officialKm: 20.832, ...OSM },
  { id: 'le-mans', name: '24 Heures du Mans', caption: 'Le Mans', kind: 'time', coords: clockwise(raw.lemans), ...OSM },
  { id: 'streif', name: 'Streif, Kitzbühel', caption: 'the Streif', kind: 'downhill', coords: raw.streif, angle: angleFor(raw.streif, 'down'), officialM: 3312, ...OSM },
  { id: 'lauberhorn', name: 'Lauberhorn, Wengen', caption: 'the Lauberhorn', kind: 'downhill', coords: raw.lauberhorn, angle: angleFor(raw.lauberhorn, 'down'), officialM: 4455, ...OSM },
];
// NYC: a recorded route, so smooth the GPS jitter (centred mean over 25 points, ~100 m), keep every 4th.
const g = readGpx(readFileSync(process.argv[3], 'utf8')), nyc: LonLat[] = [];
for (let i = 0; i < g.length; i += 4) {
  let a = 0, b = 0, n = 0;
  for (let j = Math.max(0, i - 12); j <= Math.min(g.length - 1, i + 12); j++) { a += g[j][0]; b += g[j][1]; n++; }
  nyc.push([a / n, b / n]);
}
nyc[0] = g[0]; nyc[nyc.length - 1] = g[g.length - 1];
courses.push({
  id: 'nyc-marathon', name: '', caption: 'the New York marathon', kind: 'marathon', coords: nyc, officialKm: 42.195,
  // boroughs by the official mile marks: Staten Island to mile 2, Brooklyn to 13.1, Queens to 15.9, Manhattan to 20, the Bronx to 21
  stretches: [[3.2, 'Staten Island'], [21.1, 'Brooklyn'], [25.6, 'Queens'], [32.2, 'Manhattan'], [33.8, 'the Bronx'], [42.2, 'Manhattan']],
  labels: [[0, 'Staten Island', -1], [12, 'Brooklyn', 1], [23.2, 'Queens', 1], [28, 'Manhattan', 1], [33, 'Bronx', 1]],
  ends: true, source: 'a Strava route export of the course', licence: 'see README',
} as any);
for (const c of courses) {
  writeFileSync(`data/courses/${c.id}.json`, JSON.stringify({ ...c, coords: r6(c.coords as LonLat[]) }) + '\n');
  console.log(c.id, (c.coords as LonLat[]).length, 'points', lineKm(c.coords as LonLat[]).toFixed(2), 'km', 'angle' in c ? `angle ${c.angle}` : '');
}
void geoLength;
