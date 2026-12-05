Read this when SKILL.md sends you here: change markers, images, `steps`, or STE writing warnings.

# Change markers

To show what a plan, refactor or pull request changes in structure, write one `flow`, `state`, `tree`, `er` or `api` and start changed lines with `+ ` (added), `- ` (removed) or `~ ` (changed: a node, field, entity, state, endpoint or section only). Leave unchanged lines bare. The page adds a Before and After switch. To change a link, remove the old one with `-` and add the new one with `+`. A name that starts with `- ` needs brackets in `flow` (`[- Gateway]`) or `\- item` in `tree`. A marked entity gives its fields the same marker. In `api`, added or removed endpoints and sections pass the marker to their children. See `am help flow` and the help for the other four.

# Code, images and steps

- Quote existing code with `src=` and `lines=`, using a path inside the current folder. Pick the 10 to 40 lines that make the point. Mark code that does not exist yet as a sketch in `title=`.
- In a diff block every line starts with `+`, `-`, a space or `@@`. Do not cut lines with `...`; split into two hunks.
- Images: an existing local file by absolute path (PNG, JPG, GIF, WebP, AVIF or SVG, up to 5 MB), alone on a line as `![what it shows](/path.png)`. Never generate an image.
- `steps`: in a panel with one `flow`, `state` or `tree`, write `Item: explanation`; with one code block, `Item 12-15: note`.
- When the page presents content the user already has, keep every section, table row and fact. Use `template: doc` rather than cutting. If the user asked for a summary, list what you left out.

# Writing rules the CLI checks

The idea comes from ASD-STE100, Simplified Technical English. The render warns by default.

- Steps: at most 20 words in English or 35 characters in Chinese. Descriptions: 25 words or 45 characters.
- At most 6 sentences in a paragraph.
- Replace wordy words (`utilize` becomes `use`).
- No English passive voice in steps.
- At most two `的` in one Chinese sentence.
- Write steps as commands, one action each, condition first: "If the build fails, read the log."
- List every item, or say where the full list is.
- To show a bad example on purpose, use `~~strikethrough~~` or a table row whose status is `no`.
