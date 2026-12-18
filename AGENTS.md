# AGENTS.md

Cross-tool instructions for any AI coding assistant working in this repo (Claude Code, Codex, Cursor, Aider, Copilot, etc.).

For the full project rules — session start, sprint workflow, folder ownership, code rules, testing protocol — see [CLAUDE.md](CLAUDE.md). Everything in CLAUDE.md applies to every assistant, not just Claude.

Also read [docs/shared-lessons.md](docs/shared-lessons.md) at session start.

## pstack mode (optional)

The default way of working is the one in [CLAUDE.md](CLAUDE.md). For high-level or verification-heavy work there is an opt-in mode, pstack, which uses more tokens. In Claude Code, by default only the plugin's agent listing and a model-guard hook load; the rules and playbooks load when it is asked for. Never run pstack's `setup-pstack` there. The rules are in [the bridge skill](.claude/skills/pstack-bridge/SKILL.md).

- **Claude Code:** type `/pstack` to switch one session to pstack mode, `/pstack off` to return. The plugin is pinned in `.claude/settings.json`; the one-time install commands are in [docs/skills.md](docs/skills.md).
- **Cursor:** run `/add-plugin pstack`, then `/setup-pstack`. Cursor installs the current version, not the reviewed commit, and uses its own model names, so the Sonnet and Opus rules do not carry over.
- **Others, such as Codex:** pstack ships no plugin for them. Follow the house rules in the bridge skill.

## Skills and replies

Skills are in `.claude/skills/` (catalog and setup: [docs/skills.md](docs/skills.md)). For assistants other than Claude Code, `node scripts/skills/select.mjs --agent codex,cursor --install` copies them to the folder those tools read. The Sonnet main model and Opus advisor settings apply to Claude Code only.

The "Reply Format" section of [CLAUDE.md](CLAUDE.md#reply-format-overrides-any-skills-own-rule-about-how-a-reply-ends) applies to every assistant that has the `answer-me-with-html` skill: a page only for tables, diagrams, findings, comparisons and plans with choices; then one chat line, the page link, and the full Read Aloud last.

## Read Aloud Report (mandatory — coding assistants only)

End **every** coding-assistant response to the user — questions, plans, confirmations, status updates and finished work alike — with a final section headed exactly `## 🔊 Read Aloud`. The user consumes this through a text-to-speech tool, so it must be written for the ear:

- **Plain spoken prose only.** No bullets, no markdown symbols, no code blocks, no backticks, no emoji inside the spoken text, no raw file paths.
- **Spell things out for speech**: say "the App dot tsx file" not `App.tsx`, "sprint seven" not `sprint-07`.
- **Cumulative and self-contained**: cover what was asked, what changed and why, what was verified, and what's still open — understandable without seeing the rest of the response.
- Place it last, after all other output. **No exemptions**: a reply that only asks a question or presents a plan still gets one.
