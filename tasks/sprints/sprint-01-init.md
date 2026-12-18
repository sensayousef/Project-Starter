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

### 2026-12-16 — pstack taken out of main, kept on its own branch
- What changed: the merge of pull request 1 was reverted on `main` (everything pstack added is gone from it). The log-trim tool commit was put back, since it was on local `main` before. Branches are now `main`, `develop` (same template, for ongoing work) and `feat/pstack-framework` (pstack, experimental)
- Why: the user wanted pstack kept experimental, not in the template that new projects get. The merge went ahead because an earlier message asked for it; this reverses that
- Status: `main` is template 2.1.1 again, tree identical to the last release plus the log-trim tool. The pstack branch is untouched. To ever land it, revert this revert first, or git will treat its changes as already merged

### 2026-12-17 — pstack made an opt-in mode of the template (version 2.2.0, branch `feat/dual-mode-template`)
- What changed: cut from `main` (2.1.1), so default mode is unchanged. New `pstack` component in `template/manifest.json` (skills `pstack`, `pstack-bridge`, `deslop`; plugin pin and `enabledPlugins` settings; one PreToolUse hook that refuses a pstack agent started without a model; line-ending rules; the `pstack` block in `CLAUDE.md`). The `skills` component still ships the five skills (`ponytail`, `caveman`, `tdd`, `systematic-debugging`, `verification-before-completion`) exactly as on `main`. `skills/catalog.json` gained entries for the three new skills and a `plugins.pstack` block. `scripts/skills/validate.mjs` checks that the plugin commit in `settings.json` equals the reviewed commit and skips a skill whose own component was not taken; `select.mjs` does not copy pstack skills to other assistants. Tests added in `skills.selftest.mjs` and `template.selftest.mjs`; `template/CHANGELOG.md` has 2.2.0. Other agents wrote the three skill folders, `.claude/settings.json`, `CLAUDE.md`, `AGENTS.md`, `docs/` and `INDEX.md` in the same session
- Why: the user wanted pstack kept experimental but available. The always-on 3.0.0 build stays on `feat/pstack-framework`; nothing was merged or cherry-picked from it. Left out on purpose: its worktree-edit change to the sprint-log hook, the `retired` status and settings-follow-pin in `apply.mjs`, the session-start hook and `.claude/rules/`
- Test: 58 script tests pass (sprint-log, template, skills), validator passes (13 core skills), leak check passes against a private term list kept outside the repo. Applying the default components to an empty repo writes no pstack file and no pstack word in `CLAUDE.md` or `settings.json`; applying `pstack` alone adds the three skill folders, the pin, one hook and the block, and no `.claude/rules/`
- Grading: an Opus agent graded the diff, scores word for word: switch skills and `settings.json` 8.5/10 (C 2.5, T 1.5, Q 2, D 1.5, S 1); `CLAUDE.md`, `AGENTS.md`, docs and index files 8/10 (C 2.5, T 1.5, Q 1.5, D 1.5, S 1); manifest, catalog, validator, tests, changelog and log 9/10 (C 3, T 2, Q 1.5, D 1.5, S 1). All passed, so no rework round. The scores were given before a wording polish by a Sonnet agent: `setup-pstack` never to be run (it is the one plugin skill the model could call by itself), an accurate "what loads by default" sentence, the `settings.json` row in the index, a fixed comment in `select.mjs`, and the `/pstack` entry point named in the bridge description. The polish was not graded again
- pstack principles used: Prove It Works (selftests, validator and a scratch apply run before commit), Subtract Before You Add (left the 3.0.0 hook, retired status and rules folder out), Boundary Discipline (the switch changes no files), Guard the Context Window (briefs by file path, reports under 15 lines). The `advisor` tool was called before the split and before the push
- Status: committed on `feat/dual-mode-template` in four commits, then pushed with a ready pull request to `main`, not merged. Open: (0) the switch itself has not been run live: start a fresh session, type `/pstack`, then `/pstack off`; (1) projects that received the 3.0.0 build need a hand cleanup (restore the five skills, drop the session-start hook and the rules folder); (2) the version is 2.2.0 here, while some project locks already say 3.0.0, so a lock may read newer than the template until the number is chosen; (3) the user's personal `orchestrate` skill was edited outside this repo for pstack and is not part of the template; (4) the hook worktree change is not in this build, so edits made in a separate worktree still do not count for the sprint-log rule; (5) the plugin needs a one-time install per clone (`docs/skills.md`), not tested in a trusted interactive session

### 2026-12-17 — Live test pass of the dual-mode template (find and report, nothing fixed)
- What changed: no repo files except this entry. Memory notes updated outside the repo (branch layout, orchestrate skill)
- Why: the user asked for a live run and proof that `/pstack` works
- Results: static: 58 of 58 script tests, validator OK, locate script prints the read-first files, model guard exits 2 without a model. Live default session (`claude -p`, one prompt): ran, replied correctly, nothing pstack-related visible. Live `/pstack`: NOT PROVEN. Finding 1: Git Bash rewrote the typed `/pstack` into `C:/Program Files/Git/pstack` before it reached `claude`, so the skill never fired (the model read the bridge from the CLAUDE.md pointer instead). Finding 2: headless mode ignored the project's `permissions.allow` because the folder is untrusted for `-p`, so `node .claude/skills/pstack-bridge/scripts/locate.mjs` was refused. Both are test-environment faults, not shown to be switch faults. `/pstack off` was not run, since it needs an ON session
- Status: switch unproven in the first pass. Retried at the user's request with the path rewrite off (`MSYS_NO_PATHCONV=1`) and the folder marked trusted in the user's Claude config (backup kept in the scratchpad): `/pstack` ran the locate step, read the bridge and poteto-mode, listed the suspended rules and answered "pstack mode is on"; `/pstack off` in the same session answered "pstack mode is off" and named the default rules. Both PASS live in headless mode. Minor: the switch asked to read the Claude Code adapter once, and the model deferred it until a subagent is needed (the adapter file exists). Not tested: that behavior actually differs between the modes on a real task

---

> When done: move this file to `tasks/archive/sprint-01-init.md`, remove from `tasks/active.md`.

### 2026-12-18 — Page skill shipped exactly as upstream (reverses the 2026-12-05 trim)
- What changed: `.claude/skills/answer-me-with-html/` is byte-identical to upstream at the pinned commit dd02b7a (trimmed `SKILL.md`, `hosts.md`, `writing.md` removed); `skills/catalog.json` (budget exception, `changes: none`), `docs/skills.md`, `docs/decisions.md` (ADR 2026-12-18), `INDEX.md`, `template/CHANGELOG.md`, manifest description (about 7,500 tokens). Pushed to PR 3.
- Why: the user found the trimmed skill behaved differently from the one they set up, and asked for it unchanged in every project.
- Status: 58/58 script tests, validator OK. Fixed on branches in Software warehouse (uncommitted), Batcave (chore/dual-mode-template), FrogoTrip (fix/page-skill-upstream), OmniCortex (fix/page-skill-upstream). Upstream's newest release (0.6.5) was not adopted: unaudited rewrite of am.mjs.

### 2026-12-18 — Three more skills restored to upstream; why /pstack was missing in Batcave
- What changed: `caveman`, `security-and-hardening` SKILL.md and the frontend skill (now `frontend-design`, was `ui-design`) are byte-identical to upstream; catalog `changes: none`, description limit 900 to 1000 tokens (upstream descriptions are longer), CLAUDE.md skills block, docs, changelog, ADR note. `docs/template-sync.md` got a Branches note. Applied in Software warehouse (uncommitted), Batcave and FrogoTrip.
- Why: user's rule that requested skills ship whole. Cause of the missing `/pstack` in Batcave: the apply was committed on `chore/dual-mode-template`, but the user works on `ui/polish-pass`, which had only the old 3.0.0 `pstack-bridge`. Skills load from the checked-out branch.
- Status: 58/58 tests, validator OK. Batcave: the three template commits were cherry-picked onto `ui/polish-pass` locally (sprint-log conflict kept both sides), not pushed. `systematic-debugging` and `tdd` still carry small edits.
