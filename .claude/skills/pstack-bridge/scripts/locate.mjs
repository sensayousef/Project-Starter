// Prints where the pstack plugin's skills are on this computer.
//   node .claude/skills/pstack-bridge/scripts/locate.mjs
// pstack's skills are hidden from the assistant's own skill list, so they are opened by path.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = 'pstack@cursor-plugins';
const SETTINGS = fileURLToPath(new URL('../../../settings.json', import.meta.url));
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

const INSTALL = `claude plugin install ${PLUGIN} --scope project`;

function main() {
  const pin = readJson(SETTINGS).extraKnownMarketplaces?.['cursor-plugins']?.source?.ref;
  const found = locate(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), pin);
  if (found.status === 'missing') {
    console.log(`NOT INSTALLED. Tell the user once to run: ${INSTALL}\nUntil then follow the house rules in this skill without pstack.`);
    return;
  }
  if (found.status === 'other') console.log(`WARNING: installed commit ${found.commit} is not the reviewed one (${pin}). Tell the user once to run: claude plugin update ${PLUGIN}`);
  console.log(`pstack: ${found.root}\nread next: ${join(found.root, ...ENTRY)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
