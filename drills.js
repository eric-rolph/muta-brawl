// Each lesson directs the training opponent in the live Duel. Only confirmed
// combat events count towards the goal. No drill touches the saved roster.
(function () {
    'use strict';
    const list = [
        {
            id: 'combo',
            title: 'One, two, smash',
            goal: 'Link two jabs into a heavy.',
            keys: 'J J K',
            takeaway: 'A heavy after two jabs starts faster, hits harder and breaks a held guard.',
        },
        {
            id: 'chase',
            title: 'Chase the launch',
            goal: 'Chase a heavy hit for 25 meter and strike again.',
            keys: 'K Space J/K',
            takeaway:
                'Tap Dodge as a clean heavy lands to spend 25 meter. During the chase, tap Jab to stay close and gain 10 meter, or tap Heavy to drive your rival into a nearby wall.',
        },
        {
            id: 'escape',
            title: 'Bait an Escape',
            goal: 'Chase without punching. Land Heavy at OPEN.',
            keys: 'K Space … K',
            takeaway:
                'Your Chase cost 25 meter. Their Escape cost 60. Let the dash finish without a punch, then strike when the guard drops. You can also save your meter by skipping Chase.',
        },
        {
            id: 'echo',
            title: 'Fight alongside yourself',
            goal: 'Call an Echo and hit the marked rival.',
            keys: 'J U J',
            takeaway:
                'Your last three attacks set the rhythm. Spend 40 meter to replay them once per bout. Match an arm to your donor’s head for a stronger reaction.',
        },
        {
            id: 'guard',
            title: 'Stand your ground',
            goal: 'Block a jab, then parry a heavy.',
            keys: 'L',
            takeaway:
                'A blue guard blocks jabs. A gold guard parries even a heavy and powers up your next hit.',
        },
        {
            id: 'cross',
            title: 'Switch sides',
            goal: 'Dodge back, then slip behind.',
            keys: 'Space',
            takeaway:
                'Dodge alone to retreat. Hold toward your rival as you dodge to take their side of the ring.',
        },
        {
            id: 'super',
            title: 'Turn the tables',
            goal: 'Parry to charge a special, then land it.',
            keys: 'L I',
            takeaway:
                'Parrying gives at least 24 meter. A special started immediately afterward can use the attack bonus.',
        },
        {
            id: 'bait',
            title: 'Make them miss',
            goal: 'Bait a parry and break the guard.',
            keys: 'J J … K',
            takeaway: 'Rivals learn repeated attacks. Pause at PARRY or DODGE, then punish their recovery.',
        },
        {
            id: 'quake',
            title: 'Beat Crownquake',
            goal: 'Walk clear and land a heavy as the boss recovers.',
            keys: 'A / D · K',
            takeaway:
                'Escape the striped lane to gain 24 meter and a second to strike. A late dodge works in a real bout too.',
        },
    ];
    const completed = new Set();
    let callbacks;

    function restore(ids) {
        completed.clear();
        if (!Array.isArray(ids)) return;
        for (const { id } of list) if (ids.includes(id)) completed.add(id);
    }

    function panel(title, body, locked = false) {
        modal(title, '<section id="drill-menu">' + body + '</section>', '', locked);
        document.getElementById('drill-menu').addEventListener('click', (event) => {
            const target = event.target.closest('[data-act]');
            if (!target) return;
            event.stopPropagation();
            const id = target.dataset.act;
            if (id === 'back') return callbacks.close();
            if (id === 'list') return open(callbacks);
            callbacks.start(id);
        });
    }

    function open(options, initial) {
        callbacks = options;
        // A result screen still has the arena HUD behind it. Restore the
        // circuit first so dismissing this menu always reveals a playable view.
        if (document.body.classList.contains('playing')) callbacks.close();
        if (initial) return callbacks.start(initial);
        const keys = (d) => (options.borrowed && d.id === 'echo' ? 'U J' : d.keys);
        panel(
            'Practice',
            '<p>Pick a drill or spar freely. Your lives and credits stay safe.</p>' +
                list
                    .map((d, i) =>
                        btn(
                            d.id,
                            '<span style="text-align:left"><b class="gold">' +
                                (completed.has(d.id) ? '✓ ' : i + 1 + ' · ') +
                                d.title +
                                '</b><br><small>' +
                                d.goal +
                                '</small></span><kbd>' +
                                (typeof Pad !== 'undefined' && Pad.active
                                    ? keys(d).replace(
                                          /Space|[ADJKLIU]/g,
                                          (k) =>
                                              ({
                                                  Space: 'A',
                                                  A: '←',
                                                  D: '→',
                                                  J: 'X',
                                                  K: 'Y',
                                                  L: 'LB',
                                                  I: 'B',
                                                  U: 'RB',
                                              })[k]
                                      )
                                    : keys(d)) +
                                '</kbd>',
                            'outline setting'
                        )
                    )
                    .join('') +
                '<div class="actions">' +
                action('free', 'Free practice') +
                '</div>'
        );
    }

    function begin(id, duel) {
        const index = list.findIndex((d) => d.id === id);
        if (index < 0) return null;
        const lesson = list[index];
        const [you, rival] = duel.fighters;
        // Replace the default periodic heavy with the lesson's attack schedule.
        duel.practiceTimer = Infinity;
        you.x = 480;
        rival.x = 720;
        if (id === 'super') you.meter = 76;
        if (id === 'echo') {
            you.meter = 40;
            you.hp = Math.max(1, you.hp - 35);
            rival.meter = 60;
        }
        let stage = 0,
            elapsed = 0,
            timer = 1.65,
            feedback = '',
            feedbackTime = 0;
        let success = false,
            delay = 0,
            attempts = 0;
        let direction = 0,
            crossing = false,
            powered = false,
            baited = false;
        let walked = false,
            dodged = false,
            punish = false;
        const escape = id === 'escape';
        if (id === 'chase' || escape) armLaunch();

        function armLaunch() {
            stage = 0;
            punish = false;
            you.meter = 25;
            if (escape) {
                // Teach the parry first, even when training at a dodge venue.
                duel.style = 'Sentinel';
                duel.chaseRead = 'jab';
                rival.meter = 60;
            }
        }
        const session = {
            onEvent,
            tick,
            hint,
            result,
            done: false,
            get success() {
                return success;
            },
        };
        const closeEnough = () => Math.abs(you.x - rival.x) < 270;
        const opponentReady = () => rival.state === 'idle' || rival.state === 'run';

        function say(text, duration = 1.05) {
            feedback = text;
            feedbackTime = duration;
        }
        function pass(text) {
            success = true;
            if (!completed.has(id)) {
                completed.add(id);
                callbacks?.complete?.(id);
            }
            say(text);
            delay = 0.78;
        }
        function reset(message) {
            attempts++;
            timer = 2.1;
            powered = crossing = baited = false;
            if (id === 'chase' || escape) armLaunch();
            if (id === 'super') {
                stage = 0;
                you.meter = 76;
            }
            if (id === 'bait' || id === 'quake') stage = 0;
            say(message, 1.35);
        }

        function onEvent(e) {
            if (success || session.done) return;
            const ours = e.source === 0;
            const hit = e.type === 'hit' || e.type === 'break';
            if (e.type === 'finish') {
                session.done = true;
                return;
            }
            if (escape && stage === 2 && !ours && e.type === 'escape') {
                stage = 3;
                feedbackTime = 0;
                return;
            }
            if (escape && stage === 3) {
                if (!ours && e.type === 'parry') {
                    reset('Caught! Let the dash end without a punch.');
                } else if (ours && e.type === 'windup') {
                    // A normal Heavy started into the gold guard can land after
                    // it expires. Require the player to wait before pressing.
                    punish = !e.chase && e.move === 'heavy' && !rival.parry && rival.openFor >= e.duration;
                } else if (ours && (hit || e.type === 'block' || e.type === 'whiff')) {
                    if (punish && e.type === 'hit' && e.move === 'heavy' && !e.armored)
                        pass('Escape baited! You spent 25 meter. They spent 60.');
                    else reset('Wait for OPEN, then tap Heavy (K).');
                }
                return;
            }
            if (id === 'chase' || escape) {
                if (!ours) return;
                if (e.type === 'chase') {
                    stage = 2;
                    feedbackTime = 0;
                } else if (!escape && stage === 2 && e.chase && hit && !e.armored) {
                    if (e.move === 'jab') pass('Jab landed! Stay close and gain 10 meter.');
                    if (e.move === 'heavy') pass('Heavy landed! A nearby wall adds a bounce.');
                } else if (e.type === 'windup' && e.move === 'heavy') {
                    feedbackTime = 0;
                } else if (e.type === 'hit' && e.move === 'heavy' && !e.armored && !e.chase) {
                    stage = 1;
                    feedbackTime = 0;
                } else if (e.type === 'dodge') {
                    reset('Tap Dodge (Space) just as Heavy lands.');
                } else if (e.type === 'whiff') {
                    reset('Out of range. Let go to close in, then tap Heavy (K).');
                } else if (hit || e.type === 'block') {
                    reset('Start with a clean Heavy (K) hit.');
                }
                return;
            }
            if (id === 'echo') {
                if (e.type === 'echoReact') pass(e.name + '! You struck together.');
                if (e.type === 'echoCast' || e.type === 'echoMark') feedbackTime = 0;
                if (e.type === 'echoMark') stage = 1;
                return;
            }
            if (id === 'quake') {
                if (e.type === 'warning') {
                    walked = dodged = punish = false;
                    feedbackTime = 0;
                } else if (ours && e.type === 'dodge') {
                    dodged = true;
                } else if (e.type === 'hazardHit') {
                    reset('Caught in the stripe. Keep moving until CLEAR.');
                } else if (e.type === 'hazardMiss') {
                    if (walked && !dodged) stage = 1;
                    else reset('Good escape! This time walk out without dodging.');
                } else if (ours && e.type === 'windup' && stage === 1) {
                    punish = e.move === 'heavy';
                } else if (ours && hit && stage === 1) {
                    if (punish && e.move === 'heavy') pass('Clear and countered! Heavy landed.');
                    else reset('Wait for OPEN, then press Heavy (K).');
                }
                return;
            }
            if (id === 'combo' && ours && hit) {
                if (e.move === 'heavy' && you.attack?.combo) pass('Three hits! Heavy finisher landed.');
                else if (e.move === 'heavy') reset('Too soon. Count two jab hits before Heavy.');
                else if (e.move === 'jab' && you.attack?.combo)
                    reset('Third jab. Release Jab on hit two and tap Heavy.');
                else feedbackTime = 0;
            }
            if (id === 'guard') {
                if (!ours && e.type === 'block' && e.move === 'jab') {
                    stage = 1;
                    timer = 2.15;
                    say('Blocked! Release Guard and wait for the heavy.', 1.65);
                } else if (ours && e.type === 'parry') {
                    if (stage === 1 && e.move === 'heavy') pass('Perfect parry! Their heavy bounced off.');
                    else reset('That was a parry. Hold Guard earlier to block.');
                } else if (!ours && hit) {
                    reset(
                        stage === 0
                            ? 'Hold Guard before the jab starts.'
                            : e.type === 'break'
                              ? 'Too early. Let go and tap Guard later.'
                              : 'Missed it. Tap Guard just before impact.'
                    );
                }
            }
            if (id === 'cross') {
                if (ours && e.type === 'dodge') direction = you.x < rival.x ? 1 : -1;
                if (!ours && e.type === 'evade') {
                    const forward = direction * you.dash > 0;
                    if (!stage && !forward) {
                        stage = 1;
                        timer = 2.4;
                        say('Clean escape! Next, dodge toward your rival.', 1.5);
                    } else if (stage && forward) crossing = true;
                    else
                        reset(
                            stage
                                ? 'Hold toward your rival as you dodge.'
                                : 'First dodge back with no direction held.'
                        );
                } else if ((!ours && (hit || e.type === 'whiff')) || (ours && e.type === 'parry')) {
                    reset('Dodge just before the red bar fills.');
                }
            }
            if (id === 'super') {
                if (ours && e.type === 'parry') {
                    stage = 1;
                    feedbackTime = 0;
                } else if (ours && e.type === 'windup' && e.move === 'special') {
                    powered = stage === 1 && you.buff > 0;
                } else if (ours && hit && e.move === 'special' && powered) {
                    pass('Powered special landed!');
                } else if (ours && hit && stage) {
                    reset('Save the parry bonus for Special.');
                } else if (!ours && hit) reset('Tap Guard just as the red bar fills.');
            }
            if (id === 'bait') {
                if (ours && hit && you.chain === 2 && e.move === 'jab') {
                    stage = 1;
                    rival.intent = 'PARRY';
                    feedbackTime = 0;
                } else if (ours && e.type === 'windup' && e.move === 'heavy') {
                    baited = stage === 2 && rival.state === 'guard';
                } else if (ours && e.type === 'break' && baited) {
                    pass('Guard broken! You baited the parry.');
                } else if (!ours && e.type === 'parry') {
                    reset('They read it! Stop after two jabs and wait for blue.');
                } else if (ours && (hit || e.type === 'block') && stage) {
                    reset('Wait for their shield. Then press Heavy.');
                }
            }
        }

        function tick(dt) {
            if (session.done) return;
            if (success) {
                if ((delay -= dt) <= 0) session.done = true;
                return;
            }
            if (duel.winner !== null) {
                session.done = true;
                return;
            }
            elapsed += dt;
            feedbackTime -= dt;
            // Keep mistakes cheap. The clock still limits a lesson to one bout.
            for (const f of duel.fighters) if (f.hp < f.maxHp * 0.4) f.hp = f.maxHp;
            if (id === 'combo') return;
            if (id === 'chase' || escape) {
                if (stage === 1 && !duel.canChase && !duel.hitstop)
                    reset('Missed the launch. Tap Dodge (Space) on impact.');
                if (stage === 2 && you.state !== 'chase' && !you.attack?.chase)
                    reset('Release, then tap Jab (J) or Heavy (K) during Chase.');
                if (escape && stage === 3 && !rival.openFor)
                    reset('Opening missed. Tap Heavy (K) as soon as OPEN appears.');
                return;
            }
            if (id === 'echo') {
                const { spent, ghost, mark } = duel.echo;
                if (spent && !ghost && !mark) {
                    reset(
                        stage
                            ? 'Mark faded. Jab as soon as it appears.'
                            : 'Out of range. Release movement to get close.'
                    );
                    stage = 0;
                    duel.resetEcho();
                    you.meter = 40;
                }
                return;
            }
            if (id === 'quake') {
                if (duel.hazard) {
                    if (you.state === 'run') walked = true;
                } else if (stage === 1) {
                    if (rival.state !== 'hurt') reset('Opening missed. Press Heavy as the boss lands.');
                } else if ((timer -= dt) <= 0) {
                    duel.practiceQuake();
                }
                return;
            }
            if (id === 'bait') {
                if (stage === 1 && opponentReady()) {
                    rival.intent = '';
                    duel.defend(rival);
                    rival.duration = 1.05;
                    stage = 2;
                } else if (stage === 2 && rival.state !== 'guard') {
                    reset('Their guard dropped. Try the two jabs again.');
                }
                return;
            }
            if (crossing && you.state !== 'dodge') {
                if (direction * (you.x - rival.x) > 0) pass('Side switch! You slipped past the heavy.');
                else reset('Move closer before dodging through.');
                return;
            }
            if (id === 'super' && stage) {
                if (!you.buff && !powered) reset('Bonus expired. Tap Special after the parry.');
                else if (powered && you.move !== 'special') reset('Get closer, then parry and use Special.');
                return;
            }
            timer -= dt;
            if (timer <= 0 && opponentReady() && closeEnough()) {
                timer = 3;
                duel.start(rival, id === 'guard' && !stage ? 'jab' : 'heavy');
            }
        }

        function hint() {
            if (feedbackTime > 0) return feedback;
            if (escape && stage === 3) {
                if (rival.parry) return 'Wait for the gold guard to drop.';
                if (you.state === 'windup') return 'Watch for the hit.';
                return '3 / 3 · OPEN! Tap Heavy (K) now.';
            }
            if (id === 'chase' || escape) {
                if (stage === 2 || duel.pendingChase) {
                    const punch = you.attack?.chase ? you.move : duel.buffer?.key;
                    if (escape)
                        return punch === 'jab' || punch === 'heavy'
                            ? 'Tap Guard (L) to cancel your punch!'
                            : 'Let go. Wait for OPEN before punching.';
                    if (punch === 'jab') return 'Jab · Stay close and gain 10 meter.';
                    if (punch === 'heavy') return 'Heavy · Bounce them off a nearby wall.';
                    return '3 / 3 · Tap Jab (J) or Heavy (K) now!';
                }
                if (duel.canChase)
                    return escape
                        ? '2 / 3 · Tap Dodge (Space) for 25. No punch!'
                        : '2 / 3 · Tap Dodge (Space) now! · 25 meter';
                if (you.state === 'windup' && you.move === 'heavy')
                    return 'Release Heavy. Tap Dodge (Space) on impact.';
                if (escape) return '1 / 3 · Tap Heavy (K). They have 60 for Escape.';
                return '1 / 3 · Tap Heavy (K). Chase costs 25 meter.';
            }
            if (id === 'echo') {
                const { record, mark, spent } = duel.echo;
                if (mark) return 'Marked! Hit with Jab (J) now!';
                if (spent) return 'Wait for your double to mark the rival.';
                if (!closeEnough()) return 'Release movement to close in.';
                if (duel.echo.borrowed) return 'Tap Echo (U) to replay the borrowed attacks.';
                if (record.length) return '2 / 3 · Stop attacking. Tap Echo (U) to replay.';
                return '1 / 3 · Tap Jab (J) to record a punch.';
            }
            if (id === 'quake') {
                if (stage === 1) return 'Open! Release movement and hold Heavy (K) now.';
                const zone = duel.hazard;
                if (!zone) return 'When stripes appear, walk out with Left (A) or Right (D).';
                if (Math.abs(you.x - zone.x) > zone.radius)
                    return 'Clear! Stop moving. Wait for the landing.';
                return 'Walk ' + (zone.x < 600 ? 'right (D)' : 'left (A)') + ' out of the stripe!';
            }
            if (id === 'combo' || id === 'bait') {
                if (stage === 1) return 'Stop! Wait out the gold parry.';
                if (stage === 2) return 'Tap Heavy (K) to break their guard!';
                if (you.chain === 2) return 'Two landed! Release Jab. Tap Heavy (K) now!';
                if (you.chain === 1) return 'One! Keep holding Jab (J).';
                return id === 'combo'
                    ? 'Hold Jab (J) for two hits, then tap Heavy (K).'
                    : 'Hold Jab (J) for two hits. Release at PARRY.';
            }
            if (id === 'super' && stage) return 'Full meter! Tap Special (I) now.';
            if (!closeEnough() && opponentReady()) return 'Release the controls to close the gap.';
            if (id === 'guard' && !stage) return '1 / 2 · Hold Guard (L) early to block the jab.';
            const charging = rival.state === 'windup';
            if (id === 'cross') {
                if (crossing) return 'Through the swing!';
                const side = you.x < rival.x ? 'Right (D)' : 'Left (A)';
                if (!stage) return '1 / 2 · Dodge (Space) as the red bar fills.';
                return '2 / 2 · Hold ' + side + ' and Dodge (Space) through the heavy.';
            }
            const tag = id === 'super' ? 'Charge Special' : '2 / 2';
            if (charging && rival.progress > 0.58) return 'Tap Guard (L) now!';
            return tag + ' · Release Guard. Tap L just before impact.';
        }

        function result() {
            const next = list[index + 1];
            const takeaway =
                id === 'echo' && duel.echo.borrowed
                    ? 'This rival’s rhythm stays locked, even as you attack. Switch to a roster donor to replay your own moves. Both cost 40 meter once per fight.'
                    : lesson.takeaway;
            const buttons = [btn('free', 'Free practice', 'outline'), btn('list', 'All drills', 'outline')];
            if (next || !success) buttons.unshift(btn('back', 'Circuit', 'outline'));
            if (success) buttons.push(btn(id, 'Retry', 'outline'));
            if (!success) buttons.push(action(id, 'Retry'));
            else if (next) buttons.push(action(next.id, 'Next drill'));
            else buttons.push(action('back', 'Back to circuit'));
            panel(
                success ? 'Drill clear!' : 'Try again',
                '<h3 class="gold">' +
                    lesson.title +
                    '</h3><p>' +
                    (success ? takeaway : lesson.goal) +
                    '</p>' +
                    '<div class="stats">' +
                    stat('Drills cleared', completed.size + ' / ' + list.length) +
                    stat('Time', Math.ceil(elapsed) + 's') +
                    stat('Retries', attempts) +
                    '</div>' +
                    '<div class="actions">' +
                    buttons.join('') +
                    '</div>',
                true
            );
        }
        return session;
    }
    const api = { list, open, begin, restore };
    if (typeof window !== 'undefined') window.Drills = api;
    if (typeof module !== 'undefined') module.exports = api;
})();
