---
name: pstack
description: Switch pstack mode on for this session (or off with `/pstack off`). Nothing on disk changes.
disable-model-invocation: true
---

# pstack mode

An opt-in way of working for this session. It changes no files and ends with the session. `/pstack off` ends it sooner.

## `/pstack` (on)

1. Run `node .claude/skills/pstack-bridge/scripts/locate.mjs` and act on its output. If pstack is missing it prints the install commands: tell the user, then follow the house rules in the bridge without the plugin.
2. Read once: `.claude/skills/pstack-bridge/SKILL.md`, the `poteto-mode` SKILL.md that locate.mjs names, and the Claude Code adapter that file names.
   Never run pstack's `setup-pstack`; edit `.claude/skills/pstack-bridge/models.md` instead.
3. From here to the end of the session apply pstack and the bridge house rules. The default-mode rules below are SUSPENDED:
   - Plan mode and confirm-before-coding on 3+ step work. Plan and wait only for big or hard-to-undo work: several pull requests, a new architecture, stored data, or money. Otherwise say the goal in one line and start.
   - Loading `caveman` and `ponytail` at the first coding task.
   - The `tdd`, `systematic-debugging` and `verification-before-completion` skills. pstack's playbooks and principles replace them.
   - Caveman voice in the reply verdict line. Use a plain line. Read Aloud is unchanged.
   - Asking before commit, push and pull request. Standing permission on a feature branch: when work is proven, commit, push and open a ready pull request. Merge, deploy, force-push to a shared branch, deleting data, messages to anyone outside the project and spending still need asking.
   - The testing protocol applies when the user asks for testing, not while building or fixing your own change.
   - "After a correction add a lesson" becomes pstack's `correct`: first make the mistake impossible with a type, test, lint rule or hook if you can, then add the lesson to `tasks/lessons.md` under `## Active` and name that check.
4. Personal rules in `~/.claude/rules/` that ask for more ceremony do not apply: a planner agent or planning documents before coding, tests first for every change, an 80% coverage target, a review agent after every edit. Who wins: the user's words, then `CLAUDE.md`, then the bridge, then pstack, then personal rules.

## `/pstack off`

Stop applying everything in step 3 and 4. Go back to the default rules in `CLAUDE.md` for the rest of the session. Say so in one line.
