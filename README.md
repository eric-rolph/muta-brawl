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

## Fighter art and venues

The Circuit opens on a fight poster. Use the arrows beside either name to change the matchup. Pick **Compare** for the prize, fighting style and possible grafts. The portraits use the same parts as the fighter in the ring. Rivals with a matching head get a second ink palette, including their matching limbs. A cyan marker follows your fighter through a side switch. Each rival gives a brief tell on the poster. For example, Sentinel brings the gloves up and Viper dips before lunging. You can start immediately. In the ring the rival’s stance shows their fighting style. A grafted head changes how the fighter moves. The right arm changes how they wind up their heavy. A springing frog can throw a mechanical straight or an overhead volcanic smash without changing the timing window.

The six stops are Laundry Heights, Pier 08, Cinder Mill, Last Express, Catfish Alley and Crown Gate. **Settings → Fighter art** switches between the illustrated India ink fighters and the original Blender renders. The setting is saved locally. Both use the same attacks and replays. **Reduce motion** turns off the poster gestures, camera shake, moving background details and impact particles.

## Controls

Use the onscreen buttons, a keyboard, or a standard-mapped gamepad. The gamepad labels below use Xbox-style button names. Press a controller button to wake it up in your browser.

| Action | Keyboard | Gamepad | Timing |
| --- | --- | --- | --- |
| Move | A / D or left / right | Stick or D-pad | Release to close the distance automatically |
| Jab | J | X | Hold for a three-hit chain |
| Heavy | K | Y | Break a guard or follow two jabs for a faster finisher |
| Guard | L | LB | Hold to block jabs. Tap just before contact to parry |
| Dodge | Space | A | Retreat, or hold toward a rival to cross behind |
| Echo | U | RB | Spend 40 meter once per bout to call your double |
| Special | I | B | Spend a full meter on the move from your fighter’s head |
| Pause | Escape or P | Menu | Resume or explicitly forfeit |
| Take over a replay | T | X | In an individual replay, switch to free practice at the current frame |
| Pit boost | Space | A | Grant your pick up to 60 meter once per wager |

At the bell the higher percentage of health wins. **Practice** has nine guided drills and free sparring. The last drill teaches the timing for Crownquake. Watch for **RIVAL PARRY** against Flurry. Stop after the second jab, let the gold guard expire, then attack at **OPEN**. In the final fight, move into the green gap through both pulses of Aftershock.

## Chase and Escape

Try **Practice → Chase the launch**. Land Heavy, then tap Dodge as they go up. Releasing a held Heavy and tapping it again matters. You have about 0.4 seconds from the hit to spend 25 meter, then about a third of a second to choose a follow-up. The gold buttons count down.

- **Jab** keeps the opponent close and returns 10 meter on a clean hit. A nearby Echo can keep punching.
- **Heavy** slams them away. A bounce off the edge adds 8 damage. The opponent can get out of your Echo's range.
- **Wait** and keep the meter for Echo at 40 or Special at 100. Walking away from the launch is free.

On Arcade and Brutal, elite rivals and standard rivals from bout three remember your last successful Chase punch. If the warning says **PARRIES JAB**, switch to Heavy. If it says **ESCAPE READY**, the rival can cover both punches for 60 meter. Try **Practice → Bait an Escape**. Chase without pressing either attack, wait for **OPEN**, then punish. Tap Guard during the dash to cancel an accidentally queued punch. Declining the Chase saves both fighters' meter.

Viper and Phantom reward a dodge that starts **inside** the colored area and lasts through impact. It earns 24 meter and a long opening. Walking clear still avoids damage and gives 8 meter. Be ready to parry Viper’s Lash or wait out Phantom’s gold guard. On Rookie, walking out earns the long opening.

**Twin Palms and Sweep.** On Arcade and Brutal, an elite or the boss can punish a defensive habit once. Dodge the palm strike after two parries. Parry the tracking sweep after two evades. A fusion or an Echo reaction clears a pending counter. Watch for **READ BROKEN**.

## Grudge

The first elite of a fresh Circuit carries two different arm grafts. Both are available after a win. Each route uses all five fighting styles before the boss. Even if you change sides, you won't face the same style in consecutive bouts. Games saved mid-run keep their previous opponents.

A replaced part can end up on the next elite in bouts two through five. The draft names the rival and shows the goal before you commit. Select **Pick Grudge** on the next poster to face them. Win the challenge and the fight to start the following bout with a full meter. Skipping a graft, replacing the head or giving the rival an element they already have in that slot creates no Grudge.

| What you gave away | How to get the bonus |
| --- | --- |
| Left or right arm | Parry or dodge the named attack, then land a Chase jab for the left or Chase heavy for the right |
| Either leg | Evade the stolen rush with Dodge |
| Tail | Parry the stolen swing |
| Torso | Link an Echo |

A regular block won’t count. Watch for the named move to return after a miss. The checkmark means you’ve done enough to collect **if you win**. You can always take the standard fight instead.

## Echo

Select **Echo** beneath your fighter’s name to choose a donor. Start with Thorn. Hold Jab, switch to Heavy after two jabs, then watch the three slots under your meter. On touch screens those slots show Jab and Heavy. Once you have 40 meter, try to parry or stagger your rival. Press **U** to replay your last three swings, even ones that missed. A close summon can slip behind the opponent if there's space. At range, the double lunges forward. It commits to that spot, so a fast rival can escape.

Keep fighting while the double swings. Land a clean hit within 1.4 seconds of its mark to trigger one reaction. A guard, dodge or armored attack can waste the summon. Check the floor before you spend the meter. Sometimes saving 100 for a special is better.

| Donor head | Reaction | Matching arm |
| --- | --- | --- |
| Normal | Mend restores 20 HP and turns excess into a shield | 30 HP |
| Toxic | Blight deals 24 poison damage over four seconds | 36 over six seconds |
| Volcanic | Rupture deals 18 immediate damage | 27 damage |
| Cybernetic | Siphon steals up to 35 meter | Up to 52 meter |

To boost the reaction, match your left arm to the donor's element and confirm with a jab, or match your right arm and use a heavy. A special triggers the base reaction.

**Borrowing.** Trigger a reaction and win to add that rival to your Echo menu for the rest of the circuit. Select **Equip** on the victory screen to try that donor with the offered genes. Select it again to go back. A borrowed rival plays their last three recorded swings at their rhythm, with long gaps shortened. Your own punches leave this sequence intact. A roster donor uses your own live sequence. If an opponent never swung, borrowing them uses your sequence too.

**Stolen finishers.** Beat a Viper or Phantom with a confirmed reaction, then select that rival under **Echo**. Look for the cyan ally lane before the last hit. Viper's Acid Wake cuts through guard for 10 damage. Phantom's Ghost Step covers a wider lane for 14 damage, but can be blocked. The lane stays fixed for 0.75 seconds. Pin your opponent there or save the summon for a better opening. Both attacks can miss and neither penetrates armor.

**Relay.** Each new reaction you win with in one run adds 25, 50, 75 then 100 credits to the pot. A four-reaction relay earns a career mark. You still have to cash out or win the crown to keep the credits. Try borrowing the first Volcanic rival to get the element missing from the starting roster.

## Build a champion

- **Circuit.** Choose a standard rival or risk the elite matchup for a larger pot. Select **Compare** under Fight to see both prizes, stolen moves and available grafts before committing. Each slot shows its element and trait. Select **Graft details** or hover over a row to see what the new trait does, which one it replaces and the resulting fusion and level. Click a fighter's name for its moves, combat stats and a scouting report. Your first loss leaves one life. Lose the second and the run's pot and grafts disappear. Entry is free and every bout starts at full health.
- **Elite reversal.** Activate your fusion twice in an elite fight and your rival answers with your last two jabs or heavies in reverse order. Look for the pink timer. They can do this once per fight, and only after seeing two punches. Jabs alone cannot interrupt the first swing. Time a parry, dodge, move out of reach or interrupt with a heavy or special to break the pair.
- **Grafts.** Take one of up to three distinct traits after a win or add 50 credits to the pot. Matching all seven elements offers a charged special for the next bout instead. The sixth win cashes out automatically. Your original always stays on the roster. Extracting a changed body creates a new generation. Its own fight record starts at zero. The Gene Lab separates those results from the run that created it and tracks which rival supplied each graft.
- **Build.** Each pair of elements unlocks a fusion technique. Pick one to use. Having three or four elements increases its strength. Trigger it and win to earn a mastery mark. An optional 300-credit catalyst trades one stat for another for the rest of a run.
- **Nemesis.** After a crown, take on a one-life, double-credit circuit. Rivals inherit parts and fighting habits from your previous champion. Rivals also learn your most frequent three-swing sequence that ended in a clean hit during a win. For instance, if you favored Jab, Jab, Heavy, the next opponent can commit to a parry after two jabs. Switch the finisher or wait for OPEN. Fool the rival once and it stops trusting your old pattern until it sees two more clean, quick finishes with that sequence. The crown forecast in the gene draft previews your leading sequence. Face that champion's clone in the finale. After your first successful defense, each path offers all five styles and four donor elements in a shuffled order. Even if you switch sides, you won’t face the same style or head element twice in a row before the finale. The last stolen finisher you landed in a winning bout replaces the clone's second quake if it reaches that phase. The crown lists the donor and how to counter the move. Block a copied Ghost Step, or run clear for a longer opening. The original Phantom's Ghost Step and both versions of Acid Wake cut through guard.
- **Chimera medal.** For an extra 750 credits in Nemesis, enter the last bout with a plan for a different fusion from the champion's. Trigger that fusion against the clone. Finish the run with a new leading three-swing sequence and at least three body slots changed from your entrant. The last graft counts, so restoring an old element can cost the medal. Check the preview before picking. If the old champion had no recorded fusion or tell, any one will do for that goal. In Compare, **+1 slot** means you change an original element. **Swap** changes an already altered slot. **Restore −1** returns the original element. The ordinary title is always available.
- **Elite stars.** Take all five elite matchups and earn a Chimera medal to give that fusion a star. In Nemesis, open **Compare** and switch **Both elite** on to raise the first rival to the same difficulty and prize as the second. This preserves both sets of grafts, donors and fighting styles. The switch lasts until you turn it off or end the run. In Circuit record, choose **Chimera medals** to see your best result for each fusion on Rookie, Arcade and Brutal. Ordinary wins never erase a star.
- **Gene Lab.** Select a fighter, choose a second parent and select inherited parts. A splice costs 200 credits. Both parents stay on the roster. The lab also tracks ancestry, roster records and mutations.
- **Scavenge.** Win a wild bout in one of three habitats to recruit that opponent. These fights use the roster original and leave the circuit unchanged.
- **The Pit.** Wager game credits on an AI fight. Odds are estimated from 32 exhibitions. A return includes the stake. History shows the net result.
- **Free spar.** After a loss you can practice against the exact opponent with the same grafts, donor, starting meter, AI seed and difficulty. Even after a bust, practice keeps that matchup separate from your career. The last completed circuit fight is also available for practice from the record screen.
- **Practice a missed counter.** Some losses offer a jump to a specific error. The suggested tap has already succeeded on a copy of that recording. Try it as your first input and finish the practice bout. Correcting the move earns a separate confirmation even if you lose. Retry the same moment for free.
- **Rewind.** Choose **Rewind** on a loss to practice the closing exchange. The button shows the destination in seconds from the bell. The game starts by looking five seconds back. If the jump would leave you stunned or unable to respond, the game looks farther back for an opening. If your Echo is ready, you can still use it mid-swing. The prompt shows the actual time. Press **T** while watching an individual replay to take control on that exact frame, even during hitstun. Pausing lets you choose this frame or an earlier opening. The fight waits for your first input. Your health, meter, active effects, rival's decisions and attacks in progress all carry over. Take a risk, check how it worked out, then retry the same moment or jump back about five more seconds. Only a real Circuit rematch risks a life.
- **Record.** Select the wallet or bout progress to review results, check mastery, compare the previous two champions, see Circuit and Nemesis titles by difficulty and replay the last completed circuit bout at half, normal or double speed. Each new crown also saves its title fight. After two crowns, select **Compare title fights** to watch both on one timeline. Drag the playhead to pause and inspect an exchange. The shorter match holds its final frame. The comparison is silent. Use **Watch** on an individual film for sound. Films use the fighter's name and body at the bell, before extraction.

## Saves

Older saves keep their crown totals. Title films, difficulty, graft sources and recorded attacks start when the game first observes them.

Progress stays in the browser under `muta-brawl:v1`. Existing rosters, lineage, credits, Pit history and mute settings carry over on the same browser origin. Legacy injuries heal on migration. The game saves pending drafts, drill marks and inputs from active Circuit and Pit bouts. Reloading during a bout restores it paused. Closing a tab abruptly can lose the most recent inputs since the last checkpoint. Replay uses seeded simulation and does not settle bets or awards.

Saves are specific to the browser profile and origin. A file opened directly, a localhost server and a deployed site can each have different storage. Settings includes an explicit reset confirmation.

## Design notes

[The brawler study](BRAWL-LAB.md) traces the new timing, positioning and campaign decisions to their sources, with input tests and balance results.

[Lysfanga: The Time Shift Warrior](https://store.steampowered.com/app/2161620/Lysfanga_The_Time_Shift_Warrior/) lets past versions of a fighter help on another attempt. Here you set up a short attack rhythm inside a single fight, then choose when and where to play it back. [Cassette Beasts](https://www.cassettebeasts.com/2020/05/11/chemistry/) uses elements to change what happens in combat. Here the donor changes the result of a successful follow-up, and each graft can change which move you want to land.

[Street Fighter 6's Replay Takeover](https://www.psu.com/news/street-fighter-6-update-1-015-out-now-adds-terry-dlc-replay-takeover/) added the option to step into a recording. Muta-Brawl lets you go straight from the loss screen to the final exchange, with a fresh chance to summon an Echo if you still had one at that point.

See the [playtest guide](PLAYTEST.md) for review challenges and repeatable balance experiments.

## Development

```sh
node --test tests/*.test.js
```

The tests use Node’s built-in test runner. The Cloudflare workflow also checks syntax and builds a standalone copy before deployment.

| Files | Responsibility |
| --- | --- |
| `duel.js`, `echo.js`, `fusion.js`, `drills.js` | Fixed-step combat, rival decisions, signature attacks, hybrid effects and practice |
| `circuit.js`, `tape.js` | Run progression, reward settlement, champion memory and deterministic input replay |
| `genetics.js`, `economy.js` | Creature and save formats, roster, breeding and wallet |
| `game.js`, `echo-ui.js`, `builds.js`, `garage.js`, `controller.js` | Screen flow, player input, loadouts, splicing and side modes |
| `ink-heads.js`, `ink-body.js`, `lettering.js`, `poster.js` | Character contours, hand-lettered paths, alternate poses and printed paper layers |
| `main.css`, `garage.css`, `guide.css` | Match poster, fight interface, roster, tickets and move list |
| `beasts.js`, `scene.js`, `venues.js` | Articulated character animation, effects, camera and original Canvas environments |
| `theater.js`, `theater.css` | Synchronized playback of two championship bouts |
| `audio.js`, `score.js` | Web Audio effects and six original adaptive arrangements |
| `combat.js` | Original simulator retained for compatibility and its regression tests. The playable modes use `Duel` |

## Artwork

The Canvas drawings use separate layers for the jaw, blinking eyes, upper and lower limbs, and tail. Each print is cached at two resolutions, one for the ring and one for the poster. Both sets follow the same bind poses as the sculpted assets. The illustrated scenes are painted once per size and venue, with a separate pass for movement. A local seeded generator keeps the scenery independent of combat rolls.

### Blender assets

`art/sculpt.py` builds the four species and renders the 4×4 transparent WebP atlases consumed by the browser. Run only in a dedicated Python environment, since the generator creates fresh Blender scenes. The shipped atlases were rendered with Blender 5.3.1 through its Python module.

```sh
python -m pip install bpy==5.3.1
python art/sculpt.py Normal Toxic Volcanic Cybernetic
```

The rigs select and animate separate layers for head, jaw, eyes, torso, limbs, tail and crown. A graft swaps the relevant art and ability together. The included Anton and Barlow fonts are distributed under the SIL Open Font License. See `assets/fonts/` for both notices.
