# What changes between the first punch and the sixth fight?

A study for Muta-Brawl · December 2026 · Combat rules 4

The best moment in the new circuit starts on a victory screen. Knuckles can exchange his long-reaching Haymaker for Magma, a heavy that sets the target on fire. Venom gets the discarded arm. Take that fight and the first thing you have to do is read your own old punch. Parry it, land a Chase heavy and beat Venom to take a loaded special into bout three.

The step between winning an upgrade and facing its consequences used to be missing. So was a decision between landing a heavy and waiting for the other fighter to get up.

## The shortlist

I picked seven releases from the four years ending December 15, 2026 for their relevance to those two problems. The beat ’em ups are the closest comparisons for pacing and run structure. The competitive fighters and platform fighter help explain what happens during a few frames of contact. This is a design comparison based on published material and local gameplay tests. It doesn't rank games by sales or claim hands-on testing of the source titles.

| Game | Detail worth studying | Decision in Muta-Brawl |
| --- | --- | --- |
| [Double Dragon Gaiden, 2023](https://news.xbox.com/en-us/2023/05/03/double-dragon-gaiden-announce/) | Mission order changes the challenges still ahead. Money set aside for recovery competes with other uses. | Preview who inherits a discarded part before accepting the graft. Keep the standard opponent available. Two lives and the money at risk make the optional rematch consequential. |
| [Street Fighter 6, 2023](https://esports.gg/news/street-fighter/street-fighter-6-drive-system-explained-how-does-it-work/) | Rushing from a cancellable normal costs three Drive bars. Initiating the rush from parry costs one. Access to pressure has a price. | A successful Heavy creates a chance to spend 25. Guard breaks already have value and never offer the cancel. An ordinary dodge stays free. |
| [Tekken 8, 2024](https://en.bandainamcoent.eu/tekken/news/tekken-8-the-guide-start-playing) | Some damage remains recoverable. Getting back on offense can recover it. | Make the close follow-up return a resource only on contact. A Chase jab gives 10 meter back. Extra healing would compete with Leech, Second Wind and Mend. |
| [Rivals of Aether II, 2024](https://rivals2.com/faq) | In the developer FAQ, a six-frame buffer represents a compromise between dropping real intentions and replaying stale ones. | Measure each active recovery. Preserve a fresh tap during a connected jab. A miss still demands a new decision. |
| [Absolum, 2025](https://www.pcgamer.com/games/action/absolum-review/) | A small move set gets depth from launch height, wall rebounds, sound, hit pause and the timing of defensive actions. [Its branching routes](https://www.dotemu.com/absolum-gameplay-trailer-shows-brawler-genre-evolution/) make this work across runs. | A launched rival has an arc. Choose pressure or a spike based on distance to the edge. A late dodge from danger earns more than walking clear. Keep the six venues and vary the opponents. |
| [Marvel Cosmic Invasion, 2025](https://www.dotemu.com/PressKit/project/Games/MarvelCosmicInvasion) | Two selected heroes can switch mid-combo, so team selection is part of execution. | Let a living hybrid and a recorded Echo cooperate. A jab keeps the target in the recorded swing path. A spike might trade the link for a wall hit. The two moves also use different grafted arms to amplify the donor. |
| [2XKO, 2026](https://2xko.riotgames.com/en-us/news/game-updates/2xko-patch-notes-1-1-5/) | Longer combinations accelerate Break gain and slow the attacker’s meter gain. A [later patch](https://2xko.riotgames.com/en-us/news/game-updates/2xko-patch-notes-12-5-july-23-2026/) makes backdash attack buffering explicit. | Give the rival a paid answer. They commit if you chase, before they know whether you will punch. A fresh button can replace a queued attack during the dash. |

## One exchange, frame by frame

The engine steps at 60 Hz. Durations below are simulation values. Each window ends at a whole tick and speed can change the startup and recovery of strikes.

1. **Make a tap reliable.** A base-speed jab has 115 ms of startup and 216 ms of recovery. A 180 ms command lifetime used to expire before the next normal could begin. A fresh Jab or Heavy during connected recovery now lasts to the first usable tick. The last deliberate input wins. Guard can replace it after 63% of the recovery. Releasing a direction in the impact freeze keeps a queued cross-up pointed the right way.
2. **Confirm the hit.** The player sees roughly 78 ms of impact freeze and a 320 ms chance to tap Dodge. The launch has to be clean. The foe still has to be in hitstun. A held button, a block, a break, a KO or a stage warning cannot make the purchase. Meter is checked after the hit and any Echo reaction.
3. **Choose during the dash.** Spending 25 gives a 290 ms dash plus a 50 ms pause, longer against a paid Escape. The animation slows the remaining flight without moving the opponent back to the apex. A new Jab starts a 100 ms uppercut with base power 11. A new Heavy starts a 160 ms spike with base power 22. The payoff is position, with 10 meter on the jab or 8 extra damage from one wall bounce. Anchor can leave a target short of the wall. Neither finisher starts another Chase.
4. **Hear the difference.** The dash has a rising cue, the spike has a stronger stop than the uppercut, and the rebound has its own crack. The form changes in the illustrated rig, including the feet, trunk, striking arm and airborne rival. A shrinking strip on the actual control doubles as a timing guide. With reduced motion, the prompt and impact labels still carry the information.
5. **Read the next launch.** Starting in bout three, or against an elite, an Arcade or Brutal rival remembers the last clean Chase finisher. Sentinel can parry. Viper and Phantom slip through. Apex switches in its second phase. A repeated punch meets that defense. A different punch beats the read. A first Chase always works against this system.
6. **Spend their meter.** Once the rival has learned a finisher and has 60 meter, watch for ESCAPE READY. Ignore the launch to save both meters. Commit to the dash to make them spend 60. Leave it empty, wait through guard or invulnerability and hit on OPEN. Tap Guard to erase a premature attack during the dash. Siphon resolves before this offer, so it can deny the rival the resource. Apex reserves its forced frenzy opener.

In one review fight Venom had 97 meter, almost enough for a special. An empty Chase moved Knuckles from 64 to 39 and Venom from 97 to 37. Knuckles had denied a special but was now one point short of Echo. That is the trade worth looking for.

## Two different ways out of danger

On Arcade and Brutal, start a dodge **inside** Acid Wake or Ghost Step and time it so the hit arrives during invulnerability. The normal window is 250 ms. A cybernetic right leg gives 340 ms. You earn 24 meter before trait bonuses and stagger Viper for 1.27 seconds or Phantom for 1.05 seconds.

Walking clear earns 8 meter and keeps you safe from the first hit. Viper answers with a 560 ms lunging Lash. Its armor resists a jab. A quick heavy in reach can beat it, or wait and parry. Phantom instead holds a 520 ms parry. The same instant heavy can get caught. Read OPEN and punish the recovery. On Rookie both routes give the longer opening. The champion’s copied attack keeps its existing rules.

## What a rival can learn

An elite or the final opponent on Arcade or Brutal gets one chance to act on your defensive pattern. Two successful parries invite Twin Palms. Dodge its forward strike. Two successful evades invite Sweep. It follows a crossing dodge and waits for invulnerability to run out. Tap Guard while the pink bar fills. Either move can be interrupted by an early heavy in range. The rival waits for a break in the action before starting. Both have 840 ms of startup.

The memory counts successful defenses. Changing the defense prevents a repeat. A triggered fusion or linked Echo clears a pending read, and READ BROKEN acknowledges it. This gives build selection a job in the ring. If you like to parry, try a Normal and Toxic hybrid with Antidote. A parry that actually heals you also clears the pattern. At full health there's no heal, so the pattern stays.

The loss screen can mark one missed response. It finds a point in the real input recording, plays a disposable copy with a single replacement tap and offers the jump only if that input works. The practice result grades the correction separately from the rest of the fight. In the Sentinel test, a fighter with 2 HP against 6 can change a repeated Chase jab to a Heavy at frame 1718 and win at frame 1736.

## The price of a graft

The next elite receives the actual replaced part and its stats. The draw for the other opponent stays fixed. Graft previews, the next poster, Compare, a last-life retry and a saved game all refer to the same matchup. You can pass on one part per draft. Only the next fight can have this Grudge. A head would rewrite the rival’s signature, so it stays out. A matching trait would make the handoff invisible, so it stays out too.

An arm, leg or tail gives the elite a named, 820 ms opening threat. If you miss the counter it can come back. The left arm asks for a Chase jab after the defense, the right for a Chase heavy. Legs require an evade, a tail a parry. A torso uses the existing Echo link as its goal. This is the one case without an opening attack. The condition requires a resolved combat event and a win. The charge lasts for one bout, even if you lose it. You still get a graft or a cash choice.

A review of 1,000 seeds found adjacent repeats of a fighting style on 599 early elite routes. For Thorn, 325 of the opening elite wins offered no new part. New elite schedules use one of the four orders that contain every style once and never put one within a single stage of its place on the standard path. That also protects a player who changes routes. The first Circuit elite wears two different arms, each distinct from yours and from the head element. Both go into the draft. Across the same seeds, there were no consecutive repeats or empty elite openers. Existing saves in progress retain the original draw. The title defense keeps the champion’s inherited parts.

## What actually changed in the tests

In the first playable version a scripted player could take all six standard fights without ever using Guard, Echo, Special or a graft. Just hold Heavy, Chase, jab, and leave hazards. In the same 240 independent Arcade bouts that sequence went from about 80% wins to 95 of 240 (39.6%). It still swept the opener. Alternating punches to beat the first set of counters won 203 of 240 before Escape and the second hazard attacks. In the final sample it won 135 of 240 (56.3%). These tests expose repeatable patterns. They do not establish a target human difficulty.

A second experiment gives every plan the same jab string, defensive reactions, Echo and special logic. Only the launch policy changes. Each column uses the same 40 seeds at each of the six stages. Each cell counts **wins out of 240**.

| Launch policy | Arcade | Brutal |
| --- | ---: | ---: |
| Save the meter | 205 | 162 |
| Always Chase jab | 211 | 164 |
| Always Chase heavy | 213 | 175 |
| Spike near a wall, jab elsewhere | 214 | 178 |
| Spend on Echo first, then use the wall | 213 | 181 |
| Also switch when the last punch is read | 219 | 196 |
| Bait Escape and punish | 224 | 210 |
| Save the 25 when Escape is ready | 222 | 188 |

There is still a big reward for exact timing. On Brutal the bait policy won 53 fights that saving lost and dropped five wins the saving policy had. Banking against Escape instead produced 368 special starts, against 275 when baiting. The real test for a player is whether they notice the 60-meter tell under pressure. The script can read every state and has no trouble distinguishing effects on a small display.

The third experiment uses the elite side and Apex. A practiced routine that watches hazards, waits out a parry, guards, baits Escape and switches punches won 224 of 240 bouts without any graft, Echo or special. Adjusting to Twin Palms and Sweep won 228. The more useful number is that hits taken from the new counters fell from 81 to 14 across 82 windups. There is still room to win on fundamentals alone. Nemesis and Chimera provide longer goals for someone who can already clear Arcade.

### Reproduce the comparison

Run from the source folder with Node. The browser checks also require Python, Playwright and Chrome.

```sh
node --test tests/*.test.js
node scripts/repeat.js
node scripts/elite.js
node scripts/chase.js 40 Normal Arcade
node scripts/chase.js 40 Normal Brutal
node scripts/standalone.js Muta-Brawl.html
python scripts/grudge.py Muta-Brawl.html
python scripts/rewind.py Muta-Brawl.html
python scripts/controls.py Muta-Brawl.html
python scripts/art.py Muta-Brawl.html
```

The repeat test observes every 8–16 frames and delays input six frames. The comparison observes every nine frames and delays input another nine. Both use a fresh Normal fighter and independent standard encounters. The elite test uses the same 8–16 frame sampling as the repeat test with seven frames of latency, a separate elite at each level and the regular final opponent. The schedule check in `tests/lineup.test.js` uses the critic’s 1,000 seeds, starting at 13579 in increments of 3911. None of these scripts estimates human completion rates, the value of a particular graft across a run or the time it takes to learn. The [playtest guide](PLAYTEST.md) separates those probes from complete Chrome runs.
