// Refuses commits that contain personal data (birth date, tokens, ...).
// Patterns live in .personal-patterns, which is git-ignored, so the list of
// secrets is itself never committed. Usage:
//   node scripts/check-personal.ts         # scan lines added in the staged diff
//   node scripts/check-personal.ts --all   # scan every tracked file
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function parsePatterns(text: string): string[] {
  return text.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
}

export function findPersonal(text: string, patterns: string[]): string[] {
  const lower = text.toLowerCase();
  return patterns.filter((p) => lower.includes(p.toLowerCase()));
}

function main(argv: string[]): number {
  const file = '.personal-patterns';
  if (!existsSync(file)) {
    console.warn('check-personal: .personal-patterns missing, nothing checked');
    return 0;
  }
  const patterns = parsePatterns(readFileSync(file, 'utf8'));
  const hits: string[] = [];
  if (argv.includes('--all')) {
    const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
    for (const f of files) {
      if (!existsSync(f)) continue;
      for (const p of findPersonal(readFileSync(f, 'utf8'), patterns)) hits.push(`${f}: matches a personal pattern (${p.length} chars)`);
    }
  } else {
    const diff = execFileSync('git', ['diff', '--cached', '-U0', '--no-color'], { encoding: 'utf8' });
    let current = '';
    for (const line of diff.split('\n')) {
      if (line.startsWith('+++ ')) current = line.slice(6);
      else if (line.startsWith('+') && !line.startsWith('+++')) {
        for (const p of findPersonal(line, patterns)) hits.push(`${current}: matches a personal pattern (${p.length} chars)`);
      }
    }
  }
  if (hits.length === 0) return 0;
  console.error('check-personal: refusing, personal data found:\n  ' + [...new Set(hits)].join('\n  '));
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
