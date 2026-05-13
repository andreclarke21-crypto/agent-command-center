
## How to start every Claude Code session
Always begin with:
Read PROJECT_CONTEXT.md and UI_RULES.md from the project root.
Then read TASK_QUEUE.md and work on the next incomplete task.

## Session Start Template
Read PROJECT_CONTEXT.md, UI_RULES.md, and AGENT_ROSTER.md.
Do not ask questions. Begin Task [NUMBER] from TASK_QUEUE.md.
Keep all existing functionality. Only modify what the task requires.

## Room Upgrade Prompt
Read PROJECT_CONTEXT.md and UI_RULES.md.
Upgrade the room interiors in components/AgentZone.tsx and components/EcosystemCanvas.tsx.
Each room needs dense neon-lit furniture matching the agent personality.
Use only SVG and CSS - no external images.
Rooms must blend into space background with no hard cutoffs.
Reference AGENT_ROSTER.md for each room's theme and colors.
Do not break existing sprite animations or agent logic.

## Bug Fix Template
Read PROJECT_CONTEXT.md and COMPONENT_MAP.md.
Fix this specific issue: [DESCRIBE BUG]
Do not change anything else.
Run a type check after fixing.

## New Agent Template
Read PROJECT_CONTEXT.md, AGENT_ROSTER.md, and COMPONENT_MAP.md.
Add a new agent called [NAME] with these specs:
- Color: [COLOR]
- Role: [ROLE]
- Room position: [POSITION]
- Wakes when: [TRIGGER]
Follow the exact same pattern as existing agents in lib/agents.ts and lib/harness.ts.

## Deploy Prompt
Read PROJECT_CONTEXT.md.
Prepare this Next.js app for Vercel deployment.
Check for any hardcoded localhost references.
Make sure .env.local is in .gitignore.
Generate a vercel.json if needed.