// Stop hook: if source code was edited this session but no file under
// tasks/sprints/ was updated, block the stop (exit 2) and tell the assistant
// to append a Session Log entry to the active sprint file first.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { clearState, enterProject, readConfig, readState } from "./session-state.mjs";

function hasSprintFile() {
  try {
    return readdirSync(join("tasks", "sprints")).some((f) => f.endsWith(".md"));
  } catch {
    return false;
  }
}

// A project may word the guidance its own way: "messages" in .claude/template.json.
function guidance(key, standard) {
  const own = readConfig().messages?.[key];
  return typeof own === "string" && own.trim() ? [own] : standard;
}

function message(files) {
  const next = hasSprintFile()
    ? guidance("missing", [
        "Before stopping: read tasks/active.md, open the CURRENT sprint file (the lowest-numbered",
        "sprint still listed there — sprints stay current until the user explicitly closes them),",
        "and append a dated entry under its '## Session Log' section using the format in CLAUDE.md",
        "(### YYYY-MM-DD — summary / What changed / Why / Status).",
      ])
    : guidance("noSprint", [
        "There is no active sprint: tasks/sprints/ has no sprint file. Create or promote one (see",
        "tasks/active.md), then add the Session Log entry to it.",
      ]);
  return [
    "SPRINT LOG MISSING: code files were modified this session but no sprint file was updated.",
    ...next,
    "Use the Edit or Write tool: a shell append (cat >>, Add-Content) is not seen by this hook.",
    `Files modified this session: ${files.join(", ")}`,
  ].join("\n");
}

function main() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  enterProject();
  const sessionId = input.session_id || "unknown";
  const state = readState(sessionId);
  if (!state) return 0; // nothing tracked this session

  if (state.codeEdited && !state.sprintLogged) {
    // If we already blocked once and the assistant still couldn't comply,
    // allow the stop to avoid an infinite loop.
    if (input.stop_hook_active) return 0;
    process.stderr.write(message(state.files));
    return 2;
  }

  clearState(sessionId);
  return 0;
}

let code = 0;
try {
  code = main();
} catch {
  code = 0; // never trap the user because bookkeeping failed
}
process.exitCode = code;
