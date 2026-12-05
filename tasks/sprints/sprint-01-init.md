# Sprint 01 — Init

**Goal:** Initialize project and scaffold core structure  
**Start:** [Date]  
**End:** [Date]

---

## In Progress
- [ ]

## Todo
- [ ]

## Done
- [x] Initialize project from starter template

---

## Session Log

> Append one dated entry per implementation session (hook-enforced — see CLAUDE.md).
> Newest entries at the bottom. Format:
>
> ```markdown
> ### YYYY-MM-DD — <one-line summary>
> - What changed: <files/components modified>
> - Why: <reason or test failure that prompted the work>
> - Status: <what's now working / what's still open>
> ```

<!-- Add session entries below -->

### 2026-12-05 — Curated skills system, Opus advisor, HTML answer pages
- What changed: `.claude/skills/` (10 core skills), `skills/catalog.json` + `skills/index.tsv`, `scripts/skills/` (select, validate, build-index, lib, tests), `.claude/settings.json` (Sonnet + Opus advisor, update check off), `.gitattributes`, `docs/skills.md`, `CLAUDE.md` (Models, Skills, Reply Format), `AGENTS.md`, `INDEX.md`, `docs/INDEX.md`, `docs/decisions.md`, CI `skills` job
- Why: user asked for a researched, vetted, token-efficient skill set chosen per project, an Opus advisor by default, and `answer-me-with-html` after a security scan, keeping Read Aloud
- Status: tests 12/12 and validator pass; all 31 pack skills installed into a throwaway project at pinned commits (Claude + Codex); vendored `am.mjs` rebuilt from source byte-identical and renders a page with no update check. Index widened to 5,288 skills from 58 repos; caveman `NOTICE` added. (Committed on branch `feat/skills-and-template-sync`.) Open: advisor/model/env settings need a session restart and are unverified without the user-level `advisorModel`; always-on reply format not yet exercised in a fresh session; CI job not yet run on GitHub

### 2026-12-05 — Two-way template sync (template 2.0.0)
- What changed: `scripts/sprint-log/` (new `session-state.mjs`, tests, config-driven roots), `.claude/template.json`, `scripts/template/` (apply, scan, leak-check, lib, tests), `template/manifest.json` + `CHANGELOG.md`, `docs/shared-lessons.md`, `docs/template-sync.md`, `CLAUDE.md` / `AGENTS.md` (markers, shared lessons, Read Aloud on every reply), index and decision docs, CI. Outside the repo: user-level skills `template-updater` and `template-apply` with private state
- Why: user asked for a template that improves from its projects and can push updates back to them
- Review fixes: self-tests renamed to `*.selftest.mjs` (a project's test runner would have collected them); code folders matched as whole names relative to the project; apply warns when hooks move but a kept rule section would go stale; scan lists identity-handling code but not identity data
- Status: 37 script tests and the validator pass; apply verified on a throwaway clone of one project and on an empty repo; previews left all five projects unchanged; leak check clean. The old hook lost 188 of 240 records in a parallel test. Open: no real project updated; the two skills not yet run in a fresh session; Codex hooks and team/cost rules deferred; most scanned lessons still unreviewed. Committed and pushed to `main` at the user's request, so the CI job runs there for the first time

---

> When done: move this file to `tasks/archive/sprint-01-init.md`, remove from `tasks/active.md`.
