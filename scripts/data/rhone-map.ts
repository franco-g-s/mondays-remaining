// Builds data/seasons/rhone-map.json, the autumn view's static map of the Rhône Glacier, from
//   data/seasons/rhone-dem.json        a 64 x 64 elevation grid (Copernicus DEM via the Open-Meteo
//                                      elevation API) around the glacier
//   data/seasons/rhone-outlines.geojson GLAMOS outlines of 1850 and 2023
// The output is finished SVG path data in design pixels (1179 x 2556 page), so the server draws the
// map without d3-contour (a devDependency used only here).
//   node scripts/data/rhone-map.ts
//
// The terrain is the DEM upsampled 4x, blurred and contoured every 100 m. Each outline is the
// rasterised GLAMOS polygon, blurred and contoured at one half, specks dropped. The 2050 and 2070
// rings are an approximation of shape: the 2023 ice above the elevation that leaves the area OGGM
// v1.6.3 projects under SSP2-4.5 (median of its GCMs) for RGI60-11.01238, as a share of 2024.
import { readFileSync, writeFileSync } from 'node:fs';
import { contours } from 'd3-contour';
import { geoPath, geoIdentity } from 'd3-geo';

/** OGGM SSP2-4.5 median glacier area as a share of 2024 (from the OGGM per-glacier projection CSV). */
const AREA_SHARE = { 2050: 0.73, 2070: 0.34 } as const;

// Where the map sits on the 1179 x 2556 page.
const S = 700, CX = 590, CY = 870;

type Grid = Float64Array;
const D: { N: number; lon0: number; lat0: number; dlon: number; dlat: number; elev: number[] } = JSON.parse(readFileSync('data/seasons/rhone-dem.json', 'utf8'));
const OUT = JSON.parse(readFileSync('data/seasons/rhone-outlines.geojson', 'utf8'));
const N0 = D.N, up = 4, n = (N0 - 1) * up + 1;

function blur(A: Grid, sig: number): Grid {
  const r = Math.ceil(sig * 3), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sig * sig)));
  const pass = (src: Grid, horiz: boolean) => {
    const dst = new Float64Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let s = 0, w = 0;
      for (let q = -r; q <= r; q++) {
        const ii = horiz ? i + q : i, jj = horiz ? j : j + q;
        if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
        s += src[jj * n + ii] * k[q + r]; w += k[q + r];
      }
      dst[j * n + i] = s / w;
    }
    return dst;
  };
  return pass(pass(A, true), false);
}

// bilinear upsampling of the DEM
const E = new Float64Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const gj = j / up, gi = i / up, j0 = Math.min(Math.floor(gj), N0 - 2), i0 = Math.min(Math.floor(gi), N0 - 2), v = gj - j0, u = gi - i0;
  const at = (a: number, b: number) => D.elev[a * N0 + b];
  E[j * n + i] = (1 - v) * ((1 - u) * at(j0, i0) + u * at(j0, i0 + 1)) + v * ((1 - u) * at(j0 + 1, i0) + u * at(j0 + 1, i0 + 1));
}
const Es = blur(E, 3.2);

// rasterise an outline (all rings, even-odd) onto the grid by scanline
const lonAt = (i: number) => D.lon0 - D.dlon + (2 * D.dlon * i) / (n - 1), latAt = (j: number) => D.lat0 + D.dlat - (2 * D.dlat * j) / (n - 1);
function raster(f: { geometry: { coordinates: unknown } }): Grid {
  const M = new Float64Array(n * n), rings: number[][][] = [];
  const walk = (c: any): void => { if (typeof c[0][0] === 'number') rings.push(c); else c.forEach(walk); };
  walk(f.geometry.coordinates);
  for (let j = 0; j < n; j++) {
    const la = latAt(j), xs: number[] = [];
    for (const rg of rings) for (let q = 0; q < rg.length - 1; q++) {
      const [x1, y1] = rg[q], [x2, y2] = rg[q + 1];
      if ((y1 > la) !== (y2 > la)) xs.push(x1 + ((la - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) for (let i = 0; i < n; i++) { const lo = lonAt(i); if (lo >= xs[q] && lo < xs[q + 1]) M[j * n + i] = 1; }
  }
  return M;
}
const byYear = (y: number) => OUT.features.find((f: { properties: { year: number } }) => f.properties.year === y);
const M1850 = raster(byYear(1850)), M2023 = raster(byYear(2023));

/** The 2023 ice above the elevation that leaves `frac` of its area. */
function future(frac: number): Grid {
  const els: number[] = [];
  for (let q = 0; q < n * n; q++) if (M2023[q]) els.push(E[q]);
  els.sort((a, b) => a - b);
  const thr = els[Math.floor((1 - frac) * els.length)], F = new Float64Array(n * n);
  for (let q = 0; q < n * n; q++) F[q] = M2023[q] && E[q] >= thr ? 1 : 0;
  return F;
}

const X0 = CX - S / 2, Y0 = CY - S / 2 + 34;
const gpath = geoPath(geoIdentity().scale(S / (n - 1)).translate([X0, Y0])).digits(1);
const cs = contours().size([n, n]);
const path = (g: any) => gpath(g) ?? '';

/** A smooth outline: blur the mask, contour at one half, keep outer rings of 40+ points. */
function outline(M: Grid) {
  const c = cs.thresholds([0.5])(Array.from(blur(M, 2.2)))[0];
  c.coordinates = c.coordinates.filter((poly) => poly[0].length > 40).map((poly) => [poly[0]]);
  return c;
}
const toPx = ([i, j]: number[]) => [X0 + (i * S) / (n - 1), Y0 + (j * S) / (n - 1)];
/** The outline's lowest point on screen, where its label goes. */
function bottom(c: ReturnType<typeof outline>): [number, number] {
  let b = [0, -1];
  for (const poly of c.coordinates) for (const ring of poly) for (const p of ring) if (p[1] > b[1]) b = p;
  const [x, y] = toPx(b);
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}

const rings = { 1850: outline(M1850), 2023: outline(M2023), 2050: outline(future(AREA_SHARE[2050])), 2070: outline(future(AREA_SHARE[2070])) };
const thr: number[] = [];
for (let h = 1400; h <= 3700; h += 100) thr.push(h);
const terrain = cs.thresholds(thr)(Array.from(Es)).map((c) => ({ m: c.value, d: path(c) })).filter((c) => c.d);

const map = {
  source: 'Copernicus DEM (Open-Meteo elevation API); GLAMOS outlines 1850 and 2023; 2050/2070 from OGGM v1.6.3 SSP2-4.5 median area',
  center: [CX, CY], radius: 310,
  terrain,
  outlines: Object.fromEntries(Object.entries(rings).map(([y, c]) => [y, path(c)])),
  labels: Object.fromEntries(Object.entries(rings).map(([y, c]) => [y, bottom(c)])),
};
writeFileSync('data/seasons/rhone-map.json', JSON.stringify(map) + '\n');
console.log(`terrain ${terrain.length} contours, ${(JSON.stringify(map).length / 1024).toFixed(0)} KB`);
