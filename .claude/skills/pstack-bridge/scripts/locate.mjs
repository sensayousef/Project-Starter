// SessionStart hook: tells the assistant to work the pstack way, and where pstack is on this
// computer. pstack's skills are hidden from its skill list, so they are opened by path.
//   node .claude/skills/pstack-bridge/scripts/locate.mjs
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = 'pstack@cursor-plugins';
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SETTINGS = join(ROOT, '.claude', 'settings.json');
const BRIDGE = '.claude/skills/pstack-bridge/SKILL.md';
const ENTRY = ['skills', 'poteto-mode', 'SKILL.md'];

const readJson = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {});

const folder = (path) => path.replace(/\\/g, '/').replace(/\/$/, '').toLowerCase();

// Plugins are installed for the main checkout, and a worktree's .git file points back at it.
function mainCheckout(root) {
  const dotGit = join(root, '.git');
  if (!existsSync(dotGit) || statSync(dotGit).isDirectory()) return root;
  return readFileSync(dotGit, 'utf8').match(/^gitdir:\s*(.+)[\\/]\.git[\\/]worktrees[\\/]/)?.[1] ?? root;
}

// pinned: the reviewed commit, installed for this project. other: a different commit is.
// elsewhere: only another project has the reviewed commit. Its files can be read, because the
// cache is shared, but pstack's own agents do not load here.
export function locate(configDir, pin, projectRoot) {
  const registry = readJson(join(configDir, 'plugins', 'installed_plugins.json'));
  const copies = (registry.plugins?.[PLUGIN] || []).filter((copy) => existsSync(join(copy.installPath, ...ENTRY)));
  const own = copies.filter((copy) => copy.scope === 'user' || (copy.projectPath && folder(copy.projectPath) === folder(projectRoot)));
  const reviewed = (copy) => copy.gitCommitSha === pin;
  if (own.some(reviewed)) return { status: 'pinned', root: own.find(reviewed).installPath };
  if (own.length) return { status: 'other', root: own[0].installPath, commit: own[0].gitCommitSha };
  return copies.some(reviewed) ? { status: 'elsewhere', root: copies.find(reviewed).installPath } : { status: 'missing' };
}

// Claude Code registers a project's marketplace by itself only in a terminal session in a
// trusted folder, so both commands are given. Running them twice does no harm.
const commands = ({ repo, ref }, action) => [
  `claude plugin marketplace add ${repo}#${ref} --scope project`,
  `claude plugin ${action} ${PLUGIN} --scope project`,
].join('\n');

function main() {
  const source = readJson(SETTINGS).extraKnownMarketplaces?.['cursor-plugins']?.source || {};
  const found = locate(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), source.ref, mainCheckout(ROOT));
  if (found.status === 'missing') {
    console.log(`pstack is NOT INSTALLED. Run these once from the project root, then start a new session or type /reload-plugins:\n${commands(source, 'install')}\nUntil then follow the house rules in ${BRIDGE} without pstack.`);
    return;
  }
  if (found.status === 'other') console.log(`WARNING: installed commit ${found.commit} is not the reviewed one. Run these from the project root, then start a new session:\n${commands(source, 'update')}`);
  if (found.status === 'elsewhere') console.log(`pstack can be read here but is not installed for this project, so its agents are missing. Run these once from the project root, then start a new session:\n${commands(source, 'install')}`);
  console.log([
    'This project works the pstack way. Before your first code edit or investigation in this session, however small, read both files:',
    `1. ${BRIDGE}`,
    `2. ${join(found.root, ...ENTRY)}`,
    'Plain questions need neither.',
  ].join('\n'));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
