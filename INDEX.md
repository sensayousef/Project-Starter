# Project Index

> **Canonical map of every important file in the repo.**
> Auto-loaded reference for the assistant — look here first instead of guessing or searching.
> **Update rule:** any time a file is added, moved, renamed, or changes scope, update this index in the same task.

---

## Quick "Where do I look for…" lookup

| If you need… | Go to |
|---|---|
| Project rules / workflow | `CLAUDE.md` (root) |
| Cross-tool assistant rules / Read Aloud | `AGENTS.md` (root) |
| Current project state (stage, sprint, stack) | `.context/current.md` |
| Active sprint + goal | `tasks/active.md` → `tasks/sprints/sprint-NN-*.md` |
| AI self-correction lessons | `tasks/lessons.md` → `## Active` |
| Tech stack / folder structure / patterns | `docs/architecture.md` |
| Architectural decision history (ADR) | `docs/decisions.md` |
| Docs-only routing | `docs/INDEX.md` |
| Sprint-log hook scripts | `scripts/sprint-log/` |
| Switch to pstack mode | `.claude/skills/pstack/SKILL.md` |
| pstack mode house rules, model per role | `.claude/skills/pstack-bridge/SKILL.md`, `.claude/skills/pstack-bridge/models.md` |
| Skills: what's installed, packs, audit | `docs/skills.md`, `skills/catalog.json` |
| Install or search skills | `scripts/skills/select.mjs` |
| Apply the template to a project, or harvest improvements | `docs/template-sync.md` |
| What changed between template versions | `template/CHANGELOG.md` |
| Rules learned across projects | `docs/shared-lessons.md` |
| Env variable template | `.env.example` |
| CI pipeline | `.github/workflows/ci.yml` |

---

## Root

| File | What's inside |
|---|---|
| `CLAUDE.md` | Auto-loaded session rules: session-start sequence, lookup rule, workflow, sprint-log rule, folder ownership, code rules, testing protocol, Read Aloud. |
| `AGENTS.md` | Cross-tool instructions for any AI coding assistant (Codex, Cursor, Aider, etc.). Defers to `CLAUDE.md`; carries the Read Aloud rule. |
| `INDEX.md` | This file. Master TOC. |
| `.env.example` | Documented template for every env var the app needs. No real values ever — copy to `.env` (gitignored). |
| `.gitignore` | Version-control exclusions (multi-stack: Node, Python, Java/Kotlin, Dart, Rust) + `.claude/sprint-sessions/`. |
| `.gitattributes` | Keeps vendored skills byte-identical to the audited files. |

---

## `.context/` — project state

| File | What's inside |
|---|---|
| `current.md` | ≤ 40 lines. Project name, stage, active sprint, tech stack, last decision, status flags. **Read first after this index.** |

---

## `tasks/` — sprint + lessons tracking

| File | What's inside |
|---|---|
| `active.md` | Routing table — which sprint files are running. **Read after `current.md`.** |
| `lessons.md` | AI self-improvement lessons. `## Active` (enforce now) + `## Internalized` (graduated). |
| `sprints/sprint-01-init.md` | Initial scaffold sprint. Sprint files carry a `## Session Log` (hook-enforced — see `CLAUDE.md`). |
| `archive/` | Closed sprints (audit trail). Empty until the first sprint closes. |

---

## `docs/` — documentation

| File | What's inside |
|---|---|
| `INDEX.md` | Docs-only sub-index. Routes within `docs/`; the master map is this root `INDEX.md`. |
| `architecture.md` | Stack table, folder structure, key patterns, external services. |
| `skills.md` | Skill layers and commands, review scope, HTML-page skill audit, advisor notes. |
| `template-sync.md` | Apply and scan commands, components, statuses, public-repo rule. |
| `shared-lessons.md` | 14 cross-project rules (template-owned). |
| `decisions.md` | Append-only Architecture Decision Record (ADR) log. |

---

## `scripts/` — build & automation

| File | What's inside |
|---|---|
| `sprint-log/record-edit.mjs` | PostToolUse hook — records which file kinds were edited this session (observe only, never blocks). |
| `sprint-log/check-sprint-log.mjs` | Stop hook — blocks session end if source code was edited but no sprint file was updated. |
| `sprint-log/session-state.mjs` | Project settings from `.claude/template.json`, and one record file per edit so parallel edits are never lost. |
| `sprint-log/sprint-log.selftest.mjs` | Hook tests: `node --test scripts/sprint-log/sprint-log.selftest.mjs`. |
| `template/apply.mjs` | Previews and applies the template to one project without overwriting its work. |
| `template/scan.mjs` | Read-only scan of projects for improvements, with a decision record kept outside the repo. |
| `template/rotate-logs.mjs` | Moves old Session Log entries of a project into `tasks/logs/`, byte for byte, preview first. |
| `template/leak-check.mjs` | Fails if private names or paths are about to enter this public repository. |
| `template/lib.mjs` | Shared hashing, git and `CLAUDE.md` section helpers. |
| `template/template.selftest.mjs` | Tests: `node --test scripts/template/template.selftest.mjs`. |
| `skills/select.mjs` | Detects the stack, installs matching skill packs at pinned commits, searches the index. |
| `skills/validate.mjs` | Checks skill format, token budgets, licenses, pinned commits and the audited bundle hash. |
| `skills/build-index.mjs` | Rebuilds `skills/index.tsv` from the listed repositories. |
| `skills/lib.mjs` | Shared catalog, frontmatter and index helpers. |
| `skills/skills.selftest.mjs` | Tests: `node --test scripts/skills/skills.selftest.mjs`. |

---

## `template/` — what projects receive

| File | What's inside |
|---|---|
| `manifest.json` | Template version and the components a project can receive. |
| `CHANGELOG.md` | What changed in each version. |

`.claude/template.json` holds this repo's own hook settings (code folders).

---

## `skills/` — catalog (not loaded by the assistant)

| File | What's inside |
|---|---|
| `catalog.json` | Source of truth: core skills, packs, detection rules, pinned commits, budgets. |
| `index.tsv` | 5,288 skills from 58 repositories, **unreviewed**, search only. |

---

## `.claude/` — Claude Code config

| File | What's inside |
|---|---|
| `settings.json` | Sonnet main model + Opus advisor, permission allowlist, update check off for HTML pages, sprint-log hooks, the pstack plugin pin, the Agent model-guard hook. |
| `skills/` | Core skills: `project-kickoff`, `ponytail`, `systematic-debugging`, `tdd`, `verification-before-completion`, `research`, `security-and-hardening`, `ui-design`, `caveman`, `answer-me-with-html`. |
| `skills/pstack/SKILL.md` | The `/pstack` switch (opt-in, changes no files): turns pstack mode on for one session, `/pstack off` returns. |
| `skills/pstack-bridge/` | House rules for pstack mode, opened only by `/pstack`: `SKILL.md`, `models.md` (model per pstack role), `scripts/locate.mjs` (finds the installed plugin), `scripts/require-model.mjs` (refuses a pstack agent started without a model). |
| `skills/deslop/` | `deslop` skill: removes AI-generated code slop (`SKILL.md`, `LICENSE`). |
| `skills/answer-me-with-html/references/` | Read only when needed: `hosts.md` (non-Claude-Code hosts, missing Node), `writing.md` (change markers, images, writing rules), `settings.md`, `codebase.md`, `video.md`. |

---

## `.github/` — CI

| File | What's inside |
|---|---|
| `workflows/ci.yml` | CI placeholder. Replace the placeholder job with real lint → test → build steps for your stack. |

---

## Maintenance rule

When a file is **created**, **moved**, **renamed**, or **changes scope** — update this index in the same task. If you can't find what you need above, the index is stale: search, then update the index before finishing the task.
