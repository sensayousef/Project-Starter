// Moves all but the newest dated Session Log entries of each sprint file into tasks/logs/.
// Previews by default; never deletes text and never commits.
//   node scripts/template/rotate-logs.mjs <project>                      preview
//   node scripts/template/rotate-logs.mjs <project> --keep 3 --write     apply
//
// Files are read as latin1 so every byte comes back exactly, including damaged characters.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, isDirty } from './lib.mjs';

const ENTRY = /^### (20\d\d-\d\d-\d\d)/;
const FENCE = /^\s*(```|~~~)/;

// A "---" that closes the file's body: followed by a quote, a heading or nothing.
const isFooterRule = (lines, i) => /^---\s*$/.test(lines[i]) && /^([>#]|$)/.test((lines.slice(i + 1).find((l) => l.trim()) || '').trim());

// Dated entries below "## Session Log". Anything that is not part of one stays where it is.
function findEntries(lines) {
  let fenced = false;
  let log = -1;
  let open = null;
  const entries = [];
  const close = (end) => {
    if (open) entries.push({ ...open, end });
    open = null;
  };
  lines.forEach((line, i) => {
    if (FENCE.test(line)) fenced = !fenced;
    if (fenced) return;
    if (log < 0) {
      if (/^## Session Log\b/.test(line)) log = i;
      return;
    }
    if (/^#{1,3} /.test(line) || /^> When done/.test(line) || isFooterRule(lines, i)) close(i);
    const date = line.match(ENTRY)?.[1];
    if (date) open = { start: i, date };
  });
  close(lines.length);
  return { log, entries };
}

function rotateFile(root, name, { keep, write }) {
  const file = `tasks/sprints/${name}.md`;
  const raw = readFileSync(join(root, file), 'latin1');
  const lines = raw.split(/(?<=\n)/);
  const { log, entries } = findEntries(lines);
  const newest = new Set([...entries].sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start).slice(-keep));
  const old = entries.filter((e) => !newest.has(e));
  const text = old.map((e) => lines.slice(e.start, e.end).join('')).join('');
  const result = { file, entries: entries.length, moved: old.length, movedBytes: text.length };
  if (!old.length) return result;
  if (isDirty(root, file)) return { ...result, moved: 0, movedBytes: 0, skipped: 'has uncommitted changes' };
  if (!write) return result;

  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const target = `tasks/logs/${name}-log.md`;
  const moved = new Set(old.flatMap((e) => Array.from({ length: e.end - e.start }, (_, i) => e.start + i)));
  const pointer = `${eol}> Older entries: [${target}](../logs/${name}-log.md)${eol}`;
  const rest = lines.map((line, i) => (moved.has(i) ? '' : i === log && !raw.includes(`[${target}]`) ? `${line}${pointer}` : line)).join('');

  // The log is written first: an interruption leaves entries twice, never nowhere.
  mkdirSync(join(root, 'tasks', 'logs'), { recursive: true });
  if (!existsSync(join(root, target))) writeFileSync(join(root, target), `# ${name}: older session log entries${eol}${eol}`, 'latin1');
  appendFileSync(join(root, target), text.endsWith('\n') ? text : `${text}${eol}`, 'latin1');
  writeFileSync(join(root, file), rest, 'latin1');
  return result;
}

export function rotate(root, { keep = 3, write = false } = {}) {
  if (!Number.isInteger(keep) || keep < 1) throw new Error('--keep must be a whole number of at least 1.');
  if (!git(root, 'rev-parse', '--is-inside-work-tree')) throw new Error(`${root} is not a git repository, so a move could not be reviewed or undone.`);
  const dir = join(root, 'tasks', 'sprints');
  if (!existsSync(dir)) throw new Error(`No tasks/sprints folder in ${root}.`);
  return readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => rotateFile(root, f.slice(0, -3), { keep, write }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    const args = process.argv.slice(2);
    const write = args.includes('--write');
    const at = args.indexOf('--keep');
    const keep = at < 0 ? 3 : Number(args[at + 1]);
    const targets = args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1));
    if (targets.length !== 1) throw new Error('Give one project folder.');
    for (const r of rotate(targets[0], { keep, write })) {
      console.log(`  ${r.file}  entries=${r.entries} move=${r.moved} (${(r.movedBytes / 1024).toFixed(1)} KB)${r.skipped ? `  SKIPPED: ${r.skipped}` : ''}`);
    }
    console.log(write ? 'Moved. Review the diff, then commit.' : 'Preview only, nothing written.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
