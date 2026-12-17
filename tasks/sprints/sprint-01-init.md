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

### 2026-12-05 — Read-only health audit of consumer projects and the HTML-page rule
- What changed: this log only. No template or project code changed
- Why: user asked for a health check across projects after applying the template, and why HTML answer pages keep being declined
- Status: findings delivered as a local page, kept outside the repo. Template findings, all open: (1) the manifest, sync doc and apply step describe `html-replies` only as a token cost, so it is advised against; (2) `html-replies` forces the whole `skills` component; (3) the page rule adds to the chat reply instead of replacing it; (4) the page skill file is about 29 KB; (5) the sprint-log hook counts a sprint file edited outside the project; (6) applying hooks can replace a project's own block message; (7) `skills` without `html-replies` misses the Read Aloud guard and the update-check setting; (8) apply copies fixed files and blocks and does not adapt them to the codebase; (9) the rendered page uses a viewport height unit, so a host that renders pages inline can reject it. Waiting on the user's choices before any change

### 2026-12-05 — Applied the audit choices: unsaved work protected, global context trimmed
- What changed: this log only in this repo. Elsewhere, at the user's choice: pending commits pushed to feature branches, and duplicate always-loaded instruction files moved to a restorable backup
- Why: user confirmed protecting work and trimming context first
- Status: chosen but not started, waiting for approval of the plan: hook ignores files outside the project, per-project hook message, page replaces chat text (Read Aloud unchanged), smaller page skill, page component without the whole skills pack

### 2026-12-05 — Template 2.1.0: outside files ignored, own hook messages, pages replace chat text
- What changed: `scripts/sprint-log/` (outside-project files ignored; `messages` key; config reading moved to `session-state.mjs`; tests), `template/manifest.json` + `CHANGELOG.md`, `scripts/template/template.selftest.mjs`, `CLAUDE.md` + `AGENTS.md` (reply rule, Read Aloud guard in skills), page skill cut to a core with `references/hosts.md` and `writing.md`, `skills/catalog.json`, `docs/skills.md`, `docs/template-sync.md`, `docs/decisions.md`, `INDEX.md`
- Why: user approved all steps of the plan from the health audit
- Test change: the old "code roots" test recorded a path outside the project and expected it to count, which was the defect, so it now records a path inside
- Status: 42 script tests, validator and leak check pass; component preview checked on an empty repository. The new reply rule and trimmed skill are not yet exercised in a fresh session. `am.mjs` unchanged, so its viewport-height unit remains. Not pushed

### 2026-12-05 — Pushed 2.1.0 and sent parts of it to two projects
- What changed: this log only in this repo. Template `main` pushed at the user's request; CI passed
- Why: user confirmed the push, the hook update for one project and the new page rule for another
- Status: one project has the 2.1.0 hooks with its own message, committed and pushed. Another has the 2.1.0 page skill with its reply section rewritten in its own words (template block skipped on purpose), not committed. Open: no fresh session has exercised the new reply rule; the other projects remain on older hooks

### 2026-12-05 — Page rule sent to a second project; two flaws found in 2.1.0 apply
- What changed: this log only in this repo. A second project got the 2.1.0 page skill in a separate worktree, with its reply section rewritten in its own words; not committed
- Why: user added that project to the page-rule choice
- Status: open flaws, not fixed: (1) `html-replies` adds `.claude/skills/** -text`, which covers a project's own skills and would change their line-ending handling; it should name only the page skill folder; (2) `--skip` has no effect on added lines or settings, so that line had to be removed by hand

### 2026-12-05 — Template 2.1.1: both flaws fixed
- What changed: `scripts/template/apply.mjs` (`--skip` works on any previewed key), `template/manifest.json` (one line-ending rule per shipped skill folder, in `skills` and `html-replies`), two tests, `CHANGELOG.md`, `docs/template-sync.md`
- Why: user approved the fix. The sibling `skills` component had the same over-broad rule, so it changed too
- Status: both tests failed first, then passed; all script tests, validator and leak check pass. Projects that already have the broad rule keep it

### 2026-12-05 — Plan for trimming what sessions read at start
- What changed: this log only in this repo; 2.1.1 pushed and CI passed
- Why: user asked for the trim next. Old session-log entries are most of the weight in the larger projects
- Status: plan delivered, nothing moved. Proposed: a tested script that moves all but the newest entries to `tasks/logs/`, tried on one idle project first. Waiting for the user's choices

### 2026-12-05 — Log-trim tool built and tried on one project
- What changed: `scripts/template/rotate-logs.mjs` (new), three tests in `template.selftest.mjs`, `docs/template-sync.md`, `docs/decisions.md`, `INDEX.md`, `docs/INDEX.md`
- Why: user approved moving old entries, keeping three, with one project as the trial
- Test note: real sprint files had a footer above the entries, a section splitting the log and damaged characters, so the tool works on bytes and moves only dated blocks. The first red run after writing it was a fixture fault (a long dash written as one byte)
- Status: tests pass. Trial moved 22 entries with no line lost or added; that project's start load fell by about a quarter. Committed in both at the user's request, not pushed. Open: "Open:" notes inside moved entries need a human check, and the tool does not list them

### 2026-12-16 — Plan for building the template on pstack
- What changed: this log only
- Why: user asked to inherit as much of `cursor/plugins` pstack (MIT, 0.15.51, commit `b80c0353503f7b2561c7174015f6761968480d27`) as possible, preferring it over our own rules, and to list the conflicts
- Found: a project-scope plugin install pinned to that commit works (tried in a throwaway config). 59 of its 60 skills never load by themselves, and `skillOverrides` does not reach marketplace plugins, so a small bridge skill must load `poteto-mode`. `.claude/rules/` at project level can hold the model choices. `apply.mjs` keeps any setting a project already has, so a newer pin would not reach projects. The sprint-log hook ignores edits in worktrees outside the project
- Status: plan delivered as a local page, nothing installed. Waiting on five choices: autonomy limit, models, planning gate, retiring five overlapping skills, the user's global rules. Before install: finish reading nine unread skills, the `statechart` scripts and the `watch-pr` code. Context cost not measured in a live session

### 2026-12-16 — Template 3.0.0: built on pstack
- What changed: `.claude/settings.json` (plugin pin, session-start hook), `.claude/skills/pstack-bridge/` and `deslop/` (new), `.claude/rules/pstack-models.md` (new), five skills removed, `CLAUDE.md`, `AGENTS.md`, `INDEX.md`, `docs/`, `skills/catalog.json`, `template/`, `scripts/template/apply.mjs`, `scripts/sprint-log/`, `scripts/skills/validate.mjs` and `select.mjs`, tests
- Why: the user's answers. Full pstack autonomy; Sonnet leads and asks Opus through the advisor; plans wait only for big work; retire all five skills; project rules win over the global ones
- Proof: 61 script tests pass (the new ones failed first), validator and leak check pass. Five live Sonnet runs in a scratch project. The first ignored the bridge and did not commit, so a session-start hook now names the files. With it, a small bug was fixed test-first, committed and pushed without the advisor, and a crash-safe queue called the advisor twice. A pstack agent started without a model ran on Opus, so a hook now refuses that; the repeat ran on Sonnet only. Applying to a project on the old template deleted nothing
- Found while testing: Claude Code does not add a project's marketplace by itself outside a trusted terminal session, so each clone needs two setup commands (`docs/skills.md`)
- Status: merged into `main` through pull request 1 at the user's request, and the plugin is installed for this clone. Other clones still need the two setup commands. Not tested: a trusted terminal session (all runs were `claude -p`), panels and long autonomous runs, Cursor and Codex. No existing project has been changed

### 2026-12-16 — pstack and the user's `orchestrate` skill made to fit
- What changed: nothing in this repo except this entry. The user's personal skill `~/.claude/skills/orchestrate/SKILL.md` got a section "In a pstack project" that applies only where `.claude/skills/pstack-bridge/SKILL.md` exists, plus two edited sentences pointing to it. Original kept beside it as `SKILL.md.before-pstack`. The earlier merge of the pstack branch into `main` was reverted (pull request 2), so the "merged into `main`" line above is history, not the current state
- Why: the user asked that pstack and `orchestrate` not clash. The split of work already agreed (the lead plans, reviews and verifies; subagents implement). The clashes were: Opus as coordinator against Sonnet leading, agents started without `effort` or the `worker.md` first line, "ask before building" and "the user picks what to fix" against the plan gate, two fan-out systems, the 3-line chat summary against "a page replaces chat text", and no commit, push or pull request at the end
- Status: static check only: the diff against the backup is the two edited lines plus the new section, and every file, playbook and model line it names exists. Not run: a live `/orchestrate` in a pstack project (costs about a dollar or two). Other projects behave as before
- Open: the template does not mention `orchestrate`, because it is a personal skill and this repository is public

### 2026-12-16 — /orchestrate run live in a scratch pstack project
- What changed: nothing in this repo except this entry. The user's personal skill `orchestrate` got two sentences: report an advisor call that was not possible or skipped, and shorten the chat reply when the report page cannot be written. A scratch clone of the template (local bare remote only) ran `/orchestrate feature` once with Sonnet 5.5 through `claude -p`.
- Why: the user asked to see orchestrate run live in a pstack project.
- Status: passed on the checks that matter. Cost $1.04, all Sonnet, 12 turns. The coordinator read the bridge and poteto-mode first, made a feature branch, started two parallel `pstack:poteto-agent` agents (`model: sonnet`, `effort: high`) on disjoint files plus one `medium` agent for the sprint-log line. Every brief opened with the worker.md read line; the two code briefs named the playbook and the bar and told the agent not to review itself (the sprint-log brief named no playbook). No Opus agent, no question to the user. The coordinator ran the tests itself, scored 9/10 and 10/10, made three ordered commits and pushed to the local remote. The agents' sprint-log entry landed.
- Open: the coordinator made no advisor call, a miss against the skill (the earlier job-queue run, also headless, did call it three times; the init tool list is not a reliable sign of whether it exists). The two advisor steps are therefore untested here. The HTML report was not written because `claude -p` could not write outside its folder, and no pull request was tried because the only remote was local. The reply came out as a table and bullets, which the new fallback line now covers. Not tested: an interactive run, the real report page, the real pull request.

### 2026-12-17 — /orchestrate run live a second time, with the Opus grader
- What changed: nothing in this repo except this entry. The user's personal skill `orchestrate` got point 2a (grading is always an Opus agent, never the advisor or Sonnet) and a stricter chat-reply rule. A copy of the skill was placed in the user's shared skills folder. A second scratch run used `claude -p` on Sonnet 5.5 with a new two-helper task.
- Why: the user said grading sets the benchmark, so an Opus agent must do it, and asked to see it live.
- Status: passed. Cost $1.61 (Sonnet $1.19, Opus $0.42), 18 turns. Two `pstack:poteto-agent` agents (sonnet, high) built the helpers; one `general-purpose` agent with `model: opus` graded both from a brief holding the request, the rubric, the test run and read-only orders, and gave 9.5/10 each with points and gaps; the coordinator kept the scores and said Opus graded. A sonnet agent wrote the sprint log. The report page was written this time, three commits were pushed to the local remote, and `gh pr create` failed because the remote is local, which the coordinator reported.
- Open: the coordinator again made no advisor call and said the task was small; the skill asks for it only on non-trivial work, so that is allowed. The reply was again a table and prose, not one line and a link, so the rule was tightened; not re-run. Not tested: an interactive run, a real pull request, a UI task graded from screenshots.

### 2026-12-17 — /orchestrate run a third time, with the tightened reply rule; pstack applied to a second user project
- What changed: nothing in this repo except this entry. A third scratch run of `/orchestrate` (`claude -p`, Sonnet 5.5) used the new reply rule. Separately, at the user's request, the pstack and models components were applied to one more of the user's projects on its own branch (done outside this repository; see that project's sprint log).
- Why: the user asked to see the new reply rule work and to put pstack into that project.
- Status: the run passed. Cost $1.87 (Sonnet $1.02, Opus $0.85), 22 turns. Two sonnet `pstack:poteto-agent` agents built the helpers, one Opus `general-purpose` agent graded them (9.5 and 9.5), the coordinator called the advisor once before SHIP, wrote the report page, made three commits and pushed to the local remote, and skipped the pull request because `gh` cannot reach a local remote. The chat reply was a verdict paragraph, the report path and Read Aloud, with no table or bullets: the rule held. The paragraph ran to several sentences, not one line.
- Open: the advisor was again not used before the split. A real pull request, an interactive run and a UI task graded from screenshots are still untested.

---

> When done: move this file to `tasks/archive/sprint-01-init.md`, remove from `tasks/active.md`.
