# Skills

## How it works

| Layer | Where | Loaded into context |
|---|---|---|
| Core, vendored and pinned | `.claude/skills/` | Names and descriptions every session (about 550 tokens) |
| pstack mode (opt-in) | `.claude/skills/pstack/`, `.claude/skills/pstack-bridge/`, `.claude/skills/deslop/`, plugin pinned in `.claude/settings.json` | Only the plugin's agent and skill listing (small). Rules and playbooks load only after `/pstack` |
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

## pstack mode (opt-in)

The default mode is this template as it always was: the core skills (`ponytail`, `caveman`, `tdd`, `systematic-debugging`, `verification-before-completion` and the rest) stay installed and are used as `CLAUDE.md` says. pstack is an optional second mode for high-level work or work that needs real verification. [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan brings 22 playbooks and 60 skills.

Type `/pstack` to switch one session to pstack mode and `/pstack off` to return. The switch (`.claude/skills/pstack/SKILL.md`) changes no files. House rules and scripts are in `.claude/skills/pstack-bridge/`, the model for each pstack role in `.claude/skills/pstack-bridge/models.md`, and the `deslop` skill in `.claude/skills/deslop/`.

| | Default mode | pstack mode (`/pstack`) |
|---|---|---|
| What loads | Core skill descriptions only | Also the bridge rules and pstack's `poteto-mode`, opened on `/pstack` |
| Approvals | As in `CLAUDE.md` | As in the bridge house rules, which win over pstack's own |
| Replies | As in `CLAUDE.md` (caveman voice, pages) | As in the bridge house rules; Read Aloud stays full |
| Cost | Lowest | Higher: subagent playbooks, stronger verification, advisor calls |

**Set up once per clone**, from the project root (the commands match `.claude/skills/pstack-bridge/scripts/locate.mjs`):

```
claude plugin marketplace add cursor/plugins#b80c0353503f7b2561c7174015f6761968480d27 --scope project
claude plugin install pstack@cursor-plugins --scope project
```

Then start a new session. Claude Code adds the marketplace by itself only in a terminal session in a trusted folder, so run both. Needs Claude Code 2.1.324 or newer, because older versions cannot pin a commit. To undo: `claude plugin uninstall pstack@cursor-plugins --scope project`.

The plugin stays enabled in every session, which costs its agent and skill listing. All of its skills except `setup-pstack` are hidden from the assistant's skill list, so they do not run by themselves; the switch tells the assistant which default rules are suspended. This relies on the assistant following that list, not on enforcement. Never run `setup-pstack` in this template: it is the one plugin skill the model could call by itself, and it writes an always-on rule to the user's global rules.

This pstack mode section applies only to projects that took the `pstack` component.

### Audit (commit `b80c0353`, version 0.15.51)

Reviewed commit `b80c0353503f7b2561c7174015f6761968480d27`.

**Verdict:** no malicious behavior found. The plugin has no hooks and no MCP servers, so it runs nothing by itself.

| It can | When |
|---|---|
| Run `bun install` with a locked version, then read pull requests with `gh` | Watching a pull request. The watcher only reads |
| Download Java, TLC and Lean, checked against pinned hashes | Only `statechart`. The bridge keeps it for when the user asks |
| Install Tailscale as administrator | Only `make-bot-ui`. The bridge tells the assistant to skip it |
| Commit, push, open and merge pull requests | Following a playbook. The bridge allows all but merging without asking |

Read in full: every `SKILL.md` except part of `statechart`, every playbook, both agents, the Claude Code adapter, the shell helpers, and the code that starts processes, downloads or deletes. Only screened by pattern, for hidden characters, injection phrases and pipe-to-shell: the parser and compiler passes of `statechart`, its Lean extractor, the display code of the pull request watcher, and test fixtures.

**Before moving to a newer commit:** read the difference between the two commits, then change the commit in `.claude/settings.json` and in the setup commands above. Each clone then runs the first setup command again, and `claude plugin update pstack@cursor-plugins --scope project`.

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
- **answer-me-with-html:** the skill is upstream's, byte for byte at the pinned commit (decision 2026-12-18), so its `SKILL.md` is about 7.4k tokens once loaded. A page costs a draft of roughly 500 to 2,500 tokens, so it pays off only when it replaces chat text. To make pages only on request, delete the Reply Format section in `CLAUDE.md`.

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

A skill in `~/.claude/skills/` overrides a project skill of the same name. `select.mjs` warns about these. The vendored frontend skill keeps upstream's name, `frontend-design`, so a personal skill of that name shadows it; the content is the same upstream skill.

## Advisor

`advisorModel` is a Claude Code setting, not a skill. It is experimental and counts toward your plan or API usage. Setting `DISABLE_TELEMETRY` for the whole project turns it off, so the installer sets that only for its own child process.
