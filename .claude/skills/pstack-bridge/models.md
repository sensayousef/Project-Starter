# pstack model configuration. One line per role. Delete a line to fall back to the skill default.
# Sonnet does the work. Opus answers through the `advisor` tool, which also takes the cross-judge's job.
# `inherit-parent`: the role runs on the session's model (omit `model`, spawn `general-purpose`). It never judges.
# defaults: 3
# budget: medium (high)
feature, refactoring: sonnet high
bug-fix: sonnet high
perf-issue: sonnet high
hillclimb: sonnet high
judgment and prose: sonnet high
arena runners: sonnet high, sonnet high
arena cross-judge pool: inherit-parent
swarm workers: sonnet medium
interrogate reviewers: sonnet high, sonnet high
