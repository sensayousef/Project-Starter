// Run: node --test scripts/skills/skills.selftest.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { parseSkill, loadCatalog, ROOT } from './lib.mjs';
import { detectPacks, buildCommands, parseArgs } from './select.mjs';
import { checkSkill, checkCatalog, checkPlugins } from './validate.mjs';
import { locate } from '../../.claude/skills/pstack-bridge/scripts/locate.mjs';

const catalog = loadCatalog();

function project(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'skills-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}
const pkg = (...deps) => JSON.stringify({ dependencies: Object.fromEntries(deps.map((d) => [d, '1'])) });

test('detects nothing in an empty project', (t) => {
  assert.deepEqual(detectPacks(project(t, {}), catalog), []);
});

test('detects packs from nested app folders', (t) => {
  const root = project(t, {
    'frontend/package.json': pkg('next', 'react'),
    'backend/prisma/schema.prisma': '',
    'mobile/pubspec.yaml': 'dependencies:\n  flutter:\n    sdk: flutter\n',
  });
  assert.deepEqual(detectPacks(root, catalog), ['flutter', 'prisma', 'react', 'web-ui']);
});

test('a React Native app does not get the web React packs', (t) => {
  const packs = detectPacks(project(t, { 'package.json': pkg('react', 'react-native', 'expo') }), catalog);
  assert.deepEqual(packs, ['expo', 'react-native']);
});

test('detects file-based packs', (t) => {
  const packs = detectPacks(project(t, { Dockerfile: '', 'infra/main.tf': '', 'wrangler.jsonc': '{}' }), catalog);
  assert.deepEqual(packs, ['cloudflare', 'docker', 'terraform']);
});

test('optional packs are never auto-detected', (t) => {
  const packs = detectPacks(project(t, { '.github/workflows/ci.yml': '' }), catalog);
  assert.deepEqual(packs, []);
});

test('install commands pin the commit and group skills by source', () => {
  const [cmd, ...rest] = buildCommands(catalog, ['prisma'], ['claude-code']);
  assert.equal(rest.length, 0);
  assert.equal(cmd[0], 'add');
  assert.match(cmd[1], /^prisma\/skills#[0-9a-f]{40}$/);
  assert.ok(cmd.includes('prisma-cli') && cmd.includes('--copy') && cmd.includes('-y'));
});

test('an extra agent also receives the core skills', () => {
  const cmds = buildCommands(catalog, [], ['claude-code', 'codex']);
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0][1], './.claude/skills');
  assert.ok(cmds[0].includes('codex') && !cmds[0].includes('claude-code'));
});

test('rejects unknown packs and unsafe values', () => {
  assert.throws(() => buildCommands(catalog, ['nope'], ['claude-code']), /Unknown pack/);
  assert.throws(() => parseArgs(['--agent', 'codex & calc']), /Invalid/);
  assert.throws(() => parseArgs(['--pack', 'a;b']), /Invalid/);
  assert.throws(() => parseArgs(['--bogus']), /Unknown option/);
});

test('parses folded descriptions', () => {
  const { fm, body } = parseSkill('---\nname: x\ndescription: >\n  one\n  two\n---\nBody\n');
  assert.equal(fm.name, 'x');
  assert.equal(fm.description, 'one two');
  assert.equal(body, 'Body\n');
});

test('validator reports a wrong name, unknown field and oversize body', () => {
  const text = `---\nname: other\ndescription: d\nbogus: 1\n---\n${'word '.repeat(6000)}`;
  const problems = checkSkill('mine', text).join('\n');
  assert.match(problems, /name/);
  assert.match(problems, /bogus/);
  assert.match(problems, /body/);
});

test('validator rejects an unpinned source', () => {
  const broken = { ...catalog, sources: { ...catalog.sources, 'prisma/skills': { commit: 'main', license: 'MIT' } } };
  assert.match(checkCatalog(broken).join('\n'), /prisma\/skills/);
});

const PIN = 'b'.repeat(40);
const pinned = (overrides = {}) => ({ plugins: { tool: { marketplace: 'shop', repo: 'o/r', commit: PIN, license: 'MIT', ...overrides } } });
const pluginSettings = (ref) => ({ extraKnownMarketplaces: { shop: { source: { source: 'github', repo: 'o/r', ref } } } });

test('validator ties a plugin to the reviewed commit, and leaves projects without it alone', () => {
  assert.deepEqual(checkPlugins(pinned(), pluginSettings(PIN)), []);
  assert.match(checkPlugins(pinned(), pluginSettings('main')).join(), /tool/);
  assert.match(checkPlugins(pinned({ commit: 'main' }), pluginSettings('main')).join(), /full SHA/);
  assert.deepEqual(checkPlugins(pinned(), { enabledPlugins: { 'their-own@place': true } }), []);
});

test('this template turns on exactly the plugins it reviewed', () => {
  const settings = JSON.parse(readFileSync(join(ROOT, '.claude', 'settings.json'), 'utf8'));
  const reviewed = Object.entries(catalog.plugins);
  assert.deepEqual(settings.enabledPlugins, Object.fromEntries(reviewed.map(([name, p]) => [`${name}@${p.marketplace}`, true])));
  for (const [, p] of reviewed) assert.equal(settings.extraKnownMarketplaces[p.marketplace].source.ref, p.commit);
});

test('the locator finds the pinned copy, and says when it is another one, another project\'s or missing', (t) => {
  const config = mkdtempSync(join(tmpdir(), 'locate-'));
  t.after(() => rmSync(config, { recursive: true, force: true }));
  const install = (name, gitCommitSha) => {
    const installPath = join(config, name);
    mkdirSync(join(installPath, 'skills', 'poteto-mode'), { recursive: true });
    writeFileSync(join(installPath, 'skills', 'poteto-mode', 'SKILL.md'), 'x');
    return { scope: 'project', projectPath: 'C:\\Work\\App', installPath, gitCommitSha };
  };
  const register = (...entries) => {
    mkdirSync(join(config, 'plugins'), { recursive: true });
    writeFileSync(join(config, 'plugins', 'installed_plugins.json'), JSON.stringify({ plugins: { 'pstack@cursor-plugins': entries } }));
  };
  const here = 'c:/work/app/';
  assert.equal(locate(config, PIN, here).status, 'missing');
  const other = install('other', 'c'.repeat(40));
  register(other);
  assert.equal(locate(config, PIN, here).status, 'other');
  const right = install('right', PIN);
  register(other, right, { ...right, installPath: join(config, 'deleted') });
  assert.deepEqual(locate(config, PIN, here), { status: 'pinned', root: right.installPath });
  assert.deepEqual(locate(config, PIN, 'c:/work/other'), { status: 'elsewhere', root: right.installPath });
  register({ ...right, scope: 'user', projectPath: undefined });
  assert.equal(locate(config, PIN, 'c:/work/other').status, 'pinned');
});

test('a pstack agent without a model is refused, because its own file names Opus', () => {
  const hook = join(ROOT, '.claude', 'skills', 'pstack-bridge', 'scripts', 'require-model.mjs');
  const start = (tool_input) => spawnSync(process.execPath, [hook], { input: JSON.stringify({ tool_name: 'Agent', tool_input }), encoding: 'utf8' });
  const refused = start({ subagent_type: 'pstack:poteto-agent', prompt: 'x' });
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /pstack-bridge\/models\.md/);
  assert.equal(start({ subagent_type: 'pstack:poteto-agent', model: 'sonnet' }).status, 0);
  assert.equal(start({ subagent_type: 'pstack:poteto-agent', model: 'opus' }).status, 0, 'the user may name Opus');
  assert.equal(start({ subagent_type: 'Explore' }).status, 0);
  assert.equal(start(undefined).status, 0);
});

test('the committed catalog is valid', () => {
  assert.deepEqual(checkCatalog(catalog), []);
});
