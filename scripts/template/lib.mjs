// Shared helpers for applying and updating the template. Node standard library only.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const lf = (text) => text.replace(/\r\n/g, '\n');
export const hash = (text) => createHash('sha256').update(lf(String(text))).digest('hex');
export const readText = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null);
export const loadManifest = (root) => JSON.parse(readFileSync(join(root, 'template', 'manifest.json'), 'utf8'));

// Read-only git. Returns null when the command fails. --no-optional-locks keeps other repos untouched.
export function git(cwd, ...args) {
  try {
    return execFileSync('git', ['--no-optional-locks', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
  } catch {
    return null;
  }
}

export const isDirty = (root, path) => Boolean((git(root, 'status', '--porcelain', '--', path) || '').trim());

export function walk(root, relative) {
  const full = join(root, relative);
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [relative];
  return readdirSync(full).filter((n) => n !== '.git' && n !== 'node_modules').flatMap((n) => walk(root, `${relative}/${n}`));
}

// Every version of a file the template has ever committed, plus the current one.
const cache = new Map();
export function versions(root, path) {
  const key = `${root}|${path}`;
  if (!cache.has(key)) {
    const commits = (git(root, 'log', '--format=%H', '--', path) || '').split('\n').filter(Boolean);
    const past = commits.map((c) => git(root, 'show', `${c}:${path}`)).filter((v) => v !== null);
    const current = readText(join(root, path));
    cache.set(key, current === null ? past : [current, ...past]);
  }
  return cache.get(key);
}

// A "## Heading" section: from the heading to the next level-2 heading outside a code fence,
// without trailing blank lines. Marker comments are not part of it.
// "## 🔊 Read Aloud Report (mandatory)" and "## Read Aloud Report" are the same section.
const headingKey = (line) => line.replace(/\(.*$/, '').replace(/[^a-z0-9 ]/gi, '').replace(/\s+/g, ' ').trim().toLowerCase();

export function section(text, heading) {
  const lines = lf(text).split('\n');
  const exact = lines.indexOf(heading);
  const start = exact >= 0 ? exact : lines.findIndex((l) => l.startsWith('## ') && headingKey(l) === headingKey(heading));
  if (start < 0) return null;
  let fenced = false;
  let end = start + 1;
  for (; end < lines.length; end += 1) {
    if (lines[end].startsWith('```')) fenced = !fenced;
    else if (!fenced && (/^## /.test(lines[end]) || lines[end].startsWith('<!-- template:'))) break;
  }
  while (end > start + 1 && lines[end - 1].trim() === '') end -= 1;
  return { start, end, content: lines.slice(start, end).join('\n') };
}

export function markedBlock(text, id) {
  const lines = lf(text).split('\n');
  const start = lines.indexOf(`<!-- template:begin ${id} -->`);
  const end = lines.indexOf(`<!-- template:end ${id} -->`);
  if (start < 0 || end < start) return null;
  return { start, end: end + 1, content: lines.slice(start + 1, end).join('\n') };
}

export const wrap = (id, content) => `<!-- template:begin ${id} -->\n${content}\n<!-- template:end ${id} -->`;

export const headings = (text) => {
  let fenced = false;
  return lf(text).split('\n').filter((line) => {
    if (line.startsWith('```')) fenced = !fenced;
    return !fenced && line.startsWith('## ');
  });
};
