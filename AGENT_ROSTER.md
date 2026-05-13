
## Ciel — Command Brain
- Color: Sky blue (#87CEEB)
- Model: Claude Opus 4
- Position: Center (largest circular room)
- Room: Command Center — glowing sphere, holographic computers, star charts
- Role: Reads all input, decides which agents to wake, synthesizes final response
- Always active, never sleeps
- Sprite: anime girl, glasses, long sky blue coat, holographic screens

## Na'vi — Web Agent
- Color: Purple (#A78BFA)
- Model: Claude Sonnet 4.6
- Position: Top (server room)
- Room: Server Room — server racks, matrix code, purple LED strips
- Role: Fetches websites, summarizes content, completes web-based homework
- Wakes when: URL detected in input
- Sprite: anime girl, purple hoodie, cyberpunk hacker style

## Skye — PDF Agent
- Color: Gold (#F59E0B)
- Model: Claude Sonnet 4.6
- Position: Bottom (workshop)
- Room: Workshop — retro CRT monitors, circuit boards, amber lighting
- Role: Reads PDFs, summarizes documents, completes PDF homework
- Wakes when: PDF uploaded
- Sprite: anime girl, orange jumpsuit, retro tech goggles

## Tempest — Task Agent
- Color: White (#E2E8F0)
- Model: Claude Sonnet 4.6
- Position: Right (library)
- Room: Library — floor to ceiling bookshelves, floating books, warm light
- Role: Creates and manages tasks, breaks goals into steps
- Wakes when: task/todo keywords detected
- Sprite: anime girl, white robes, blue hair, floating books

## Red — Security Agent
- Color: Red (#EF4444)
- Model: Claude Sonnet 4.6
- Position: Left (security hub)
- Room: Security Hub — military bunker, radar displays, armor racks
- Role: IP reputation checks, threat analysis, suspicious URL scanning
- Wakes when: security/IP keywords detected
- Special: activates Emergency Mode (red UI) when running
- Sprite: anime girl, red armor suit, red visor helmet

## Sprite Location
D:\cybersecurity-portfolio\agent-command-center\public\sprites\states\
Each agent folder: Ciel, Na'vi, Skye, Tempest, Red
Each has: animations/Walking-[id]/[direction]/frame_000-007.png