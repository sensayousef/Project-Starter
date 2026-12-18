# Keeping the template and projects in step

The template improves from the projects built on it, and projects receive those improvements. Two user-level Claude skills drive this; the scripts they call live here.

| Direction | Skill | Script |
|---|---|---|
| Projects → template | `template-updater` | `scripts/template/scan.mjs` |
| Template → one project | `template-apply` | `scripts/template/apply.mjs` |

The skills are in the user's personal skills folder, not in this repository, together with the project list and the decision record. They are not backed up by this repository.

**This repository is public.** Nothing that names a project, a person, a private repository or a local path may be committed. `scripts/template/leak-check.mjs` enforces this against a private term list.

## Apply

```
node scripts/template/apply.mjs <project>                                   # preview
node scripts/template/apply.mjs <project> --components sprint-log --write
```

| Component | Brings |
|---|---|
| `sprint-log` | Hooks, their tests, `.claude/template.json` |
| `lessons` | `docs/shared-lessons.md` |
| `rules` | Testing protocol and Read Aloud sections |
| `skills` | Core skills and the pack selector |
| `models` | Sonnet and Opus advisor, only where the project sets neither |
| `pstack` | Opt-in pstack mode: the `/pstack` switch, the house rules and the model file. Additive; changes nothing until `/pstack` is typed |
| `html-replies` | A page in place of chat tables and findings. Works without `skills`. About 2,500 tokens to load once a session, then 500 to 2,500 a page |

| Status | Meaning |
|---|---|
| `add` / `update` | Safe: missing, or identical to an earlier template version |
| `conflict` | The project changed it. Kept unless `--take` |
| `blocked` | Uncommitted work, or part of a unit that cannot move |
| `kept` | The project has its own setting |

It never commits, stashes or deletes, never replaces a setting or a hook, and only works on the root of a git repository.

`--skip` takes any key the preview prints, for example `lines:.gitattributes` or `setting:model`.

**Branches.** Files land on the branch that is checked out when `--write` runs. Skills load from the checked-out branch, so a skill such as `/pstack` is missing on any other branch until the commit that added it is merged or cherry-picked there. If `/pstack` does not show in a project's menu, run `git ls-tree -r --name-only HEAD | grep skills/pstack/SKILL.md`; no output means the branch you are on does not have it.

One exception to "never overwrite a change": a hook script that differs only in its list of code folders and its comment lines is updated, and the folders move to `.claude/template.json`.

## Scan

```
node scripts/template/scan.mjs --state <private folder>
```

Reads each project without changing it and lists what is new since the last decision: changed template files, extra scripts and hooks, extra or reworded `CLAUDE.md` sections, lessons and skills. Files that look like secrets or identity are skipped.

## What makes something shared

- Template-owned files are listed in `template/manifest.json`.
- Template-owned `CLAUDE.md` text sits between markers. Everything outside them belongs to the project.
- Per-project values go in `.claude/template.json`, never into a shared script.

## Trim sprint logs

```
node scripts/template/rotate-logs.mjs <project>                    # preview
node scripts/template/rotate-logs.mjs <project> --keep 3 --write
```

Moves all but the newest dated Session Log entries of each sprint file into `tasks/logs/<sprint>-log.md` and leaves a link. Text is moved byte for byte, nothing is deleted or committed, and a sprint file with uncommitted work is skipped. It runs from this repository; projects receive nothing.

Before moving, check:
- No other branch holds unmerged edits to the same sprint files, or the merge will conflict.
- No session is writing in the project.
- A docs mirror that copies `tasks/sprints/` but not `tasks/logs/` gets the new folder added.
- Notes marked "Open:" in the moved entries are still tracked somewhere. Carry forward any that are not.

Afterwards add `tasks/logs/` to the project's folder table and index.

## Per-project hook settings

`.claude/template.json` is the project's file. Apply creates it once and never rewrites it.

| Key | Meaning |
|---|---|
| `codeRoots` | Folders that count as code |
| `ignorePaths` | Folders that never count |
| `messages.missing` | The project's own guidance when code changed and a sprint file exists but was not updated |
| `messages.noSprint` | The same, when there is no sprint file |

A message replaces only the guidance lines. The "SPRINT LOG MISSING" header, the shell-append note and the file list stay. Files outside the project never count, including separate worktrees of the same repository.
