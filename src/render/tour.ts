// The Tour as 21 small route lines in a 3 x 7 grid, each fitted to its own cell: stages behind
// you white, the current one white up to a dot, the ones ahead grey.
import { geoMercator, geoPath } from 'd3-geo';
import { tourAt, tourText, type Stage } from '../core/tour.ts';
import { cutLine } from '../core/course.ts';
import { stage, page, textBlock, text, COLORS, f1 } from './stage.ts';
import { svgToPng } from './png.ts';

export function renderTourSvg(o: { width: number; height: number; fraction: number; stages: Stage[]; caption: string }): string {
  const st = stage(o.width, o.height), k = st.k;
  const { index, share } = tourAt(o.stages, o.fraction);
  const cols = 3, rows = Math.ceil(o.stages.length / cols);
  const gx0 = st.x(312), gx1 = st.x(868), gy0 = st.y(540), gy1 = st.y(1262), cw = (gx1 - gx0) / cols, ch = (gy1 - gy0) / rows, pad = 14 * k;
  const stroke = (c: string, w: number) => `fill="none" stroke="${c}" stroke-width="${(w * k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`;
  let s = '';
  o.stages.forEach((sg, i) => {
    const x0 = gx0 + (i % cols) * cw, y0 = gy0 + Math.floor(i / cols) * ch;
    const proj = geoMercator().fitExtent([[x0 + pad + 14 * k, y0 + pad], [x0 + cw - pad, y0 + ch - pad]], { type: 'LineString', coordinates: sg.coords });
    const d = (c: [number, number][]) => geoPath(proj).digits(1)({ type: 'LineString', coordinates: c }) ?? '';
    s += text(String(sg.n), x0 + pad - 2 * k, y0 + pad + 6 * k, 19 * k, i <= index ? COLORS.sub : '#3a3a3a', 'start');
    if (i < index) s += `<path d="${d(sg.coords)}" ${stroke(COLORS.done, 2.6)}/>`;
    else if (i > index) s += `<path d="${d(sg.coords)}" ${stroke('#424242', 2.3)}/>`;
    else {
      const { done, at } = cutLine(sg.coords, share);
      const [mx, my] = proj(at)!;
      s += `<path d="${d(sg.coords)}" ${stroke('#4a4a4a', 2)}/><path d="${d(done)}" ${stroke(COLORS.done, 2.6)}/>`;
      s += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(11 * k)}" fill="${COLORS.done}" opacity="0.18"/><circle id="marker" cx="${f1(mx)}" cy="${f1(my)}" r="${f1(5.5 * k)}" fill="${COLORS.done}"/>`;
    }
  });
  const t = tourText(o.stages, o.fraction);
  return page(st, s + textBlock(st, t.head, t.sub, t.last), o.caption);
}

export function renderTourPng(o: { width: number; height: number; fraction: number; stages: Stage[]; caption: string }): Buffer {
  return svgToPng(renderTourSvg(o), o.width);
}
