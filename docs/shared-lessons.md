# Shared lessons

Rules learned from real mistakes, generalized so they apply to any project. Template-owned: do not edit this copy in a project. Project-specific lessons go in `tasks/lessons.md`.

## Working tree and files
1. Write sprint logs, lessons and any hook-watched file with the editor tools, never a shell append. Hooks do not see shell writes.
2. In a shared working tree, never `git stash`. Compare with `git show <branch>:<path>` or a separate worktree. Treat files you did not change as someone else's live work.
3. Format, fix and stage only the files you changed, never a whole folder.
4. Before writing a file you think is new, check that it does not exist. If it does, read it and edit it.
5. Do not rewrite source or docs with Windows PowerShell 5.1 `Get-Content` / `Set-Content`: they can damage text encoding.

## Checking before claiming
6. Before building from a spec, sprint file or index, open the real code and confirm the framework, layout and test runner match. Fix the document in the same task.
7. Before reporting project state, confirm which branch is live.
8. Passing tests with mocks is not working software. Run the real path, in the default settings, before calling a feature done.
9. For an intermittent problem, reproduce it before calling a change a fix. If you cannot, call the change a hypothesis.
10. Make one real call before saying a tool is unavailable. If it fails, report the exact error.

## Working with the user
11. Before anything that costs money, say so, estimate it, and wait for a yes.
12. A named item is usually an example of a set. Apply the change to every sibling and say that you did.
13. Offer a project-level setting before proposing a change to global ones.

## Security
14. Pre-approving a tool does not limit it. To sandbox a subprocess agent, restrict which tools it has and where they can reach, and prove the boundary with a real run.
