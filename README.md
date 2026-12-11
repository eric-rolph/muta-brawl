# Muta-Brawl

A browser-based genetic manipulation, creature breeding, and underground arena betting game built with vanilla HTML5 Canvas, CSS3, and JavaScript.

## Features
- **Gene Lab & CRISPR Splicing:** Inspect each creature's anatomy (Head, Torso, Arms, Legs, Tail), elemental affinities (`Normal`, `Toxic`, `Volcanic`, `Cybernetic`), and stats. Select two creatures to splice offspring with randomized traits and mutation rolls, or heal damaged fighters.
- **Wasteland Scavenging:** Launch expeditions to the Toxic Swamp, Volcanic Crater, and Abandoned Facility to recruit feral elemental creatures or salvage scrap credits.
- **The Underground Pit:** Preview upcoming AI vs AI matchups, wager credits on fighters with dynamic odds, watch real-time physics combat with destructible/severable body parts, and trigger a mid-match Coach Adrenaline boost.
- **Persistent Progress:** Credits and creature rosters automatically save to `localStorage`.

## Running Locally
Muta-Brawl is a zero-build static web app. Serve the repository directory with any local HTTP server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Project Structure
- `index.html` — Application shell and views (Scavenge, Gene Lab, The Pit)
- `main.css` — Cyberpunk glassmorphism UI and responsive layout
- `genetics.js` — Creature anatomy, elemental traits, CRISPR breeding, and Canvas renderer
- `economy.js` — Credit ledger, roster management, scavenging, and `localStorage` persistence
- `combat.js` — Real-time physics arena loop, AI combat, limb severing, and HUD updates
- `game.js` — View routing, lab controls, match generation, betting, and notifications
- `assets/` — Generated background artwork for each view
