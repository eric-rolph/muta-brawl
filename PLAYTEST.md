# Muta-Brawl playtest guide

Judge the game as a short, single-player arcade fighter. A verdict should explain what you wanted to do after the first victory, which choices made a difference when you lost, and what surprised you on a return run.

## Review process

1. Start a fresh browser profile. Play at normal speed without reading the implementation. Describe what you learned from the first fight and the first decision afterward. Write down one moment that made you want another fight and one that made you consider stopping.
2. Finish a circuit or document exactly where the run ended. Try a different starter and rival. Take a paid build into a later bout. Compare a deliberate cash-out, a failed run and a crown. Try a Nemesis defense with the same champion.
3. Record the first wrong assumption and check it against what really happened. Test one change at a time. Give an example where a different attack, donor, graft or route would have changed your decision. Note which opponents forced a change of plan.
4. Investigate faults with a repeatable input script or save in a separate test profile. Label scripted and accelerated runs. Keep editor-created fixtures for layout and logic tests separate from gameplay evidence.
5. Report the build, platform, controls, sessions, clear failures, score out of ten, reasoning and proposed fixes. A score should describe the experience. Passing this list carries no points.
6. After fixes, try the original sequence again and play a fresh run. Invite a second reviewer who has not seen the first verdict. Feed their findings back into the next review.

## Chase and Grudge review

The current mechanics review is independent of the earlier art and Echo scores. One AI critic ran successive builds in offline Chrome using scripted controls and inspected the recordings and UI. The results below are judgments of a short arcade game. They do not represent a panel of human players. See [the brawler study](BRAWL-LAB.md) for the full balance tables and commands.

| Build | Score out of 10 | What the critic observed and what changed |
| --- | ---: | --- |
| First playable | 7.5 | Holding Heavy, tapping Dodge, then jabbing cleared all six fights without a graft, a guard, an Echo or a special. Added distinct responses to repeats. Put the Grudge on the poster and gave the stolen part a role in its opening exchange. |
| Rival counters | 8.0 | Alternating the punches beat every simple prediction. Added paid Escape, the empty dash bait and two different responses to walking clear of danger. |
| Escape | 8.3 | All twelve late dodges in one Chrome run started outside the marked lane. Restricted the higher reward to a dodge from danger, added a bait drill and corrected overlapping hints. |
| Risk and timing | 8.5 | Two successive Vipers fought almost identically. Guaranteed all five styles on the elite path, prevented consecutive repeats across paths, and made the two opening arm offers distinct. |
| Elite draw | 8.6 | The route offered real choices. A player who could reliably read the tells could still omit the build layer. Added a one-time answer to a repeated defense, let fusion and Echo activations clear the pattern, and offered practice at the exact missed response. |
| Defensive habits | 8.7 | The reviewer changed a failed attack into 30 damage with a wall bounce and recovered two missed defenses. Added a visible confirmation when a pending read is broken and separate practice feedback for the correction. |
| Final retest | 8.7 | The critic verified both changes, including a deliberately incorrect retry, without changing the career. Their remaining reservation was the reliability of a practiced routine on Arcade. They recommended keeping the current set of mechanics. |

### Run the checks

- In Practice, play **Chase the launch**, then **Bait an Escape**. Intentionally punch too early, then try again. A Heavy pressed during the gold guard must not count as waiting, even if it lands late.
- Use `python scripts/grudge.py Muta-Brawl.html` to play a real six-fight run through Chrome. It verifies the opening parry, clean Heavy follow-up, reward, reloads, title and both replays. A second run deliberately loses, takes the proposed branch, counters the same attack and checks the goal and original save.
- Try a right-arm Grudge and miss the parry. A later Chase heavy alone should never pay the bonus. On a win, the draft should explain the miss. On a loss, try the suggested correction if present. An input must work on a disposable copy of the fight before the button appears.
- The release checks covered 270 passing Node tests, 64 illustrated parts, 4,704 poses, offline and local HTTP startup, a circuit and two title defenses, a saved crown replay, gamepad and touch emulation, and the 15 HP loss that becomes a 38 HP win after rewind. A separate 300-fight test of counter suggestions produced 121 offers. Every suggested tap worked on its recorded frame. These checks do not measure reaction time on physical controllers or phone hardware.

## India ink review

The two Echo 24 ratings below apply to the previous presentation. The illustrated edition keeps its combat rules. A separate AI reviewer tested visual direction, sound, fight feedback and small-screen usability in offline Chrome. After the sixth pass, a second AI critic reviewed the game without seeing the first score. Their scores cover presentation and combat feel. The second critic excluded audio and full-run balance.

| Pass | Score | Observed issue and response |
| --- | --- | --- |
| First illustrated build | 6.5 | A Pit style displaced both fighters’ health bars. Scoped the selector, capped camera zoom on short displays and gave the away fighter alternate ink colors. |
| Second pass | 8 | A yellow heading disappeared into the victory banner. The winner now wears the crown. The graft screen now pairs close-ups with hybrid previews on desktop. Help and Pause show the move list first. |
| Third pass | 9 | The jab shared the kick drum’s low end. Raised its pitch, added headroom and lowered the music briefly on contact. Fitted the landscape move list to a 568 × 320 viewport. |
| Fourth pass | 9 | A different six-bout recording still had a single over-range sample. Lowered the level feeding the score and effects. Gave all four species different footwork, weight shifts and heavy windups, including hybrid stances. |
| Fifth pass | 9.5 | The arms still returned to guard along similar paths. Changed each follow-through, including a two-stage piston return and a rising uppercut. Initialized the noise gain before scheduling the envelope to avoid a single loud sample. |
| Sixth pass | 10 | In live Chrome bouts the reviewer distinguished four heavy attacks and both frog/tiger arm swaps through the return to guard. A seeded six-bout, 48 kHz mono render peaked at −9.05 dBFS with no clipped samples. The scripted fights retained their timings and outcomes. |
| Independent review | 8.8 | A phone prompted for keyboard shortcuts and a ghost miss appeared over a successful jab. Touch now uses action names. A miss is labeled on the double, and ordinary misses after the link are silent on screen. |
| Independent retest | 9.2 | Both issues were resolved. Six fighting stances distinguished rivals with shared heads. The reviewer suggested a signature gesture during the face-off to make their tactics apparent sooner. |
| Final independent review | 9.4 | Slugger’s glove clash and Flurry’s double jab read at normal speed. The reviewer checked the other four entrances in a sequence of stills. Switching rapidly and starting immediately both worked. No further material issue was reported. |
| First reviewer, final build | 10 | The first reviewer added the second critic’s checks. Touch labels and linked reactions passed. They started all six fights mid-gesture. Reduce motion held the poster still at four checkpoints. |

The two judgments are recorded separately. They reflect automated browser play and review of captures, without a human panel or physical device study.

To repeat the layout checks with Chrome and Python Playwright installed, run `python scripts/art.py`. Add the path to a standalone HTML file to check the distributable. The script checks all 64 art layers against the rig’s crop bounds, samples 3,840 poses for separated limbs, then checks the four main screens, help, the art preference, keyboard labels, pause, rotation and resume. Run `python scripts/controls.py` to check that recorded moves on the HUD follow a change from touch to keyboard, simulated gamepad and back. Also check the following in play.

- Pick Thorn against Sludge or Knuckles against another tiger. Follow the away palette from the match poster into the ring, cross through the fighter with Dodge and verify the cyan indicator follows the player.
- Turn down motion, switch to the Blender fighters, and restart the page. Verify both preferences persist. Flip the art back on a saved replay.
- Clear a circuit. On the first victory, compare the printed body part, the new fighter and the outgoing trait. On the final victory, check the title, crown and payout before entering Nemesis.
- For this release an automated offline test with seed 987 completed 18 fights and three crowns. Replaying the earlier 15 HP loss as practice ended in a 38 HP win with no changes to career state. The browser checks also exercised an interrupted Echo and a title comparison after reloading.
- The highlight reel uses scripted game inputs at 60 simulation steps per second, captured at 30 frames per second. It shows one full opening fight and selected moments from the other five arenas. The separate rewind clip shows the end of a loss followed by a second attempt in practice.

## Challenges

- Follow a real loss into the practice offered on the result card. Compare the exact fighters, equipment, donor, venue and difficulty. Apply the suggested counter there, then in a real rematch. Verify that sparring never charges a life or changes any reward.
- Inspect an extracted hybrid after a crown and a Nemesis attempt. Check the actual source, donor of each changed slot, run at extraction and personal record before and after reload. Compare the pause instructions to the stakes of each mode.
- Try spending 40 meter as soon as possible, then after a parry or stagger, then saving 100 for the special. Test a missed Echo against guard, evasions and armor. Check whether a player can tell why it failed.
- Borrow two rivals with the same head and different timings. Compare their recorded hits with the times in the donor menu. Compare a roster donor's live recording with a borrowed one in the drill. Reload during a summon, then replay the finished fight after changing donor. Count the rewards.
- Win with four reactions. Keep the relay complete through extraction. Check a spent reserve, a matching genome, a late loss and a final win. Track the pot separately from the bank.
- Use Compare to select a different rival. Reload before the bout. Compare the real prize, style, offered genes and available finisher to the forecast. Change donors on the win screen, reload and switch back. Steal Acid Wake and Ghost Step, and check their results against guard, dodge, armor and empty ground.
- Open **Graft details** on a touch screen and with a controller. Compare both rival forecasts with the actual drafts. Verify what the new trait does, which trait it replaces and the resulting fusion and level. Check a pure body with no available fusion. Look for repeated genes across both choices when a different slot could preserve the same medal progress.
- Show the champion a predictable sequence. Repeat the third attack, switch it, then wait it out under the same conditions. Check the displayed opponent intent and the first actual hit. Try it again at a speed extreme, with and without knockback. After baiting the read, watch for a rival that continues to hand out easy openings. Verify the next defense uses the new crown's sequence.
- Win with a stolen finisher. Miss another one and check which donor gets credit. In Nemesis, compare the mirror's second hazard to your champion's record. Check guard against the original and copied Ghost Step, leave the acid lane, and confirm Aftershock still works. Repeat after a save, during a replay and in a practice rematch.
- Compare repeating a winning plan with an attempt to earn Chimera from the same crown. Record the slots, leading sequence and activated fusion. Try changing the same slot twice, restoring a third slot and using the final graft to qualify. Stop at the last draft with a medal at stake. Check the default choice with Enter or A. Reload before picking and verify the eventual payout and the new goals.
- Win two titles with different builds. Finish an unrelated fight and reload. Compare both title replays to the individual films, including pre-graft fighter names and health. Scrub forward and backward, pause, change speeds and restart. Confirm that the shorter bout holds its final result and that playback leaves the save intact.
- Rewind a close loss. Try the same inputs and then spend meter on an Echo. Step back again. Check a rewind that would land in hitstun and confirm that it seeks an earlier opening. Check manual takeover at the same frame to confirm that it preserves the stun. Take control of an individual title film mid-attack and verify that the original HP, mark, hazard and meter survive the switch. Check that the first input releases the freeze and that a practice win leaves the entire career and recording unchanged.
- Bring Dynamo Kick or Meltdown to an elite fight. Trigger it twice, then try jabbing through the reversal, timing a parry, dodging, backing up and using a heavy. Verify the first windup has time to be read. Compare five elite wins with four, test that stars persist after standard defenses and check a medal book after upgrading an older save.
- In Nemesis, turn on **Both elite** in Compare. Verify that prices match and that the left-hand rival still offers the original grafts. Test both branches after reloading. Play for a star while switching sides for specific rewards. After a title, cash-out or defeat, check that the first branch is back to standard.
- Defend a title twice. In the second defense, compare both paths to check for all five fighting styles and all four head elements. Switch sides after each fight, reload and verify that the last rival’s style never repeats before the clone. Resume a defense from an old save and compare the same bout to its recording.
- Try a long roster, a three-card draft with a full relay, controller navigation, multiple touch inputs, a 1280×720 laptop and a 390×844 phone. Toggle reduced motion and sound. Check the standalone file offline.

## Reproduce the rewind clip

With Chrome installed and the optional Python package `playwright` available, run `python scripts/rewind.py` against the source checkout or `python scripts/rewind.py path/to/Muta-Brawl.html` against the standalone game. The script opens a temporary offline profile, uses a seeded random stream and advances the game one frame at a time. Holding Heavy lost to Cinder with 15 HP left. Repeating it after rewind produced the same loss. Using Echo and jabs instead won with 38 HP left. The check compares the saved career, roster and wallet after each attempt.

## Check control switching

Run `python scripts/controls.py` or pass the standalone HTML path as above. In an offline Chrome profile this opens Compare with the mouse, navigates with a simulated standard controller, uses Shift+Tab, taps the details control at phone size, then returns to the controller. It checks the actual CSS outline and the resulting rival selection. The test reproduces the missing outline in Echo 19 and passes starting with Echo 20.

## Reproducible balance probes

```sh
node --test tests/*.test.js
node scripts/playtest.js 30 Normal Arcade
node scripts/playtest.js 30 Cybernetic Brutal
node scripts/defense.js 60
```

The optional arguments are seed count, starting body element and difficulty. Each scenario starts at full health against the standard rival for that stage, with Thorn as donor, no grafts and no catalyst. A separate random stream supplies the button presses. The script samples decisions every 150 milliseconds and sends inputs at 60 Hz.

The first two probes hold one button. Mash presses independent attack and ability buttons. Move + mash steps clear of hazards, taps a random attack and calls Echo during a stagger. The three tactical probes share guard, movement and attack decisions. They vary when to use meter. Save special skips Echo, rush summons as soon as possible, and stagger waits for three recorded moves and a hurt rival.

The second table counts campaigns clearing each stage on two lives. It uses paired seeds for the rival, fight and retry, takes the first available graft and follows the standard route with no purchases. Press holds Heavy and repeatedly taps Special. Defend adds responses to windups, enemy counters and hazards. Defend + Echo adds a summon during stagger. The last row also uses the jab chain. Keep these comparisons separate from individual bouts and change one variable before drawing a conclusion.

The defense script reproduces the second reviewer's title-defense experiment. It plays Rookie with a jab-heavy bias, reacts to tells, picks the first graft, and snapshots each earned crown. It then plays a pair of Arcade Nemesis campaigns from that save. Both challengers inherit the same champion's body and fighting style. The control omits the learned three-attack sequence. Compare how often the same delayed heavy can bait an opening in each. The script prints only the sequences the player actually trained.

Look for trivial strategies, sudden difficulty jumps and differences between bodies. These results measure the behavior of a few input policies. They cannot estimate a human win rate, assess enjoyment or set the review score.

## Echo review notes

The two reviewers are AI agents. They used Chrome, real game inputs, time-stepped browser sessions and seeded simulations. The second reviewer entered after the first awarded a 10. Their initial assessment of 7.4 exposed weaknesses in how the game had been tested. The first reviewer withdrew that early 10. The loss, lineage, exploit and paired defense challenges above came from the ensuing reviews.

| Review pass | First reviewer | Second reviewer | What the next build changed |
| --- | --- | --- | --- |
| After a real loss and multiple generations | 8.6 | 8.1 | Made stolen finishers playable, let Nemesis learn a specific attack string and kept Aftershock's safe lane clear |
| Echo 5 | 9.0 | 8.4 | Split the overlapping finisher parry timings, added instant donor selection on the draft and a report on the stolen move |
| Echo 6 | 9.4 | 8.5 | Added side-by-side rival rewards and per-difficulty titles, kept the crown actions in view and made opponents abandon a failed prediction |
| Echo 7 | 9.6 | 8.7 | Fixed Compare selection after reload and clarified the prize |
| Echo 8 | 9.6 | — | Corrected how rivals relearn after a bluff by measuring time from impact through recovery |
| Echo 9 | 10 | 8.7 | Passed a successfully stolen attack to the champion's clone and recorded its donor, previous champion and bout difficulty |
| Echo 10 | — | 8.9 | Previewed the clone's stolen attack and donor during the run |
| Echo 11 | 9.5 | 9.0 | Added the optional Chimera medal, a live progress display and side-by-side replays of the last two title fights |
| Echo 12 | 9.6 | 9.1 | Labeled medal losses and protected the default choice, kept the Nemesis entry buttons visible and used recorded names in both replay views |
| Echo 13 | 10 | 9.2 | Added takeover and rewind practice, elite reversals and the Chimera medal book with elite stars |
| Echo 14 | 9.4 | 9.3 | Protected the first reversal swing from held jabs, added feedback for breaking a reversal, recovered known medal entries and updated the takeover shortcut when switching controls |
| Echo 15 | 10 | 9.3 | Kept elite progress on the final draft, previewed star loss and versioned the reversal change for replay compatibility |
| Echo 16 | 10 | 9.4 | Let players promote the left rival to elite in Nemesis so a star attempt preserves both paths and rewards |
| Echo 17 | 10 | 9.5 | Added a forecast of each graft's element, trait and effect on medal progress and kept both choice labels visible on landscape phones |
| Echo 18 | 10 | 9.6 | Made replacement details accessible without hover, showed the resulting fusion and rank, and reduced duplicated grafts across Nemesis matchups |
| Echo 19 | — | — | Fixed the invisible focus indicator after switching from mouse or touch to a controller. Both reviewers included this fix in their next verdict |
| Echo 20 | 10 | 9.7 | Shuffled both paths after the first successful defense, offering all four elements and all five styles without repeating the previous bout’s style |
| Echo 21 | 10 | 9.8 | Automatic rewind looks for an earlier decision when the target frame lands in hitstun. Manual takeover preserves the exact frame |
| Echo 22 | 9.8 | 10 | Checked whether an available Echo can actually avoid a forced hit before offering a mid-swing rewind |
| Echo 23 | — | 10 | Showed the actual destination time on every rewind button because an opening can be much earlier than five seconds |
| Echo 24 | 10 | 10 | Reviewed release. Both agents verified the standalone file byte for byte |

### Echo 24 assessment

Both reviewers gave Echo 24 their strongest recommendation within the scope of a compact solo arcade fighter. The first reviewer lost a fifth fight to Brimstone, then replayed that route decision, picked Zero and took Servo into a successful defense. The second reviewer’s Bolt recording offered a jump from 20.7 seconds to 6.1 seconds. It was a longer step back than expected, but it let the fighter guard in time. Both reviewers checked that the button labels reflected the actual destinations.

Return players will eventually recognize the five styles even in a new order. The first reviewer suggested testing an opponent that changes tactics after a missed Echo. The second noted that fighters can briefly overlap at the midpoint of a dodge. A human playtest should check how easily players track that crossing, whether they learn to time the reversals without help, and how often they choose another title defense.

### Repeatable findings

- In the 30-seed Normal Arcade circuit probe, heavy pressure alone took zero crowns. Responding to danger while leaning on heavy and special took four. Adding an Echo to the same limited plan took three. The policy that also changed its attack string took 25. The final result combines multiple tactics.
- The Cybernetic Brutal probe linked 113 of 180 rushed Echoes and 137 of 180 timed for a stagger. A successful reaction does not guarantee a win.
- The paired defense probe earned 56 Rookie crowns from 60 starts. This particular policy trained Jab → Jab → Jab every time. It defended 43 titles in Arcade and 14 with the sequence disabled. Predicting and baiting the opponent's read remains valuable. Before the rival could learn from a bluff, the same script defended all 56.
- The prior standalone build's interrupted bout resumed with matching health, positions and clock, reached the same knockout and produced one result. The new build also resumed during an active Echo and replayed the completed bout without duplicating a reward.
- In one reviewer's Arcade defense, repeating the old plan earned 4,300 credits without a medal. An attempt to force a different sequence got knocked out. A later win with three changed slots, Flashback and Jab → Jab → Heavy earned 4,850 including the medal. At the same final draft, restoring the old torso paid 4,050 instead. The difference includes the 50-credit skip bonus. A second reviewer earned 5,350 on Rookie with Meltdown and a full relay.
- A reviewer replayed a 23-HP loss from the same last five seconds. Holding Heavy repeated the loss. A special and jabs lost by 28. An Echo and jabs won with 4 HP remaining. The career save did not change.
- A reviewer tried jab pressure, specials and Echo with three recorded elite matchups, varying the opponent's seed 100 times per matchup. The early version lost 238 of 253 reversal warnings in under a quarter second. The same test after adding first-swing jab resistance lost none that quickly. Timed counters can still break the pair.
- A mixed route allowed the second reviewer to take a useful tail, switch sides for Piston and then pursue Acid Wake a second time after a missed link. The resulting crown paid 5,900 with all five elites, a full relay and a star. Reloads preserved the rivals, their prizes and the offered genes.
- Across 2,500 pairs of Nemesis routes, 1,595 offers on the right duplicated the left rival's slot and element under the Echo 18 rules. The new preview reduced that to 558, improving 950 matchups. The comparison used the same fighter states for both forecasts, with the mixed champion from the preview tests, seeds 1–500 and five victories per seed. The scripted path took the first new right-hand slot when available. Some repeats are useful because the alternative would undo a previous choice.
- With the original schedule, the first opponent on the default path was always Cinder as a Slugger. After a successful defense, seeds 1–128 now produce all 20 opening name and style combinations on both paths. Regular circuits and the first Nemesis run keep the original introduction. A defense in progress before this change keeps its opponent schedule.
- The first reviewer saw all 120 possible orders of the five styles in 1,024 seeds. They compared 600 old previews with Echo 20. All opponents, parts, styles, credits and elite settings matched.
- In two 18-bout Chrome runs with seed 987, the same script won an Arcade circuit, then two Rookie defenses. It took all five elite fights on alternating routes. The final fighter changed four slots and the attack sequence, but never completed the three jabs to activate Dynamo Kick. That crown paid 4,925. Switching only the final fusion to Antidote let the same inputs trigger three parry heals. The crown earned a star and 5,675. Reloading preserved both the Antidote star and the previous defense’s Wildfire star.
- In the second reviewer's loss to Hex, a fixed jump to 21.8 seconds left 273 milliseconds of stun and only 193 milliseconds before the incoming heavy. The adjusted jump landed at 20.3 seconds, with both fighters moving. In the Cinder recording, Echo was ready during a heavy, so the player could still act at the original five-second mark.
- One reviewer used five saved builds and four attack patterns over 720 simulated bouts. In 53 of 714 losses the mid-attack jump gave the player a ready Echo, yet all seven defensive responses tried still took damage before the attack ended. After testing the response on a temporary simulation the same probe found zero such cases. The regression in `tests/tape.test.js` shows a 26 HP loss at the fixed position and an undamaged guard after the adjusted rewind.

An internal test build, Echo 15, used the previous combat version number for its new elite reversals. Only its internal elite recordings may diverge. Echo 16 saves the new combat rules as version 3. Three earlier version 2 recordings reproduced their original knockouts, as did a save from the previous standalone game.

These figures describe specific input sequences and versions. A real-time player study and testing on a physical gamepad remain outside this review.
