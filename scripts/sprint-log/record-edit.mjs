// PostToolUse hook (Write|Edit|MultiEdit): records what kind of files were
// touched this session so the Stop hook can enforce the sprint-log rule.
// Always exits 0 — this script only observes, never blocks.
//
// Project settings live in .claude/template.json, so this file stays identical
// in every project and can be updated safely:
//   { "codeRoots": ["src/"], "ignorePaths": ["/dist/"],
//     "messages": { "missing": "...", "noSprint": "..." } }
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { enterProject, readConfig, recordEvent } from "./session-state.mjs";

const slashes = (path) => path.replace(/\\/g, "/").toLowerCase();

// The nearest folder at or above `folder` that git treats as a working tree.
function checkoutRoot(folder) {
  if (existsSync(join(folder, ".git"))) return folder;
  const parent = dirname(folder);
  return parent === folder ? null : checkoutRoot(parent);
}

// The .git folder every worktree of one repository shares. A worktree's .git is
// a file that points at its own folder, whose "commondir" names the shared one.
function sharedGitDir(root) {
  const dotGit = join(root, ".git");
  if (statSync(dotGit).isDirectory()) return slashes(dotGit);
  const own = resolve(root, readFileSync(dotGit, "utf8").replace(/^gitdir:\s*/, "").trim());
  const common = join(own, "commondir");
  return slashes(existsSync(common) ? resolve(own, readFileSync(common, "utf8").trim()) : own);
}

// The path inside this project, or null for a file that is not part of it:
// another project's sprint file must not count as this one's log.
function projectPath(full) {
  const within = (root) => {
    const base = `${slashes(root).replace(/\/$/, "")}/`;
    return slashes(full).startsWith(base) ? `/${slashes(full).slice(base.length)}` : null;
  };
  const inside = within(process.cwd());
  if (inside) return inside;
  const here = process.cwd();
  if (!existsSync(join(here, ".git"))) return null;
  const there = checkoutRoot(dirname(full));
  return there && sharedGitDir(here) === sharedGitDir(there) ? within(there) : null;
}

// Match whole folder names, relative to the project: a parent folder called
// "app" or "src" must not make every file in the project count as code.
function classify(full, { codeRoots, ignorePaths }) {
  const path = projectPath(full);
  if (!path) return null;
  const has = (part) => path.includes(`/${part.toLowerCase().replace(/^\//, "")}`);
  if (ignorePaths.some(has)) return null;
  if (has("tasks/sprints/")) return "sprint";
  if (codeRoots.some(has)) return "code";
  return null;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = input.tool_input?.file_path || "";
  const full = resolve(file);
  enterProject();
  const kind = file ? classify(full, readConfig()) : null;
  if (kind) recordEvent(input.session_id || "unknown", { kind, file });
} catch {
  // Never break the session because bookkeeping failed.
}
process.exit(0);
