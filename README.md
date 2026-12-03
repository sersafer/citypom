# CityPom

**Focus builds your floating island.**

**Live app:** [https://citypom.vercel.app](https://citypom.vercel.app)

![CityPom 3D floating island diorama at night](./public/preview.jpg)

CityPom is a cozy, interactive 3D Pomodoro diorama inspired by *Townscaper*, *Dorfromantik*, and European 1:500 architectural models. Every completed focus session drafts handcrafted European neighborhoods onto your floating island—linking curving lanes, canals, bridges, and cliffside waterfalls into a living miniature town that remembers what you worked on.

---

## Highlights

### Focus-to-City Loop
- **4 Session Tiers:** `15m` Breeze, `25m` Classic, `50m` Deep Work, and `90m` Grand Work—plus a **Quick Preview** mode (`5s–20s`) to explore the diorama at any time.
- **40 Handcrafted 3D Neighborhoods:** 10 procedural architectural blocks per tier (7 Common, 2 Rare, 1 Super Rare) spanning parks, vineyards, winding hillside alleys, canals, tramways, alpine castles, and summit funiculars.
- **Streak Luck:** Chaining consecutive focus sessions (`2× / 4× / 6×`) boosts Rare and Super Rare odds and gently nudges undiscovered blocks into your drafts.
- **Real-Time Construction & Permanent Craft:** Watch wooden scaffolding rise while your timer runs, preview and rotate (`R`) blueprints before placing, and build a permanent layout where every plot matters.
- **Ruin Redemption:** Abandoning a session past its grace window leaves a quiet ruin that can be restored on your next focus stretch for a *Second Bloom* bonus.
- **Organic Island Expansion:** Grow from an intimate `3×3` meadow to `5×5` and `7×7` without losing any placed neighborhoods.

### Spatial Strategy & Progression
- **Context-Aware 3D Topology:** Adjacent blocks adapt automatically—connecting perimeter avenues, cul-de-sacs, continuous canals, sunken river valleys, arched footbridges, and misty cliffside waterfalls.
- **11 Urban Synergies + 3D Synergy Arcs:** Hovering a blueprint or selecting a built block draws glowing 3D arcs to contributing neighbors and offers subtle *"One step away"* placement hints.
- **5-Tier Island Harmony:** A qualitative harmony meter (*Strained → Calm → Lively → Radiant → Storybook*) driven by greenery, waterways, mountains, and synergy diversity.
- **Council Charters (12 Timeless Objectives):** Complete island charters from the collapsible parchment ledger to earn Wax Seals and **Fresh Sketch** tokens (up to 3) to redraw 3 new blueprints before placing.
- **Island Chronicle & Engraved Plaques:** Every building preserves your session note; click any entry in the Chronicle diary to glide the 3D camera straight to that neighborhood.

### Living Atmosphere, Atlas & Print Studio
- **Island Atlas (Up to 5 Islands):** Create, name, switch, and tend up to 5 independent floating islands stored locally in `localStorage`—no accounts or external APIs required.
- **4 Seasons & Live 3D Weather:** Choose Spring, Summer, Autumn, or Winter per island (seasonal foliage, meadows, frosted winter roofs) with live 3D rain streaks, snowfall, drifting autumn leaves, and wind-reactive trees and clouds.
- **Lighting Moods & Auto Day-Cycle:** Switch between Morning Light, Golden Hour, and Starlight Night—or enable Auto Day-Cycle to progress the sky as you complete sessions today.
- **Procedural Web Audio Soundscape:** Tactile desktop chimes and optional synthesized ambient loops (Rain, Breeze, Warm Fireplace/Cafe).
- **Native 3D Print Studio:** Export high-resolution `1600×1120` PNG **Gallery Plates**, **Postcards**, or **Borderless** prints using preset angles or freehand 3D orbit.
- **Bilingual (`ES` / `EN`):** One-click language toggle with idiomatic Spanish and English copy throughout.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) + React 19 + TypeScript 5
- **3D Engine:** Three.js (`0.187`) with procedural geometry, dynamic canvas textures, real-time shadows, and OrbitControls
- **Audio:** Zero-dependency procedural Web Audio API synthesizer
- **Styling:** CSS Modules with handcrafted warm bookplate & stationery aesthetics
- **Persistence:** Client-side `localStorage` multi-island state with schema migration
