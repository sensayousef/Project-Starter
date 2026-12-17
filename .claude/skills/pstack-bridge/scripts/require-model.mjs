// PreToolUse hook (Agent): pstack's agent files name an Opus model, so an agent started
// without a model runs on Opus unasked. Refuse it and say where the model is written down.
import { readFileSync } from 'node:fs';

const MESSAGE = 'Pass model and effort for this agent, taken from its role line in .claude/skills/pstack-bridge/models.md '
  + '(for example model "sonnet", effort "high"). Without them it runs on Opus, which this project uses only through the advisor.';

function refused() {
  try {
    const { subagent_type: type, model } = JSON.parse(readFileSync(0, 'utf8')).tool_input || {};
    return Boolean(type?.startsWith('pstack:') && !model);
  } catch {
    return false; // an unreadable call is not this hook's to judge
  }
}

if (refused()) {
  process.stderr.write(MESSAGE);
  process.exitCode = 2;
}
