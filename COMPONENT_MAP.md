
## File Structure
D:\cybersecurity-portfolio\agent-command-center\

## App Layer
- app/page.tsx — main layout, TopNav + sidebar + canvas + results + console
- app/globals.css — NEXUS color tokens, keyframe animations, scrollbars
- app/layout.tsx — root layout
- app/api/chat/route.ts — streaming SSE endpoint, runs all 5 agents

## Components
- components/TopNav.tsx — NEXUS header, clock, threat level, uptime
- components/SystemSidebar.tsx — agent status, harness toggles, resources
- components/EcosystemCanvas.tsx — room layout, sprites, galaxy background
- components/SpriteCharacter.tsx — individual agent sprite animation
- components/ConnectionLine.tsx — SVG lines between Ciel and agents
- components/AgentZone.tsx — individual room rendering
- components/ResultsPanel.tsx — command feed terminal log
- components/ChatInput.tsx — operator console input
- components/EcosystemProvider.tsx — React context, all state, stream handler
- components/EmergencyMode.tsx — red alert UI wrapper

## Lib
- lib/agents.ts — all 5 agent configs, system prompts, colors, models
- lib/harness.ts — input classifier, decides which agents wake
- lib/sprites.ts — sprite paths, frame counts, directions per agent
- lib/types.ts — all TypeScript types

## Public
- public/sprites/states/Ciel/ — Ciel sprite frames
- public/sprites/states/Na'vi/ — Na'vi sprite frames
- public/sprites/states/Skye/ — Skye sprite frames
- public/sprites/states/Tempest/ — Tempest sprite frames
- public/sprites/states/Red/ — Red sprite frames

## Key Patterns
- All agent state lives in EcosystemProvider context
- Harness classifies input BEFORE API call
- API streams SSE events: harness → thinking → result → synthesis → done
- SpriteCharacter reads agentStatus from context to decide animation state