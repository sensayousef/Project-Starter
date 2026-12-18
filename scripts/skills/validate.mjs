// Checks the shipped skills and the catalog. Exits 1 on any problem. Used by CI.
//   node scripts/skills/validate.mjs
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadCatalog, parseSkill, tokens, ROOT } from './lib.mjs';

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COMMIT = /^[0-9a-f]{40}$/;
const MAX_NAME = 64;
const MAX_DESCRIPTION = 1024;
// https://code.claude.com/docs/en/skills
const FIELDS = new Set(['name', 'description', 'when_to_use', 'argument-hint', 'arguments', 'disable-model-invocation', 'user-invocable',
  'allowed-tools', 'disallowed-tools', 'model', 'effort', 'context', 'agent', 'background', 'hooks', 'paths', 'shell', 'metadata', 'license', 'compatibility']);

export function checkSkill(dirName, text, { bodyLimit = 5000, exempt = false } = {}) {
  const { fm, body } = parseSkill(text);
  if (!fm) return [`${dirName}: no frontmatter`];
  const problems = [];
  if (fm.name !== dirName || !NAME.test(dirName) || dirName.length > MAX_NAME) problems.push(`name "${fm.name}" must be a valid name equal to its folder`);
  if (!fm.description || fm.description.length > MAX_DESCRIPTION) problems.push(`description must be 1-${MAX_DESCRIPTION} characters`);
  const unknown = Object.keys(fm).filter((k) => !FIELDS.has(k));
  if (unknown.length) problems.push(`unknown frontmatter field(s): ${unknown.join(', ')}`);
  if (!exempt && tokens(body) > bodyLimit) problems.push(`body is ~${tokens(body)} tokens, over the ${bodyLimit} limit`);
  return problems.map((p) => `${dirName}: ${p}`);
}

export function checkCatalog(catalog) {
  const problems = [];
  for (const [source, info] of Object.entries(catalog.sources)) {
    if (!COMMIT.test(info.commit)) problems.push(`source ${source}: commit must be a full SHA`);
    if (!info.license) problems.push(`source ${source}: license missing`);
  }
  for (const entry of catalog.core) {
    if (entry.commit !== null && !COMMIT.test(entry.commit)) problems.push(`core ${entry.name}: commit must be a full SHA`);
  }
  for (const [pack, { skills }] of Object.entries(catalog.packs)) {
    if (!NAME.test(pack)) problems.push(`pack ${pack}: invalid name`);
    for (const [source, names] of Object.entries(skills)) {
      if (!catalog.sources[source]) problems.push(`pack ${pack}: unknown source ${source}`);
      problems.push(...names.filter((n) => !NAME.test(n)).map((n) => `pack ${pack}: invalid skill name ${n}`));
    }
  }
  return problems;
}

// A plugin loads from its marketplace's commit, so that must be the one that was reviewed.
export function checkPlugins(catalog, settings) {
  return Object.entries(catalog.plugins || {}).flatMap(([name, { marketplace, repo, commit, license }]) => {
    const source = settings.extraKnownMarketplaces?.[marketplace]?.source;
    return [
      !COMMIT.test(commit) && `plugin ${name}: commit must be a full SHA`,
      !license && `plugin ${name}: license missing`,
      source && (source.repo !== repo || source.ref !== commit) && `plugin ${name}: settings.json loads ${source.repo}@${source.ref}, the reviewed one is ${repo}@${commit}`,
    ].filter(Boolean);
  });
}

function brokenLinks(name, dir, text) {
  const prose = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  return [...prose.matchAll(/\]\(([^)\s#]+)(#[^)]*)?\)/g)]
    .map((m) => m[1])
    .filter((link) => !/^([a-z]+:|\/|<)/i.test(link) && !existsSync(join(dir, link)))
    .map((link) => `${name}: broken link ${link}`);
}

function checkFiles(catalog) {
  const problems = [];
  const skillsDir = join(ROOT, '.claude', 'skills');
  let descriptionTokens = 0;
  for (const { name, commit, component } of catalog.core) {
    const dir = join(skillsDir, name);
    const file = join(dir, 'SKILL.md');
    if (!existsSync(file)) {
      // A skill that ships in its own component is absent where that component was not taken.
      if (component) continue;
      problems.push(`${name}: listed as core but ${file} is missing`);
      continue;
    }
    const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    problems.push(...checkSkill(name, text, { bodyLimit: catalog.limits.bodyTokens, exempt: name in catalog.budgetExceptions }));
    problems.push(...brokenLinks(name, dir, text));
    if (commit && !readdirSync(dir).some((f) => /^LICENSE/i.test(f))) problems.push(`${name}: vendored without a LICENSE file`);
    descriptionTokens += tokens(parseSkill(text).fm?.description || '');
  }
  if (descriptionTokens > catalog.limits.coreDescriptionTokens) {
    problems.push(`core descriptions are ~${descriptionTokens} tokens, over the ${catalog.limits.coreDescriptionTokens} limit`);
  }
  for (const [path, expected] of Object.entries(catalog.pinnedFiles)) {
    const file = join(ROOT, path);
    const actual = existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : 'missing';
    if (actual !== expected) problems.push(`${path}: does not match the audited file (sha256 ${actual})`);
  }
  return { problems, descriptionTokens };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const catalog = loadCatalog();
  const files = checkFiles(catalog);
  const settingsFile = join(ROOT, '.claude', 'settings.json');
  const settings = existsSync(settingsFile) ? JSON.parse(readFileSync(settingsFile, 'utf8')) : {};
  const problems = [...checkCatalog(catalog), ...checkPlugins(catalog, settings), ...files.problems];
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`OK: ${catalog.core.length} core skills (~${files.descriptionTokens} description tokens), ${Object.keys(catalog.packs).length} packs.`);
  }
}
