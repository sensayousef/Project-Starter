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
- Status: tests 12/12 and validator pass; all 31 pack skills installed into a throwaway project at pinned commits (Claude + Codex); vendored `am.mjs` rebuilt from source byte-identical and renders a page with no update check. Index widened to 5,288 skills from 58 repos; caveman `NOTICE` added. Open: advisor/model/env settings need a session restart and are unverified without the user-level `advisorModel`; always-on reply format not yet exercised in a fresh session; CI job not yet run on GitHub; nothing committed

---

> When done: move this file to `tasks/archive/sprint-01-init.md`, remove from `tasks/active.md`.
