import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPersonal, parsePatterns } from '../scripts/check-personal.ts';

test('finds a literal pattern', () => {
  assert.deepEqual(findPersonal('born 1999-03-03 somewhere', ['1999-03-03']), ['1999-03-03']);
});

test('returns nothing when clean', () => {
  assert.deepEqual(findPersonal('nothing to see', ['1999-03-03']), []);
});

test('alphabetic patterns match case-insensitively', () => {
  assert.deepEqual(findPersonal('My SECRETTOKEN here', ['secrettoken']), ['secrettoken']);
});

test('pattern file: comments and blank lines ignored', () => {
  assert.deepEqual(parsePatterns('# comment\n\n1999-03-03\n  abc  \n'), ['1999-03-03', 'abc']);
});

// Spec: "pre-commit check (and the same check in tests)". Runs only where the local,
// gitignored pattern file exists (the owner's machine); skipped in a fresh clone.
test('no tracked file contains a personal pattern', { skip: !(await import('node:fs')).existsSync(new URL('../.personal-patterns', import.meta.url)) }, async () => {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, ['scripts/check-personal.ts', '--all'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
