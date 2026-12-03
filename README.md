# CityPom

**Focus builds your floating island.**

CityPom is a cozy 3D diorama Pomodoro focus studio inspired by *Townscaper*, *Monument Valley*, and *Dorfromantik*. Each protected focus session raises a handcrafted architectural building on your floating island — complete with contextual stone paths, neighborhood synergies, real-time construction progress, organic island expansion, and a tactile Web Audio soundscape.

## Features

- **Interactive 3D Floating Island (Three.js):** Orbit, zoom, inspect buildings, and switch between Morning Light, Golden Hour, and Starlight Night with glowing windows and drifting clouds.
- **Cozy Intentional Game Loop:**
  - **Session Intent:** Name what you're working on — it stays engraved on the building you raise.
  - **Real-Time Construction:** Watch wooden scaffolding and structures rise as your focus timer counts down.
  - **Blueprint Draft:** Choose from 2–3 architectural blueprints upon completing a session.
  - **Contextual Paths & Neighborhood Synergies:** Adjacent buildings link automatically with stone lanes and unlock district bonuses (*Garden District*, *Market Street*, *Cultural Quarter*, *Civic Heart*).
  - **Organic Expansion:** Start on a cozy `3×3` island and expand smoothly to `5×5` and `7×7` without losing any buildings.
  - **Ruin Redemption:** Canceled sessions (past a 15 s grace window) leave an unfinished site that can be restored by completing a new session on that plot.
- **Tactile Soundscape:** Synthesized Web Audio feedback and optional procedural ambient soundscapes (Rain, Breeze, Warm Cafe).
- **Postcard Studio:** Capture instant high-resolution 3D postcards of your island, plus optional server-secured AI illustrated renders via HuggingFace FLUX.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional AI Render Setup

Create `.env.local` with a HuggingFace Inference token to enable the optional AI Illustrated Render tab in Postcard Studio:

```bash
HF_TOKEN=hf_your_token_here
```

## Deploying to Vercel

This project is configured for zero-config deployment on Vercel (Next.js App Router). Add `HF_TOKEN` in Project Settings → Environment Variables if you want the optional AI Render endpoint enabled.
