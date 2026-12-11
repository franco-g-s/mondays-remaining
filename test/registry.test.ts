import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allViews, findView, knownIds } from '../src/views/registry.ts';
import { loadConfig } from '../src/config.ts';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('view ids are unique and findable', () => {
  const ids = allViews().map((v) => v.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.equal(findView(id)?.id, id);
  assert.equal(findView('bogus'), undefined);
});

test('an unknown view in the config names the known ones', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mr-reg-'));
  const p = join(dir, 'c.json');
  writeFileSync(p, JSON.stringify({ birthDate: '1999-03-03', defaultTimeZone: 'Europe/Zurich', homeStaticImage: '/x.png', port: 8080, rotation: ['flihgt'] }));
  assert.throws(() => loadConfig(p, { WEEKS_TOKEN: 'a'.repeat(32) }), (e: Error) => e.message.includes('"flihgt"') && e.message.includes('flight') && e.message.includes(knownIds()));
});
