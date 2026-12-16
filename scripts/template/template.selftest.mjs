// Run: node --test scripts/template/template.selftest.mjs
// Builds a small throwaway template and project repos; never touches real projects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { plan, apply, detectCodeRoots } from './apply.mjs';
import { scan, record } from './scan.mjs';
import { findLeaks } from './leak-check.mjs';
import { rotate } from './rotate-logs.mjs';
import { loadManifest, ROOT } from './lib.mjs';

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'core.autocrlf=false', ...args], { cwd, stdio: 'pipe' });
const write = (root, files) => {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
};
const read = (root, path) => readFileSync(join(root, path), 'utf8');

function repo(t, files, message = 'init') {
  const root = mkdtempSync(join(tmpdir(), 'tpl-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q');
  write(root, files);
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '--allow-empty', '-m', message);
  return root;
}

const block = (id, heading, body) => `<!-- template:begin ${id} -->\n## ${heading}\n${body}\n<!-- template:end ${id} -->\n`;
const OLD_HOOK = 'const CODE_ROOTS = ["src/", "app/"];\n// old\n';
const NEW_HOOK = 'import "./state.mjs";\n// new\n';
const HOOK_CMD = 'node "scripts/sprint-log/record.mjs"';
const settings = (extra = {}) => JSON.stringify({ model: 'sonnet', hooks: { PostToolUse: [{ matcher: 'Write', hooks: [{ type: 'command', command: HOOK_CMD }] }] }, ...extra }, null, 2);
const MANIFEST = {
  version: '2.0.0',
  components: {
    'sprint-log': {
      atomic: true, units: ['scripts/sprint-log/record.mjs', 'scripts/sprint-log/state.mjs'], seed: ['.claude/template.json'], hooks: true,
      lines: { '.gitignore': ['.claude/sprint-sessions/'] }, blocks: ['sprint-log'],
    },
    lessons: { units: ['docs/shared-lessons.md'], blocks: ['shared-lessons'] },
    models: { settings: ['model'] },
    plugin: {
      settings: ['extraKnownMarketplaces.shop.source.ref', 'enabledPlugins.tool@shop'],
      retired: { '.claude/skills/old': 'the tool plugin' },
    },
  },
};

function template(t) {
  const root = repo(t, {
    'scripts/sprint-log/record.mjs': OLD_HOOK,
    'CLAUDE.md': '# CLAUDE.md\n\n## Sprint Rule\nold wording\n',
  });
  write(root, {
    'template/manifest.json': JSON.stringify(MANIFEST),
    'scripts/sprint-log/record.mjs': NEW_HOOK,
    'scripts/sprint-log/state.mjs': '// state\n',
    'docs/shared-lessons.md': '# Shared\n',
    '.claude/settings.json': settings(),
    '.claude/template.json': '{"codeRoots":["src/"],"ignorePaths":["/dist/"]}\n',
    'CLAUDE.md': `# CLAUDE.md\n\n${block('sprint-log', 'Sprint Rule', 'new wording')}\n${block('shared-lessons', 'Shared Lessons', 'read them')}`,
  });
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'v2');
  return root;
}
const oldProject = (t, extra = {}) => repo(t, {
  'scripts/sprint-log/record.mjs': OLD_HOOK,
  'CLAUDE.md': '# CLAUDE.md\n\n## Sprint Rule\nold wording\n\n## My Own Section\nkeep me\n',
  '.claude/settings.json': JSON.stringify({ model: 'opus', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'node mine.js' }] }] } }),
  ...extra,
});
const byKey = (items) => Object.fromEntries(items.map((i) => [i.key, i.status]));
const ALL = ['sprint-log', 'lessons', 'models'];

test('a preview writes nothing', (t) => {
  const target = oldProject(t);
  const items = plan({ templateRoot: template(t), target, components: ALL });
  assert.equal(byKey(items)['scripts/sprint-log/record.mjs'], 'update');
  assert.equal(read(target, 'scripts/sprint-log/record.mjs'), OLD_HOOK);
  assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: target, encoding: 'utf8' }), '');
});

test('updates untouched files and sections, keeps everything the project owns', (t) => {
  const target = oldProject(t);
  apply({ templateRoot: template(t), target, components: ALL });
  assert.equal(read(target, 'scripts/sprint-log/record.mjs'), NEW_HOOK);
  assert.equal(read(target, 'docs/shared-lessons.md'), '# Shared\n');
  const claude = read(target, 'CLAUDE.md');
  assert.match(claude, /template:begin sprint-log -->\n## Sprint Rule\nnew wording/);
  assert.doesNotMatch(claude, /old wording/);
  assert.match(claude, /## My Own Section\nkeep me/);
  assert.match(claude, /## Shared Lessons\nread them/);
  const s = JSON.parse(read(target, '.claude/settings.json'));
  assert.equal(s.model, 'opus', 'an existing setting is never replaced');
  assert.equal(s.hooks.Stop[0].hooks[0].command, 'node mine.js');
  assert.equal(s.hooks.PostToolUse[0].hooks[0].command, HOOK_CMD);
  assert.deepEqual(JSON.parse(read(target, '.claude/template.json')).codeRoots, ['src/', 'app/']);
  assert.match(read(target, '.gitignore'), /\.claude\/sprint-sessions\//);
  assert.equal(JSON.parse(read(target, '.claude/template-lock.json')).version, '2.0.0');
});

test('applying twice changes nothing the second time', (t) => {
  const templateRoot = template(t);
  const target = oldProject(t);
  apply({ templateRoot, target, components: ALL });
  git(target, 'add', '-A');
  git(target, 'commit', '-q', '-m', 'applied');
  const again = plan({ templateRoot, target, components: ALL });
  assert.deepEqual(again.filter((i) => !['current', 'kept'].includes(i.status)), []);
});

test('a modified hook blocks the whole sprint-log component, not the others', (t) => {
  const mine = `${OLD_HOOK}myOwnRule();\n`;
  const target = oldProject(t, { 'scripts/sprint-log/record.mjs': mine });
  const items = apply({ templateRoot: template(t), target, components: ALL });
  const status = byKey(items);
  assert.equal(status['scripts/sprint-log/record.mjs'], 'conflict');
  assert.equal(status['scripts/sprint-log/state.mjs'], 'blocked');
  assert.equal(read(target, 'scripts/sprint-log/record.mjs'), mine);
  assert.equal(existsSync(join(target, 'scripts/sprint-log/state.mjs')), false);
  assert.equal(existsSync(join(target, '.claude/template.json')), false);
  assert.equal(existsSync(join(target, 'docs/shared-lessons.md')), true);
});

test('--take replaces a conflicting file', (t) => {
  const target = oldProject(t, { 'scripts/sprint-log/record.mjs': `${OLD_HOOK}myOwnRule();\n` });
  assert.equal(byKey(plan({ templateRoot: template(t), target, components: ['sprint-log'] }))['scripts/sprint-log/record.mjs'], 'conflict');
  apply({ templateRoot: template(t), target, components: ['sprint-log'], take: ['scripts/sprint-log/record.mjs'] });
  assert.equal(read(target, 'scripts/sprint-log/record.mjs'), NEW_HOOK);
});

test('uncommitted work is never overwritten without --allow-dirty', (t) => {
  const templateRoot = template(t);
  const target = oldProject(t);
  write(target, { 'CLAUDE.md': '# CLAUDE.md\n\n## Sprint Rule\nold wording\n\nunsaved note\n' });
  const status = byKey(plan({ templateRoot, target, components: ['lessons'] }));
  assert.equal(status['block:shared-lessons'], 'blocked');
});

test('an edited section is a conflict and can be skipped or taken', (t) => {
  const templateRoot = template(t);
  const target = oldProject(t, { 'CLAUDE.md': '# CLAUDE.md\n\n## Sprint Rule\nour team does it differently\n' });
  assert.equal(byKey(plan({ templateRoot, target, components: ['sprint-log'] }))['block:sprint-log'], 'conflict');
  assert.equal(byKey(plan({ templateRoot, target, components: ['sprint-log'], skip: ['block:sprint-log'] }))['block:sprint-log'], 'skipped');
});

test('a heading that differs only by a suffix or emoji is not duplicated', (t) => {
  const target = oldProject(t, { 'CLAUDE.md': '# CLAUDE.md\n\n## 🔊 Sprint Rule (our way)\nour own wording\n' });
  apply({ templateRoot: template(t), target, components: ['sprint-log'] });
  assert.equal(read(target, 'CLAUDE.md').match(/Sprint Rule/g).length, 1);
});

test('a hook edited only to name its code folders still updates', (t) => {
  const mine = '// our folders\nconst CODE_ROOTS = ["app/src/"];\n// old\n';
  const target = oldProject(t, { 'scripts/sprint-log/record.mjs': mine });
  const templateRoot = template(t);
  assert.equal(byKey(plan({ templateRoot, target, components: ['sprint-log'] }))['scripts/sprint-log/record.mjs'], 'update');
  apply({ templateRoot, target, components: ['sprint-log'] });
  assert.deepEqual(JSON.parse(read(target, '.claude/template.json')).codeRoots, ['app/src/']);
});

test('warns when hooks change but the rule describing them is kept', (t) => {
  const target = oldProject(t, { 'CLAUDE.md': '# CLAUDE.md\n\n## Sprint Rule\nfolders are listed in the script\n' });
  const kept = plan({ templateRoot: template(t), target, components: ['sprint-log'] }).find((i) => i.key === 'block:sprint-log');
  assert.equal(kept.status, 'conflict');
  assert.match(kept.note, /\.claude\/template\.json/);
});

test('scan lists identity scripts but not identity data', (t) => {
  const target = oldProject(t, { 'scripts/identity/who.mjs': '// who\n', 'scripts/identity.local.json': '{}' });
  const state = mkdtempSync(join(tmpdir(), 'tpl-state-'));
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const keys = scan({ templateRoot: template(t), projects: [{ name: 'demo', path: target }], state }).findings.map((f) => f.key);
  assert.ok(keys.includes('scripts/identity/who.mjs'));
  assert.ok(!keys.some((k) => k.endsWith('.local.json')));
});

test('code roots are read from both hand-edited hook styles', () => {
  assert.deepEqual(detectCodeRoots('const CODE_ROOTS = ["app/src/", "app/src-tauri/"];'), ['app/src/', 'app/src-tauri/']);
  assert.deepEqual(detectCodeRoots('if (p.includes("node_modules/")) return null;\nif (p.includes("app/src/") || p.includes("lib/")) return "code";'), ['app/src/', 'lib/']);
  assert.equal(detectCodeRoots('nothing here'), null);
});

test('refuses the template itself and a folder that is not a repository root', (t) => {
  const templateRoot = template(t);
  assert.throws(() => plan({ templateRoot, target: templateRoot, components: ALL }), /template itself/);
  const target = oldProject(t, { 'sub/file.txt': 'x' });
  assert.throws(() => plan({ templateRoot, target: join(target, 'sub'), components: ALL }), /root of a git repository/);
});

test('scan finds project additions, and decisions keep them from coming back', (t) => {
  const templateRoot = template(t);
  const target = oldProject(t, {
    'scripts/gate/check.mjs': '// gate\n',
    'tasks/lessons.md': '## Active\n### [2026-01-02] Do the thing\n**Problem:** x\n**Rule:** Always do the thing.\n',
  });
  const state = mkdtempSync(join(tmpdir(), 'tpl-state-'));
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const projects = [{ name: 'demo', path: target }];
  const first = scan({ templateRoot, projects, state });
  const kinds = first.findings.map((f) => `${f.kind}:${f.key}`);
  for (const expected of ['hook:Stop: node mine.js', 'script:scripts/gate/check.mjs', 'section:My Own Section', 'lesson:[2026-01-02] Do the thing']) {
    assert.ok(kinds.includes(expected), `${expected} in ${kinds}`);
  }
  record({ state, decisions: { '*': 'rejected' } });
  assert.deepEqual(scan({ templateRoot, projects, state }).findings, []);
  write(target, { 'scripts/gate/check.mjs': '// gate, improved\n' });
  const changed = scan({ templateRoot, projects, state }).findings;
  assert.deepEqual(changed.map((f) => f.key), ['scripts/gate/check.mjs']);
  assert.equal(changed[0].uncommitted, true);
});

test('leak check reports private terms and passes a clean tree', (t) => {
  const root = repo(t, { 'docs/a.md': 'Ask Alex Example about SecretProduct.\n', 'ok.md': 'generic\n' });
  assert.deepEqual(findLeaks(root, ['secretproduct']).map((l) => l.file), ['docs/a.md']);
  assert.deepEqual(findLeaks(root, ['nothing-like-this']), []);
});

test('the page component installs on its own, without the skills pack', (t) => {
  const keys = plan({ target: repo(t, {}), components: ['html-replies'] }).map((i) => i.key);
  assert.ok(keys.includes('.claude/skills/answer-me-with-html/SKILL.md'));
  assert.ok(keys.includes('block:reply-format'));
  assert.ok(keys.includes('lines:.gitattributes'));
  assert.deepEqual(keys.filter((k) => k.includes('project-kickoff') || k === 'block:skills'), []);
});

test('the skills pack ships the page skill with its update check turned off', (t) => {
  const keys = plan({ target: repo(t, {}), components: ['skills'] }).map((i) => i.key);
  assert.ok(keys.includes('setting:env.AM_NO_UPDATE_CHECK'));
});

test('a project that takes the skills without pstack passes the validator it receives', (t) => {
  const target = repo(t, {});
  apply({ target, components: ['skills'] });
  assert.equal(existsSync(join(target, '.claude/skills/pstack-bridge')), false);
  assert.match(execFileSync(process.execPath, ['scripts/skills/validate.mjs'], { cwd: target, encoding: 'utf8', stdio: 'pipe' }), /^OK/);
});

test('a hook is held back when the script it runs is not there', (t) => {
  const hookOf = (items) => items.find((i) => i.kind === 'hook').status;
  const skip = ['.claude/skills/pstack-bridge'];
  assert.equal(hookOf(plan({ target: repo(t, {}), components: ['pstack'] })), 'add');
  assert.equal(hookOf(plan({ target: repo(t, {}), components: ['pstack'], skip })), 'blocked');
});

test('--skip leaves an added line or setting alone', (t) => {
  const project = oldProject(t, { '.claude/settings.json': '{}' });
  const items = apply({ templateRoot: template(t), target: project, components: ['sprint-log', 'models'], skip: ['lines:.gitignore', 'setting:model'], allowDirty: true });
  assert.equal(byKey(items)['lines:.gitignore'], 'skipped');
  assert.equal(byKey(items)['setting:model'], 'skipped');
  assert.equal(existsSync(join(project, '.gitignore')), false);
  assert.equal(JSON.parse(read(project, '.claude/settings.json')).model, undefined);
});

const PLUGIN = (ref) => ({ extraKnownMarketplaces: { shop: { source: { source: 'github', ref } } }, enabledPlugins: { 'tool@shop': true } });
const commitAll = (root, message) => { git(root, 'add', '-A'); git(root, 'commit', '-q', '-m', message); };
const pluginTemplate = (t) => {
  const templateRoot = template(t);
  write(templateRoot, { '.claude/settings.json': settings(PLUGIN('v1')) });
  commitAll(templateRoot, 'plugin');
  return templateRoot;
};
const settingsOf = (root) => JSON.parse(read(root, '.claude/settings.json'));

test('a setting the template wrote follows the template, beside the project\'s own entries', (t) => {
  const templateRoot = pluginTemplate(t);
  const target = oldProject(t, { '.claude/settings.json': JSON.stringify({ extraKnownMarketplaces: { mine: { source: { source: 'github' } } }, enabledPlugins: { 'a@mine': false } }) });
  apply({ templateRoot, target, components: ['plugin'] });
  commitAll(target, 'applied');

  write(templateRoot, { '.claude/settings.json': settings(PLUGIN('v2')) });
  assert.equal(byKey(plan({ templateRoot, target, components: ['plugin'] }))['setting:extraKnownMarketplaces.shop.source.ref'], 'update');
  apply({ templateRoot, target, components: ['plugin'] });
  const after = settingsOf(target);
  assert.equal(after.extraKnownMarketplaces.shop.source.ref, 'v2');
  assert.deepEqual(after.extraKnownMarketplaces.mine, { source: { source: 'github' } });
  assert.deepEqual(after.enabledPlugins, { 'a@mine': false, 'tool@shop': true });
});

test('a setting the project changed or chose itself is kept', (t) => {
  const templateRoot = pluginTemplate(t);
  const target = oldProject(t, { '.claude/settings.json': JSON.stringify({ model: 'sonnet' }) });
  apply({ templateRoot, target, components: ['plugin', 'models'] });
  write(target, { '.claude/settings.json': JSON.stringify({ ...settingsOf(target), enabledPlugins: { 'tool@shop': false } }) });
  commitAll(target, 'plugin switched off');

  write(templateRoot, { '.claude/settings.json': settings({ ...PLUGIN('v1'), model: 'other' }) });
  const status = byKey(plan({ templateRoot, target, components: ['plugin', 'models'] }));
  assert.equal(status['setting:enabledPlugins.tool@shop'], 'kept');
  assert.equal(status['setting:model'], 'kept', 'same value as the template, but the project chose it');
});

test('a retired path is reported and never deleted', (t) => {
  const templateRoot = pluginTemplate(t);
  const target = oldProject(t, { '.claude/skills/old/SKILL.md': 'old\n' });
  const item = apply({ templateRoot, target, components: ['plugin'] }).find((i) => i.key === '.claude/skills/old');
  assert.equal(item.status, 'retired');
  assert.match(item.note, /the tool plugin/);
  assert.equal(read(target, '.claude/skills/old/SKILL.md'), 'old\n');
  const without = plan({ templateRoot, target: oldProject(t), components: ['plugin'] });
  assert.equal(without.some((i) => i.status === 'retired'), false);
});

test('line-ending rules name only the skill folders their component ships', () => {
  const stray = Object.entries(loadManifest(ROOT).components).flatMap(([name, c]) => (c.lines?.['.gitattributes'] || [])
    .filter((line) => !(c.units || []).flat().some((unit) => line === `${unit}/** -text`))
    .map((line) => `${name}: ${line}`));
  assert.deepEqual(stray, []);
});

// A sprint file shaped like real ones: CRLF, footer above the entries, a fenced example,
// a section that interrupts the log, an undated heading, and a byte that is not valid UTF-8.
const DASH = Buffer.from('—').toString('latin1'); // the UTF-8 bytes of a long dash, as the file holds them
const entry = (date, body) => `### ${date} ${DASH} x\r\n${body}\r\n\r\n`;
const SPRINT_HEAD = '# Sprint 01\r\n\r\n## Tasks\r\n- [ ] open\r\n\r\n## Session Log\r\n\r\n---\r\n\r\n> When done: archive.\r\n\r\n';
const E1 = entry('2026-01-01', '- one \x97 damaged\r\n```\r\n## not a heading\r\n### 2025-01-01 not an entry\r\n```');
const E2 = entry('2026-01-02', '- two\r\n\r\n---\r\n\r\nstill two');
const HANDOFF = '## Handoff\r\n\r\n### Traps\r\n- keep me\r\n\r\n';
const E3 = entry('2026-01-03', '- three');
const E4 = entry('2026-01-04', '- four');
const E5 = entry('2026-01-05', '- five');
const SPRINT = SPRINT_HEAD + E1 + E2 + HANDOFF + E3 + E4 + E5;
const POINTER = '\r\n> Older entries: [tasks/logs/sprint-01-log.md](../logs/sprint-01-log.md)\r\n';
const bytes = (root, path) => readFileSync(join(root, path), 'latin1');
const sprintRepo = (t) => {
  const root = repo(t, {});
  mkdirSync(join(root, 'tasks', 'sprints'), { recursive: true });
  writeFileSync(join(root, 'tasks', 'sprints', 'sprint-01.md'), SPRINT, 'latin1');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'sprint');
  return root;
};

test('rotating logs moves all but the newest entries, byte for byte', (t) => {
  const root = sprintRepo(t);
  const [result] = rotate(root, { keep: 3, write: true });
  assert.equal(result.moved, 2);
  assert.equal(bytes(root, 'tasks/sprints/sprint-01.md'),
    SPRINT_HEAD.replace('## Session Log\r\n', `## Session Log\r\n${POINTER}`) + HANDOFF + E3 + E4 + E5);
  assert.equal(bytes(root, 'tasks/logs/sprint-01-log.md'), `# sprint-01: older session log entries\r\n\r\n${E1}${E2}`);
});

test('rotating logs previews by default, repeats safely and appends later', (t) => {
  const root = sprintRepo(t);
  assert.equal(rotate(root, { keep: 3 })[0].moved, 2);
  assert.equal(bytes(root, 'tasks/sprints/sprint-01.md'), SPRINT);
  assert.equal(existsSync(join(root, 'tasks', 'logs')), false);

  rotate(root, { keep: 3, write: true });
  assert.equal(rotate(root, { keep: 3, write: true })[0].moved, 0);

  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'rotated');
  rotate(root, { keep: 2, write: true });
  const log = bytes(root, 'tasks/logs/sprint-01-log.md');
  assert.equal(log.endsWith(`${E1}${E2}${E3}`), true);
  assert.equal(bytes(root, 'tasks/sprints/sprint-01.md').split('Older entries').length, 2);
});

test('rotating logs leaves a sprint file with uncommitted work alone', (t) => {
  const root = sprintRepo(t);
  writeFileSync(join(root, 'tasks', 'sprints', 'sprint-01.md'), `${SPRINT}- in progress\r\n`, 'latin1');
  const [result] = rotate(root, { keep: 3, write: true });
  assert.equal(result.skipped, 'has uncommitted changes');
  assert.equal(existsSync(join(root, 'tasks', 'logs')), false);
});

test('nothing the manifest retires is still shipped', () => {
  const stale = Object.values(loadManifest(ROOT).components).flatMap((c) => Object.keys(c.retired || {})).filter((p) => existsSync(join(ROOT, p)));
  assert.deepEqual(stale, []);
});

test('the committed manifest only names files that exist', () => {
  const manifest = loadManifest(ROOT);
  const missing = Object.values(manifest.components).flatMap((c) => [...(c.units || []).flat(), ...(c.seed || [])]).filter((p) => !existsSync(join(ROOT, p)));
  assert.deepEqual(missing, []);
});
