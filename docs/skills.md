# Skills

## How it works

| Layer | Where | Loaded into context |
|---|---|---|
| Core, vendored and pinned | `.claude/skills/` | Names and descriptions every session (about 550 tokens) |
| Stack and optional packs | fetched by `scripts/skills/select.mjs` | Only in projects that install them |
| Search index | `skills/index.tsv` | Never |

`skills/catalog.json` is the source of truth: core list, packs, detection rules and pinned commits.

## Commands

| Command | Does |
|---|---|
| `node scripts/skills/select.mjs` | Shows packs detected from the repo. Changes nothing |
| `node scripts/skills/select.mjs --list` | Shows every pack and its cost |
| `node scripts/skills/select.mjs --install` | Installs the detected packs |
| `node scripts/skills/select.mjs --pack prisma,docker --install` | Installs named packs |
| `... --agent codex,cursor --install` | Also installs for other assistants |
| `node scripts/skills/select.mjs --search <words>` | Searches the index |
| `npx skills@1.10.1 install` | Restores fetched skills from `skills-lock.json` |
| `node scripts/skills/validate.mjs` | Checks skills, budgets and pins (CI runs it) |
| `node scripts/skills/build-index.mjs` | Rebuilds the index |

Installing needs Node 22.20 or newer and network access. Core skills need neither.

## What "reviewed" means (2026-12-05)

- **Core:** every `SKILL.md` was read. `answer-me-with-html` also got the audit below.
- **Packs:** every `SKILL.md` and shipped script was read. Reference files were only screened by pattern (pipe-to-shell, hidden characters, injection phrases).
- **Index:** not reviewed. Third-party names and descriptions only: 5,288 skills from 58 repositories, including large community collections. It is not every public skill. Add a repository to `indexRepos` and rebuild to widen it.

Left out on purpose:
- `firebase-basics`: tells the agent to install and refresh more skills by itself, which skips pinning.
- `web-design-guidelines`: reads its rules from a remote URL at run time.

Known gaps in reviewed packs:
- `accessibility-engineering` points to two sibling files that are not installed.
- Firebase skills run `npx firebase-tools@latest` (unpinned).
- Expo skills offer to send feedback to Expo. They say to ask the user first.

## Measured notes

- **caveman:** its own README reports 3% shorter output than "Answer concisely" at the median, for about 1,160 input tokens. Kept in the core by choice. Delete its folder and catalog entry to drop it.
- **ponytail:** its own benchmark reports 47% of baseline lines of code and 74% of cost. Not independently checked.
- **answer-me-with-html:** upstream's `SKILL.md` was about 7.4k tokens once loaded. Ours is cut to a core of about 1.6k, with detail in `references/` that is read only when needed. A page costs a draft of roughly 500 to 2,500 tokens, so it pays off only when it replaces chat text. To make pages only on request, delete the Reply Format section in `CLAUDE.md`.

## answer-me-with-html audit (commit `dd02b7a5`, version 0.6.4)

**Verdict:** no malicious behavior found. The shipped `scripts/am.mjs` was rebuilt from the readable source and is byte-identical (SHA-256 `2a290200…`, pinned in the catalog).

| It can | When |
|---|---|
| Fetch `package.json` and `highlights.json` from GitHub | Once a day by default. **Off here** via `AM_NO_UPDATE_CHECK` in `.claude/settings.json` |
| Write and delete files under `~/.answer-me-with-html` | Every page. Clean-up asks first |
| Download a theme (https, hash checked) | Only when you ask for one |
| Send narration text to ElevenLabs or your TTS server | Video narration, only with a key or URL set |
| Start a local server, optionally on LAN or Tailscale | Only if you run `am serve` |
| Start a browser, headless Chrome, ffmpeg or a system voice | Opening, exporting or narrating a page |

Pages can embed project code and are stored outside the repo, so check a page before sharing it.

Not covered: the four npm libraries inside the bundle (dagre, marked, temml, a font) were not read line by line. `npm audit` reported no known vulnerabilities.

**Before moving to a newer commit:** repeat the review, rebuild the bundle from source with `npm ci --ignore-scripts`, compare it, then update the commit and hash in `skills/catalog.json`.

## Collisions with personal skills

A skill in `~/.claude/skills/` overrides a project skill of the same name. `select.mjs` warns about these. This is why the vendored frontend skill is named `ui-design`.

## Advisor

`advisorModel` is a Claude Code setting, not a skill. It is experimental and counts toward your plan or API usage. Setting `DISABLE_TELEMETRY` for the whole project turns it off, so the installer sets that only for its own child process.
