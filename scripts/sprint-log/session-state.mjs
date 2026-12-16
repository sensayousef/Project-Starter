// Per-session bookkeeping shared by the sprint-log hooks.
//
// Why one file per event and not one state file: the PostToolUse hook runs once
// per tool call, and edits sent in one parallel batch run their hooks at the
// same time. A shared file that each run reads, changes and writes back loses
// updates. So every run only ADDS its own file, and the Stop hook folds them.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

export const STATE_DIR = join(".claude", "sprint-sessions");

// A parallel agent's hooks run inside its own worktree. Claude Code keeps
// CLAUDE_PROJECT_DIR on the folder the session started in, so settings and
// records stay in the one place the Stop hook looks.
export function enterProject() {
  if (process.env.CLAUDE_PROJECT_DIR) process.chdir(process.env.CLAUDE_PROJECT_DIR);
}

const DEFAULTS = {
  codeRoots: ["src/", "frontend/", "backend/", "mobile/", "app/"],
  ignorePaths: ["node_modules/", "/target/", "/dist/"],
  messages: {},
};

// Project settings. A missing or unreadable file means the defaults, so the rule still applies.
export function readConfig() {
  try {
    return { ...DEFAULTS, ...JSON.parse(readFileSync(join(".claude", "template.json"), "utf8")) };
  } catch {
    return DEFAULTS;
  }
}

const eventsDir = (sessionId) => join(STATE_DIR, `${sessionId}.events`);
// Written by earlier versions of the hooks; still read so a session that straddles the change is not lost.
const legacyFile = (sessionId) => join(STATE_DIR, `${sessionId}.json`);

// event: { kind: "code" | "sprint", file }. Written under a temporary name and
// renamed, so a reader never sees half of it.
export function recordEvent(sessionId, event) {
  const dir = eventsDir(sessionId);
  mkdirSync(dir, { recursive: true });
  const name = `${Date.now()}-${process.pid}-${randomBytes(4).toString("hex")}.json`;
  const temporary = join(dir, `${name}.tmp`);
  writeFileSync(temporary, JSON.stringify(event));
  renameSync(temporary, join(dir, name));
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null; // an unreadable record is skipped, never fatal
  }
}

// Returns { codeEdited, sprintLogged, files }, or null when nothing was recorded.
export function readState(sessionId) {
  const dir = eventsDir(sessionId);
  const events = existsSync(dir)
    ? readdirSync(dir).filter((n) => n.endsWith(".json")).sort().map((n) => readJson(join(dir, n))).filter(Boolean)
    : [];
  const legacy = existsSync(legacyFile(sessionId)) ? readJson(legacyFile(sessionId)) : null;
  if (events.length === 0 && !legacy) return null;

  const start = { codeEdited: false, sprintLogged: false, files: [], ...legacy };
  return events.reduce(
    (state, event) => ({
      codeEdited: state.codeEdited || event.kind === "code",
      sprintLogged: state.sprintLogged || event.kind === "sprint",
      files: state.files.includes(event.file) ? state.files : [...state.files, event.file],
    }),
    start,
  );
}

export function clearState(sessionId) {
  rmSync(eventsDir(sessionId), { recursive: true, force: true });
  rmSync(legacyFile(sessionId), { force: true });
}
