import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { pngSize } from '../src/render/png.ts';
import { TOKEN, testConfig, startServer } from './helpers.ts';

const cfg = testConfig();
const { base, logs, server } = await startServer(cfg);
after(() => server.close());
const get = (p: string) => fetch(base + p);
const png = async (r: Response) => pngSize(Buffer.from(await r.arrayBuffer()));

test('health check', async () => {
  const r = await get('/healthz');
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'ok');
});

test('lock screen at default and requested sizes', async () => {
  const r = await get(`/${TOKEN}/lock.png`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/png');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await png(r), { width: 1179, height: 2556 });
  assert.deepEqual(await png(await get(`/${TOKEN}/lock.png?width=1290&height=2796`)), { width: 1290, height: 2796 });
});

test('invalid sizes are 400', async () => {
  for (const q of ['width=abc', 'width=50000', 'width=0', 'height=12.5', 'width=99']) {
    assert.equal((await get(`/${TOKEN}/lock.png?${q}`)).status, 400, q);
  }
});

test('wrong token looks exactly like an unknown path', async () => {
  const a = await get('/wrongtoken/lock.png');
  const b = await get('/nope');
  assert.equal(a.status, 404);
  assert.equal(b.status, 404);
  assert.equal(await a.text(), await b.text());
});

test('the requested zone decides the date in the stamp', async () => {
  logs.length = 0;
  await (await get(`/${TOKEN}/lock.png?tz=Asia/Shanghai`)).arrayBuffer();
  await (await get(`/${TOKEN}/lock.png`)).arrayBuffer();
  assert.match(logs[0], /today=2026-12-14 zone=Asia\/Shanghai/);
  assert.match(logs[1], /today=2026-12-13 zone=Europe\/Zurich/);
});

test('an unusable zone falls back, logs it, and still renders', async () => {
  logs.length = 0;
  const r = await get(`/${TOKEN}/lock.png?tz=garbage%3Cx%3E`);
  assert.equal(r.status, 200);
  assert.match(logs[0], /usedFallback=true/);
});

test('the token never appears in logs', () => {
  assert.ok(logs.length > 0);
  for (const l of logs) assert.ok(!l.includes(TOKEN), l);
});

test('home image, and 500 when it is missing', async () => {
  const r = await get(`/${TOKEN}/home.png?width=1179&height=2556`);
  assert.equal(r.status, 200);
  assert.deepEqual(await png(r), { width: 1179, height: 2556 });
  rmSync(cfg.homeStaticImage);
  const bad = await get(`/${TOKEN}/home.png`);
  assert.equal(bad.status, 500);
  assert.equal(await bad.text(), 'render failed');
});

// Final review #1: a malformed request target must not crash the process.
test('malformed request targets get a 404 and the server stays up', async () => {
  const net = await import('node:net');
  for (const target of ['//:99999/x', '//%/x', '//[/x', 'http://[']) {
    const reply = await new Promise<string>((resolve, reject) => {
      const s = net.connect(Number(new URL(base).port), '127.0.0.1');
      let data = '';
      s.on('data', (d) => (data += d));
      s.on('end', () => resolve(data));
      s.on('error', reject);
      s.write(`GET ${target} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);
    });
    assert.match(reply, /^HTTP\/1\.1 (404|400)/, target);
  }
  assert.equal((await get('/healthz')).status, 200);
});

// Final review #3: an unencoded '+' arrives as a space; offsets must still resolve.
test('unencoded + in tz offsets still resolves, and the raw tz is logged', async () => {
  logs.length = 0;
  for (const q of ['tz=+08:00', 'tz=GMT+1', 'tz=%2B08:00']) assert.equal((await get(`/${TOKEN}/lock.png?${q}`)).status, 200, q);
  assert.match(logs[0], /today=2026-12-14 zone=UTC\+08:00 usedFallback=false/);
  assert.match(logs[1], /zone=UTC\+01:00 usedFallback=false/);
  assert.match(logs[2], /zone=UTC\+08:00 usedFallback=false/);
  assert.match(logs[0], /tz=" 08:00"/);
});

// Final review release 5: resvg aborts the whole process on some very wide images (a halo or a
// filter wholly off the canvas), which no try/catch can stop. Wallpapers are portrait, and a phone held
// sideways may report its screen the other way round: swap a landscape size rather than render it.
test('a landscape size is swapped to portrait, not rendered wide (and never a crash)', async () => {
  const r = await startServer(testConfig());
  try {
    for (const [w, h] of [[2556, 1179], [2796, 1290], [3000, 1000]]) {
      assert.deepEqual(await png(await fetch(`${r.base}/${TOKEN}/home.png?width=${w}&height=${h}`)), { width: h, height: w }, `${w}x${h}`);
    }
    // the size that used to abort the process: now 100x2000, read as points (x3) like any narrow width
    assert.deepEqual(await png(await fetch(`${r.base}/${TOKEN}/home.png?width=2000&height=100`)), { width: 300, height: 6000 });
    assert.deepEqual(await png(await fetch(`${r.base}/${TOKEN}/home.png?width=874&height=402`)), { width: 1206, height: 2622 }); // points, sideways
  } finally {
    r.server.close();
  }
});

// Security review: each side was bounded but not the area, so one request could ask for a 24 MP render.
test('the total pixel count is capped near the largest real screens', async () => {
  const r = await startServer(testConfig());
  try {
    assert.equal((await fetch(`${r.base}/${TOKEN}/home.png?width=4000&height=6000`)).status, 400);
    assert.equal((await fetch(`${r.base}/${TOKEN}/home.png?width=1000&height=1000&scale=4`)).status, 400);
    assert.deepEqual(await png(await fetch(`${r.base}/${TOKEN}/home.png?width=1320&height=2868`)), { width: 1320, height: 2868 }); // largest iPhone
    assert.deepEqual(await png(await fetch(`${r.base}/${TOKEN}/home.png?width=2064&height=2752`)), { width: 2064, height: 2752 }); // 13-inch iPad
  } finally {
    r.server.close();
  }
});

// iOS Shortcuts' "Screen Width/Height" are points (402x874 on a 3x phone), not pixels.
test('point sizes are scaled to pixels; explicit scale wins; pixel sizes pass through', async () => {
  assert.deepEqual(await png(await get(`/${TOKEN}/lock.png?width=402&height=874`)), { width: 1206, height: 2622 });
  assert.deepEqual(await png(await get(`/${TOKEN}/lock.png?width=375&height=667&scale=2`)), { width: 750, height: 1334 });
  assert.deepEqual(await png(await get(`/${TOKEN}/lock.png?width=1206&height=2622`)), { width: 1206, height: 2622 });
  for (const q of ['width=402&height=874&scale=0', 'width=402&height=874&scale=5', 'width=402&height=874&scale=x', 'width=500&height=2100']) {
    assert.equal((await get(`/${TOKEN}/lock.png?${q}`)).status, 400, q);
  }
});

// Release 2: the rabbit home view.
test('home.png serves the rabbit with this week\'s saying, turning over at local Monday 00:00', async () => {
  const { rabbitConfig } = await import('./helpers.ts');
  let nowV = new Date('2026-12-08T12:00:00Z');
  const rcfg = { ...rabbitConfig(), birthDate: { y: 1999, m: 3, d: 3 } };
  const r = await startServer(rcfg, () => nowV);
  try {
    const home = (q: string) => fetch(`${r.base}/${TOKEN}/home.png?${q}`);
    const res = await home('tz=Europe/Zurich');
    assert.equal(res.status, 200);
    assert.deepEqual(await png(res), { width: 1179, height: 2556 });
    assert.match(r.logs.at(-1)!, /saying=percent /);
    nowV = new Date('2026-12-13T22:59:59Z'); // Sun 23:59:59 in Zurich (CET)
    await home('tz=Europe/Zurich');
    assert.match(r.logs.at(-1)!, /today=2026-12-13 .*saying=percent /);
    nowV = new Date('2026-12-13T23:00:00Z'); // Mon 00:00 in Zurich
    await home('tz=Europe/Zurich');
    assert.match(r.logs.at(-1)!, /today=2026-12-14 .*saying=weekOver /);
    await home('tz=UTC'); // still Sunday 23:00 in UTC
    assert.match(r.logs.at(-1)!, /today=2026-12-13 .*saying=percent /);
  } finally {
    r.server.close();
  }
});

test('a broken rabbit image is a 500, the lock screen still renders', async () => {
  const { rabbitConfig } = await import('./helpers.ts');
  const { readFileSync, writeFileSync } = await import('node:fs');
  const rcfg = rabbitConfig();
  writeFileSync(rcfg.rabbit!.image, readFileSync(rcfg.rabbit!.image).subarray(0, 100));
  const r = await startServer(rcfg);
  try {
    assert.equal((await fetch(`${r.base}/${TOKEN}/home.png`)).status, 500);
    assert.equal((await fetch(`${r.base}/${TOKEN}/lock.png`)).status, 200);
  } finally {
    r.server.close();
  }
});

// Release 3: one even rotation over all views, the flight among them.
test('home.png follows the rotation: the flight one week, the rabbit the next', async () => {
  const { rabbitConfig } = await import('./helpers.ts');
  let nowV = new Date('2026-12-08T12:00:00Z'); // 1,449 weeks lived: odd
  const r = await startServer({ ...rabbitConfig(), birthDate: { y: 1999, m: 3, d: 3 }, rotation: ['rabbit:percent', 'flight'] }, () => nowV);
  try {
    const res = await fetch(`${r.base}/${TOKEN}/home.png?tz=Europe/Zurich`);
    assert.equal(res.status, 200);
    assert.deepEqual(await png(res), { width: 1179, height: 2556 });
    assert.match(r.logs.at(-1)!, /view=flight 200/);
    nowV = new Date('2026-12-14T12:00:00Z');
    await fetch(`${r.base}/${TOKEN}/home.png?tz=Europe/Zurich`);
    assert.match(r.logs.at(-1)!, /view=rabbit saying=percent 200/);
  } finally {
    r.server.close();
  }
});

test('view= previews any view in the rotation; anything else is a 400', async () => {
  const { rabbitConfig } = await import('./helpers.ts');
  const r = await startServer({ ...rabbitConfig(), rotation: ['rabbit:percent', 'flight'] });
  try {
    const res = await fetch(`${r.base}/${TOKEN}/home.png?view=flight`);
    assert.equal(res.status, 200);
    assert.match(r.logs.at(-1)!, /view=flight 200/);
    await fetch(`${r.base}/${TOKEN}/home.png?view=rabbit:percent`);
    assert.match(r.logs.at(-1)!, /view=rabbit saying=percent 200/);
    for (const v of ['bogus', 'static', 'rabbit:weekOver']) assert.equal((await fetch(`${r.base}/${TOKEN}/home.png?view=${v}`)).status, 400, v);
  } finally {
    r.server.close();
  }
});

test('an override replaces the rotation for its week only', async () => {
  const { rabbitConfig } = await import('./helpers.ts');
  let nowV = new Date('2026-12-09T12:00:00Z'); // Wed of the week of Mon 2026-12-07
  const r = await startServer({ ...rabbitConfig(), birthDate: { y: 1999, m: 3, d: 3 }, rotation: ['rabbit:percent', 'rabbit:weekOver'], overrides: { '2026-12-07': 'flight' } }, () => nowV);
  try {
    await fetch(`${r.base}/${TOKEN}/home.png?tz=Europe/Zurich`);
    assert.match(r.logs.at(-1)!, /view=flight 200/);
    nowV = new Date('2026-12-14T12:00:00Z'); // the next week: back to the rotation
    await fetch(`${r.base}/${TOKEN}/home.png?tz=Europe/Zurich`);
    assert.match(r.logs.at(-1)!, /view=rabbit saying=percent 200/);
  } finally {
    r.server.close();
  }
});

test('view=race renders and logs view=race; without a race it is a 400', async () => {
  const { raceConfig } = await import('./helpers.ts');
  const r = await startServer(raceConfig());
  try {
    const res = await fetch(`${r.base}/${TOKEN}/home.png?view=race`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/png');
    assert.match(r.logs.at(-1)!, /view=race 200/);
  } finally {
    r.server.close();
  }
  assert.equal((await get(`/${TOKEN}/home.png?view=race`)).status, 400);
});
