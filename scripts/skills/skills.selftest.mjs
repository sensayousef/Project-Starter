// Run: node --test scripts/skills/skills.selftest.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { parseSkill, loadCatalog } from './lib.mjs';
import { detectPacks, buildCommands, parseArgs } from './select.mjs';
import { checkSkill, checkCatalog } from './validate.mjs';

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

test('the committed catalog is valid', () => {
  assert.deepEqual(checkCatalog(catalog), []);
});
