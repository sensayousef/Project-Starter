# Template changelog

Versions are set in `manifest.json`. A project records the version it received in `.claude/template-lock.json`.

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
