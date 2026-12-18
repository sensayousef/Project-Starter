# Template changelog

Versions are set in `manifest.json`. A project records the version it received in `.claude/template-lock.json`.

## 2.2.0 — 2026-12-17

**Added**
- An opt-in pstack mode, the `pstack` component. Typing `/pstack` in a session switches that session to the pstack way of working; `/pstack off` returns to the default. The default mode loads nothing from it.
- `.claude/skills/pstack` (the switch), `.claude/skills/pstack-bridge` (house rules, model table, helper scripts) and `deslop`.
- The plugin is pinned in `.claude/settings.json` to a reviewed commit, and `skills/catalog.json` records that commit. `scripts/skills/validate.mjs` fails when the two differ.
- A PreToolUse hook that refuses a pstack agent started without a model, so it does not run on Opus unasked.
- The plugin needs a one-time install per clone; see `docs/skills.md`.

**Changed**
- `answer-me-with-html` is upstream's files at the pinned commit, unchanged (the earlier trimmed copy and its `hosts.md` and `writing.md` are gone).
- `caveman`, `security-and-hardening` and the frontend skill are upstream's files unchanged. The frontend skill is now `frontend-design`, not `ui-design`.
- Nothing else in default mode. The five skills (`ponytail`, `caveman`, `tdd`, `systematic-debugging`, `verification-before-completion`), the sprint-log hooks and `apply.mjs` are as in 2.1.1.

**Note**
- A template version 3.0.0 existed only on a feature branch. It never shipped from `main`. A project that received it needs a hand cleanup: restore the five skills, drop its session-start hook, and remove the always-on pstack rules.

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
