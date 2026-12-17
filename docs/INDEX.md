# Docs Index

> Docs-only sub-index. The master file map for the whole repo is the root `INDEX.md`;
> this file routes within `docs/` only.
> Claude reads this to route to the right file without scanning all docs.
> Update this table whenever a doc is added, removed, or changes scope.

| Topic | File | What's inside |
|-------|------|---------------|
| Tech stack, folder structure, patterns | `architecture.md` | Framework choices, src/ layout, key patterns |
| Decision log (ADR) | `decisions.md` | Append-only record of architectural decisions and their rationale |
| Skills, packs, audit, advisor | `skills.md` | How skills are selected and installed, what was reviewed, pstack mode (opt-in) and its audit, the HTML-page skill audit |
| Template updates in both directions | `template-sync.md` | Applying the template to a project, scanning projects for improvements, trimming sprint logs, per-project hook settings |
| Rules learned across projects | `shared-lessons.md` | Template-owned rules, read at session start |

---

> To add a new doc:
> 1. Create the file in `docs/`
> 2. Add a row to this table with topic, filename, and one-line description
> 3. This keeps Claude from having to guess which file covers what
