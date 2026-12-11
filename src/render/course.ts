// A course drawn as one line: the part behind you white, the rest grey, a dot where you are.
// Laps keep north up; climbs are turned to run up the screen and downhills down it.
import { geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import { cutLine, courseText, type Course, type LonLat } from '../core/course.ts';
import { stage, page, textBlock, marker, text, yearsCaption, COLORS, f1, type Stage } from './stage.ts';
import { svgToPng } from './png.ts';

// Design-pixel boxes the line is fitted into.
const BOX = { lap: [330, 560, 850, 1220], climb: [330, 560, 850, 1220], time: [330, 560, 850, 1220], downhill: [300, 470, 880, 1230], marathon: [330, 540, 850, 1230] } as const;

function projection(st: Stage, c: Course): GeoProjection {
  const [x0, y0, x1, y1] = BOX[c.kind];
  return geoMercator().angle(c.angle ?? 0).fitExtent([[st.x(x0), st.y(y0)], [st.x(x1), st.y(y1)]], { type: 'LineString', coordinates: c.coords });
}

const cross = (a: number[], b: number[], c: number[], d: number[]) => {
  const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (!den) return false;
  const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
  const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
  return t > 0 && t < 1 && u > 0 && u < 1;
};

export function renderCourseSvg(o: { width: number; height: number; fraction: number; course: Course; horizonYears?: number }): string {
  const st = stage(o.width, o.height), c = o.course, k = st.k;
  const proj = projection(st, c);
  const path = geoPath(proj).digits(1);
  const d = (pts: LonLat[]) => path({ type: 'LineString', coordinates: pts }) ?? '';
  const lw = (c.kind === 'climb' || c.kind === 'downhill' ? 4.5 : 5) * k;
  const line = (pts: LonLat[], color: string, w = lw, cap = 'round') => `<path d="${d(pts)}" fill="none" stroke="${color}" stroke-width="${w.toFixed(2)}" stroke-linejoin="round" stroke-linecap="${cap}"/>`;
  const { done, rest, at, index } = cutLine(c.coords, o.fraction);
  let s = line(rest, COLORS.ahead) + line(done, COLORS.done, lw + 0.5 * k);
  if (c.overpass) {
    // A figure-eight: redraw the later pass over the earlier one, with a black gap either side.
    const P = c.coords.map((p) => proj(p)!);
    let j = -1;
    for (let i = 0; i < P.length - 1 && j < 0; i++) for (let q = i + 3; q < P.length - 1; q++) if (cross(P[i], P[i + 1], P[q], P[q + 1])) { j = q; break; }
    if (j >= 0) {
      const lo = Math.max(0, j - 3), hi = Math.min(c.coords.length, j + 5), seg = c.coords.slice(lo, hi);
      s += line(seg, '#000', lw + 14 * k, 'butt');
      if (index <= lo) s += line(seg, COLORS.ahead, lw);
      else if (index >= hi) s += line(seg, COLORS.done, lw);
      else s += line([...c.coords.slice(lo, index), at], COLORS.done, lw) + line([at, ...c.coords.slice(index, hi)], COLORS.ahead, lw); // the dot is on the bridge
    }
  }
  const [mx, my] = proj(at)!;
  s += marker(st, mx, my);
  if (c.ends) {
    const [sx, sy] = proj(c.coords[0])!, [fx, fy] = proj(c.coords[c.coords.length - 1])!;
    s += text('start', sx, sy + 30 * k, 21 * k, COLORS.last) + text('finish', fx - 18 * k, fy, 21 * k, COLORS.last, 'end');
  }
  const L = c.officialKm ?? 0;
  for (const [km, name, side] of c.labels ?? []) {
    const [x, y] = proj(cutLine(c.coords, km / L).at)!;
    s += text(name, x + side * 22 * k, y, 21 * k, '#4a4a4a', side > 0 ? 'start' : 'end');
  }
  const { head, sub } = courseText(c, o.fraction);
  return page(st, s + textBlock(st, head, sub, c.name), yearsCaption(o.horizonYears ?? 100, c.caption));
}

export function renderCoursePng(o: { width: number; height: number; fraction: number; course: Course; horizonYears?: number }): Buffer {
  return svgToPng(renderCourseSvg(o), o.width);
}

/** 400 m, one lap of a standard track in lane 1, anticlockwise from the finish line. */
export function renderTrackSvg(o: { width: number; height: number; fraction: number; horizonYears?: number }): string {
  const st = stage(o.width, o.height), k = st.k;
  const S = 84.39, RK = 36.5, R1 = 36.8, LANE = 1.22, m = 3.8 * k; // metres; px per metre
  const cx = st.W / 2, cy = st.y(890), top = cy - (S / 2) * m, bot = cy + (S / 2) * m, rp = R1 * m;
  const bend = Math.PI * R1, f = Math.min(1, Math.max(0, o.fraction)), dist = f * 400;
  // where `d` metres along lane 1 is: top bend, back straight (down the left), bottom bend, home straight
  const at = (d: number): [number, number] => {
    if (d <= bend) { const a = d / R1; return [cx + rp * Math.cos(a), top - rp * Math.sin(a)]; }
    if (d <= bend + S) return [cx - rp, top + (d - bend) * m];
    if (d <= 2 * bend + S) { const a = Math.PI + (d - bend - S) / R1; return [cx + rp * Math.cos(a), bot - rp * Math.sin(a)]; }
    return [cx + rp, bot - (d - 2 * bend - S) * m];
  };
  // lane 1 from `a` to `b` metres as an SVG path (arcs sweep anticlockwise on screen)
  const run = (a: number, b: number) => {
    const marks = [a, ...[bend, bend + S, 2 * bend + S].filter((x) => x > a && x < b), b];
    let p = `M${at(a).map(f1).join(',')}`;
    for (let i = 1; i < marks.length; i++) {
      const [x, y] = at(marks[i]), mid = (marks[i - 1] + marks[i]) / 2;
      const inBend = mid < bend || (mid > bend + S && mid < 2 * bend + S);
      p += inBend ? ` A${f1(rp)},${f1(rp)} 0 0 0 ${f1(x)},${f1(y)}` : ` L${f1(x)},${f1(y)}`;
    }
    return p;
  };
  let s = '';
  for (let i = 0; i <= 8; i++) {
    const r = (RK + i * LANE) * m;
    s += `<path d="M${f1(cx + r)},${f1(top)} A${f1(r)},${f1(r)} 0 0 0 ${f1(cx - r)},${f1(top)} L${f1(cx - r)},${f1(bot)} A${f1(r)},${f1(r)} 0 0 0 ${f1(cx + r)},${f1(bot)} Z" fill="none" stroke="${COLORS.faint}" stroke-width="${((i === 0 ? 3 : 1.5) * k).toFixed(2)}"/>`;
  }
  s += `<line x1="${f1(cx + RK * m)}" y1="${f1(top)}" x2="${f1(cx + (RK + 8 * LANE) * m)}" y2="${f1(top)}" stroke="${COLORS.last}" stroke-width="${f1(3 * k)}"/>`;
  if (dist < 400) s += `<path d="${run(dist, 400)}" fill="none" stroke="${COLORS.ahead}" stroke-width="${f1(5 * k)}" stroke-linecap="round"/>`;
  if (dist > 0) s += `<path d="${run(0, dist)}" fill="none" stroke="${COLORS.done}" stroke-width="${f1(5.5 * k)}" stroke-linecap="round"/>`;
  const [mx, my] = at(dist);
  s += marker(st, mx, my);
  const pos = Math.round(dist);
  return page(st, s + textBlock(st, `${pos} m`, `of 400 · ${400 - pos} m to go`, 'one lap of the track'), yearsCaption(o.horizonYears ?? 100, '400 metres'));
}

export function renderTrackPng(o: { width: number; height: number; fraction: number; horizonYears?: number }): Buffer {
  return svgToPng(renderTrackSvg(o), o.width);
}
