---
name: pstack-bridge
description: Holds the pstack-mode house rules for this project. Opened by /pstack, which is the way in (running /pstack-bridge alone skips the locate step); never on its own, so it does not trigger on engineering tasks.
disable-model-invocation: true
---

# pstack bridge

pstack is an opt-in mode here. The user types `/pstack` to switch it on for the session and `/pstack off` to switch it off. pstack's own skills are hidden from your skill list and the `Skill` tool refuses them, so open them by path.

1. `/pstack` runs `node .claude/skills/pstack-bridge/scripts/locate.mjs` from the project root. It names the `poteto-mode` file to read.
2. Read the Claude Code adapter that file names when you first need a subagent or a Cursor-only step.
3. Pick the playbook and follow it, with the rules below on top. Once per session is enough for steps 1 and 2.

Size the method to the task. A small fix needs the goal in a line, the root cause, a test that failed first, proof, and a commit. It needs no todo list, subagents or panels.

## House rules that win over pstack

**Autonomy.** Finished work is committed work. When it is proven, commit it on a feature branch, push the branch and open a ready pull request. Do not ask first and do not leave it uncommitted. The user has given standing permission for this. Merge only when the user asks to land, ship or run on autopilot. Always stop and ask before a force-push to a shared branch, a deploy, deleting data, a message to anyone outside the project, or spending money.

**Planning.** Show a plan and wait only for big or hard-to-undo work: several pull requests, a new architecture, stored data, or money. For everything else say the goal in one line and start.

**Models.**
- Sonnet leads and writes the code. `.claude/skills/pstack-bridge/models.md` sets every role and replaces the Opus, Fable and Gemini names in pstack's skills. Never run `setup-pstack`; edit that file.
- Opus is used only through the `advisor` tool. Call it when an approach for non-trivial work is about to be fixed, when a second fix for the same problem fails, when a playbook asks for a judge, a stronger model or another vendor's opinion, and once before calling non-trivial work done. Each call reads the whole conversation again, so expect about two in a task, and none in a small one.
- Pass `model` and `effort` from that file on every agent you start. pstack's own agents would otherwise run on Opus, so a hook refuses them without a model.
- Start an Opus or Fable agent only when the user names it.
- Write a small change yourself, about three files or fewer. Delegate when pieces can run in parallel or the output would flood this conversation.

**Testing.** When the user asks to test the app, follow the testing protocol in `CLAUDE.md`: one pass, report, fix nothing. When you are building or fixing, checking your own change is part of the work, so repeat until it passes.

**Replies.** `CLAUDE.md` decides the format, and Read Aloud always comes last. Name the pstack principles you used in the sprint log, or on the page when there is one, not in the chat reply.

**Records.** The sprint log stays the record of each session. Use `show-me-your-work` only for long unattended runs.

**Lessons.** After a correction, follow pstack's `correct`: make the mistake impossible with a type, test, lint rule or hook if you can. Then add the lesson to `tasks/lessons.md` and name that check.

**Comments.** Apply `no-comments` only to code this task changed.

## What is different here

| pstack names | Use here |
|---|---|
| `/deslop` from `cursor-team-kit` | `.claude/skills/deslop/SKILL.md` |
| `control-ui`, `control-cli` | The browser tools in this session, or the `playwright` pack |
| `create-skill` | Write the skill by hand and list it in `skills/catalog.json` |
| `make-bot-ui`, Bugbot, Cursor automations and cloud agents | Skip. They need Cursor, and `make-bot-ui` installs software as administrator |
| `statechart` | Only when the user asks for it. It downloads Java, TLC and Lean |
