---
name: project-kickoff
description: Plans a new project before any code is written - requirements, research into the best approach, stack decision, and which skills to install. Use when starting a new project from this template, adding a major new layer such as mobile or payments, or when asked which skills a project needs.
---

# Project kickoff

Work in order. Each step ends only when its output exists.

1. **Requirements.** Ask one round of questions about users, core job, platforms, data, constraints and budget. Give a recommended answer for each. Output: the agreed scope in `.context/current.md`.
2. **Research.** Use the `research` skill on the open technical choices: primary sources, current versions, existing projects or libraries that already solve most of it. Output: `docs/research.md` with a source link for each claim.
3. **Decide.** Compare two or three approaches and pick one. Consult the advisor before committing. Output: an entry in `docs/decisions.md`, and the stack in `docs/architecture.md`.
4. **Select skills.** Run these from the repo root:
   - `node scripts/skills/select.mjs` lists packs detected from the files present.
   - `node scripts/skills/select.mjs --list` lists every pack. An empty repo detects nothing, so pick from the stack decided in step 3.
   - `node scripts/skills/select.mjs --search <words>` searches all indexed skills.
5. **Confirm and install.** Show the user the packs and their description-token cost. After they agree: `node scripts/skills/select.mjs --pack a,b --install`. Commit `skills-lock.json` with the installed skills.
6. **Gaps.** A skill found with `--search` but absent from `skills/catalog.json` is unreviewed. Read its whole folder at a pinned commit, scripts and hooks included, and report what it runs and contacts. Install it only after the user agrees, then add it to the catalog.

Install only what this project uses. Every installed skill's description costs context in every session.
