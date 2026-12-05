// PostToolUse hook (Write|Edit|MultiEdit): records what kind of files were
// touched this session so the Stop hook can enforce the sprint-log rule.
// Always exits 0 — this script only observes, never blocks.
//
// Project settings live in .claude/template.json, so this file stays identical
// in every project and can be updated safely:
//   { "codeRoots": ["src/"], "ignorePaths": ["/dist/"],
//     "messages": { "missing": "...", "noSprint": "..." } }
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readConfig, recordEvent } from "./session-state.mjs";

const slashes = (path) => path.replace(/\\/g, "/").toLowerCase();

// Match whole folder names, relative to the project: a parent folder called
// "app" or "src" must not make every file in the project count as code.
// Files outside the project are ignored: another project's sprint file must not
// count as this one's log.
function classify(filePath, { codeRoots, ignorePaths }) {
  const full = slashes(resolve(filePath));
  const base = `${slashes(process.cwd()).replace(/\/$/, "")}/`;
  if (!full.startsWith(base)) return null;
  const path = `/${full.slice(base.length)}`;
  const has = (part) => path.includes(`/${part.toLowerCase().replace(/^\//, "")}`);
  if (ignorePaths.some(has)) return null;
  if (has("tasks/sprints/")) return "sprint";
  if (codeRoots.some(has)) return "code";
  return null;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = input.tool_input?.file_path || "";
  const kind = file ? classify(file, readConfig()) : null;
  if (kind) recordEvent(input.session_id || "unknown", { kind, file });
} catch {
  // Never break the session because bookkeeping failed.
}
process.exit(0);
