// Fails when private names or paths are about to enter this repository.
//   node scripts/template/leak-check.mjs --terms <file outside the repo, one term per line>
// Checks tracked and new files. Run before committing anything learned from a project.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, git } from './lib.mjs';

// Generated or third-party content that is not written from project knowledge.
const SKIP = [/^skills\/index\.tsv$/, /\/scripts\/am\.mjs$/, /(^|\/)LICENSE(\.\w+)?$/, /(^|\/)NOTICE$/];

export function findLeaks(root, terms) {
  const home = homedir();
  const needles = [...terms, home, home.replace(/\\/g, '/'), home.replace(/\\/g, '\\\\')].map((t) => t.trim().toLowerCase()).filter(Boolean);
  const files = (git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z') || '').split('\0').filter(Boolean);
  return files.filter((file) => !SKIP.some((s) => s.test(file))).flatMap((file) => {
    let lines;
    try {
      lines = readFileSync(join(root, file), 'utf8').split('\n');
    } catch {
      return [];
    }
    return lines.flatMap((line, i) => needles.filter((n) => line.toLowerCase().includes(n)).map((term) => ({ file, line: i + 1, term })));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    const at = process.argv.indexOf('--terms');
    if (at < 0) throw new Error('Give --terms <file>. Without a list of private terms the check would prove nothing.');
    const terms = readFileSync(process.argv[at + 1], 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
    if (!terms.length) throw new Error('The terms file is empty.');
    const leaks = findLeaks(ROOT, terms);
    for (const leak of leaks) console.log(`${leak.file}:${leak.line}  "${leak.term}"`);
    console.log(leaks.length ? `${leaks.length} private reference(s) found.` : `No private references (${terms.length} terms checked).`);
    process.exitCode = leaks.length ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
