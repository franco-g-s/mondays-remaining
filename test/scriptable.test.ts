import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildScriptable, SCRIPTABLE_FILE } from '../scripts/build-scriptable.ts';
import { runScriptable } from '../scripts/scriptable-shim.ts';
import { lifeStats, formatThousands } from '../src/core/weeks.ts';

const run = (p: string | null | undefined, runsInWidget = true) => runScriptable(buildScriptable(), p, { runsInWidget });

test('date-line text matches lifeStats for the fixture', () => {
  const s = lifeStats({ y: 1999, m: 3, d: 3 }, 100, { y: 2026, m: 12, d: 8 });
  const r = run('1999-03-03');
  assert.deepEqual(r.texts, [`Dec • ${formatThousands(s.weeksLeft)} weeks left`]);
  assert.equal(r.texts[0], 'Dec • 3,769 weeks left');
  assert.ok(r.texts[0].includes('•'));
  assert.ok([...r.texts[0]].every((ch) => ch.codePointAt(0)! <= 0x2fff), 'no emoji or wide symbols');
  assert.ok(r.widgetSet && r.completed);
  assert.equal(r.presented, false);
});

test('refreshes at the next local midnight', () => {
  const r = run('1999-03-03');
  assert.ok(r.refresh);
  assert.deepEqual(
    [r.refresh!.getFullYear(), r.refresh!.getMonth(), r.refresh!.getDate(), r.refresh!.getHours(), r.refresh!.getMinutes()],
    [2026, 11, 9, 0, 0],
  );
});

test('missing or invalid birth date asks for it', () => {
  for (const p of [null, undefined, '', 'tomorrow', '1999-13-01', '1999-02-30', '99-03-03']) {
    assert.deepEqual(run(p).texts, ['set birth date in widget parameter'], String(p));
  }
});

test('outside a widget it previews the inline accessory', () => {
  const r = run('1999-03-03', false);
  assert.equal(r.presented, true);
  assert.ok(r.completed);
});

test('the ready-to-copy script in the repo is the current build, and the README links it', () => {
  const file = new URL(`../${SCRIPTABLE_FILE}`, import.meta.url);
  assert.ok(existsSync(file), `${SCRIPTABLE_FILE} missing: run node scripts/build-scriptable.ts`);
  assert.equal(readFileSync(file, 'utf8'), buildScriptable(), `${SCRIPTABLE_FILE} is stale: run node scripts/build-scriptable.ts`);
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.ok(readme.includes(SCRIPTABLE_FILE.replaceAll(' ', '%20')), 'README does not link the script');
});
