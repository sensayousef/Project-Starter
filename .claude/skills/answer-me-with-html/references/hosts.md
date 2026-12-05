Read this when SKILL.md sends you here: the host is not Claude Code, or `node` is missing or older than version 20.

# Finding the command

The CLI is one file, `scripts/am.mjs`, with no dependencies to install. In Claude Code, `${CLAUDE_SKILL_DIR}` is already replaced with the skill's folder.

On other hosts the token stays or comes out empty. Before the first command of a turn, write the absolute path of the folder that holds `SKILL.md` in place of `${CLAUDE_SKILL_DIR}` in every command and path, and check it once with `test -f "<folder>/scripts/am.mjs"`. Do not keep it in a shell variable: shells here keep no variables between calls. Usual folders: `~/.agents/skills/answer-me-with-html` after `npx skills add`, `~/.claude/skills/answer-me-with-html` for a Claude Code skill install, `skills/answer-me-with-html` in a plugin checkout, or the host's "Base directory for this skill" line.

# Missing Node.js

Tell the user and show the install command (macOS `brew install node`, Windows `winget install OpenJS.NodeJS.LTS`, otherwise nvm, which adds lines to the shell profile). Run it only after they agree, then check `node --version`. If they say no, or it still fails, stop and say so.

# Where the page is saved

Pages go to `~/.answer-me-with-html/pages`. If the session cannot write there, the CLI uses a private temporary folder and says so on a `!` line. Use `-o "<absolute workspace path>/.tmp/answers/topic.html"` only when the user wants the page in the workspace or the render fails with `Cannot write the page`.

# Page link by host

- A `link:` line in the output wins on every host.
- DeepSeek Harness: a Markdown link to the absolute path with angle brackets around the destination, for example `[C:/Users/Name/page.html](<C:/Users/Name/page.html>)`. If you have a `present` tool, call it with the path before you reply.
- Hosts that open file paths in their own viewer (T3 Code): a Markdown link to the absolute path.
- Codex, Antigravity and terminals: `[file:///abs/path.html](file:///abs/path.html)`, not percent-encoded.
- With an in-app browser tool (such as `open_in_codex`), a `link:` line, and `am config get open` not `off`, open the link with that tool and still end with it.

# Asking the user

When a page has `ask` blocks and the host has a question tool, write the reply with the page link first, then call the tool, so the user can open the page before answering. Do not do this when a project rule says what must end the reply.
