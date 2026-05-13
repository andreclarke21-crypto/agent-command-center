
## Format
Date | File | Issue | Status | Fix

## Log

### 2026-05-13
- File: components/EcosystemCanvas.tsx
- Issue: React hydration error from Math.random() in particle system
- Status: FIXED
- Fix: Moved random values to deterministic calculation using index

### 2026-05-13
- File: public/sprites
- Issue: .env file accidentally pushed to GitHub exposing API key
- Status: FIXED
- Fix: git rm --cached .env, regenerated API key on AbuseIPDB

### 2026-05-13
- Issue: PixelLab sprite generation only did South direction
- Status: FIXED
- Fix: Had to manually click Generate new on each direction slot

## Open Issues
- [ ] Anthropic API key not yet added to .env.local - agents cant respond
- [ ] Room interiors need upgrade to match TikTok vibrant neon reference
- [ ] App only runs on localhost - needs Vercel deploy to share publicly