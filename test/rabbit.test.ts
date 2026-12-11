import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { FONT_FILES } from '../src/render/font.ts';
import { textWidth, fitFontSize } from '../src/render/text.ts';
import { coverTransform, imageDataUrl, renderRabbitSvg, renderRabbitPng, type Slot } from '../src/render/rabbit.ts';
import { svgToPng, pngSize } from '../src/render/png.ts';

// Same geometry as the slot in examples/rabbit.png, on a synthetic image.
const SLOT: Slot = { cx: 780, cy: 1087, rx: 80.6, ry: 96.9, rotation: 30.2, textOffsetY: -0.12, up: 10 };
const dir = mkdtempSync(join(tmpdir(), 'mr-rabbit-'));
const img = join(dir, 'rabbit.png');
writeFileSync(img, svgToPng(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1206" height="2622"><rect width="1206" height="2622" fill="#777"/>`
  + `<ellipse cx="${SLOT.cx}" cy="${SLOT.cy}" rx="${SLOT.rx}" ry="${SLOT.ry}" transform="rotate(${SLOT.rotation} ${SLOT.cx} ${SLOT.cy})" fill="#ddd"/></svg>`, 1206));

test('coverTransform matches xMidYMid slice', () => {
  const a = coverTransform(1206, 2622, 1179, 2556);
  assert.ok(Math.abs(a.s - 1179 / 1206) < 1e-9); // the larger of 1179/1206 and 2556/2622
  assert.ok(Math.abs(a.ox) < 1e-9);
  assert.ok(Math.abs(a.oy - (2556 - 2622 * a.s) / 2) < 1e-9);
  const b = coverTransform(1206, 2622, 1200, 900);
  assert.ok(Math.abs(b.s - 1200 / 1206) < 1e-9);
  assert.ok(b.oy < 0);
});

test('fitFontSize keeps every line inside the box', () => {
  const lines = ['Week', '10,000'];
  const f = fitFontSize(lines, 120, 110);
  const widest = (size: number) => Math.max(...lines.map((l) => textWidth(l, size)));
  assert.ok(widest(f) <= 120 + 1e-6);
  assert.ok(2 * f * 1.15 <= 110 + 1e-6);
  const g = f * 1.02;
  assert.ok(widest(g) > 120 || 2 * g * 1.15 > 110, 'not within 2% of the largest fitting size');
});

for (const [W, H] of [[1179, 2556], [750, 1334], [1290, 2796]]) {
  test(`the saying lands on the watch at ${W}x${H}`, () => {
    const svg = renderRabbitSvg({ width: W, height: H, image: img, slot: SLOT, saying: { face: ['3,769'], caption: 'Mondays left' } });
    const r = new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { fontFiles: FONT_FILES, loadSystemFonts: false } }).render();
    assert.equal(r.width, W);
    const px = r.pixels;
    const { s, ox, oy } = coverTransform(1206, 2622, W, H);
    const cx = SLOT.cx * s + ox, cy = SLOT.cy * s + oy, rx = SLOT.rx * s, ry = SLOT.ry * s;
    const t = (SLOT.rotation * Math.PI) / 180;
    let ink = 0, outside = 0, caption = 0, strayBright = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const v = px[(y * W + x) * 4];
        const dx = x - cx, dy = y - cy;
        const u = (dx * Math.cos(t) + dy * Math.sin(t)) / rx, w = (-dx * Math.sin(t) + dy * Math.cos(t)) / ry;
        if (v < 100) { ink++; if (u * u + w * w > 1) outside++; }
        if (v > 130 && y > 0.6 * H) { if (y >= 0.735 * H && y <= 0.81 * H) caption++; else strayBright++; }
      }
    }
    assert.ok(ink > 30, `face text drawn (${ink} ink px)`);
    assert.equal(outside, 0, 'ink outside the dial');
    assert.ok(caption > 30, `caption drawn (${caption} px)`);
    assert.equal(strayBright, 0, 'caption outside its strip');
  });
}

test('PNG output has the requested size', () => {
  const png = renderRabbitPng({ width: 1179, height: 2556, image: img, slot: SLOT, saying: { face: ['Week', '1,067'], caption: 'is over' } });
  assert.deepEqual(pngSize(png), { width: 1179, height: 2556 });
});

test('unreadable rabbit image throws', () => {
  assert.throws(() => imageDataUrl(join(dir, 'missing.png')));
  const jpg = join(dir, 'x.jpg');
  writeFileSync(jpg, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]));
  assert.throws(() => imageDataUrl(jpg), /must be a PNG/);
  const cut = join(dir, 'cut.png');
  writeFileSync(cut, (svgToPng('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#888"/></svg>', 40)).subarray(0, 60));
  assert.throws(() => imageDataUrl(cut), /corrupt|truncated/);
});

// Final review #2: two-line faces at the textOffsetY limits the config accepts stay on the dial.
for (const off of [-0.15, 0.15]) {
  test(`two-line face at textOffsetY ${off} stays inside the dial`, () => {
    const W = 1179, H = 2556;
    const slot = { ...SLOT, textOffsetY: off };
    for (const face of [['Week', '10,067'], ['Tue', '10:21']]) {
      const svg = renderRabbitSvg({ width: W, height: H, image: img, slot, saying: { face, caption: 'x' } });
      const px = new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { fontFiles: FONT_FILES, loadSystemFonts: false } }).render().pixels;
      const { s, ox, oy } = coverTransform(1206, 2622, W, H);
      const cx = slot.cx * s + ox, cy = slot.cy * s + oy, rx = slot.rx * s, ry = slot.ry * s, t = (slot.rotation * Math.PI) / 180;
      let ink = 0, outside = 0;
      for (let y = Math.floor(cy - 2 * ry); y < cy + 2 * ry; y++) for (let x = Math.floor(cx - 2 * rx); x < cx + 2 * rx; x++) {
        if (px[(y * W + x) * 4] >= 100) continue;
        ink++;
        const dx = x - cx, dy = y - cy;
        const u = (dx * Math.cos(t) + dy * Math.sin(t)) / rx, w = (-dx * Math.sin(t) + dy * Math.cos(t)) / ry;
        if (u * u + w * w > 1) outside++;
      }
      assert.ok(ink > 30, face.join(' '));
      assert.equal(outside, 0, `${face.join(' ')}: ink outside the dial`);
    }
  });
}

// Faces are centred on their ink, not the em box: old-style figures sit low, capitals high.
test('face ink is centred at textOffsetY on an upright round dial', () => {
  const round: Slot = { cx: 603, cy: 1311, rx: 100, ry: 100, rotation: 0, textOffsetY: -0.12, up: 0 };
  const plain = join(dir, 'plain.png');
  writeFileSync(plain, svgToPng('<svg xmlns="http://www.w3.org/2000/svg" width="1206" height="2622"><rect width="1206" height="2622" fill="#fff"/></svg>', 1206));
  for (const face of [['27.77%'], ['22'], ['Week', '1,449'], ['Tue', '22:39']]) {
    const svg = renderRabbitSvg({ width: 1206, height: 2622, image: plain, slot: round, saying: { face, caption: 'x' } });
    const px = new Resvg(svg, { font: { fontFiles: FONT_FILES, loadSystemFonts: false } }).render().pixels;
    let top = Infinity, bottom = -Infinity;
    for (let y = round.cy - 100; y <= round.cy + 100; y++) for (let x = round.cx - 100; x <= round.cx + 100; x++) {
      if (px[(y * 1206 + x) * 4] < 128) { top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
    }
    const centre = (top + bottom) / 2;
    assert.ok(Math.abs(centre - (round.cy - 12)) <= 2, `${face.join(' ')}: ink centre ${centre - round.cy} px from dial centre, want -12`);
  }
});

test('the dial uses EB Garamond and the caption IM FELL', () => {
  const svg = renderRabbitSvg({ width: 1179, height: 2556, image: img, slot: SLOT, saying: { face: ['27.77%'], caption: 'of your weeks' } });
  assert.match(svg, /font-family="EB Garamond"[^>]*>27\.77%</);
  assert.match(svg, /font-family="IM FELL English"[^>]*>of your weeks</);
});
