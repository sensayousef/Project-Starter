// Run: node --test scripts/sprint-log/sprint-log.selftest.mjs
// Runs the real hook scripts in a throwaway project folder.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const RECORD = join(HERE, "record-edit.mjs");
const CHECK = join(HERE, "check-sprint-log.mjs");

function project(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), "sprint-log-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}
const SPRINT = { "tasks/sprints/sprint-01-init.md": "# Sprint\n" };
const edit = (file) => JSON.stringify({ session_id: "s1", tool_input: { file_path: file } });
// Claude Code sets CLAUDE_PROJECT_DIR; drop the one this test run may itself have inherited.
const { CLAUDE_PROJECT_DIR: _inherited, ...ENV } = process.env;
const record = (root, file, env = {}) => spawnSync(process.execPath, [RECORD], { cwd: root, env: { ...ENV, ...env }, input: edit(file), encoding: "utf8" });
const stop = (root, extra = {}) => spawnSync(process.execPath, [CHECK], { cwd: root, env: ENV, input: JSON.stringify({ session_id: "s1", ...extra }), encoding: "utf8" });

// A repository with a second worktree beside it, the way parallel agents work.
function withWorktree(t) {
  const root = realpathSync(project(t, { "main/tasks/sprints/sprint-01-init.md": "# Sprint\n" }));
  const main = join(root, "main");
  const tree = join(root, "tree");
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], { cwd: main, stdio: "pipe" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "init");
  git("worktree", "add", "-q", tree);
  return { root, main, tree };
}

test("blocks the stop when code was edited without a sprint entry", (t) => {
  const root = project(t, SPRINT);
  record(root, "src/a.js");
  const result = stop(root);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /SPRINT LOG MISSING/);
  assert.match(result.stderr, /shell append/);
});

test("allows the stop once a sprint file was edited, and cleans up", (t) => {
  const root = project(t, SPRINT);
  record(root, "src/a.js");
  record(root, "tasks/sprints/sprint-01-init.md");
  assert.equal(stop(root).status, 0);
  assert.equal(existsSync(join(root, ".claude/sprint-sessions/s1.events")), false);
});

test("parallel edits are all recorded", async (t) => {
  const root = project(t, SPRINT);
  const files = Array.from({ length: 40 }, (_, i) => `src/f${i}.js`);
  await Promise.all(files.map((file) => new Promise((done, fail) => {
    const child = spawn(process.execPath, [RECORD], { cwd: root, env: ENV, stdio: ["pipe", "ignore", "ignore"] });
    child.on("error", fail);
    child.on("close", done);
    child.stdin.end(edit(file));
  })));
  const result = stop(root);
  assert.equal(result.status, 2);
  assert.deepEqual(files.filter((file) => !result.stderr.includes(file)), []);
});

test("code roots come from .claude/template.json", (t) => {
  const root = realpathSync(project(t, { ...SPRINT, ".claude/template.json": JSON.stringify({ codeRoots: ["app/src/"] }) }));
  record(root, "src/a.js");
  assert.equal(stop(root).status, 0, "src/ is not a code root here");
  record(root, join(root, "app", "src", "b.ts"));
  assert.equal(stop(root).status, 2);
});

test("a sprint file outside the project does not count as this project's log", (t) => {
  const root = realpathSync(project(t, SPRINT));
  record(root, "src/a.js");
  record(root, join(dirname(root), "other", "tasks", "sprints", "sprint-01.md"));
  record(root, "../other/tasks/sprints/sprint-01.md");
  assert.equal(stop(root).status, 2);
});

test("code edited outside the project is not this project's code", (t) => {
  const root = realpathSync(project(t, SPRINT));
  record(root, join(dirname(root), "other", "src", "a.js"));
  record(root, "../other/src/b.js");
  assert.equal(stop(root).status, 0);
});

test("code edited in another worktree of the same repository counts", (t) => {
  const { main, tree } = withWorktree(t);
  record(main, join(tree, "docs", "notes.md"));
  assert.equal(stop(main).status, 0, "only code counts there too");
  record(main, join(tree, "src", "a.js"));
  assert.equal(stop(main).status, 2);
  record(main, join(tree, "tasks", "sprints", "sprint-01-init.md"));
  assert.equal(stop(main).status, 0);
});

test("a hook running inside a worktree reports to the session's project", (t) => {
  const { main, tree } = withWorktree(t);
  record(tree, join(tree, "src", "a.js"), { CLAUDE_PROJECT_DIR: main });
  assert.equal(existsSync(join(tree, ".claude")), false);
  assert.equal(stop(main).status, 2);
});

test("another repository next to this one is still not this project", (t) => {
  const { root, main } = withWorktree(t);
  const other = join(root, "other");
  mkdirSync(other);
  execFileSync("git", ["init", "-q"], { cwd: other });
  record(main, join(other, "src", "a.js"));
  assert.equal(stop(main).status, 0);
});

test("a sibling project in the same repository is not this project", (t) => {
  const { main } = withWorktree(t);
  const app = join(main, "packages", "one");
  mkdirSync(join(app, "tasks", "sprints"), { recursive: true });
  record(app, join(main, "packages", "two", "src", "a.js"));
  assert.equal(stop(app).status, 0);
});

test("a project can word the guidance for each case in .claude/template.json", (t) => {
  const messages = { missing: "Log it in the one open sprint.", noSprint: "Promote a planned sprint first." };
  const config = { ".claude/template.json": JSON.stringify({ messages }) };

  const withSprint = project(t, { ...SPRINT, ...config });
  record(withSprint, "src/a.js");
  const open = stop(withSprint).stderr;
  assert.match(open, /Log it in the one open sprint\./);
  assert.doesNotMatch(open, /lowest-numbered/);
  assert.match(open, /SPRINT LOG MISSING/);
  assert.match(open, /shell append/);
  assert.match(open, /src\/a\.js/);

  const without = project(t, { "tasks/sprints/.gitkeep": "", ...config });
  record(without, "src/a.js");
  assert.match(stop(without).stderr, /Promote a planned sprint first\./);
});

test("build output and planned sprints do not count", (t) => {
  const root = project(t, SPRINT);
  record(root, "frontend/dist/bundle.js");
  record(root, "backend/node_modules/x/index.js");
  assert.equal(stop(root).status, 0);
  record(root, "src/a.js");
  record(root, "tasks/future-sprints/later.md");
  assert.equal(stop(root).status, 2);
});

test("folder names above the project do not make its files code", (t) => {
  const outer = project(t, { "src/app/proj/tasks/sprints/sprint-01-init.md": "# Sprint\n" });
  const root = realpathSync(join(outer, "src", "app", "proj"));
  record(root, join(root, "docs", "notes.md"));
  record(root, join(root, "my-app", "readme.md"));
  assert.equal(stop(root).status, 0, "docs and my-app/ are not code");
  record(root, join(root, "frontend", "main.js"));
  assert.equal(stop(root).status, 2);
});

test("says what to do when there is no active sprint", (t) => {
  const root = project(t, { "tasks/sprints/.gitkeep": "" });
  record(root, "src/a.js");
  const result = stop(root);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /no active sprint/i);
});

test("does not loop: a second stop is allowed", (t) => {
  const root = project(t, SPRINT);
  record(root, "src/a.js");
  assert.equal(stop(root, { stop_hook_active: true }).status, 0);
});

test("still reads state written by the previous version", (t) => {
  const root = project(t, { ...SPRINT, ".claude/sprint-sessions/s1.json": JSON.stringify({ codeEdited: true, sprintLogged: false, files: ["src/old.js"] }) });
  assert.equal(stop(root).status, 2);
});
