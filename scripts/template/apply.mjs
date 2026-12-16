// Brings a project up to date with this template. Previews by default; never commits, stashes or deletes.
//   node scripts/template/apply.mjs <project>                                preview every component
//   node scripts/template/apply.mjs <project> --components lessons --write   apply chosen components
//   --take <path|block:id>   replace something the project changed
//   --skip <path|block:id>   leave something alone
//   --code-roots a/,b/       folders that count as code (when they cannot be detected)
//   --allow-dirty            allow changing files that have uncommitted work
import { lstatSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, git, hash, headings, isDirty, lf, loadManifest, markedBlock, readText, section, versions, walk, wrap } from './lib.mjs';

const LOCK = '.claude/template-lock.json';
const SETTINGS = '.claude/settings.json';
const PROJECT_CONFIG = '.claude/template.json';
const CLAUDE = 'CLAUDE.md';
const WRITES = new Set(['add', 'update']);

const same = (a, b) => realpathSync(a).toLowerCase() === realpathSync(b).toLowerCase();

export function detectCodeRoots(source) {
  const strings = (text) => [...text.matchAll(/["']([^"']+\/)["']/g)].map((m) => m[1]);
  const declared = source.match(/CODE_ROOTS\s*=\s*\[([^\]]*)\]/);
  if (declared && strings(declared[1]).length) return strings(declared[1]);
  const inline = source.split('\n').filter((l) => /return\s+["']code["']/.test(l)).flatMap(strings);
  return inline.length ? inline : null;
}

function checkTarget(templateRoot, target) {
  if (!existsSync(target)) throw new Error(`No such folder: ${target}`);
  if (same(templateRoot, target)) throw new Error('The target is the template itself.');
  const top = git(target, 'rev-parse', '--show-toplevel');
  if (!top || !same(top.trim(), target)) throw new Error(`${target} is not the root of a git repository, so changes could not be reviewed or undone.`);
}

// Never write through a link: it could point outside the project.
function assertPlain(root, path) {
  const parts = path.split('/');
  for (let i = 1; i <= parts.length; i += 1) {
    const full = join(root, ...parts.slice(0, i));
    if (existsSync(full) && lstatSync(full).isSymbolicLink()) throw new Error(`Refusing to write through a link: ${path}`);
  }
}

// Older hooks had the code folders written into them. Such an edit is not a real change:
// the folders move to .claude/template.json. Compare everything else, ignoring comment lines.
const ROOTS_DECLARATION = /const CODE_ROOTS\s*=\s*\[[^\]]*\];?/;
const withoutRoots = (text) => lf(text).replace(ROOTS_DECLARATION, '').split('\n')
  .filter((line) => line.trim() && !line.trim().startsWith('//')).join('\n');

function fileStatus(ctx, path) {
  const target = join(ctx.target, path);
  if (!existsSync(target)) return 'add';
  const text = readFileSync(target, 'utf8');
  const mine = hash(readFileSync(target));
  const theirs = hash(readFileSync(join(ctx.templateRoot, path)));
  if (mine === theirs) return 'current';
  const past = versions(ctx.templateRoot, path);
  if (ctx.lock.files?.[path] === mine || past.some((v) => hash(v) === mine)) return 'update';
  const onlyFolders = ROOTS_DECLARATION.test(text) && past.some((v) => ROOTS_DECLARATION.test(v) && withoutRoots(v) === withoutRoots(text));
  return onlyFolders ? 'update-folders' : 'conflict';
}

// One unit (a file, a folder or a group) moves together or not at all.
function unitItems(ctx, component, unit) {
  const paths = [unit].flat().flatMap((p) => walk(ctx.templateRoot, p));
  const names = (path) => [path, ...[unit].flat()];
  const items = paths.map((path) => {
    const found = fileStatus(ctx, path);
    let status = found === 'update-folders' ? 'update' : found;
    let note = found === 'update-folders' ? 'only its code folders and comments differ; folders move to .claude/template.json' : '';
    if (names(path).some((n) => ctx.skip.has(n))) status = 'skipped';
    else if (status === 'conflict' && names(path).some((n) => ctx.take.has(n))) status = 'update';
    if (status === 'conflict') note = 'changed in this project';
    return { component, kind: 'file', key: path, status, note };
  });
  const held = items.some((i) => i.status === 'conflict' || i.status === 'skipped');
  const dirty = items.filter((i) => i.status === 'update' && !ctx.allowDirty && isDirty(ctx.target, i.key));
  return items.map((i) => {
    if (!WRITES.has(i.status)) return i;
    if (dirty.includes(i)) return { ...i, status: 'blocked', note: 'has uncommitted changes' };
    return held || dirty.length ? { ...i, status: 'blocked', note: 'another file in the same unit is held back' } : i;
  });
}

function templateBlock(ctx, id) {
  const found = markedBlock(readFileSync(join(ctx.templateRoot, CLAUDE), 'utf8'), id);
  if (!found) throw new Error(`Template CLAUDE.md has no block "${id}"`);
  return found.content;
}

function blockItem(ctx, component, id) {
  const key = `block:${id}`;
  const content = templateBlock(ctx, id);
  const heading = content.split('\n')[0];
  const mine = readText(join(ctx.target, CLAUDE));
  const marked = mine === null ? null : markedBlock(mine, id);
  const loose = mine === null || marked ? null : section(mine, heading);
  const present = marked || loose;
  let status = 'add';
  let note = present ? '' : 'new section: check the project has no equivalent under another name';
  if (present) {
    const past = versions(ctx.templateRoot, CLAUDE).flatMap((v) => [markedBlock(v, id)?.content, section(v, heading)?.content]).filter(Boolean);
    const untouched = ctx.lock.blocks?.[id] === hash(present.content) || past.some((v) => hash(v) === hash(present.content));
    if (marked && hash(marked.content) === hash(content)) status = 'current';
    else status = untouched ? 'update' : 'conflict';
    note = status === 'conflict' ? `"${heading}" was changed in this project` : '';
  }
  if (ctx.skip.has(key)) status = 'skipped';
  else if (status === 'conflict' && ctx.take.has(key)) status = 'update';
  if (WRITES.has(status) && !ctx.allowDirty && mine !== null && isDirty(ctx.target, CLAUDE)) {
    return { component, kind: 'block', key, id, status: 'blocked', note: `${CLAUDE} has uncommitted changes` };
  }
  return { component, kind: 'block', key, id, status, note };
}

function readSettings(root) {
  const text = readText(join(root, SETTINGS));
  return text === null ? {} : JSON.parse(text);
}

// Records the value as written, so a later run can tell "ours, untouched" from "theirs".
const settingHash = (value) => hash(JSON.stringify(value));
const getPath = (object, path) => path.split('.').reduce((o, k) => o?.[k], object);
const setPath = (object, [head, ...rest], value) => ({ ...object, [head]: rest.length ? setPath(object[head] || {}, rest, value) : value });

// Template hooks that run scripts this component ships.
function componentHooks(ctx, definition) {
  const shipped = (definition.units || []).flat();
  return Object.entries(readSettings(ctx.templateRoot).hooks || {}).flatMap(([event, groups]) =>
    groups.flatMap((group) => group.hooks
      .filter((hook) => shipped.some((path) => hook.command?.includes(path)))
      .map((hook) => ({ event, matcher: group.matcher, hook }))));
}

function settingsItems(ctx, name, definition) {
  const mine = readSettings(ctx.target);
  const theirs = readSettings(ctx.templateRoot);
  const dirty = !ctx.allowDirty && existsSync(join(ctx.target, SETTINGS)) && isDirty(ctx.target, SETTINGS);
  const finish = (item) => (WRITES.has(item.status) && dirty ? { ...item, status: 'blocked', note: `${SETTINGS} has uncommitted changes` } : item);
  const keys = (definition.settings || []).map((path) => {
    const value = getPath(theirs, path);
    const current = getPath(mine, path);
    const untouched = current !== undefined && ctx.lock.settings?.[path] === settingHash(current);
    let status = untouched ? 'update' : 'kept';
    if (value === undefined || current === value) status = 'current';
    else if (current === undefined) status = 'add';
    return { component: name, kind: 'setting', key: `setting:${path}`, path, value, status, note: { kept: `project keeps ${current}`, update: `${current} becomes ${value}` }[status] || '' };
  });
  const hooks = (definition.hooks ? componentHooks(ctx, definition) : []).map(({ event, matcher, hook }) => {
    const has = (mine.hooks?.[event] || []).some((g) => g.hooks.some((h) => h.command === hook.command));
    return { component: name, kind: 'hook', key: `hook:${event}:${hook.command}`, event, matcher, hook, status: has ? 'current' : 'add', note: '' };
  });
  return [...keys, ...hooks].map(finish);
}

function lineItems(ctx, name, definition) {
  return Object.entries(definition.lines || {}).map(([path, wanted]) => {
    const present = new Set(lf(readText(join(ctx.target, path)) || '').split('\n').map((l) => l.trim()));
    const missing = wanted.filter((l) => !present.has(l));
    let status = missing.length ? 'add' : 'current';
    if (missing.length && !ctx.allowDirty && existsSync(join(ctx.target, path)) && isDirty(ctx.target, path)) status = 'blocked';
    return { component: name, kind: 'lines', key: `lines:${path}`, path, missing, status, note: status === 'blocked' ? 'has uncommitted changes' : '' };
  });
}

function seedItems(ctx, name, definition) {
  return (definition.seed || []).map((path) => {
    const item = { component: name, kind: 'seed', key: path, path, status: existsSync(join(ctx.target, path)) ? 'current' : 'add', note: '' };
    if (item.status === 'current' || path !== PROJECT_CONFIG) return item;
    const base = JSON.parse(readFileSync(join(ctx.templateRoot, path), 'utf8'));
    const hookFiles = (definition.units || []).flat().filter((p) => /record[^/]*\.mjs$/.test(p));
    const old = hookFiles.map((p) => readText(join(ctx.target, p))).find((t) => t !== null);
    const roots = ctx.codeRoots || (old === undefined ? base.codeRoots : detectCodeRoots(old));
    if (!roots) return { ...item, status: 'conflict', note: 'cannot tell which folders are code: pass --code-roots' };
    return { ...item, content: `${JSON.stringify({ ...base, codeRoots: roots }, null, 2)}\n`, note: `codeRoots: ${roots.join(', ')}` };
  });
}

// Paths the template used to ship. Removing them is the project's call, so this only says so.
function retiredItems(ctx, name, definition) {
  return Object.entries(definition.retired || {}).filter(([path]) => existsSync(join(ctx.target, path)))
    .map(([path, replacement]) => ({ component: name, kind: 'retired', key: path, status: 'retired', note: `replaced by ${replacement}; remove it by hand` }));
}

function componentItems(ctx, name) {
  const definition = ctx.manifest.components[name];
  // --skip works on any key the preview prints, whatever kind of item it is.
  const items = [
    ...(definition.units || []).flatMap((unit) => unitItems(ctx, name, unit)),
    ...seedItems(ctx, name, definition),
    ...(definition.blocks || []).map((id) => blockItem(ctx, name, id)),
    ...settingsItems(ctx, name, definition),
    ...lineItems(ctx, name, definition),
    ...retiredItems(ctx, name, definition),
  ].map((i) => (ctx.skip.has(i.key) && WRITES.has(i.status) ? { ...i, status: 'skipped' } : i));
  const missing = items.filter((i) => i.kind === 'file' && !WRITES.has(i.status) && !existsSync(join(ctx.target, i.key)));
  const runnable = items.map((i) => (i.kind === 'hook' && WRITES.has(i.status) && missing.some((file) => i.hook.command.includes(file.key))
    ? { ...i, status: 'blocked', note: 'the script it runs is not installed' }
    : i));
  // Hooks that call scripts must not move without those scripts.
  const held = definition.atomic && runnable.some((i) => ['conflict', 'blocked'].includes(i.status) && i.kind !== 'block');
  if (held) return runnable.map((i) => (WRITES.has(i.status) ? { ...i, status: 'blocked', note: `${name} is held back as a whole` } : i));
  // A kept section can describe the old files: say so, or the project's rules go stale.
  const moved = definition.seed?.includes(PROJECT_CONFIG) && runnable.some((i) => i.kind === 'file' && i.status === 'update');
  return runnable.map((i) => (moved && i.kind === 'block' && ['conflict', 'blocked', 'skipped'].includes(i.status)
    ? { ...i, note: `${i.note}; the hooks change, so point its text about code folders at ${PROJECT_CONFIG}` }
    : i));
}

function context({ templateRoot = ROOT, target, components, take = [], skip = [], codeRoots, allowDirty = false }) {
  const root = resolve(target);
  checkTarget(templateRoot, root);
  const manifest = loadManifest(templateRoot);
  const asked = components?.length ? components : Object.keys(manifest.components);
  const unknown = asked.filter((c) => !manifest.components[c]);
  if (unknown.length) throw new Error(`Unknown component(s): ${unknown.join(', ')}`);
  const names = [...new Set(asked.flatMap((c) => [...(manifest.components[c].requires || []), c]))];
  const lock = JSON.parse(readText(join(root, LOCK)) || '{}');
  return { templateRoot, target: root, manifest, names, lock, take: new Set(take), skip: new Set(skip), codeRoots, allowDirty };
}

export function plan(options) {
  const ctx = context(options);
  return ctx.names.flatMap((name) => componentItems(ctx, name));
}

function put(ctx, path, content) {
  assertPlain(ctx.target, path);
  mkdirSync(dirname(join(ctx.target, path)), { recursive: true });
  writeFileSync(join(ctx.target, path), content);
}

// Keep the project's own line endings when editing one of its files.
const eolOf = (text) => (text?.includes('\r\n') ? '\r\n' : '\n');

function writeBlocks(ctx, items) {
  if (!items.length) return;
  const original = readText(join(ctx.target, CLAUDE));
  const next = items.reduce((text, { id }) => {
    const content = templateBlock(ctx, id);
    const found = markedBlock(text, id) || section(text, content.split('\n')[0]);
    if (!found) return `${text.replace(/\n*$/, '')}\n\n${wrap(id, content)}\n`;
    const lines = text.split('\n');
    return [...lines.slice(0, found.start), wrap(id, content), ...lines.slice(found.end)].join('\n');
  }, lf(original ?? '# CLAUDE.md\n'));
  put(ctx, CLAUDE, next.replace(/\n/g, eolOf(original)));
}

function writeSettings(ctx, items) {
  if (!items.length) return;
  const next = items.reduce((settings, item) => {
    if (item.kind === 'setting') return setPath(settings, item.path.split('.'), item.value);
    const group = { ...(item.matcher ? { matcher: item.matcher } : {}), hooks: [item.hook] };
    const hooks = settings.hooks || {};
    return { ...settings, hooks: { ...hooks, [item.event]: [...(hooks[item.event] || []), group] } };
  }, readSettings(ctx.target));
  put(ctx, SETTINGS, `${JSON.stringify(next, null, 2)}\n`);
}

function writeLock(ctx, items) {
  const done = items.filter((i) => i.status === 'current' || WRITES.has(i.status));
  const files = Object.fromEntries(done.filter((i) => i.kind === 'file').map((i) => [i.key, hash(readFileSync(join(ctx.templateRoot, i.key)))]));
  const blocks = Object.fromEntries(done.filter((i) => i.kind === 'block').map((i) => [i.id, hash(templateBlock(ctx, i.id))]));
  const settings = Object.fromEntries(items.filter((i) => i.kind === 'setting' && WRITES.has(i.status)).map((i) => [i.path, settingHash(i.value)]));
  const lock = {
    version: ctx.manifest.version,
    commit: git(ctx.templateRoot, 'rev-parse', 'HEAD')?.trim() || null,
    components: [...new Set([...(ctx.lock.components || []), ...ctx.names])].sort(),
    files: { ...ctx.lock.files, ...files },
    blocks: { ...ctx.lock.blocks, ...blocks },
    settings: { ...ctx.lock.settings, ...settings },
  };
  const text = `${JSON.stringify(lock, null, 2)}\n`;
  if (lf(readText(join(ctx.target, LOCK)) || '') !== text) put(ctx, LOCK, text);
}

export function apply(options) {
  const ctx = context(options);
  const items = ctx.names.flatMap((name) => componentItems(ctx, name));
  const todo = items.filter((i) => WRITES.has(i.status));
  for (const item of todo.filter((i) => i.kind === 'file')) {
    assertPlain(ctx.target, item.key);
    mkdirSync(dirname(join(ctx.target, item.key)), { recursive: true });
    copyFileSync(join(ctx.templateRoot, item.key), join(ctx.target, item.key));
  }
  for (const item of todo.filter((i) => i.kind === 'seed')) put(ctx, item.path, item.content ?? readFileSync(join(ctx.templateRoot, item.path)));
  writeBlocks(ctx, todo.filter((i) => i.kind === 'block'));
  writeSettings(ctx, todo.filter((i) => i.kind === 'setting' || i.kind === 'hook'));
  for (const item of todo.filter((i) => i.kind === 'lines')) {
    const original = readText(join(ctx.target, item.path));
    const eol = eolOf(original);
    const head = original ? `${original.replace(/(\r?\n)*$/, '')}${eol}` : '';
    put(ctx, item.path, `${head}${item.missing.join(eol)}${eol}`);
  }
  writeLock(ctx, items);
  return items;
}

function parseArgs(argv) {
  const options = { take: [], skip: [], write: false, allowDirty: false };
  const list = (v) => (v || '').split(',').filter(Boolean);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--write') options.write = true;
    else if (arg === '--allow-dirty') options.allowDirty = true;
    else if (arg === '--components') options.components = list(argv[(i += 1)]);
    else if (arg === '--take') options.take.push(...list(argv[(i += 1)]));
    else if (arg === '--skip') options.skip.push(...list(argv[(i += 1)]));
    else if (arg === '--code-roots') options.codeRoots = list(argv[(i += 1)]);
    else if (arg.startsWith('--') || options.target) throw new Error(`Unknown argument: ${arg}`);
    else options.target = arg;
  }
  if (!options.target) throw new Error('Give the project folder.');
  if (options.write && !options.components?.length) throw new Error('--write needs --components, so nothing is applied by accident.');
  return options;
}

function report(items) {
  const manifest = loadManifest(ROOT);
  for (const name of [...new Set(items.map((i) => i.component))]) {
    const own = items.filter((i) => i.component === name);
    console.log(`\n${name} — ${manifest.components[name].description}`);
    const current = own.filter((i) => i.status === 'current').length;
    for (const item of own.filter((i) => i.status !== 'current')) console.log(`  ${item.status.padEnd(8)} ${item.key}${item.note ? `  (${item.note})` : ''}`);
    if (current) console.log(`  current  ${current} item(s)`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const items = options.write ? apply(options) : plan(options);
    report(items);
    const waiting = items.filter((i) => ['conflict', 'blocked'].includes(i.status)).length;
    console.log(`\n${options.write ? 'Applied.' : 'Preview only, nothing written.'}${waiting ? ` ${waiting} item(s) held back.` : ''}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
