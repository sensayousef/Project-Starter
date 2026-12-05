// PostToolUse hook (Write|Edit|MultiEdit): records what kind of files were
// touched this session so the Stop hook can enforce the sprint-log rule.
// Always exits 0 — this script only observes, never blocks.
//
// Project settings live in .claude/template.json, so this file stays identical
// in every project and can be updated safely:
//   { "codeRoots": ["src/"], "ignorePaths": ["/dist/"] }
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { recordEvent } from "./session-state.mjs";

const DEFAULTS = {
  codeRoots: ["src/", "frontend/", "backend/", "mobile/", "app/"],
  ignorePaths: ["node_modules/", "/target/", "/dist/"],
};

function config() {
  try {
    return { ...DEFAULTS, ...JSON.parse(readFileSync(join(".claude", "template.json"), "utf8")) };
  } catch {
    return DEFAULTS; // no config, or an unreadable one: enforce with the defaults
  }
}

const slashes = (path) => path.replace(/\\/g, "/").toLowerCase();

// Match whole folder names, relative to the project: a parent folder called
// "app" or "src" must not make every file in the project count as code.
function classify(filePath, { codeRoots, ignorePaths }) {
  const full = slashes(filePath);
  const base = `${slashes(process.cwd())}/`;
  const path = `/${(full.startsWith(base) ? full.slice(base.length) : full).replace(/^\//, "")}`;
  const has = (part) => path.includes(`/${part.toLowerCase().replace(/^\//, "")}`);
  if (ignorePaths.some(has)) return null;
  if (has("tasks/sprints/")) return "sprint";
  if (codeRoots.some(has)) return "code";
  return null;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = input.tool_input?.file_path || "";
  const kind = classify(file, config());
  if (kind) recordEvent(input.session_id || "unknown", { kind, file });
} catch {
  // Never break the session because bookkeeping failed.
}
process.exit(0);
