import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { galleryFile, galleryViews } from '../scripts/gallery.ts';
import { PHONE_HOME_VIEWS, phoneFile } from '../scripts/phone.ts';
import { allViews, findView } from '../src/views/registry.ts';
import { loadConfig } from '../src/config.ts';

const root = new URL('..', import.meta.url);

test('every view (each rabbit saying too) has a gallery image, and the README shows it', () => {
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const shown = galleryViews().map((v) => v.id);
  for (const v of allViews().filter((x) => x.id !== 'static')) assert.ok(shown.includes(v.id), `${v.id} missing from the gallery`);
  for (const id of ['lock', ...shown]) {
    assert.ok(existsSync(new URL(galleryFile(id), root)), `${galleryFile(id)} missing: run node scripts/gallery.ts`);
    assert.ok(readme.includes(galleryFile(id)), `README does not show ${galleryFile(id)}`);
  }
});

test('the phone examples exist for real views, and the README shows them', () => {
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  for (const id of PHONE_HOME_VIEWS) assert.ok(findView(id), `${id} is not a view`);
  for (const id of ['lock', ...PHONE_HOME_VIEWS]) {
    assert.ok(existsSync(new URL(phoneFile(id), root)), `${phoneFile(id)} missing: run node scripts/phone.ts`);
    assert.ok(readme.includes(phoneFile(id)), `README does not show ${phoneFile(id)}`);
  }
});

test('the example config loads and can show every view', () => {
  const cfg = loadConfig(new URL('examples/config.json', root).pathname, { WEEKS_TOKEN: 'x'.repeat(32) });
  for (const v of allViews()) assert.equal(v.unavailable(cfg), null, v.id);
});
