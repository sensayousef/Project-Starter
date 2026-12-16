# Skills

## How it works

| Layer | Where | Loaded into context |
|---|---|---|
| pstack plugin, pinned | `.claude/settings.json`, bridge in `.claude/skills/pstack-bridge/` | About 1,200 tokens every session with its rules (measured: 62.6k to 63.8k at start), then about 4,000 once engineering work starts |
| Core, vendored and pinned | `.claude/skills/` | Names and descriptions every session (about 360 tokens) |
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

## pstack

[pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan is the way of working. It brings 22 playbooks and 60 skills.

**Set up once per clone**, from the project root:

```
claude plugin marketplace add cursor/plugins#b80c0353503f7b2561c7174015f6761968480d27 --scope project
claude plugin install pstack@cursor-plugins --scope project
```

Then start a new session. Claude Code adds the marketplace by itself only in a terminal session in a trusted folder, so run both. Needs Claude Code 2.1.324 or newer, because older versions cannot pin a commit. To undo: `claude plugin uninstall pstack@cursor-plugins --scope project`.

**How it starts.** Its skills are hidden from the assistant's skill list, so nothing in pstack starts by itself. A session-start hook names two files to read before the first edit: the bridge and pstack's `poteto-mode`. With only a sentence in `CLAUDE.md`, a live run skipped both.

**How the models work.** Sonnet leads, writes and fills every pstack role (`.claude/rules/pstack-models.md`). Opus is called through the advisor. pstack's own defaults would run Opus on every role and a three-model panel for reviews.

**Change a house rule** in the bridge skill. **Change a model** in the model file. Do not run `setup-pstack`: it writes to the user's global rules.

### Live runs (2026-12-16, Claude Code 2.1.348, Sonnet 5.5, one run each)

| Task | Result | Cost at API prices |
|---|---|---|
| Small bug, before the hook | Fixed, but pstack not opened and nothing committed | $0.30 |
| Small bug, with the hook | Failing test first, fix, commit, branch pushed. Advisor not called | $0.35 |
| Crash-safe job queue on disk | Advisor called twice. The second call found a real race, which was fixed. Committed and pushed | $2.33, of which Opus $1.10 |
| Trivial read handed to a pstack agent, no model given | The agent ran on Opus, because pstack's agent file names it | $0.81, of which Opus $0.56 |
| The same, with the model rule and hook | The agent ran on Sonnet | $0.47 |

So the advisor is not free: two calls were just under half the cost of the larger task. The fourth run is why `require-model.mjs` refuses a pstack agent started without a model.

Not tested live: a session in a trusted terminal folder (all runs were `claude -p`), the hook's refusal (its unit test covers it), a pull request on GitHub, panels and long autonomous runs, Cursor and Codex.

### Audit (commit `b80c0353`, version 0.15.51)

**Verdict:** no malicious behavior found. The plugin has no hooks and no MCP servers, so it runs nothing by itself. The two hooks named here are this template's own.

| It can | When |
|---|---|
| Run `bun install` with a locked version, then read pull requests with `gh` | Watching a pull request. The watcher only reads |
| Download Java, TLC and Lean, checked against pinned hashes | Only `statechart`. The bridge keeps it for when the user asks |
| Install Tailscale as administrator | Only `make-bot-ui`. The bridge tells the assistant to skip it |
| Commit, push, open and merge pull requests | Following a playbook. The bridge allows all but merging without asking |

Read in full: every `SKILL.md` except part of `statechart`, every playbook, both agents, the Claude Code adapter, the shell helpers, and the code that starts processes, downloads or deletes. Only screened by pattern, for hidden characters, injection phrases and pipe-to-shell: the parser and compiler passes of `statechart`, its Lean extractor, the display code of the pull request watcher, and test fixtures.

**Before moving to a newer commit:** read the difference between the two commits, then change the commit in `.claude/settings.json` and `skills/catalog.json` together (`validate.mjs` fails if they differ) and in the setup commands above. Each clone then runs the first setup command again, and `claude plugin update pstack@cursor-plugins --scope project`. The session-start message says so when it is needed.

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

`advisorModel` is a Claude Code setting, not a skill. It is experimental and counts toward your plan or API usage. Each call sends the whole conversation to the advisor again, so late calls cost more than early ones. Subagents inherit the advisor. Setting `DISABLE_TELEMETRY` for the whole project turns it off, so the installer sets that only for its own child process.
