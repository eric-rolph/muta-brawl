# Muta-Brawl — Undercity Circuit

A single-player arcade fighter and monster breeding game. Pick a fighter, climb six arenas and steal a new gene after each win. Cash out early to bank your credits and keep the hybrid, or risk it all on the crown.

## Play

Open `index.html` in a modern browser or serve this folder locally for a stable save location.

```sh
python -m http.server 8080
```

Visit [localhost on port 8080](http://localhost:8080). For a single offline HTML file with all scripts, art, fonts and music included, run the following command with Node.

```sh
node scripts/standalone.js Muta-Brawl.html
```

All game assets are local. The hosted HTTPS version retains the site's Cloudflare analytics. The standalone build omits analytics. No account, external game service or runtime package installation is required.

## Controls

Use the onscreen buttons, a keyboard, or a standard-mapped gamepad. The gamepad labels below use Xbox-style button names. Press a controller button to wake it up in your browser.

| Action | Keyboard | Gamepad | Timing |
| --- | --- | --- | --- |
| Move | A / D or left / right | Stick or D-pad | Release to close the distance automatically |
| Jab | J | X | Hold for a three-hit chain |
| Heavy | K | Y | Break a guard or follow two jabs for a faster finisher |
| Guard | L | LB | Hold to block jabs. Tap just before contact to parry |
| Dodge | Space | A | Retreat, or hold toward a rival to cross behind |
| Special | I | B | Spend a full meter on the move from your fighter’s head |
| Pause | Escape or P | Menu | Resume or explicitly forfeit |
| Pit boost | Space | A | Grant your pick up to 60 meter once per wager |

The cyan marker tracks you when fighters switch sides. At the bell the higher percentage of health wins. **Practice** has six guided drills and free sparring. The last drill teaches the timing for Crownquake.

## Build a champion

- **Circuit.** Choose a standard rival or risk the elite matchup for a larger pot. Click a fighter's name for its moves, combat stats and a scouting report. Your first loss leaves one life. Lose the second and the run's pot and grafts disappear. Entry is free and every bout starts at full health.
- **Grafts.** Take one of up to three distinct traits after a win or add 50 credits to the pot. Matching all seven elements offers a charged special for the next bout instead. The sixth win cashes out automatically. Your original always stays on the roster.
- **Build.** Each pair of elements unlocks a fusion technique. Pick one to use. Having three or four elements increases its strength. Trigger it and win to earn a mastery mark. An optional 300-credit catalyst trades one stat for another for the rest of a run.
- **Nemesis.** After a crown, take on a one-life, double-credit circuit. Rivals inherit parts and fighting habits from your previous champion. Face that champion's clone in the finale.
- **Gene Lab.** Select a fighter, choose a second parent and select inherited parts. A splice costs 200 credits. Both parents stay on the roster. The lab also tracks ancestry, roster records and mutations.
- **Scavenge.** Win a wild bout in one of three habitats to recruit that opponent. These fights use the roster original and leave the circuit unchanged.
- **The Pit.** Wager game credits on an AI fight. Odds are estimated from 32 exhibitions. A return includes the stake. History shows the net result.
- **Record.** Select the wallet or bout progress to review results, check mastery and replay the last completed circuit bout at half, normal or double speed.

## Saves

Progress stays in the browser under `muta-brawl:v1`. Existing rosters, lineage, credits, Pit history and mute settings carry over on the same browser origin. Legacy injuries heal on migration. The game saves pending drafts, drill marks and inputs from active Circuit and Pit bouts. Reloading during a bout restores it paused. Closing a tab abruptly can lose the most recent inputs since the last checkpoint. Replay uses seeded simulation and does not settle bets or awards.

Saves are specific to the browser profile and origin. A file opened directly, a localhost server and a deployed site can each have different storage. Settings includes an explicit reset confirmation.

## Development

```sh
node --test tests/*.test.js
```

The tests use Node’s built-in test runner. The Cloudflare workflow also checks syntax and builds a standalone copy before deployment.

| Files | Responsibility |
| --- | --- |
| `duel.js`, `fusion.js`, `drills.js` | Fixed-step combat, rival decisions, signature attacks, hybrid effects and practice |
| `circuit.js`, `tape.js` | Run progression, reward settlement, champion memory and deterministic input replay |
| `genetics.js`, `economy.js` | Creature and save formats, roster, breeding and wallet |
| `game.js`, `builds.js`, `garage.js`, `controller.js` | Screen flow, player input, loadouts, splicing and side modes |
| `beasts.js`, `scene.js`, `venues.js` | Articulated character animation, effects, camera and original Canvas environments |
| `audio.js`, `score.js` | Web Audio effects and six original adaptive arrangements |
| `combat.js` | Original simulator retained for compatibility and its regression tests. The playable modes use `Duel` |

## Blender assets

`art/sculpt.py` builds the four species and renders the 4×4 transparent WebP atlases consumed by the browser. Run only in a dedicated Python environment, since the generator creates fresh Blender scenes. The shipped atlases were rendered with Blender 5.3.1 through its Python module.

```sh
python -m pip install bpy==5.3.1
python art/sculpt.py Normal Toxic Volcanic Cybernetic
```

The rigs select and animate separate layers for head, jaw, eyes, torso, limbs, tail and crown. A graft swaps the relevant art and ability together. The included Anton and Barlow fonts are distributed under the SIL Open Font License. See `assets/fonts/` for both notices.
