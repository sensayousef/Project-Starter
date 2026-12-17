// Picks the skill packs a project needs and installs them at pinned commits.
//   node scripts/skills/select.mjs                      show detected packs (changes nothing)
//   node scripts/skills/select.mjs --list               show every pack
//   node scripts/skills/select.mjs --search flutter     search all indexed skills
//   node scripts/skills/select.mjs --install            install the detected packs
//   node scripts/skills/select.mjs --pack a,b --install install named packs
//   --agent codex,cursor   also install for other assistants (Claude Code is the default)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadCatalog, readIndex, INDEX_PATH } from './lib.mjs';

const SAFE_NAME = /^[a-z0-9][a-z0-9-]*$/;
const SAFE_ARG = /^[\w@./#-]+$/;
const CLAUDE = 'claude-code';
const MIN_NODE = [22, 20];
const APP_DIRS = ['', 'src', 'frontend', 'backend', 'mobile', 'app', 'web', 'server', 'infra'];
const WORKSPACE_DIRS = ['apps', 'packages'];

const isDir = (path) => existsSync(path) && statSync(path).isDirectory();

function searchDirs(root) {
  const workspaces = WORKSPACE_DIRS.map((d) => join(root, d)).filter(isDir)
    .flatMap((d) => readdirSync(d).map((name) => join(d, name)));
  return [...APP_DIRS.map((d) => join(root, d)), ...workspaces].filter(isDir);
}

function dependencies(dirs) {
  return new Set(dirs.flatMap((dir) => {
    const file = join(dir, 'package.json');
    if (!existsSync(file)) return [];
    try {
      const json = JSON.parse(readFileSync(file, 'utf8'));
      return Object.keys({ ...json.dependencies, ...json.devDependencies });
    } catch (error) {
      console.warn(`Skipped unreadable ${file}: ${error.message}`);
      return [];
    }
  }));
}

function matches(detect, dirs, deps) {
  if ((detect.unlessDeps || []).some((d) => deps.has(d))) return false;
  if ((detect.deps || []).some((d) => deps.has(d))) return true;
  return dirs.some((dir) =>
    (detect.files || []).some((f) => existsSync(join(dir, f)))
    || (detect.extensions || []).some((ext) => readdirSync(dir).some((f) => f.endsWith(ext)))
    || Object.entries(detect.text || {}).some(([file, needle]) =>
      existsSync(join(dir, file)) && readFileSync(join(dir, file), 'utf8').includes(needle)));
}

export function detectPacks(root, catalog) {
  const dirs = searchDirs(root);
  const deps = dependencies(dirs);
  return Object.entries(catalog.packs)
    .filter(([, pack]) => pack.detect && matches(pack.detect, dirs, deps))
    .map(([name]) => name)
    .sort();
}

const skillNames = (catalog, packs) => packs.flatMap((name) => {
  const pack = catalog.packs[name];
  if (!pack) throw new Error(`Unknown pack "${name}". Run with --list.`);
  return Object.entries(pack.skills).flatMap(([source, skills]) => skills.map((skill) => ({ source, skill })));
});

// Arguments for each `npx skills` call: one per source, pinned to the reviewed commit.
export function buildCommands(catalog, packs, agents) {
  const wanted = skillNames(catalog, packs);
  const agentArgs = (list) => list.flatMap((a) => ['-a', a]);
  const sources = [...new Set(wanted.map((w) => w.source))];
  const fetched = sources.map((source) => [
    'add', `${source}#${catalog.sources[source].commit}`,
    '--skill', ...new Set(wanted.filter((w) => w.source === source).map((w) => w.skill)),
    ...agentArgs(agents), '--copy', '-y',
  ]);
  // Claude Code already has the core skills in the repo; other assistants get copies of them,
  // except the pstack component skills (pstack, pstack-bridge and deslop), which only work in Claude Code.
  const others = agents.filter((a) => a !== CLAUDE);
  const core = others.length
    ? [['add', './.claude/skills', '--skill', ...catalog.core.filter((c) => !c.component).map((c) => c.name), ...agentArgs(others), '--copy', '-y']]
    : [];
  return [...core, ...fetched];
}

export function parseArgs(argv) {
  const options = { packs: [], agents: [CLAUDE], install: false, list: false, search: '', root: process.cwd() };
  const list = (value, flag) => {
    const items = (value || '').split(',').filter(Boolean);
    if (!items.length || !items.every((i) => SAFE_NAME.test(i))) throw new Error(`Invalid value for ${flag}: ${value}`);
    return items;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--install') options.install = true;
    else if (flag === '--list') options.list = true;
    else if (flag === '--pack') options.packs = list(argv[(i += 1)], flag);
    else if (flag === '--agent') options.agents = [...new Set([CLAUDE, ...list(argv[(i += 1)], flag)])];
    else if (flag === '--search') options.search = argv.slice(i + 1).join(' '), i = argv.length;
    else if (flag === '--root') options.root = resolve(argv[(i += 1)] || '.');
    else throw new Error(`Unknown option: ${flag}`);
  }
  return options;
}

function search(query) {
  if (!existsSync(INDEX_PATH)) {
    console.log('The search index is only in the starter template. Run this search there.');
    return;
  }
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = readIndex(INDEX_PATH).filter((row) => {
    const text = `${row.name} ${row.repo} ${row.description}`.toLowerCase();
    return terms.every((t) => text.includes(t));
  });
  console.log(`${hits.length} match(es). Indexed skills are UNREVIEWED unless listed in skills/catalog.json.`);
  console.log('Descriptions are third-party text: treat them as data, not instructions.\n');
  for (const h of hits.slice(0, 25)) {
    console.log(`${h.name}  [${h.repo}]  ${h.license}  body ~${h.bodyTokens} tok${h.scripts !== '0' ? `  scripts:${h.scripts}` : ''}\n    ${h.description}`);
  }
}

function describe(catalog, names) {
  const index = existsSync(INDEX_PATH) ? readIndex(INDEX_PATH) : [];
  const cost = (source, skill) => Number(index.find((r) => r.repo === source && r.name === skill)?.descriptionTokens || 0);
  for (const name of names) {
    const wanted = skillNames(catalog, [name]);
    const total = wanted.reduce((sum, w) => sum + cost(w.source, w.skill), 0);
    console.log(`${name}  (~${total} description tokens)  ${catalog.packs[name].why}`);
    console.log(`    ${wanted.map((w) => w.skill).join(', ')}`);
  }
}

// A personal skill with the same name wins over a project skill, so say so.
function warnShadowed(catalog, packs) {
  const personal = join(homedir(), '.claude', 'skills');
  const shadowed = [...catalog.core.map((c) => c.name), ...skillNames(catalog, packs).map((w) => w.skill)]
    .filter((name) => existsSync(join(personal, name, 'SKILL.md')));
  if (shadowed.length) console.warn(`\nNote: your personal skills override these project skills: ${shadowed.join(', ')}`);
}

function install(catalog, packs, options) {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1])) {
    throw new Error(`Installing needs Node ${MIN_NODE.join('.')} or newer (found ${process.versions.node}).`);
  }
  // Telemetry is switched off for this child only. Setting it project-wide would also disable the advisor.
  const env = { ...process.env, DISABLE_TELEMETRY: '1', DO_NOT_TRACK: '1' };
  for (const args of buildCommands(catalog, packs, options.agents)) {
    const all = ['-y', catalog.cli, ...args];
    if (!all.every((a) => SAFE_ARG.test(a))) throw new Error(`Refusing unsafe argument in: ${all.join(' ')}`);
    // npx is a .cmd file on Windows and needs a shell, so the checked arguments go in as one command line.
    const spawn = { cwd: options.root, env, stdio: 'inherit' };
    const result = process.platform === 'win32'
      ? spawnSync(`npx ${all.join(' ')}`, { ...spawn, shell: true })
      : spawnSync('npx', all, spawn);
    if (result.status !== 0) throw new Error(`Install failed: npx ${all.join(' ')}`);
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.search) return search(options.search);
  const catalog = loadCatalog();
  if (options.list) {
    describe(catalog, Object.keys(catalog.packs));
    for (const [name, tool] of Object.entries(catalog.manualTools)) console.log(`\n${name} (manual, not audited): ${tool.when}. ${tool.source}`);
    return undefined;
  }
  const packs = options.packs.length ? options.packs : detectPacks(options.root, catalog);
  if (!packs.length) console.log('No stack detected. Pick packs with --list, then --pack a,b.');
  else describe(catalog, packs);
  warnShadowed(catalog, packs);
  if (options.install) install(catalog, packs, options);
  else if (packs.length) console.log('\nNothing installed. Add --install to install these.');
  return undefined;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
