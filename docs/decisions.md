# Decision Log

> Append-only. Each entry is an Architecture Decision Record (ADR).
> Never edit past entries — add new ones when decisions change.

## Format
```
### [YYYY-MM-DD] Decision title
**Context:** Why this choice was needed  
**Decision:** What was chosen  
**Alternatives:** What was ruled out and why  
**Consequences:** What this enables or constrains
```

---

### [Project Start] Feature-based folder structure
**Context:** Type-based folders (components/, hooks/, utils/) become unnavigable past ~20 files  
**Decision:** Organize by domain: `src/features/{domain}/`, shared code in `src/shared/`  
**Alternatives:** Type-based flat folders — ruled out because they scatter one feature across many folders  
**Consequences:** Each feature is self-contained; new developers find everything for a domain in one place

### [2026-12-05] Small vendored skill core, packs fetched on demand
**Context:** Over a thousand public skills exist. Every installed description costs context each session, and third-party skills run with the agent's permissions.  
**Decision:** Vendor 10 core skills at pinned commits. List reviewed stack packs in `skills/catalog.json` and install them with `npx skills@1.10.1` at pinned commits. Index everything else for search only. Sonnet main model with Opus advisor. HTML answer pages always on, with Read Aloud kept last.  
**Alternatives:** Vendor everything (bloat, stale copies, licensing); fetch everything (no offline core); own installer (the skills CLI already pins and locks).  
**Consequences:** A new project starts with about 550 tokens of skill descriptions. Updating a skill means reviewing the new commit and editing the catalog. Installing packs needs Node 22.20+.

### [2026-12-05] Two-way template sync with a public/private split
**Context:** Projects built from the template had drifted ahead of it, and each had hand-edited the same hook, so copying files over them would break enforcement.  
**Decision:** A manifest of template-owned files and marked `CLAUDE.md` blocks; per-project values in `.claude/template.json`; an apply script that updates only what a project never changed; a read-only scan with a decision record. Engine scripts live in this repo. The skills, project list and decisions live in the user's personal folder.  
**Alternatives:** Copying files wholesale (destroys project changes); git subtree or a package (projects have different layouts); skills inside this public repo (would sit next to private project details).  
**Consequences:** A new shared file must be added to the manifest. Nothing project-specific can be committed here. A project's own changes are never merged automatically: they are shown as conflicts.

### [2026-12-05] Pages replace chat text, and the page skill is cut to a core
**Context:** A health check found the page rule added a page on top of the chat answer, its skill file was about 7.4k tokens, and the template described it only as a token cost, so it was advised against. This replaces the "always on" part of the first skills decision.  
**Decision:** Pages only for tables, diagrams, findings, comparisons and plans with choices; the chat answer is then one line and the link. Read Aloud is unchanged. `SKILL.md` is cut to a core and the rest moved to `references/`. `html-replies` installs without the skills pack.  
**Alternatives:** Keep upstream's file whole (easy to compare, costs several thousand tokens a session); drop pages (loses the visual summary the user wants).  
**Consequences:** Updating from upstream now means re-trimming `SKILL.md` by hand. `am.mjs` stays byte-identical and hash-pinned.

### [2026-12-05] Old session-log entries live outside the sprint files
**Context:** Session start asks for every listed sprint file, and old log entries had grown to most of that weight, past what an assistant can read in full.  
**Decision:** A tool moves all but the newest three dated entries to `tasks/logs/`, leaving a link. Sprint files stay open until the user closes them.  
**Alternatives:** Ask sessions to read only the last entries (files stay huge and the rule stays unfollowable); close sprints early (only the user may).  
**Consequences:** History is one link away instead of loaded every session. Open notes buried in old entries must be carried forward by whoever runs the trim.

### [2026-12-17] One template, two modes: 2.1.1 by default, pstack on request
**Context:** pstack as the always-on way of working was merged, then reverted, because it cost more tokens for ordinary work. The user wants the earlier behavior by default and pstack for high-level or verification-heavy work.  
**Decision:** pstack is a session switch: `/pstack` turns it on for one session, `/pstack off` returns. It loads nothing by default and the five overlapping skills (ponytail, caveman, tdd, systematic-debugging, verification-before-completion) stay. Nothing pstack-related goes in `.claude/rules` or a SessionStart hook.  
**Alternatives:** A separate branch or template (two things to maintain, and they drift); a settings flag (needs a file edit and a restart); always-on (the cost that led to the revert).  
**Consequences:** The plugin stays enabled, so its agents and hidden skills add a small listing cost. Pstack mode relies on the assistant following the suspended-rules list in the switch skill, not on enforcement. Projects that received template 3.0.0 need a hand cleanup.

### [2026-12-18] The page skill is upstream's, unchanged
**Context:** The 2026-12-05 decision cut `SKILL.md` to a core and moved detail to `references/hosts.md` and `writing.md`. The user found the result did not behave like the skill they had set up from the upstream repository, and asked for it exactly as published.
**Decision:** `.claude/skills/answer-me-with-html/` is byte-identical to upstream at the pinned commit (`dd02b7a`). Nothing is trimmed or added. The `CLAUDE.md` Reply Format section is unchanged.
**Alternatives:** Move to upstream's newest release (an unaudited rewrite of `am.mjs`); keep the trimmed copy.
**Consequences:** About 7.4k tokens load once a session when the skill runs. `hosts.md` and `writing.md` are gone; `am.mjs` keeps its pinned hash.

**Also 2026-12-18:** `caveman`, `security-and-hardening` and the frontend skill are upstream's files too (the frontend skill keeps the name `frontend-design`). The user's rule: a requested skill ships whole and unchanged. `systematic-debugging` and `tdd` still carry small edits (renamed sibling references, one removed pointer) and are listed for the user to decide.
