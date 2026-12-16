// SessionStart hook: tells the assistant to work the pstack way, and where pstack is on this
// computer. pstack's skills are hidden from its skill list, so they are opened by path.
//   node .claude/skills/pstack-bridge/scripts/locate.mjs
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = 'pstack@cursor-plugins';
const SETTINGS = fileURLToPath(new URL('../../../settings.json', import.meta.url));
const BRIDGE = '.claude/skills/pstack-bridge/SKILL.md';
const ENTRY = ['skills', 'poteto-mode', 'SKILL.md'];

const readJson = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {});

// The plugin cache is shared by every project, so any copy of the pinned commit will do.
export function locate(configDir, pin) {
  const registry = readJson(join(configDir, 'plugins', 'installed_plugins.json'));
  const copies = (registry.plugins?.[PLUGIN] || []).filter((copy) => existsSync(join(copy.installPath, ...ENTRY)));
  const right = copies.find((copy) => copy.gitCommitSha === pin);
  if (right) return { status: 'pinned', root: right.installPath };
  return copies.length ? { status: 'other', root: copies[0].installPath, commit: copies[0].gitCommitSha } : { status: 'missing' };
}

// Claude Code registers a project's marketplace by itself only in a terminal session in a
// trusted folder, so both commands are given. Running them twice does no harm.
const commands = ({ repo, ref }, action) => [
  `claude plugin marketplace add ${repo}#${ref} --scope project`,
  `claude plugin ${action} ${PLUGIN} --scope project`,
].join('\n');

function main() {
  const source = readJson(SETTINGS).extraKnownMarketplaces?.['cursor-plugins']?.source || {};
  const pin = source.ref;
  const found = locate(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), pin);
  if (found.status === 'missing') {
    console.log(`pstack is NOT INSTALLED. Run these once from the project root, then start a new session or type /reload-plugins:\n${commands(source, 'install')}\nUntil then follow the house rules in ${BRIDGE} without pstack.`);
    return;
  }
  if (found.status === 'other') console.log(`WARNING: installed commit ${found.commit} is not the reviewed one. Run these from the project root, then start a new session:\n${commands(source, 'update')}`);
  console.log([
    'This project works the pstack way. Before your first code edit or investigation in this session, however small, read both files:',
    `1. ${BRIDGE}`,
    `2. ${join(found.root, ...ENTRY)}`,
    'Plain questions need neither.',
  ].join('\n'));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
