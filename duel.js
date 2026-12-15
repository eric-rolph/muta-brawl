// One deterministic ring simulation for keyboard, touch and headless play.
// All durations are seconds. Positive x is right, y = 0 is the floor.
(function () {
    'use strict';

    const Links = typeof module !== 'undefined' ? require('./fusion.js') : Fusion;
    const Double = typeof module !== 'undefined' ? require('./echo.js') : window.Echo;
    const STEP = 1 / 120;
    const GAP = 183;
    const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
    const sign = (f) => (f.facingRight ? 1 : -1);
    const free = (f) => f.state === 'idle' || f.state === 'guard' || f.state === 'run';
    const elements = ['Normal', 'Toxic', 'Volcanic', 'Cybernetic'];
    const traits = {
        Head: [
            ['Overrun', 'Rush forward and heal 12 HP on hit.'],
            ['Venom Coil', 'Long strike that inflicts 18 poison damage over 3s.'],
            ['Eruption', 'Crush guards and ignite the target for 12 damage.'],
            ['Flash Drive', 'Cross the ring instantly and stun for a follow-up.'],
        ],
        Torso: [
            ['Second Wind', 'Recover 16 HP once below 30% health.'],
            ['Leech', 'Drain 2 HP on every clean hit.'],
            ['Basalt', 'Take 18% less damage from heavies and specials.'],
            ['Reactor', 'Start with 35 extra special meter.'],
        ],
        LeftArm: [
            ['One Two Three', 'Third jab deals 40% more damage.'],
            ['Fang', 'Third jab inflicts 9 poison damage.'],
            ['Cinder', 'Jabs burn for 4 extra damage through guard.'],
            ['Piston', 'First two jabs wind up 25% faster.'],
        ],
        RightArm: [
            ['Haymaker', 'Heavy reaches 65 units farther.'],
            ['Corrode', 'Heavy inflicts 9 poison damage.'],
            ['Magma', 'Heavy ignites for 6 extra damage.'],
            ['Dynamo', 'Gain 15 extra meter on a heavy hit.'],
        ],
        LeftLeg: [
            ['Pursuit', 'Advance 22% faster.'],
            ['Acid Trail', 'A successful evade inflicts 9 poison damage.'],
            ['Anchor', 'Take 45% less knockback.'],
            ['Servo', 'Move 16% faster in both directions.'],
        ],
        RightLeg: [
            ['Spring', 'Dodge again 0.32s sooner.'],
            ['Slipstream', 'Gain 22 extra meter on a successful evade.'],
            ['Hotstep', 'A successful evade boosts your next hit by 35%.'],
            ['Phase', 'Dodge is invulnerable for an extra 0.09s.'],
        ],
        Tail: [
            ['Balance', 'Parry window lasts an extra 0.05s.'],
            ['Barb', 'Parry inflicts 12 poison damage.'],
            ['Backdraft', 'Parry boosts your next hit by 60% instead of 25%.'],
            ['Conduit', 'Gain 12 extra meter on each block or parry.'],
        ],
    };

    const styles = {
        Slugger: {
            scout: 'Big slow swings. Dodge late, then punish the miss.',
            pattern: ['H', 'JJ', 'H', 'JH'],
            rest: 0.76,
            guard: 0.1,
            evade: 0.08,
        },
        Flurry: {
            scout: 'Flurry reads repeats. Stop at PARRY, then hit back at OPEN.',
            pattern: ['JJJ', 'JJJ', 'JJH', 'J'],
            rest: 0.53,
            guard: 0.18,
            evade: 0.15,
        },
        Sentinel: {
            scout: 'Guards before countering. Crack the shell with a heavy.',
            pattern: ['GJJ', 'GH', 'GJJH', 'H'],
            rest: 0.53,
            guard: 0.34,
            evade: 0.07,
        },
        Viper: {
            scout: 'Dodge Acid Wake late to catch Viper off balance.',
            pattern: ['JJB', 'HB', 'JJHB', 'JB'],
            rest: 0.38,
            guard: 0.14,
            evade: 0.36,
        },
        Phantom: {
            scout: 'Ghost Step cuts through guards. Run out of the lane or dodge late.',
            pattern: ['DJJ', 'H', 'DJJH', 'GJ'],
            rest: 0.42,
            guard: 0.18,
            evade: 0.4,
        },
        Apex: {
            scout: 'Leave the slam zone. At low health, move into Aftershock’s green gap.',
            pattern: ['GJJH', 'JJB', 'H', 'DJJJ'],
            rest: 0.39,
            guard: 0.26,
            evade: 0.3,
        },
    };

    const signatures = {
        Viper: {
            name: 'Acid Wake',
            color: '#b7f53a',
            radius: 160,
            duration: 1.18,
            damage: 32,
            first: 2.3,
            gap: 4.5,
            hint: 'Leave the acid patch, then chase Viper.',
        },
        Phantom: {
            name: 'Ghost Step',
            color: '#d77dff',
            radius: 178,
            duration: 1.08,
            damage: 39,
            first: 2,
            gap: 4.25,
            hint: 'Guard cannot stop this. Run clear or dodge late.',
        },
        Apex: {
            name: 'Crownquake',
            color: '#ff9c36',
            radius: 200,
            duration: 1.3,
            damage: 49,
            first: 0.35,
            gap: 2.8,
            hint: 'Clear the landing zone or dodge just before the slam.',
        },
    };
    function inheritedMove(source) {
        if (!['Viper', 'Phantom'].includes(source?.signature) || typeof source.name !== 'string') return null;
        const donor = source.name.trim().slice(0, 60);
        if (!donor || /[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(donor)) return null;
        return { inherited: true, donor, signature: source.signature };
    }
    const memories = {
        pressure: { pattern: ['JJH', 'JJJ', 'DJJH', 'JH'], hint: 'Chains quick jabs and rarely backs off.' },
        power: { pattern: ['HH', 'JH', 'GHH'], hint: 'Throws paired heavies to punish guards.' },
        defense: { pattern: ['GJH', 'GJJ', 'GH'], hint: 'Waits behind a guard and hunts for parries.' },
        special: { pattern: ['JH', 'JJJ', 'GJJ'], hint: 'Starts fully charged and builds meter faster.' },
        elusive: {
            pattern: ['DJJ', 'HB', 'DJH', 'JB'],
            hint: 'Crosses behind you and retreats after a hit.',
        },
    };

    function fighter(creature, index, vitality, power) {
        // Keep extreme legacy mutations valuable without deciding a bout at spawn.
        const genes = {};
        for (const part of Object.keys(traits)) {
            const source = creature.parts[part];
            genes[part] = !source || source.isSevered ? null : source.element;
        }
        const maxHp = Math.round(clamp(290 + (creature.maxHp - 190) * 0.65, 190, 380) * vitality);
        return {
            creature,
            genes,
            index,
            maxHp,
            hp: maxHp,
            phase: 1,
            power: clamp(1 + (creature.damage - 40) * 0.005, 0.78, 1.22) * power,
            speed: clamp(1 + (creature.effectiveSpeed - 45) * 0.003, 0.87, 1.14),
            x: index ? 905 : 295,
            y: 0,
            vx: 0,
            vy: 0,
            facingRight: !index,
            state: 'idle',
            progress: 0,
            duration: 0,
            age: 0,
            move: null,
            heavy: false,
            combo: 0,
            comboTime: 0,
            chain: 0,
            chainTime: 0,
            armor: false,
            attack: null,
            intent: '',
            meter: genes.Torso === 'Cybernetic' ? 35 : 0,
            burn: 0,
            shield: 0,
            venom: 0,
            blight: 0,
            // Both poisons qualify for Meltdown. Their damage clocks remain
            // independent so applying another Toxic attack cannot erase Blight.
            get poison() {
                return Math.max(this.venom, this.blight);
            },
            set poison(seconds) {
                this.venom = seconds;
            },
            buff: 0,
            boost: 0,
            secondWind: true,
            parry: 0,
            guardCooldown: 0,
            dodgeCooldown: 0,
            invincible: 0,
            dash: 0,
        };
    }

    function pose(f, state, duration = 0) {
        f.state = state;
        f.duration = duration;
        f.progress = f.age = 0;
        f.armor = false;
        if (f.flight) f.flight = 0;
        if (f.wall) f.wall = 0;
        if (state !== 'guard') f.parry = 0;
        if (state !== 'windup' && state !== 'strike' && state !== 'special') {
            f.move = null;
            f.heavy = false;
            f.attack = null;
        }
    }

    class Duel {
        static styles = Object.keys(styles);
        // 1: original combat. 2: Echo and champion memory. 3: elite reversal
        // openers resist jab pressure. 4: preserve jab follow-ups and dodge
        // direction during recovery. Stored recordings keep their rules.
        static currentRules = 4;
        static chaseCost = 25;
        static escapeCost = 60;
        static chaseWindow = 0.32;
        static chaseTime = 0.29;
        static scout(style) {
            return styles[style]?.scout || styles.Slugger.scout;
        }
        // Single source for the painted danger bands and their hit test.
        static bands(h) {
            if (h.safeCenter)
                return [
                    [0, h.x - h.radius],
                    [h.x + h.radius, 1200],
                ];
            if (h.direction === 1) return [[0, h.x + h.radius]];
            if (h.direction === -1) return [[h.x - h.radius, 1200]];
            return [[h.x - h.radius, h.x + h.radius]];
        }
        static danger(h, x) {
            return Duel.bands(h).some(([l, r]) => x >= l && x <= r);
        }
        static memoryHint(key) {
            return memories[key]?.hint || '';
        }
        static echoTrait(element) {
            return elements.includes(element) ? Double.traits[element] : null;
        }
        static echoBoost(creature, element, move) {
            return Double.boosted(creature, element, move);
        }

        static trait(part, element) {
            const [name, description] = traits[part]?.[elements.indexOf(element)] || [
                'Dormant',
                'No active trait.',
            ];
            return { name, description };
        }

        constructor(player, enemy, options = {}) {
            const level = (this.level = clamp(options.level || 1, 1, 6));
            const difficulty = (this.difficulty = clamp(options.difficulty || 1, 0.5, 2));
            this.style = Duel.styles.includes(options.style) ? options.style : Duel.styles[level - 1];
            this.training = !!options.training;
            this.autoStyle = Duel.styles.includes(options.autoStyle) ? options.autoStyle : null;
            this.rng = options.rng || Math.random;
            // Resolve simultaneous approach decisions in a seeded initiative order.
            this.rightFirst = this.autoStyle && this.rng() < 0.5;
            this.onEvent = options.onEvent || (() => {});
            const even = this.training || this.autoStyle;
            this.fighters = [
                fighter(player, 0, 1, 1),
                fighter(
                    enemy,
                    1,
                    even ? 1 : (0.8 + level * 0.048) * Math.sqrt(difficulty),
                    even ? 1 : (0.66 + level * 0.057) * difficulty
                ),
            ];
            const hero = this.fighters[0];
            this.echo =
                !this.autoStyle && elements.includes(options.echo)
                    ? new Double(hero, options.echo, options.borrowed)
                    : null;
            if (options.fusion !== undefined && !this.autoStyle)
                hero.link = Links.pick(player, options.fusion);
            hero.activations = 0;
            hero.linkCooldown = 0;
            // One paid catalyst per run. Each has a permanent tradeoff for that run.
            if (options.catalyst === 1) {
                hero.power *= 1.15;
                hero.maxHp = hero.hp = Math.round(hero.hp * 0.84);
            } else if (options.catalyst === 2) {
                hero.meter += 55;
                hero.speed *= 0.9;
            } else if (options.catalyst === 3) {
                hero.speed *= 1.16;
                hero.power *= 0.9;
            }
            if (options.reserve) hero.meter = 100;
            this.winner = null;
            this.reason = null;
            this.remaining = 60;
            this.hitstop = this.pending = 0;
            this.buttons = {};
            this.buffer = null;
            this.brains = [this.autoStyle, this.training ? null : this.style].map(
                (style) =>
                    style && {
                        style,
                        turn: 0,
                        plan: '',
                        wait: this.autoStyle ? this.rng() * 0.64 + 0.24 : 0.5,
                        guard: 0,
                        defense: null,
                        read: 0,
                        last: null,
                        repeats: 0,
                        launched: 0,
                        lastFinisher: null,
                        strings: 0,
                        frenzyOpener: false,
                        pairs: 0,
                    }
            );
            this.practiceTimer = 2;
            this.memory = !even && Object.hasOwn(memories, options.memory) ? options.memory : null;
            if (this.memory === 'special') this.fighters[1].meter = 100;
            // Legacy tapes predate this counter. Never change their input timeline.
            this.rules = options.rules ?? (this.echo || options.elite ? Duel.currentRules : 1);
            // Opt in explicitly so a saved fight from before elite reversals
            // retains the exact same opponent behavior when resumed.
            this.elite =
                options.elite === true && !even && level < 6 && this.style !== 'Apex' && this.rules >= 2;
            const slot = options.grudge;
            this.grudge =
                this.elite &&
                this.rules >= 4 &&
                typeof slot === 'string' &&
                slot !== 'Head' &&
                Object.hasOwn(traits, slot) &&
                this.fighters[1].genes[slot]
                    ? slot
                    : null;
            this.grudgeReady = this.grudge === 'Torso';
            this.grudgeAt = this.remaining;
            this.scouted = [];
            this.reversal = null;
            this.reversed = false;
            this.strings = {};
            this.sequence = '';
            this.swings = [];
            this.jabFollowups = [];
            this.followDeadline = Infinity;
            this.legacy =
                this.rules >= 2 &&
                !even &&
                typeof options.sequence === 'string' &&
                /^[JK]{3}$/.test(options.sequence)
                    ? options.sequence
                    : null;
            this.flurryRead = this.rules >= 2 && !even && this.style === 'Flurry' && this.level > 1;
            this.signature = even ? null : signatures[this.style];
            this.inheritance =
                !even && this.rules >= 2 && this.style === 'Apex' && level === 6
                    ? inheritedMove(options.inheritance)
                    : null;
            this.hazard = null;
            this.hazardCount = 0;
            this.hazardWait = this.signature?.first ?? Infinity;
        }

        resetEcho() {
            if (!this.training || !this.echo || this.winner !== null) return null;
            const old = this.echo;
            this.echo = new Double(this.fighters[0], old.element, old.borrowed ? old : null);
            this.echo.donor = old.donor;
            return this.echo;
        }

        event(type, f, extra = {}) {
            const target = this.fighters[1 - f.index];
            // Elites and the title opponent can challenge one habit per bout.
            // Learn from outcomes only. A real fusion or Echo link changes the
            // pattern, even on the same frame as its triggering defense.
            if (!this.answered && this.rules >= 4 && this.difficulty >= 1 &&
                !this.training && !this.autoStyle && (this.elite || this.style === 'Apex')) {
                if (type === 'fusion' || type === 'echoReact') {
                    if (this.answer) this.readBrokenUntil = this.remaining - 1.55;
                    this.lastDefense = this.answer = null;
                } else if ((type === 'parry' && !f.index) || (type === 'evade' && f.index)) {
                    this.answer = this.lastDefense === type ? type : null;
                    this.lastDefense = type;
                }
            }
            if (this.fighters[0].link) Links.trigger(this, type, f, target, extra);
            if (type === 'fusion' && this.elite && f.index === 0 && f.activations >= 2 && !this.reversed) {
                this.reversed = true;
                this.reversal = { moves: this.scouted.slice().reverse(), cursor: 0 };
            }
            const point = ['hit', 'block', 'break', 'tick', 'evade'].includes(type) ? target : f;
            this.onEvent({
                type,
                source: f.index,
                target: target.index,
                move: f.move,
                x: point.x,
                y: point.y - (extra.read === 'evade' ? 45 : extra.read === 'parry' ? 118 : 140),
                ...extra,
            });
        }

        charge(f, amount) {
            if (f.index && this.memory === 'special') amount = Math.ceil(amount * 1.4);
            const previous = f.meter;
            f.meter = Math.min(100, previous + amount);
            if (previous < 100 && f.meter === 100) this.event('ready', f);
        }

        heal(f, amount) {
            const gain = Math.min(amount, f.maxHp - f.hp);
            if (gain <= 0 || f.hp <= 0) return;
            f.hp += gain;
            this.event('heal', f, { amount: gain });
        }

        damage(f, amount) {
            const absorbed = Math.min(amount, f.shield);
            f.shield -= absorbed;
            amount -= absorbed;
            // Report only the damage that got past Mend. Keep the original
            // attack power for hitstun and meter, even on full absorption.
            const result = absorbed ? { damage: amount, absorbed } : { damage: amount };
            if (!amount) return result;
            f.hp = Math.max(0, f.hp - amount);
            if (f.hp <= 0) return result;
            const ai = this.brains[f.index];
            if (ai?.style === 'Apex' && f.phase === 1 && f.hp <= f.maxHp * 0.5) {
                f.phase = 2;
                f.meter = 100;
                f.intent = '';
                ai.plan = '';
                ai.defense = null;
                ai.frenzyOpener = true;
                ai.turn = 0;
                ai.wait = 0.4;
                this.event('phase', f);
            }
            if (f.genes.Torso === 'Normal' && f.secondWind && f.hp < f.maxHp * 0.3) {
                f.secondWind = false;
                this.heal(f, 16);
            }
            return result;
        }

        // An earned cancel, never a side effect of holding Dodge or attack.
        // Keep attack choices made in hitstop even before the dash starts.
        get canChase() {
            const [f, foe] = this.fighters;
            return this.rules >= 4 && !this.autoStyle && !this.hazard && this.winner === null &&
                f.meter >= Duel.chaseCost && f.state === 'strike' && !!f.attack?.launch &&
                f.age < Duel.chaseWindow && foe.state === 'hurt' && foe.hp > 0;
        }

        // Once a follow-up has landed, experienced rivals can predict the
        // same one. A different punch is safe. The HUD shows the prediction
        // before the player pays, including which response to expect.
        get chaseResponse() {
            if (!this.chaseRead) return null;
            return ['Viper', 'Phantom'].includes(this.style) ||
                (this.style === 'Apex' && this.fighters[1].phase === 2) ? 'dodge' : 'parry';
        }

        // Quote the escape on contact. A later Echo must not change the offer.
        get escapeReady() {
            const f = this.fighters[0];
            return f.state === 'chase' ? f.escape : this.canChase && f.attack.escape;
        }

        // The rival commits before seeing the follow-up. Let the dash end
        // empty to draw the response, then hit once the defense expires.
        escapeChase(foe, response) {
            const ai = this.brains[1];
            if (ai) {
                ai.guard = ai.wait = 0;
                ai.defense = null;
                ai.plan = '';
            }
            foe.buff = 0;
            foe.openFor = 1.09;
            foe.vx = 0;
            if (response === 'dodge') this.dodge(foe, true);
            else {
                this.defend(foe);
                foe.parry = 0.245;
            }
            this.chaseRead = null;
            this.event('escape', foe, { response, cost: Duel.escapeCost });
        }

        catchChase(foe) {
            const ai = this.brains[1];
            const response = this.chaseResponse;
            this.event('chaseRead', foe, { move: this.chaseRead, response });
            ai.defense = null;
            ai.plan = '';
            ai.wait = 0;
            if (response === 'dodge') {
                this.dodge(foe, true);
                ai.plan = 'JJH';
            } else {
                this.defend(foe);
                ai.guard = 0.12;
            }
        }

        pursue(f, foe) {
            f.escape = this.escapeReady;
            if (f.escape) foe.meter -= Duel.escapeCost;
            f.meter -= Duel.chaseCost;
            f.vx = 0;
            f.comboTime = Math.max(f.comboTime, 0.72);
            pose(f, 'chase', Duel.chaseTime);
            // Stretch only the remaining arc. A late dash must not teleport the
            // falling opponent back to the apex or alter timers on a recording.
            foe.flight = clamp((0.42 - foe.age) / 0.52, 0.16, 0.78);
            foe.duration = foe.age + 0.52;
            this.hitstop = f.escape ? 0.115 : 0.05;
            this.event('chase', f, { cost: Duel.chaseCost, escape: f.escape });
        }

        rebound(f) {
            const side = f.wall;
            f.wall = 0;
            f.x = side > 0 ? 1078 : 122;
            f.vx = -side * 1100;
            f.vy = -455;
            f.duration = f.age + 0.52;
            const received = this.damage(f, 8);
            this.hitstop = 0.085;
            this.event('wall', this.fighters[0], { x: f.x, y: f.y - 100, side, ...received });
        }

        // Use a short one-command buffer so taps survive hitstop and late recovery.
        step(dt, input = {}) {
            if (this.winner !== null || !Number.isFinite(dt) || dt <= 0) return;
            // Echo runs independently. Its edge must not erase a buffered normal
            // attack, and a held button must not fire later as meter refills.
            if (this.echo) {
                if (input.echo && !this.buttons.echo && this.echo.ready) this.echo.pending = true;
                this.buttons.echo = !!input.echo;
            }
            const player = this.fighters[0];
            if (input.dodge && !this.buttons.dodge && this.canChase) {
                this.pendingChase = true;
                this.buffer = null;
            }
            for (const key of ['jab', 'heavy', 'guard', 'special', 'dodge']) {
                if (input[key] && !this.buttons[key]) {
                    // Accept the finisher as soon as jab two connects, even at the slowest speed.
                    const finisher = key === 'heavy' && player.chain === 2;
                    let life = key === 'special' ? 0.45 : finisher ? 0.32 : 0.18;
                    // A fresh tap after contact survives to the first actionable
                    // tick. A missed, armored or finishing jab has no chain.
                    if (
                        this.rules >= 4 &&
                        (key === 'jab' || key === 'heavy') &&
                        player.state === 'strike' &&
                        player.move === 'jab' &&
                        player.chain
                    )
                        life = Math.max(life, player.duration - player.age + STEP);
                    if ((this.pendingChase || player.state === 'chase') &&
                        (key === 'jab' || key === 'heavy'))
                        life = Duel.chaseTime + STEP * 2;
                    if (key !== 'dodge' || !this.pendingChase) this.buffer = { key, life };
                }
                this.buttons[key] = !!input[key];
            }
            // Direction can arrive before or after the dodge button. Releasing
            // a thumb during hitstop must not turn a cross into a retreat.
            if (this.rules >= 4 && this.buffer?.key === 'dodge') {
                const dir = Number(!!input.right) - Number(!!input.left);
                if (dir) this.buffer.through = dir === sign(player);
            }
            this.pending += Math.min(0.25, dt);
            while (this.pending >= STEP - 1e-9 && this.winner === null) {
                this.pending -= STEP;
                if (this.hitstop > 0) {
                    this.hitstop = Math.max(0, this.hitstop - STEP);
                    continue;
                }
                this.tick(input);
            }
        }

        tick(input) {
            const [player, enemy] = this.fighters;
            if (this.pendingChase) {
                this.pendingChase = false;
                if (this.canChase) {
                    this.pursue(player, enemy);
                    return;
                }
            }
            this.remaining = Math.max(0, this.remaining - STEP);
            this.hazardWait -= STEP;
            player.linkCooldown = Math.max(0, player.linkCooldown - STEP);
            for (const f of this.fighters) {
                const other = this.fighters[1 - f.index];
                for (const timer of [
                    'comboTime',
                    'chainTime',
                    'buff',
                    'guardCooldown',
                    'parry',
                    'invincible',
                    'dodgeCooldown',
                ]) {
                    f[timer] = Math.max(0, f[timer] - STEP);
                }
                if (!f.comboTime) f.combo = 0;
                if (!f.chainTime) f.chain = 0;
                for (const effect of ['burn', 'venom', 'blight']) {
                    if (f[effect] <= 0) continue;
                    const ticks = Math.ceil(f[effect] * 2);
                    f[effect] = Math.max(0, f[effect] - STEP);
                    if (Math.ceil(f[effect] * 2) < ticks) {
                        const received = this.damage(f, 3);
                        this.event('tick', other, {
                            ...received,
                            combo: 0,
                            move: effect === 'burn' ? 'burn' : 'poison',
                            ...(effect === 'blight' ? { blight: true } : {}),
                        });
                        if (this.finished()) return;
                    }
                }
                f.age += STEP;
                f.progress = f.duration ? Math.min(1, f.age / f.duration) : 0;
                f.x += f.vx * STEP;
                f.vx *= 0.926;
                const airStep = f.flight ? STEP * f.flight : STEP;
                f.y = Math.min(0, f.y + f.vy * airStep);
                f.vy = f.y < 0 ? f.vy + 3300 * airStep : 0;
                if (f.wall && (f.wall > 0 ? f.x >= 1078 : f.x <= 122)) {
                    this.rebound(f);
                    if (this.finished()) return;
                }
                if (f.state === 'chase') {
                    const gap = Math.max(0, Math.abs(other.x - f.x) - GAP);
                    f.x += sign(f) * Math.min(gap, gap * STEP / Math.max(STEP, 0.22 - f.age));
                    if (f.progress >= 1) {
                        if (f.escape) this.escapeChase(other, f.escape);
                        const key = this.buffer?.key;
                        if (key === 'jab' || key === 'heavy') {
                            this.buffer = null;
                            this.start(f, key, { chase: true });
                        } else if (!f.escape) {
                            // An empty dash buys position but no free extension.
                            other.flight = 0;
                            other.duration = Math.min(other.duration, other.age + 0.09);
                        }
                    }
                } else if (f.move === 'hazard' && this.hazard) {
                    this.animateHazard(f);
                } else if (f.state === 'windup') {
                    // The sweep waits out an actual dodge. It can still miss
                    // out of reach. Invulnerability itself is never bypassed.
                    if (f.attack?.read === 'evade') {
                        f.facingRight = f.x < other.x;
                        if (f.progress >= 1 && other.invincible > 0) {
                            f.age = f.duration - STEP;
                            f.progress = f.age / f.duration;
                        }
                    }
                    f.armor =
                        f.move === 'special' || f.attack?.read != null ||
                        f.attack?.grudge || f.attack?.fang ||
                        (this.rules >= 3 && f.attack?.reversal && f.attack.opener) ||
                        (f.heavy && f.progress > 0.31);
                    // Preserve a readable anticipation pose before the lunge.
                    if (!this.hazard && f.progress > 0.6) {
                        const distance = Math.max(0, Math.abs(other.x - f.x) - GAP);
                        f.x += sign(f) * Math.min(distance, (f.attack.lunge * STEP) / (0.4 * f.duration));
                    }
                } else if (f.state === 'dodge') {
                    f.x += f.dash * (1 - f.progress) * STEP;
                    // The remaining forward dash shifts a cornered opponent
                    // into the ring, so the two fighters can still swap sides.
                    if (Math.abs(f.dash) > 2000 && Math.abs(f.x - other.x) < GAP) {
                        other.x -= f.x - clamp(f.x, 122, 1078);
                    }
                }
                if (f.progress >= 1 && f.state !== 'windup') pose(f, 'idle');
                if (free(f) || f.state === 'hurt') f.facingRight = f.x < other.x;
            }
            if (this.hazard?.progress >= 1) {
                this.resolveHazard(enemy, player);
                if (this.finished()) return;
            }
            this.separate();
            if (this.echo) {
                this.echo.tick(this, STEP);
                if (!enemy.hp && this.finished()) return;
            }
            // Roll initiative on true simultaneous impacts, never favor one side.
            const hits = this.fighters.filter((f) => f.state === 'windup' && f.progress >= 1);
            if (hits.length === 2 && this.rng() < 0.5) hits.reverse();
            for (const f of hits) {
                if (f.state === 'windup') this.impact(f, this.fighters[1 - f.index], f.attack);
                if (this.finished()) return;
            }
            if (this.finished()) return;
            if (this.rightFirst && !this.training) this.think(enemy, player);
            if (this.autoStyle) this.think(player, enemy);
            else this.control(player, enemy, input);
            if (this.training) {
                if (enemy.openFor > 0) {
                    enemy.openFor = enemy.buff ? 0 : Math.max(0, enemy.openFor - STEP);
                    if (!enemy.parry && enemy.state === 'guard') pose(enemy, 'idle');
                }
                this.practiceTimer -= STEP;
                if (this.practiceTimer <= 0 && free(enemy)) {
                    if (Math.abs(player.x - enemy.x) > 318) this.walk(enemy, sign(enemy));
                    else {
                        this.start(enemy, 'heavy');
                        this.practiceTimer = 3.4;
                    }
                }
            } else if (!this.rightFirst) this.think(enemy, player);
            this.separate();
            if (this.buffer && (this.buffer.life -= STEP) <= 0) this.buffer = null;
        }

        separate() {
            const [a, b] = this.fighters;
            const [left, right] = a.x <= b.x ? [a, b] : [b, a];
            left.x = clamp(left.x, 122, 1078);
            right.x = clamp(right.x, 122, 1078);
            if (this.hazard || left.state === 'dodge' || right.state === 'dodge') return;
            if (right.x - left.x < GAP) {
                left.x = clamp((right.x + left.x - GAP) / 2, 122, 1078 - GAP);
                right.x = left.x + GAP;
            }
        }

        walk(f, direction) {
            if (f.state !== 'run') pose(f, 'run');
            const forward = direction === sign(f);
            const gear =
                f.genes.LeftLeg === 'Cybernetic' ? 1.16 : forward && f.genes.LeftLeg === 'Normal' ? 1.22 : 1;
            f.x += direction * (forward ? 355 : 275) * f.speed * gear * STEP;
        }

        defend(f) {
            if (f.state === 'guard') return;
            pose(f, 'guard');
            if (!f.guardCooldown) {
                f.parry = f.genes.Tail === 'Normal' ? 0.205 : 0.155;
                f.guardCooldown = 0.58;
            }
        }

        dodge(f, through) {
            if (!f.index && this.hazard?.answer)
                this.hazard.fromDanger = Duel.danger(this.hazard, f.x);
            pose(f, 'dodge', 0.36);
            f.invincible = f.genes.RightLeg === 'Cybernetic' ? 0.34 : 0.25;
            f.dodgeCooldown = f.genes.RightLeg === 'Normal' ? 0.94 : 1.26;
            f.dash = sign(f) * (through ? 2440 : -1150);
            f.vx = 0;
            this.event('dodge', f);
        }

        rewardDodge(f, attacker, meter, details) {
            this.charge(f, meter + (f.genes.RightLeg === 'Toxic' ? 22 : 0));
            if (f.genes.LeftLeg === 'Toxic') attacker.venom = Math.max(attacker.venom, 1.5);
            if (f.genes.RightLeg === 'Volcanic') {
                f.boost = 0.35;
                f.buff = 1.25;
            }
            this.event('evade', attacker, details);
        }

        control(f, foe, input) {
            const buffered = this.buffer;
            const key = buffered?.key;
            const dir = Number(!!input.right) - Number(!!input.left);
            // A deliberate sidestep can cancel an attack during a warning.
            // Without movement input the fighter holds ground instead of
            // following a retreating enemy into or out of the marked area.
            if (this.hazard && (dir || key === 'dodge') && ['windup', 'strike', 'special'].includes(f.state))
                pose(f, 'idle');
            // A connected jab can be cancelled into defense in its last frames.
            if (
                f.state === 'strike' &&
                f.move === 'jab' &&
                f.chain &&
                f.progress > 0.63 &&
                (input.guard || key === 'dodge' || (this.rules >= 4 && key === 'guard'))
            )
                pose(f, 'idle');
            if (!free(f)) return;
            this.buffer = null;
            if (key === 'dodge' && !f.dodgeCooldown)
                return this.dodge(f, dir ? dir === sign(f) : !!buffered.through);
            if (this.hazard && dir) return this.walk(f, dir);
            if (key === 'special' && f.meter >= 100) return this.start(f, 'special');
            if (key === 'guard' || (input.guard && key !== 'jab' && key !== 'heavy')) return this.defend(f);
            const move =
                key === 'jab' || key === 'heavy' ? key : input.heavy ? 'heavy' : input.jab ? 'jab' : null;
            if (f.parry && !key && !dir) return;
            const distance = Math.abs(foe.x - f.x);
            const range = move === 'jab' ? 305 : f.genes.RightArm === 'Normal' ? 425 : 364;
            if (move && (distance <= range || dir === -sign(f))) return this.start(f, move);
            if (key === 'jab' || key === 'heavy') this.buffer = buffered;
            if (dir || (!this.hazard && distance > 221)) this.walk(f, dir || sign(f));
            else if (f.state !== 'idle') pose(f, 'idle');
        }

        start(f, move, { reversal, chase, grudge, fang, read } = {}) {
            const jab = move === 'jab';
            // The stolen left arm leads with its finishing jab. Resolve its
            // damage, venom and guard chip through the usual trait rules.
            const combo = grudge ? jab : !chase && f.chain >= 2;
            const special = move === 'special';
            const head = f.genes.Head;
            const a = { move, combo, lunge: 93, reach: 272, recovery: 0.49, power: combo ? 25 : 21 };
            let windup = combo ? 0.265 : 0.455;
            if (jab) {
                windup = combo ? 0.195 : 0.115 * (f.genes.LeftArm === 'Cybernetic' ? 0.75 : 1);
                a.lunge = 47;
                a.reach = 260;
                a.recovery = combo ? 0.44 : 0.216;
                a.power = combo ? (f.genes.LeftArm === 'Normal' ? 21 : 15) : 8;
            } else if (special) {
                f.meter = 0;
                windup = head === 'Cybernetic' ? 0.215 : 0.34;
                a.lunge = head === 'Cybernetic' ? 1050 : head === 'Volcanic' ? 105 : 278;
                a.reach = head === 'Toxic' ? 460 : 310;
                a.recovery = 0.53;
                a.power = { Normal: 32, Toxic: 22, Volcanic: 30, Cybernetic: 28 }[head] || 28;
            } else if (f.genes.RightArm === 'Normal') a.lunge += 65;
            const ai = this.brains[f.index];
            if (ai) {
                windup *= (1.13 + 0.055 * (6 - this.level)) / Math.sqrt(this.difficulty);
                if (ai.style === 'Slugger' && move === 'heavy') windup *= 1.16;
            } else if (this.training && f.index) windup = 0.83;
            if (reversal) {
                // This is a two-beat commitment. The first windup buys the
                // defender time to see the order, even with a very fast build.
                const first = this.reversal.cursor === 1;
                windup = (first ? 0.86 : jab ? 0.32 : 0.52) / Math.sqrt(this.difficulty);
                a.reversal = true;
                // Held jabs would otherwise cancel the answer before the warning
                // is readable. A deliberate heavy or special can still interrupt.
                a.opener = first;
                a.lunge = first ? 235 : 305;
                a.recovery = first ? 0.21 : 0.69;
                a.power = Math.round(1.35 * a.power);
            } else if (this.elite && f.index === 0 && !special) {
                this.scouted.push(move);
                if (this.scouted.length > 2) this.scouted.shift();
                if (this.reversal && this.reversal.moves.length < 2)
                    this.reversal.moves = this.scouted.slice().reverse();
            }
            if (chase) {
                a.chase = true;
                windup = jab ? 0.10 : 0.16;
                a.recovery = jab ? 0.205 : 0.39;
                a.power = jab ? 11 : 22;
            }
            if (read) {
                a.read = read;
                windup = 0.84 * f.speed;
                a.lunge += read === 'parry' ? 125 : 310;
                a.power = 32;
                a.recovery = 0.79 * f.speed;
            }
            if (fang) {
                a.fang = true;
                a.lunge += 385;
                a.recovery = 0.73 * f.speed;
                windup = 0.56 * f.speed;
            }
            if (grudge) {
                a.grudge = true;
                if (jab) a.lunge += 55;
                if (this.grudge.endsWith('Leg')) a.lunge += 265;
                a.recovery = 0.84 * f.speed;
            }
            pose(f, 'windup', grudge ? 0.82 : windup / f.speed);
            if (grudge || fang || read) f.armor = true;
            f.attack = a;
            f.move = move;
            f.heavy = !jab || combo;
            if (!f.index && !this.autoStyle && !this.training && this.rules >= 2) {
                // Measure the gap from actual impact and recovery. A whiff
                // or interrupted windup cannot restore a counter prediction.
                this.quickFinish = this.remaining >= this.followDeadline;
                this.followDeadline = Infinity;
                if (special || (this.swings.length && this.swings.at(-1) - this.remaining > 2.5)) {
                    this.sequence = '';
                    this.swings = [];
                }
                if (!special) {
                    if (this.previousJab && this.sequence.endsWith('J')) {
                        this.jabFollowups.push({ heavy: !jab, gap: this.swings.at(-1) - this.remaining });
                        if (this.jabFollowups.length > 3) this.jabFollowups.shift();
                    }
                    this.previousJab = false;
                    this.sequence = (this.sequence + (jab ? 'J' : 'K')).slice(-5);
                    this.swings.push(this.remaining);
                    if (this.swings.length > 5) this.swings.shift();
                }
            }
            if (this.echo) this.echo.remember(move, 60 - this.remaining, f.index);
            if (reversal && this.reversal.cursor === 1)
                this.event('reversal', f, { moves: this.reversal.moves.slice() });
            this.event('windup', f, {
                duration: f.duration,
                ...(grudge ? { grudge: true } : {}),
                ...(read ? { read } : {}),
                ...(reversal ? { reversal: true } : {}),
                ...(chase ? { chase: true } : {}),
            });
            if (this.brains[1 - f.index]) this.readAttack(f);
        }

        breakReversal() {
            this.reversal = null;
            this.breakUntil = this.remaining - 1.4;
        }

        stagger(f, time) {
            if (this.training && f.openFor) f.openFor = 0;
            if (f.index && this.reversal?.cursor) this.breakReversal();
            pose(f, 'hurt', time);
            f.intent = '';
            f.chain = f.combo = f.comboTime = f.chainTime = 0;
            const ai = this.brains[f.index];
            if (ai) {
                if (ai.testing) ai.testing = false;
                if (this.flurryRead || this.legacy || f.counterMove || f.openFor) {
                    f.counterMove = '';
                    f.openFor = 0;
                    f.reading = false;
                    ai.defense = null;
                }
                ai.plan = '';
                ai.guard = ai.wait = 0;
            }
        }

        // Publish readiness before the matching event so a parry or evade
        // can complete its goal on this frame. Other attacks never qualify.
        defended(a, action) {
            if (a.read) return { move: a.move, read: a.read };
            if (!a.grudge) return { move: a.move };
            const required = this.grudge === 'Tail' ? 'parry' : 'evade';
            if (this.grudge.endsWith('Arm') || action === required) {
                this.grudgeReady = true;
                // Leave an opening for the punish before a signature hazard.
                this.hazardWait = Math.max(this.hazardWait, 1.45);
            }
            return { move: a.move, grudge: true };
        }

        impact(f, foe, a) {
            const { move, combo } = a;
            const jab = move === 'jab';
            const special = move === 'special';
            const heavy = move === 'heavy';
            const launch = !jab || combo;
            const distance = sign(f) * (foe.x - f.x);
            // Evading, parrying or interrupting the opener defeats the whole pair.
            if (a.reversal) {
                if (foe.invincible > 0 || foe.parry > 0 || distance > a.reach || distance < 0)
                    this.breakReversal();
                else if (!a.opener) this.reversal = null;
            }
            if (a.chase && this.chaseRead === move && foe.state === 'hurt' &&
                distance >= 0 && distance <= a.reach) {
                // Swinging past a slip leaves a short defensive window. A
                // second raw heavy should not armor through the return jab.
                if (this.chaseResponse === 'dodge') a.recovery = 0.44 * f.speed;
                this.catchChase(foe);
            }
            if (f.state === 'windup') pose(f, special ? 'special' : 'strike', a.recovery / f.speed);
            if (foe.invincible > 0 && Math.abs(distance) < a.reach + 230) {
                if (a.chase && foe.openFor) {
                    foe.openFor = 0;
                    f.duration = 0.49;
                }
                f.chain = 0;
                const ai = this.brains[foe.index];
                if (ai && !ai.plan) {
                    ai.wait = 0;
                    ai.plan = 'JJH';
                }
                this.rewardDodge(foe, f, 10, this.defended(a, 'evade'));
                return;
            }
            if (distance > a.reach || distance < 0) {
                f.chain = 0;
                this.event('whiff', f, { move });
                return;
            }
            if (foe.parry > 0 && a.read !== 'parry') {
                this.stagger(f, 0.74);
                f.vx = sign(foe) * 380;
                const reader = this.brains[foe.index];
                if (reader?.testing) {
                    reader.distrust = 0;
                    reader.testing = false;
                }
                foe.parry = 0;
                foe.boost = foe.genes.Tail === 'Volcanic' ? 0.6 : 0.25;
                foe.buff = 1.3;
                if (foe.genes.Tail === 'Toxic') f.venom = Math.max(f.venom, 2);
                this.charge(foe, foe.genes.Tail === 'Cybernetic' ? 36 : 24);
                this.hitstop = 0.105;
                this.event('parry', foe, this.defended(a, 'parry'));
                return;
            }
            const guard = foe.state === 'guard';
            const broken = guard && (heavy || (special && f.genes.Head === 'Volcanic'));
            const block = guard && !broken;
            const armored = foe.armor && (jab || foe.move === 'hazard');
            const counter = !block && !armored && foe.state === 'windup';
            let power = a.power * f.power;
            if (f.buff) power *= 1 + f.boost;
            if (counter) power *= 1.15;
            if (foe.genes.Torso === 'Volcanic' && !jab) power *= 0.82;
            if (armored) power *= foe.move === 'hazard' ? 0.25 : 0.5;
            if (block) power = power * 0.105 + (jab && f.genes.LeftArm === 'Volcanic' ? 4 : 0);
            const damage = Math.max(1, Math.round(power));
            const received = this.damage(foe, damage);
            this.charge(foe, block ? (foe.genes.Tail === 'Cybernetic' ? 17 : 5) : Math.ceil(damage * 0.56));
            if (a.chase) {
                if (jab && !block && !armored) this.charge(f, 10);
            } else if (!special)
                this.charge(f, block ? 2 : heavy ? (f.genes.RightArm === 'Cybernetic' ? 30 : 15) : 8);
            f.chain = jab && !combo && !armored ? f.chain + 1 : 0;
            f.chainTime = 0.68;
            if (!block && !armored) {
                f.buff = 0;
                f.combo++;
                f.comboTime = 0.81;
                // Keep a defensive gap before the finisher even for maximum-speed hybrids.
                const stun =
                    special && f.genes.Head === 'Cybernetic'
                        ? 0.84
                        : launch
                          ? 0.405
                          : f.chain === 2
                            ? 0.335
                            : 0.377;
                this.stagger(foe, stun);
                const ai = this.brains[foe.index];
                if (ai && !f.index && this.rules >= 2) {
                    this.previousJab = f.chain === 1;
                    if (!special) this.followDeadline = this.remaining - f.duration - 0.14;
                }
                if (ai && !f.index && !special && this.sequence.length >= 3) {
                    const key = this.sequence.slice(-3);
                    this.strings[key] = (this.strings[key] || 0) + 1;
                }
                if (ai && !ai.frenzyOpener && !this.predictString(f, foe, ai) && f.chain === 2)
                    this.anticipate(foe, ai);
                if (ai?.distrust && !foe.intent && this.quickFinish && this.sequence.endsWith(this.legacy))
                    ai.distrust--;
                if (launch && ai) {
                    // An opponent repeatedly launched by the same rush starts
                    // backing out or bracing instead of walking into another one.
                    ai.launched++;
                    if (ai.launched > 1 && foe.meter < 100 && this.rng() < 0.28 + this.level * 0.08) {
                        if (ai.repeats > 1 && heavy) ai.plan = 'DJJH';
                        else if (ai.style === 'Viper') ai.plan = 'BH';
                        else if (ai.style === 'Phantom' || ai.style === 'Apex') ai.plan = 'DJJ';
                        else ai.plan = 'GJJ';
                    }
                }
                if (launch) foe.vy = -530;
                if (this.rules >= 4 && f.index === 0 && !this.autoStyle && heavy && !a.chase && !broken) {
                    a.launch = true;
                    foe.vy = -685;
                }
                if (special) {
                    if (f.genes.Head === 'Normal') this.heal(f, 12);
                    if (f.genes.Head === 'Toxic') foe.venom = 3;
                    if (f.genes.Head === 'Volcanic') foe.burn = 2;
                }
                if (
                    (heavy && f.genes.RightArm === 'Toxic') ||
                    (jab && combo && f.genes.LeftArm === 'Toxic')
                ) {
                    foe.venom = Math.max(foe.venom, 1.5);
                }
                if (heavy && f.genes.RightArm === 'Volcanic') foe.burn = Math.max(foe.burn, 1);
                if (f.genes.Torso === 'Toxic') this.heal(f, 2);
            }
            if (!armored) {
                const recoil = launch ? (special && f.genes.Head === 'Cybernetic' ? 570 : 1750) : 270;
                foe.vx =
                    sign(f) * recoil * (block ? 0.44 : 1) * (foe.genes.LeftLeg === 'Volcanic' ? 0.55 : 1);
                if (launch) f.vx = -sign(f) * 365;
            }
            if (a.chase && !block && !armored) {
                if (this.brains[1] && this.difficulty >= 1 && (this.level >= 3 || this.elite))
                    this.chaseRead = move;
                if (jab) {
                    foe.vx = sign(f) * 170;
                    foe.vy = -275;
                } else {
                    foe.vx = sign(f) * 2820 * (foe.genes.LeftLeg === 'Volcanic' ? 0.55 : 1);
                    foe.vy = 720;
                    foe.wall = sign(f);
                }
            }
            this.hitstop = a.chase ? (jab ? 0.062 : 0.11) : special ? 0.112 : launch ? 0.078 : 0.044;
            this.event(block ? 'block' : broken ? 'break' : 'hit', f, {
                move,
                combo: !block && !armored ? f.combo : 0,
                ...(a.chase ? { chase: true } : {}),
                ...(a.grudge ? { grudge: true } : {}),
                ...(a.read ? { read: a.read } : {}),
                ...received,
                armored,
                counter,
            });
            if (f.index === 0 && !block && !armored && this.echo) this.echo.confirm(this, move);
            // Siphon or Rupture can remove the meter or the fighter on this same hit.
            if (a.launch && this.chaseRead && this.canChase &&
                foe.meter >= Duel.escapeCost && !this.brains[1]?.frenzyOpener) {
                a.escape = this.chaseResponse;
                this.event('escapeReady', foe, { response: a.escape });
            }
        }

        // Explicitly opt a practice opponent into one boss tell. Free sparring
        // keeps the default heavy rhythm, without a signature move or AI.
        practiceQuake() {
            const [player, coach] = this.fighters;
            if (!this.training || this.hazard || this.winner !== null || !free(coach)) return false;
            this.style = 'Apex';
            this.signature = signatures.Apex;
            this.hazardCount = this.hazardWait = 0;
            return this.beginHazard(coach, player, {});
        }

        beginHazard(f, player, ai) {
            if (!this.signature || this.hazardWait > 0 || player.state === 'hurt' || f.buff || f.intent)
                return false;
            const fraction = f.hp / f.maxHp;
            if (this.style === 'Apex') {
                // A huge opening burst can skip a phase. Never queue two slams
                // back-to-back or interrupt the half-health frenzy opener.
                if (f.phase === 2) this.hazardCount = Math.max(this.hazardCount, 2);
                if (this.hazardCount >= 3 || fraction > [1, 0.7, 0.35][this.hazardCount]) return false;
            }
            // Check the phase skip first. A clone borrows the attack itself,
            // while retaining Apex's cooldown, frenzy and final two pulses.
            const inherited = this.hazardCount === 1 ? this.inheritance : null;
            const style = inherited?.signature || this.style;
            const spec = inherited ? signatures[style] : this.signature;
            const duration = spec.duration / Math.sqrt(this.difficulty);
            const x = player.x;
            const side = f.x < x ? -1 : 1;
            // A phantom aims for the far side of the player, unless the wall
            // leaves no space there. The marked ground never tracks the player.
            const across = x - side * 260;
            const warp = across < 122 || across > 1078 ? x + side * 260 : across;
            this.hazard = { ...spec, x, start: f.x, warp, side, duration, progress: 0 };
            if (style === 'Phantom') {
                // Cut off the nearer edge. The open half always has space to run.
                const direction = x < 600 ? 1 : -1;
                this.hazard.direction = direction;
                this.hazard.hint =
                    direction > 0
                        ? 'Run right past the stripe or dodge late.'
                        : 'Run left past the stripe or dodge late.';
            }
            // A late dodge earns the whole punish. A safe walk gives the
            // original owner a second beat. Clones only know the first.
            if (this.rules >= 4 && this.difficulty >= 1 && this.style !== 'Apex') {
                const h = this.hazard;
                h.answer = style === 'Viper' ? 'fang' : 'parry';
                h.hint = style === 'Viper'
                    ? 'Dodge late from acid or run out, then parry!'
                    : 'Dodge late from purple or run ' + (h.direction > 0 ? 'right' : 'left') + ', then wait!';
            }
            if (inherited) {
                const blockable = style === 'Phantom';
                const direction = this.hazard.direction > 0 ? 'right' : 'left';
                const shortName = inherited.donor.length <= 16;
                const hint = blockable
                    ? (shortName ? inherited.donor + '’s copy' : 'Ghost Step copy') +
                      ' · Guard or run ' +
                      direction +
                      '!'
                    : (shortName ? 'Inherited · ' + inherited.donor : 'Inherited') +
                      ' · Leave the acid patch!';
                Object.assign(this.hazard, inherited, { blockable, hint, gap: this.signature.gap });
            }
            if (this.style === 'Apex' && this.hazardCount === 2) {
                // The final quake reverses the usual test. Even in the corner,
                // the safe island is at most 120 units away from the player.
                const safe = x + (x < 600 ? 1 : -1) * 250;
                Object.assign(this.hazard, {
                    name: 'Aftershock',
                    x: safe,
                    safeCenter: true,
                    radius: 136,
                    color: '#ff4978',
                    hint: 'Both edges erupt! Stay in the green gap.',
                });
                this.hazard.duration = 1.65 / Math.sqrt(this.difficulty);
                if (this.rules >= 2) {
                    this.hazard.pulse = 1;
                    // The boss lands beyond the gap rather than on the player's
                    // destination. Both feet and the safe lane stay visible.
                    this.hazard.landing = safe + (safe > x ? 224 : -224);
                    this.hazard.hint = 'Two pulses! Move into green and stay until OPEN.';
                }
            }
            this.hazardCount++;
            ai.defense = null;
            ai.plan = '';
            ai.guard = 0;
            ai.read = this.hazard.duration;
            pose(f, 'windup', this.hazard.duration);
            f.move = 'hazard';
            f.heavy = f.armor = true;
            f.vx = f.vy = f.y = 0;
            this.event('warning', f, {
                ...inherited,
                name: this.hazard.name,
                move: this.hazard.name,
                x: this.hazard.x,
                y: -100,
                duration: this.hazard.duration,
            });
            return true;
        }

        animateHazard(f) {
            const h = this.hazard;
            const style = h.signature || this.style;
            const t = (h.progress = f.progress);
            if (h.pulse === 2) {
                // A short second stomp, on the exact same telegraphed bands.
                f.y = -42 * Math.sin(Math.PI * t);
            } else if (style === 'Viper') {
                f.x = h.start + h.side * 145 * Math.sin((Math.min(1, t * 2.5) * Math.PI) / 2);
                f.y = -45 * Math.sin(Math.min(1, t * 2.5) * Math.PI);
            } else if (style === 'Phantom') {
                const warp = Math.min(t * 5, 1);
                const slash = Math.max(0, (t - 0.82) / 0.18);
                f.x = h.start + (h.warp - h.start) * warp + (h.x - h.warp) * slash;
                f.y = -64 * Math.sin(warp * Math.PI);
                f.facingRight = h.warp < h.x;
            } else {
                f.x = h.start + ((h.landing ?? h.x) - h.start) * t;
                if (h.landing !== undefined) f.facingRight = h.x > h.landing;
                f.y = -132 * Math.sin(Math.PI * t);
            }
        }

        resolveHazard(f, player) {
            const h = this.hazard;
            const style = h.signature || this.style;
            const clear = player.invincible > 0 || !Duel.danger(h, player.x);
            if (h.pulse === 1 && clear) {
                // No tracking, no chain damage. The second pulse is longer
                // than a dodge, so the safe gap matters after the first one.
                h.pulse = 2;
                h.dodged = player.invincible > 0;
                h.duration = 0.64;
                h.progress = 0;
                h.hint = 'Last pulse · Hold the green gap!';
                f.age = f.progress = f.y = 0;
                f.duration = h.duration;
                this.event('hazardPulse', f, { name: h.name, bands: Duel.bands(h) });
                return;
            }
            this.hazard = null;
            this.hazardWait = h.gap;
            f.y = 0;
            const details = {
                ...(h.inherited ? this.inheritance : null),
                name: h.name,
                move: h.name,
                x: h.safeCenter ? player.x : h.x,
                y: -100,
                bands: Duel.bands(h),
            };
            // The stolen slash is the blockable Echo version. Moving clear
            // still earns a longer punish and more meter than holding guard.
            if (!clear && h.blockable && player.state === 'guard') {
                this.stagger(f, 0.65);
                this.charge(player, player.genes.Tail === 'Cybernetic' ? 17 : 5);
                this.event('hazardMiss', f, { ...details, blocked: true });
                return;
            }
            if (clear && h.answer && !(h.fromDanger && player.invincible)) {
                const ai = this.brains[f.index];
                this.charge(player, 8);
                this.event('hazardMiss', f, { ...details, answer: h.answer });
                f.facingRight = f.x < player.x;
                ai.plan = '';
                ai.defense = null;
                f.chain = 0;
                if (h.answer === 'parry') {
                    this.defend(f);
                    f.parry = 0.52;
                    f.openFor = 1.31;
                } else this.start(f, 'heavy', { fang: true });
                return;
            }
            if (clear) {
                this.stagger(
                    f,
                    h.safeCenter ? 1.62 : style === 'Phantom' ? 1.05 : style === 'Viper' ? 1.27 : 1.14
                );
                if (player.invincible > 0 || h.dodged)
                    this.rewardDodge(player, f, 24, { ...details, x: player.x, y: -192 });
                else this.charge(player, 24);
                this.event('hazardMiss', f, details);
                return;
            }
            const damage = Math.round(h.damage * this.difficulty);
            const received = this.damage(player, damage);
            this.stagger(player, 0.37);
            player.vx = (player.x < f.x ? -1 : 1) * 870;
            if (style === 'Apex') player.vy = -530;
            if (style === 'Viper') player.venom = Math.max(player.venom, 1.5);
            pose(f, 'strike', 0.51);
            this.hitstop = 0.088;
            this.event('hazardHit', f, { ...details, ...received });
        }

        // Commit before seeing the next input. A repeated jab-heavy rhythm
        // supplies its own delay. Changing the timing or attack beats the read.
        predictString(f, foe, ai) {
            if (f.index || !this.sequence || ai.read > 0 || foe.guardCooldown > foe.duration) return false;
            const afterJab = this.jabFollowups.filter((s) => s.heavy);
            const repeat =
                this.rules >= 2 &&
                f.chain === 1 &&
                (this.flurryRead ? afterJab.length >= 2 : this.level >= 3 && afterJab.length >= 3);
            const learned = this.legacy && !ai.distrust && this.sequence.endsWith(this.legacy.slice(0, 2));
            if (!repeat && !learned) return false;
            // Only Flurry keeps the read primed. Later rivals need three fresh
            // repetitions to try this again, so a real mix-up buys time.
            if (!learned && !this.flurryRead) this.jabFollowups.length = 0;
            const heavy = learned ? this.legacy[2] === 'K' : true;
            const jabTime = f.genes.LeftArm === 'Cybernetic' ? 0.115 * 0.75 : 0.115;
            const followup = (f.chain === 2 ? (heavy ? 0.265 : 0.195) : heavy ? 0.455 : jabTime) / f.speed;
            const expected = f.duration + followup;
            const rhythm = repeat && !learned ? afterJab.at(-1).gap + followup - 0.115 / f.speed : expected;
            // A combo jab and heavy are only 53–90 ms apart. Commit to
            // the predicted beat so switching the finisher always matters.
            if (learned) {
                // Once fooled, quit betting on the old champion's attack.
                // A successful parry restores confidence immediately.
                ai.distrust = 2;
                ai.testing = true;
            }
            ai.precise = !!learned && f.chain === 2;
            const lead = ai.precise ? 0.02 : learned && !heavy ? 0.045 : 0.08;
            // A learned second jab otherwise always arrives inside hitstun.
            // Recover just early enough to commit, even for a fast challenger.
            if (learned) foe.duration = Math.min(foe.duration, rhythm - lead);
            ai.delayGuard = clamp(rhythm - foe.duration - lead, 0, 0.92);
            ai.read = 1.6;
            ai.defense = null;
            foe.intent = 'PARRY';
            foe.counterMove = heavy ? 'Heavy' : 'Jab';
            return true;
        }

        // Commit to a visible read before the third attack is chosen. Switching
        // finishers won't fool a veteran, but stopping at two leaves them open.
        anticipate(f, ai) {
            ai.pairs++;
            if (this.level === 1 || ai.pairs < 2 || ai.read > 0) return;
            if (this.flurryRead && f.guardCooldown < f.duration) {
                f.intent = 'PARRY';
                ai.defense = null;
                ai.read = 1.15;
                return;
            }
            const chance = (0.1 + (this.level - 2) * 0.13) * this.difficulty;
            if (this.rng() >= chance) return;
            const slip = ai.style === 'Sentinel' ? 0.15 : ai.style === 'Apex' ? 0.5 : 0.85;
            const canDodge = f.dodgeCooldown < f.duration;
            const canParry = f.guardCooldown < f.duration;
            if (!canDodge && !canParry) return;
            f.intent = canDodge && (!canParry || this.rng() < slip) ? 'DODGE' : 'PARRY';
            ai.defense = null;
            ai.read = 1.15;
        }

        // The opponent responds to visible tells, never to buffered inputs.
        // Repeating the same attack or combo ender makes a read more likely.
        readAttack(player) {
            const ai = this.brains[1 - player.index];
            const style = styles[ai.style];
            ai.repeats = ai.last === player.move ? ai.repeats + 1 : 0;
            ai.last = player.move;
            if (player.attack.combo) {
                ai.strings = ai.lastFinisher === player.move ? ai.strings + 1 : 0;
                ai.lastFinisher = player.move;
            }
            if (ai.read > 0 || ai.defense || this.reversal?.cursor) return;
            // Flurry can spot the second raw heavy in a row from the visible windup.
            // Stopping after two jabs baits the same parry and leaves an opening.
            const rival = this.fighters[1];
            if (
                this.flurryRead &&
                player.move === 'heavy' &&
                ai.repeats &&
                !player.attack.combo &&
                rival.guardCooldown < player.duration - 0.11 &&
                free(rival) &&
                !rival.buff
            ) {
                rival.reading = true;
                ai.defense = { delay: Math.max(0.06, player.duration - 0.115), action: 'parry', life: 0.22 };
                return;
            }
            const timing = (0.26 - this.level * 0.016 + this.rng() * 0.13) / this.difficulty;
            const spam = clamp((ai.repeats - 1) * 0.2, 0, 0.67);
            const predict = player.attack.combo && ai.strings >= 2;
            const heavy = player.move !== 'jab';
            const odds =
                (heavy ? style.evade : style.guard * 0.65) +
                this.level * 0.019 +
                spam +
                (predict ? this.level * 0.09 : 0);
            if (this.rng() > odds * this.difficulty) return;
            ai.defense = {
                delay: predict ? 0.13 : heavy ? Math.max(timing, player.duration - 0.15) : timing,
                action: heavy ? (ai.repeats > 1 && this.rng() < 0.52 ? 'parry' : 'evade') : 'block',
                life: 0.32,
            };
        }

        reverseSwings(f, player, ai) {
            const counter = this.reversal;
            if (
                !counter ||
                counter.moves.length < 2 ||
                f.intent ||
                f.reading ||
                f.buff ||
                (player.state === 'hurt' && !counter.cursor)
            )
                return false;
            if (!counter.cursor && Math.abs(f.x - player.x) > 380) {
                this.walk(f, sign(f));
                return true;
            }
            ai.plan = '';
            ai.defense = null;
            ai.guard = 0;
            ai.wait = 0.45;
            f.chain = 0;
            const move = counter.moves[counter.cursor++];
            this.start(f, move, { reversal: true });
            return true;
        }

        grudgeOpener(f, player, ai, distance) {
            const slot = this.grudge;
            if (
                this.grudgeReady ||
                this.remaining > this.grudgeAt ||
                f.intent ||
                f.reading ||
                this.hazard ||
                this.reversal?.cursor
            )
                return false;
            // A leg rush commits from farther out. The leading stride uses
            // the equipped leg's real forward speed, or its dodge on entry.
            if (slot === 'RightLeg' && !f.dodgeCooldown && distance > 500) {
                this.dodge(f, true);
                return true;
            }
            if (distance > (slot.endsWith('Leg') ? 505 : 345)) {
                this.walk(f, sign(f));
                return true;
            }
            if (slot === 'Tail' && !f.buff) {
                if (!f.guardCooldown) this.defend(f);
                if (f.parry) return true;
            }
            if (player.state === 'hurt' && player.duration - player.age > 0.36) return true;
            this.grudgeAt = this.remaining - 4;
            ai.plan = '';
            ai.defense = null;
            ai.guard = 0;
            ai.wait = 0.45;
            f.chain = 0;
            this.start(f, slot === 'LeftArm' ? 'jab' : 'heavy', { grudge: true });
            ai.read = f.duration;
            return true;
        }

        think(f, player) {
            const ai = this.brains[f.index];
            const style = styles[ai.style];
            const memory = f.index ? this.memory : null;
            const distance = Math.abs(f.x - player.x);
            const rush = f.phase === 2;
            ai.wait -= STEP;
            if (ai.testing && !f.intent && !f.openFor && !f.parry) ai.testing = false;
            ai.read -= STEP;
            ai.guard -= STEP;
            if (f.openFor > 0) {
                f.openFor = Math.max(0, f.openFor - STEP);
                if (f.buff) f.openFor = 0;
                else if (f.openFor > 0) {
                    if (!f.parry && f.state === 'guard') pose(f, 'idle');
                    return;
                }
            }
            if (ai.defense) {
                ai.defense.delay -= STEP;
                if (ai.defense.delay <= 0 && (ai.defense.life -= STEP) <= 0) {
                    ai.defense = null;
                    f.reading = false;
                }
            }
            if (!free(f)) return;
            if (ai.frenzyOpener) {
                if (distance > 362) return this.walk(f, sign(f));
                ai.frenzyOpener = false;
                f.intent = '';
                f.counterMove = '';
                return this.start(f, 'special');
            }
            if (this.elite && this.reverseSwings(f, player, ai)) return;
            if (this.beginHazard(f, player, ai)) return;
            if (this.grudge && this.grudgeOpener(f, player, ai, distance)) return;
            if (this.answer && !f.intent && !f.reading && !f.buff && distance < 390 &&
                (free(player) || player.state === 'strike' || player.state === 'special') &&
                (this.answer === 'parry' ? player.dodgeCooldown : player.guardCooldown) < 0.49) {
                const read = this.answer;
                this.answer = null;
                this.answered = true;
                ai.defense = null;
                ai.plan = '';
                ai.wait = ai.guard = f.chain = 0;
                return this.start(f, 'heavy', { read });
            }
            if (f.intent) {
                if (f.counterMove && (ai.delayGuard -= STEP) > 0) return;
                const dodge = f.intent === 'DODGE';
                const precise = f.counterMove && ai.precise;
                f.intent = '';
                ai.wait = 0.68;
                if (dodge) return this.dodge(f, true);
                if (this.flurryRead || f.counterMove) {
                    f.counterMove = '';
                    f.openFor = 0.92;
                    ai.wait = 0;
                }
                ai.guard = 0.24;
                this.defend(f);
                if (precise) f.parry = Math.min(f.parry, 0.05);
                return;
            }
            if (ai.defense && ai.defense.delay <= 0 && distance < 460) {
                if (f.reading) {
                    f.reading = false;
                    ai.read = 1.05;
                    ai.defense = null;
                    ai.wait = 0;
                    ai.plan = '';
                    f.openFor = 0.92;
                    return this.defend(f);
                }
                const evade = ai.defense.action === 'evade' && !f.dodgeCooldown;
                ai.defense = null;
                ai.read = 1.12;
                ai.plan = ai.repeats > 1 ? 'JJH' : 'JJ';
                ai.wait = 0;
                if (evade) return this.dodge(f, distance < 390);
                ai.guard = 0.32;
            }
            if (ai.guard > 0 && !f.buff) return this.defend(f);
            if (f.buff && distance < 365) return this.start(f, 'heavy');
            if (
                ai.defense &&
                ai.defense.action !== 'block' &&
                (f.reading || ai.repeats > 1 || ai.strings >= 2) &&
                player.state === 'windup'
            ) {
                if (distance > 375) this.walk(f, sign(f));
                else if (f.state !== 'idle') pose(f, 'idle');
                return;
            }
            if (ai.wait > 0 && !ai.plan) {
                if (distance > 262) this.walk(f, sign(f));
                else if (f.state !== 'idle') pose(f, 'idle');
                return;
            }
            if (!ai.plan) {
                // Champion habits surface as occasional strings early on.
                // Only the clone uses that repertoire for every exchange.
                const period = [0, 4, 4, 3, 3, 2, 1][this.level];
                ai.inherited = !!memory && ai.turn % period === 0;
                const pattern = ai.inherited
                    ? memories[memory].pattern
                    : rush
                      ? ['HH', 'DJJH', 'GHH', 'JJHB']
                      : style.pattern;
                if (f.meter >= 100) ai.plan = 'S';
                else {
                    const cursor = ai.inherited ? 'memoryTurn' : 'nativeTurn';
                    ai.plan = pattern[(ai[cursor] || 0) % pattern.length];
                    ai[cursor] = (ai[cursor] || 0) + 1;
                }
                ai.turn++;
                if (player.state === 'guard' && !player.parry && this.rng() < 0.72)
                    ai.plan = rush ? 'HH' : 'H';
                if (ai.last === 'jab' && ai.repeats > 2) ai.plan = rush ? 'GHH' : 'GH';
            }
            const next = ai.plan[0];
            const threshold = { H: 326, J: 269, S: 362, G: 306, B: 1200, D: 322 }[next];
            if (distance > threshold) return this.walk(f, sign(f));
            ai.plan = ai.plan.slice(1);
            if (!ai.plan) {
                ai.wait =
                    ((ai.inherited && memory === 'pressure' ? 0.12 : rush ? 0.35 : style.rest) +
                        0.15 +
                        this.rng() * 0.35 +
                        (6 - this.level) * 0.075) /
                    this.difficulty;
            }
            if (next === 'G') {
                ai.guard = ai.inherited && memory === 'defense' ? 0.84 : ai.style === 'Sentinel' ? 0.9 : 0.35;
                return this.defend(f);
            }
            if (next === 'B' || next === 'D') {
                if (!f.dodgeCooldown) return this.dodge(f, next === 'D');
                return;
            }
            this.start(f, next === 'H' ? 'heavy' : next === 'S' ? 'special' : 'jab');
        }

        finished() {
            const [a, b] = this.fighters;
            if (a.hp && b.hp && this.remaining > 0) return false;
            this.hazard = null;
            if (this.echo) {
                this.echo.ghost = null;
                this.echo.mark = 0;
                this.echo.active = false;
            }
            this.reason = a.hp && b.hp ? 'Time' : 'KO';
            const delta = a.hp / a.maxHp - b.hp / b.maxHp;
            this.winner = delta === 0 && this.autoStyle ? Number(this.rng() < 0.5) : Number(delta <= 0);
            const winner = this.fighters[this.winner];
            const loser = this.fighters[1 - this.winner];
            pose(winner, 'victory');
            pose(loser, 'ko');
            this.event('finish', winner, { reason: this.reason });
            return true;
        }
    }

    if (typeof window !== 'undefined') window.Duel = Duel;
    if (typeof module !== 'undefined') module.exports = Duel;
})();
