import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { runCanary } from '../bin/canary.ts';
import { TOKEN, testConfig, startServer } from './helpers.ts';

const cfg = testConfig();
const { base, server } = await startServer(cfg);
after(() => server.close());

const noToken = (lines: string[]) => assert.ok(lines.every((l) => !l.includes(TOKEN)), 'token leaked into output');

test('healthy server passes', async () => {
  const r = await runCanary({ baseUrl: base + '/', token: TOKEN });
  assert.equal(r.ok, true, r.lines.join('\n'));
  assert.equal(r.lines.length, 2);
  noToken(r.lines);
});

test('wrong token fails', async () => {
  const r = await runCanary({ baseUrl: base, token: 'x'.repeat(40) });
  assert.equal(r.ok, false);
  assert.ok(r.lines.some((l) => l.includes('lock.png 404')), r.lines.join('\n'));
});

test('server down fails without throwing', async () => {
  const down = await startServer(testConfig());
  await new Promise((r) => down.server.close(r));
  const r = await runCanary({ baseUrl: down.base, token: TOKEN });
  assert.equal(r.ok, false);
  assert.equal(r.lines.length, 2);
  noToken(r.lines);
});

test('missing home image fails and names home.png 500', async () => {
  rmSync(cfg.homeStaticImage);
  const r = await runCanary({ baseUrl: base, token: TOKEN });
  assert.equal(r.ok, false);
  assert.ok(r.lines.some((l) => l.includes('home.png 500')), r.lines.join('\n'));
  assert.ok(r.lines.some((l) => l.startsWith('lock.png 200')), r.lines.join('\n'));
});
