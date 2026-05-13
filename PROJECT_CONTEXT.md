
## App Name
Agent Command Center (NEXUS CORE aesthetic)

## What it is
A fully functional AI agent ecosystem dashboard. 5 AI agents live inside themed rooms on a space station. The user talks to Ciel who delegates tasks to the other agents. Built with Next.js 16, TypeScript, Tailwind, Framer Motion.

## Location
D:\cybersecurity-portfolio\agent-command-center

## Tech Stack
- Next.js 16.2.6
- React 19
- TypeScript
- Tailwind v4
- Framer Motion 12
- Anthropic SDK (@anthropic-ai/sdk)
- pdf-parse (PDF reading)
- react-markdown (results rendering)

## How it works
1. User types message in bottom operator console
2. Ciel (Claude Opus) reads message and decides which agents to wake
3. Harness system (lib/harness.ts) classifies input and routes to correct agents
4. Active agents run on Claude Sonnet 4.6
5. Results stream back to command feed panel
6. Agent sprites animate - walking when active, floating when idle

## Current State
- NEXUS CORE UI fully built
- 5 animated anime girl sprites working
- RimWorld-style rooms with galaxy background
- Needs: API key in .env.local to activate agents
- Needs: Room art upgrade to match TikTok reference (vibrant neon detailed rooms)
- Needs: Isometric upgrade (next major session)

## GitHub
https://github.com/andreclarke21-crypto/agent-command-center