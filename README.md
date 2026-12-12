# Muta-Brawl

A browser-based genetic manipulation, creature breeding, and underground arena betting game built with vanilla HTML5 Canvas, CSS3, and JavaScript.

## Features
- **Gene Lab, CRISPR Splicing & Pedigree Tracking:** Inspect each creature's anatomy (Head, Torso, Arms, Legs, Tail), elemental affinities (`Normal`, `Toxic`, `Volcanic`, `Cybernetic`), combat W/L record, generation, parents, multi-generation ancestry, and mutation traits. Select two creatures to splice offspring with randomized traits and mutation rolls, or heal damaged fighters.
- **Wasteland Scavenging:** Launch expeditions to the Toxic Swamp, Volcanic Crater, and Abandoned Facility to recruit feral elemental creatures or salvage scrap credits.
- **The Underground Pit:** Preview upcoming matchups (including bouts featuring your own healthy roster fighters), wager credits with dynamic odds, watch real-time physics combat with critical hits and destructible/severable body parts, trigger a mid-match Coach Adrenaline boost, and review your persisted arena record & bout history.
- **Procedural Web Audio SFX:** Zero-dependency Web Audio synthesizer for breeding chimes, mutation zaps, combat hits/crits, adrenaline boosts, coin clicks, and victory/defeat fanfares, with a persisted Mute/Unmute toggle in the HUD.
- **Versioned `localStorage` Persistence & Reset:** Credits, creature rosters (genetics, stats, win/loss records, pedigree/mutations), arena history/counters, and audio mute preference automatically save under `muta-brawl:v1` with schema validation, corrupt-save recovery, and an in-app Reset Save confirmation dialog.

## Running Locally
Muta-Brawl is a zero-build static web app. Serve the repository directory with any local HTTP server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Running Tests
Unit tests use Node's built-in test runner (`node --test`) with zero external dependencies:

```bash
node --test tests/*.test.js
```

## Project Structure
- `index.html` — Application shell, HUD controls, Reset modal, and views (Scavenge, Gene Lab, The Pit)
- `main.css` — Cyberpunk glassmorphism UI, pedigree badges, and responsive layout
- `genetics.js` — Creature anatomy, elemental traits, CRISPR breeding, pedigree/lineage tracking, and Canvas renderer
- `audio.js` — Zero-dependency procedural Web Audio API sound effects synthesizer
- `economy.js` — Credit ledger, roster management, scavenging, arena stats/history, and versioned `localStorage` persistence
- `combat.js` — Real-time physics arena loop, deterministic simulation, AI combat, limb severing, and HUD updates
- `game.js` — View routing, lab/lineage inspection, match generation, betting, audio triggers, and notifications
- `tests/` — Automated `node --test` unit test suite covering genetics, combat, economy, persistence, and audio
- `assets/` — Generated background artwork for each view
