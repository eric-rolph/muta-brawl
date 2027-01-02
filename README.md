# Muta-Brawl — Undercity Circuit

A single-player arcade fighter and monster breeding game. Pick a fighter, climb six arenas and steal a new gene after each win. Cash out early to bank your credits and keep the hybrid, or risk it all on the crown.

**[Play in your browser](https://muta-brawl.pages.dev)** · [How to play](HOW-TO-PLAY.md)

| Rooftop bout | Matchup poster |
| --- | --- |
| [![Knuckles and Cinder trading hits in the Laundry Heights arena](docs/arena.jpg)](https://muta-brawl.pages.dev) | [![Muta-Brawl matchup poster for Knuckles versus Cinder](docs/poster.jpg)](https://muta-brawl.pages.dev) |

There is no account to make and nothing to install. Play with the onscreen buttons, a keyboard or a gamepad.

## Your first run

1. **Pick a matchup.** The Circuit opens on a fight poster. Use the arrows beside either name to change fighters, or start right away. **Compare** shows the prize, the rival's style and the parts you could win.
2. **Win the bout.** Hold Jab for a three-hit chain, use Heavy to break a guard, and tap Guard just before contact to parry. At the bell the higher percentage of health wins.
3. **Take a graft.** Each win offers up to three new traits, or 50 credits for the pot.
4. **Cash out or climb.** Your first loss leaves one life. Lose the second and the run's pot and grafts disappear. The sixth win cashes out automatically. Your original fighter always stays on the roster.

New to it? **Practice** has nine guided drills and free sparring.

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| **Move.** Release to close the distance automatically | `A` `D` or `←` `→` | Stick or D-pad |
| **Jab.** Hold for a three-hit chain | `J` | `X` |
| **Heavy.** Break a guard or follow two jabs for a faster finisher | `K` | `Y` |
| **Guard.** Hold to block jabs. Tap just before contact to parry | `L` | `LB` |
| **Dodge.** Retreat, or hold toward a rival to cross behind | `Space` | `A` |
| **Echo.** Spend 40 meter once per bout to call your double | `U` | `RB` |
| **Special.** Spend a full meter on the move from your fighter's head | `I` | `B` |
| **Pause.** Resume or explicitly forfeit | `Esc` or `P` | Menu |
| **Take over.** In an individual replay, switch to free practice at the current frame | `T` | `X` |
| **Pit boost.** Grant your pick up to 60 meter once per wager | `Space` | `A` |

Gamepads need the standard mapping. The labels above use Xbox-style button names. Press a controller button to wake it up in your browser.

## Going deeper

The [player's guide](HOW-TO-PLAY.md) covers every system. These are the ones to try first.

| Idea | What it adds |
| --- | --- |
| [Chase](HOW-TO-PLAY.md#chase-and-escape) | Land Heavy, then Dodge to follow the rival into the air. On Arcade and Brutal, later rivals learn your last follow-up |
| [Echo](HOW-TO-PLAY.md#echo) | Call a double that replays your last three swings, then hit during its mark for a bonus |
| [Fusions](HOW-TO-PLAY.md#the-circuit) | Mix elements across your body parts to unlock new techniques |
| [Grudge](HOW-TO-PLAY.md#grudge) | Face an elite who carries the part you replaced |
| [Rewind](HOW-TO-PLAY.md#after-a-loss) | Practice the last seconds of a loss from the same health, meter and moves in progress |
| [Nemesis](HOW-TO-PLAY.md#nemesis) | Defend your crown against rivals who learned from your last champion |
| [Gene Lab, Scavenge and the Pit](HOW-TO-PLAY.md#between-runs) | Breed fighters, recruit wild ones and bet game credits on AI fights |

**Settings** switches between the illustrated India ink fighters and the original Blender renders. **Reduce motion** turns off the poster gestures, camera shake, moving background details and impact particles.

## Saves

Progress stays in your browser. A file opened directly, a localhost server and the hosted game can each have different storage. Reloading during a bout restores it paused, but closing a tab abruptly can lose your most recent inputs. The guide has [more about saves](HOW-TO-PLAY.md#saves).

## Run your own copy

Open `index.html` in a modern browser, or serve this folder locally for a stable save location.

```sh
python -m http.server 8080
```

Then visit [localhost on port 8080](http://localhost:8080).

To get a single offline HTML file with all scripts, art, fonts and music included, run this with Node.

```sh
node scripts/standalone.js Muta-Brawl.html
```

All game assets are local. The hosted HTTPS version retains the site's Cloudflare analytics. The standalone build omits analytics. No account, external game service or runtime package installation is required.

## Development

```sh
node --test tests/*.test.js
```

The tests use Node's built-in test runner. The Cloudflare workflow also checks syntax and builds a standalone copy before deployment.

| Responsibility | Files |
| --- | --- |
| Fixed-step combat, rival decisions, signature attacks, hybrid effects and practice | `duel.js`, `echo.js`, `fusion.js`, `drills.js` |
| Run progression, reward settlement, champion memory and deterministic input replay | `circuit.js`, `tape.js` |
| Creature and save formats, roster, breeding and wallet | `genetics.js`, `economy.js` |
| Screen flow, player input, loadouts, splicing and side modes | `game.js`, `echo-ui.js`, `builds.js`, `garage.js`, `controller.js` |
| Character contours, hand-lettered paths, alternate poses and printed paper layers | `ink-heads.js`, `ink-body.js`, `lettering.js`, `poster.js` |
| Match poster, fight interface, roster, tickets and move list | `main.css`, `garage.css`, `guide.css` |
| Articulated character animation, effects, camera and original Canvas environments | `beasts.js`, `scene.js`, `venues.js` |
| Synchronized playback of two championship bouts | `theater.js`, `theater.css` |
| Web Audio effects and six original adaptive arrangements | `audio.js`, `score.js` |
| Original simulator, kept for compatibility and its regression tests. The playable modes use `Duel` | `combat.js` |

The [playtest guide](PLAYTEST.md) has review challenges and repeatable balance experiments.

### Artwork

The Canvas drawings use separate layers for the jaw, blinking eyes, upper and lower limbs, and tail. Each print is cached at two resolutions, one for the ring and one for the poster. Both sets follow the same bind poses as the sculpted assets. The illustrated scenes are painted once per size and venue, with a separate pass for movement. A local seeded generator keeps the scenery independent of combat rolls.

The rigs select and animate separate layers for head, jaw, eyes, torso, limbs, tail and crown. A graft swaps the relevant art and ability together.

### Blender assets

`art/sculpt.py` builds the four species and renders the 4×4 transparent WebP atlases consumed by the browser. Run only in a dedicated Python environment, since the generator creates fresh Blender scenes. The shipped atlases were rendered with Blender 5.3.1 through its Python module.

```sh
python -m pip install bpy==5.3.1
python art/sculpt.py Normal Toxic Volcanic Cybernetic
```

## Design notes

[The brawler study](BRAWL-LAB.md) traces the new timing, positioning and campaign decisions to their sources, with input tests and balance results. Three other games with related ideas:

- [Lysfanga: The Time Shift Warrior](https://store.steampowered.com/app/2161620/Lysfanga_The_Time_Shift_Warrior/) lets past versions of a fighter help on another attempt. Here you set up a short attack rhythm inside a single fight, then choose when and where to play it back.
- [Cassette Beasts](https://web.archive.org/web/20260607200737/https://www.cassettebeasts.com/2020/05/11/chemistry/) uses elements to change what happens in combat. Here the donor changes the result of a successful follow-up, and each graft can change which move you want to land.
- [Street Fighter 6's Replay Takeover](https://www.psu.com/news/street-fighter-6-update-1-015-out-now-adds-terry-dlc-replay-takeover/) added the option to step into a recording. Muta-Brawl lets you go straight from the loss screen to the final exchange, with a fresh chance to summon an Echo if you still had one at that point.

## License

The code is under the [MIT License](LICENSE). The included Anton and Barlow fonts are distributed under the SIL Open Font License. See `assets/fonts/` for both notices.
