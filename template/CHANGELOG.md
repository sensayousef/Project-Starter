# Template changelog

Versions are set in `manifest.json`. A project records the version it received in `.claude/template-lock.json`.

## 3.0.0 — 2026-12-16

Major because it changes how work is approved. Existing projects get it only when the `pstack` component is applied to them.

**Added**
- `pstack` component: the [pstack](https://github.com/cursor/plugins/tree/main/pstack) plugin at a reviewed commit, a bridge skill with the house rules that win over it, a session-start hook that names the files to read, a hook that stops pstack's agents from running on Opus unasked, `deslop`, and a model file that puts Sonnet on every role with Opus as advisor.
- `validate.mjs` fails when the plugin commit in `settings.json` is not the reviewed one in the catalog.
- `retired` status in `apply.mjs`, for files the template no longer ships.
- Lessons name the check that enforces them.

- Needs a one-time plugin install in each clone (`docs/skills.md`).

**Changed**
- Commits, feature branch pushes and pull requests need no approval. Merges, deploys, force-pushes to shared branches, deleting data, outside messages and spending still do.
- A plan waits for approval only for big or hard-to-undo work.
- The find-and-report testing protocol applies when the user asks for testing, not while building or fixing.
- A setting the template wrote, and the project never changed, now follows the template.
- The sprint-log hooks count edits in other worktrees of the same repository. This reverses part of 2.1.0.

**Removed**
- `ponytail`, `caveman`, `tdd`, `systematic-debugging` and `verification-before-completion`. pstack covers each of them.

## 2.1.1 — 2026-12-05

**Fixed**
- `skills` and `html-replies` set line-ending handling for every folder under `.claude/skills/`, including a project's own skills. Each rule now names one shipped folder. A project that already has the broad line keeps it; remove it by hand if the project has its own skills.
- `--skip` had no effect on added lines, settings or hooks. It now works on any key the preview prints.

## 2.1.0 — 2026-12-05

**Fixed**
- The sprint-log hook counted files outside the project, so another project's sprint file could satisfy the rule. Outside files are now ignored, including separate worktrees.
- `skills` without `html-replies` let the caveman voice reach Read Aloud and left the page tool's update check on.

**Changed**
- Pages replace chat text: only for tables, diagrams, findings, comparisons and plans with choices, then one chat line and the link. Read Aloud is unchanged.
- The page skill's `SKILL.md` is cut from about 7.4k tokens to about 1.6k; detail moved to `references/`.
- `html-replies` installs on its own, without the skills pack, and states its real cost.

**Added**
- `messages.missing` and `messages.noSprint` in `.claude/template.json`, so a project keeps its own hook guidance.

## 2.0.0 — 2026-12-05

**Fixed**
- Sprint-log hook lost records when edits ran in parallel (in a 40-edit test, most were dropped), so a written sprint entry could be reported as missing. Each edit is now stored as its own file.
- Code folders are matched as whole folder names inside the project. Before, a parent folder such as `app/` made every file count as code, and `my-app/` matched `app/`.
- Self-tests are named `*.selftest.mjs` so a project's own test runner does not collect them.

**Changed**
- Code folders moved out of the hook script into `.claude/template.json`, so the hooks can be updated in any project.
- Build output (`/dist/`, `/target/`, `node_modules/`) no longer counts as code.
- The blocked-stop message handles "no active sprint" and warns that shell appends are not seen.
- Read Aloud is required on every reply, with no exemptions.

**Added**
- `docs/shared-lessons.md`: 14 rules learned from real projects.
- Template-owned `CLAUDE.md` sections carry `template:begin` / `template:end` markers.
- `manifest.json` and the scripts in `scripts/template/` to apply the template to a project and to scan projects for improvements.
- Hook tests shipped with the hooks.

## 1.0.0
- Initial scaffold, sprint-log hooks, skills system.
