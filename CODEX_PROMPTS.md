
## What Codex handles (NOT Claude)
- TypeScript errors and type fixes
- Unused import cleanup
- Making components responsive
- Writing mock data
- Explaining why npm run dev fails
- Small CSS tweaks
- Updating BUG_LOG.md
- Generating next Claude prompts from TASK_QUEUE.md

## Session Start
cd D:\cybersecurity-portfolio\agent-command-center
codex

## Fix TypeScript Errors
Read COMPONENT_MAP.md.
Find and fix all TypeScript errors without changing any design or logic.
Run npx tsc --noEmit before and after to confirm fixes.

## Generate Claude Prompt
Read PROJECT_CONTEXT.md, UI_RULES.md, and TASK_QUEUE.md.
Find the next incomplete task.
Write a short focused Claude Code prompt for it.
Do not write any code. Only write the prompt.

## Responsive Fix
Read UI_RULES.md.
Make [COMPONENT NAME] responsive at 1440px and 1280px screen widths.
Do not change colors, fonts, or animations.

## Clean Imports
Scan all files in components/ and lib/.
Remove unused imports.
Do not change any logic or design.

## Update Bug Log
Add this entry to BUG_LOG.md:
Date: [DATE]
File: [FILE]
Issue: [DESCRIPTION]
Status: [OPEN/FIXED]
Fix: [WHAT WAS DONE]