# AGENTS.md

Cross-tool instructions for any AI coding assistant working in this repo (Claude Code, Codex, Cursor, Aider, Copilot, etc.).

For the full project rules — session start, sprint workflow, folder ownership, code rules, testing protocol — see [CLAUDE.md](CLAUDE.md). Everything in CLAUDE.md applies to every assistant, not just Claude.

Also read [docs/shared-lessons.md](docs/shared-lessons.md) at session start.

## How engineering work runs

This project works the pstack way, with its own rules on top. The section "How Engineering Work Runs" in [CLAUDE.md](CLAUDE.md#how-engineering-work-runs-pstack) says who wins, what needs no approval and what always does. The detail is in [the bridge skill](.claude/skills/pstack-bridge/SKILL.md).

- **Claude Code:** the plugin is set in `.claude/settings.json` at a reviewed commit.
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
