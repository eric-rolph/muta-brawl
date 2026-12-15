// Compact input changes at 60 Hz + seeded opponent decisions. The same timeline
// drives live play, resuming an interrupted fight, and footage in the record book.
class FightTape {
    static keys = ['left', 'right', 'jab', 'heavy', 'guard', 'dodge', 'special', 'boost', 'echo'];
    static valid(t) {
        const engine = typeof module !== 'undefined' ? require('./duel.js') : Duel;
        const double = typeof module !== 'undefined' ? require('./echo.js') : Echo;
        return (
            t?.version === 1 &&
            Number.isSafeInteger(t.seed) &&
            ['circuit', 'pit'].includes(t.type) &&
            Array.isArray(t.pair) &&
            t.pair.length === 2 &&
            t.pair.every((c) => c?.parts) &&
            Number.isInteger(t.venue) &&
            t.venue >= 1 &&
            t.venue <= 6 &&
            t.options &&
            (t.options.rules === undefined || [1, 2, 3, 4].includes(t.options.rules)) &&
            (t.options.echo === undefined ||
                (t.type === 'circuit' &&
                    ['Normal', 'Toxic', 'Volcanic', 'Cybernetic'].includes(t.options.echo) &&
                    t.options.donor?.parts?.Head?.element === t.options.echo)) &&
            (t.options.borrowed === undefined ||
                (t.options.echo && double.validPattern(t.options.borrowed))) &&
            engine.styles.includes(t.options.style) &&
            Number.isInteger(t.options.level) &&
            t.options.level >= 1 &&
            t.options.level <= 6 &&
            (t.options.difficulty === undefined ||
                (Number.isFinite(t.options.difficulty) && t.options.difficulty > 0)) &&
            (t.type !== 'pit' ||
                ([0, 1].includes(t.side) &&
                    engine.styles.includes(t.options.autoStyle) &&
                    Number.isSafeInteger(t.stake) &&
                    t.stake >= 10 &&
                    Array.isArray(t.odds) &&
                    t.odds.length === 2 &&
                    t.odds.every((n) => Number.isFinite(n) && n >= 1 && n <= 4))) &&
            Number.isInteger(t.frames) &&
            t.frames >= 0 &&
            t.frames <= 7200 &&
            Array.isArray(t.changes) &&
            t.changes.length <= 7200 &&
            t.changes.every(
                (x, i) =>
                    Array.isArray(x) &&
                    Number.isInteger(x[0]) &&
                    x[0] >= 0 &&
                    x[0] < t.frames &&
                    (!i || t.changes[i - 1]?.[0] < x[0]) &&
                    Number.isInteger(x[1]) &&
                    x[1] >= 0 &&
                    x[1] < (t.options.echo ? 512 : 256)
            )
        );
    }
    // A title film only needs ring data. Keep no live references, roster history,
    // graft ancestry or other save payloads. Settlement decides who won the title.
    static archive(t) {
        const o = t?.options;
        if (
            t?.type !== 'circuit' ||
            t.venue !== 6 ||
            o?.level !== 6 ||
            o.style !== 'Apex' ||
            o.autoStyle != null ||
            o.training ||
            !t.frames ||
            !FightTape.valid(t)
        )
            return null;
        const engine = typeof module !== 'undefined' ? require('./duel.js') : Duel;
        if (
            (o.reserve !== undefined && typeof o.reserve !== 'boolean') ||
            (o.memory != null && (typeof o.memory !== 'string' || !engine.memoryHint(o.memory))) ||
            (o.sequence != null && (typeof o.sequence !== 'string' || !/^[JK]{3}$/.test(o.sequence))) ||
            (o.fusion !== undefined && ![0, 1, 2, 3, 4, 5].includes(o.fusion)) ||
            (o.catalyst !== undefined && ![0, 1, 2, 3].includes(o.catalyst))
        )
            return null;
        const options = { level: 6, style: 'Apex' };
        for (const key of ['rules', 'reserve', 'memory', 'sequence', 'fusion', 'catalyst', 'difficulty']) {
            if (o[key] !== undefined) options[key] = o[key];
        }
        if (o.inheritance === null) options.inheritance = null;
        if (o.inheritance != null) {
            const { name, signature } = o.inheritance;
            if (
                typeof name !== 'string' ||
                !name.trim() ||
                name.length > 24 ||
                /[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(name) ||
                !['Phantom', 'Viper'].includes(signature)
            )
                return null;
            options.inheritance = { name, signature };
        }
        const pair = [FightTape.snapshot(t.pair[0]), FightTape.snapshot(t.pair[1])];
        if (!pair[0] || !pair[1]) return null;
        if (o.echo) {
            options.echo = o.echo;
            options.donor = FightTape.snapshot(o.donor);
            if (!options.donor) return null;
            if (o.borrowed) {
                const { record, times, signature } = o.borrowed;
                options.borrowed = { record: [...record], times: [...times] };
                if (signature) options.borrowed.signature = signature;
            }
        }
        const changes = [];
        for (const change of t.changes) {
            if (change?.length !== 2) return null;
            changes.push([change[0], change[1]]);
        }
        return {
            version: 1,
            seed: t.seed,
            type: 'circuit',
            pair,
            options,
            venue: 6,
            changes,
            frames: t.frames,
        };
    }
    static snapshot(c) {
        const { BodyPart, PART_TYPES, VALID_ORIGINS } =
            typeof module !== 'undefined' ? require('./genetics.js') : Genetics;
        if (
            typeof c?.id !== 'string' ||
            !c.id.trim() ||
            c.id.length > 80 ||
            typeof c.name !== 'string' ||
            !c.name.trim() ||
            c.name.length > 60 ||
            !VALID_ORIGINS.includes(c.origin)
        )
            return null;
        const parts = {};
        for (const slot of PART_TYPES) {
            const raw = c.parts?.[slot];
            if (!raw) return null;
            // A repaired or randomized part could change the winner on playback.
            const part = BodyPart.fromData(raw, slot, () => 0).toJSON();
            delete part.graft;
            if (Object.keys(part).some((key) => part[key] !== raw[key])) return null;
            parts[slot] = part;
        }
        return { id: c.id, name: c.name, origin: c.origin, parts };
    }
    // Keep both body snapshots, their loadouts and the opponent RNG, but never
    // point the practice recorder at the career's input history.
    static spar(t) {
        if (!FightTape.valid(t) || t.type !== 'circuit') return null;
        return { pair: t.pair, venue: t.venue, options: t.options, seed: t.seed };
    }
    // Read-only simulator for seeking. Uses the film's rules, not today's.
    static playback(t, onEvent) {
        const engine = typeof module !== 'undefined' ? require('./duel.js') : Duel;
        const league = typeof module !== 'undefined' ? require('./circuit.js') : Circuit;
        const body = typeof module !== 'undefined' ? require('./genetics.js').Creature : Creature;
        const reader = new FightTape('replay', null, null, null, null, t);
        const duel = new engine(...t.pair.map((c) => body.fromData(c)), {
            ...t.options,
            rules: t.options.rules ?? 1,
            rng: league.random(t.seed),
            onEvent,
        });
        if (duel.echo) duel.echo.donor = body.fromData(t.options.donor);
        return { reader, duel };
    }
    // Use the same test for the practice report and the suggested input.
    static corrected(turn, e, duel) {
        if (turn.kind === 'escape') {
            if (e.type === 'escape' && !['jab', 'heavy'].includes(duel.buffer?.key)) return 'Escape baited';
        } else if (turn.kind === 'switch') {
            if (e.type === 'hit' && !e.source && e.chase && e.move === turn.key && !e.armored)
                return 'Chase ' + turn.key + ' landed';
        } else if (turn.kind === 'grudge') {
            if (e.grudge && duel.grudgeReady && (e.type === 'parry' || e.type === 'evade'))
                return 'Stolen move countered';
        } else if (turn.kind === 'parry' && e.read === 'parry' && e.type === 'evade') return 'Twin palms dodged';
        else if (turn.kind === 'evade' && e.read === 'evade' && e.type === 'parry') return 'Sweep parried';
        return '';
    }

    // Pin a specific missed response in a loss. Record only a frame on which
    // the suggested tap is available. A replay keeps its original buttons,
    // cooldowns and hitstop, so a fixed offset from the hit is unreliable.
    static missedTurn(t) {
        if (!FightTape.spar(t) || !(t.options.rules >= 4)) return null;
        let missed = null, offer = null, attacking = false;
        const { reader, duel } = FightTape.playback(t, (e) => {
            if (e.type === 'windup') {
                attacking = !!e.chase;
                if (!attacking) offer = null;
            }
            if (!offer) return;
            const caught = attacking && ((e.type === 'parry' && e.source === 1) ||
                (e.type === 'evade' && e.source === 0));
            const hit = e.source === 1 && (e.type === 'hit' || e.type === 'break') && (e.read || e.grudge);
            if (caught || hit) missed = offer;
            if (caught || hit || e.type === 'whiff' || e.type === 'hit' || e.type === 'block') offer = null;
        });
        const [hero, rival] = duel.fighters;
        while (reader.tick < t.frames && duel.winner === null) {
            reader.step(duel, null, true);
            if (duel.hitstop || reader.tick >= t.frames) continue;
            const tick = reader.tick;
            if (hero.state === 'chase' && duel.chaseRead && hero.progress < 0.55) {
                const bait = !!duel.escapeReady;
                const key = bait ? 'guard' : duel.chaseRead === 'jab' ? 'heavy' : 'jab';
                if (!duel.buttons[key])
                    offer = { tick, key, kind: bait ? 'escape' : 'switch', label: bait ? 'Bait Escape' : 'Switch punches' };
            }
            const attack = rival.attack;
            if (rival.state !== 'windup' || !(attack?.read || attack?.grudge) ||
                rival.duration - rival.age > 0.12 || offer ||
                !['run', 'idle', 'guard'].includes(hero.state)) continue;
            const dodge = attack.read === 'parry' || (attack.grudge && duel.grudge.endsWith('Leg'));
            const key = dodge ? 'dodge' : 'guard';
            if (duel.buttons[key] || (dodge ? hero.dodgeCooldown : hero.guardCooldown || hero.state === 'guard'))
                continue;
            offer = { tick, key, kind: attack.grudge ? 'grudge' : attack.read, label: attack.grudge ? 'Counter the graft' : dodge ? 'Dodge the palms' : 'Parry the sweep' };
        }
        if (duel.winner !== 1 || !missed) return null;
        // The first tap replaces movement too. Holding ground can put a
        // punch out of reach. Prove the exact result on a disposable prefix.
        const prefix = FightTape.branch(t, missed.tick);
        let checking = false, worked = false;
        const trial = FightTape.playback(prefix, (e) => {
            if (checking) worked ||= FightTape.corrected(missed, e, trial.duel);
        });
        const sim = trial.duel;
        while (trial.reader.tick < missed.tick && sim.winner === null)
            trial.reader.step(sim, null, true);
        checking = true;
        for (let i = 0; i < 48 && !worked && sim.winner === null; i++) {
            sim.step(1 / 60, i === 0 ? { [missed.key]: true } : {});
        }
        return worked ? missed : null;
    }

    // A fixed jump may put the player in hitstun with no way to act. Seek
    // backward to a real decision, without clearing stun or changing inputs.
    // Explicit frame takeover and Retry moment bypass this search.
    static rewindPoint(t, fromTick = t?.frames) {
        if (
            !FightTape.spar(t) ||
            !t.frames ||
            !Number.isInteger(fromTick) ||
            fromTick < 0 ||
            fromTick > t.frames
        )
            return null;
        const target = Math.max(0, fromTick - 300);
        if (!target) return 0;
        const { reader, duel } = FightTape.playback(t);
        const [hero, rival] = duel.fighters;
        let clear = 0,
            buffered = 0;
        while (reader.tick < target && duel.winner === null) {
            reader.step(duel, null, true);
            if (duel.winner !== null || duel.hitstop > 0 || hero.state === 'hurt') continue;
            const warning = rival.state === 'windup' ? rival.duration - rival.age : Infinity;
            if (warning <= 1 / 60) continue;
            if (['idle', 'run', 'guard'].includes(hero.state)) clear = reader.tick;
            // Holding attack can chain recovery directly into the next windup
            // for the entire fight. A fresh defensive tap can replace it here.
            else if (
                ['strike', 'special', 'dodge'].includes(hero.state) &&
                hero.duration - hero.age < 0.08 &&
                warning > 0.15
            )
                buffered = reader.tick;
        }
        // A double can be summoned mid-swing, but it cannot stagger an
        // incoming attack. Try that input on the disposable simulation.
        // If we take a hit before control returns, offer an earlier choice.
        if (
            reader.tick === target &&
            clear !== target &&
            !duel.hitstop &&
            hero.state !== 'hurt' &&
            duel.echo?.ready &&
            !duel.buttons.echo &&
            duel.winner === null
        ) {
            const hp = hero.hp;
            for (let i = 0; i < 90; i++) {
                duel.step(1 / 60, { echo: i === 0, guard: true });
                if (hero.hp < hp || hero.state === 'hurt' || duel.winner === 1) break;
                if (duel.winner === 0 || ['idle', 'run', 'guard'].includes(hero.state)) return target;
            }
        }
        return buffered > clear + 60 ? buffered : clear;
    }
    // The first live input owns tick itself. Replaying the prefix restores
    // the previous held buttons as well as the opponent and Echo clocks.
    static branch(t, tick) {
        if (
            t?.type !== 'circuit' ||
            !Number.isInteger(tick) ||
            tick < 0 ||
            !FightTape.valid(t) ||
            tick >= t.frames
        )
            return null;
        const changes = t.changes.filter(([frame]) => frame < tick);
        return structuredClone({ ...t, frames: tick, changes });
    }
    constructor(type, pair, options, venue, spec, saved) {
        this.tape = saved || {
            version: 1,
            seed: type === 'spar' ? spec.seed : Math.floor(Math.random() * 2147483646) + 1,
            type,
            pair: pair.map((c) => c.toJSON()),
            options,
            venue,
            changes: [],
            frames: 0,
            side: spec.side,
            stake: spec.stake,
            odds: spec.odds,
        };
        this.tick = 0;
        this.mask = 0;
        this.index = 0;
        this.lag = 0;
        this.speed = 1;
    }
    step(duel, input, watching = false) {
        const t = this.tape;
        if (watching) {
            if (this.tick >= t.frames) return;
            if (t.changes[this.index]?.[0] === this.tick) this.mask = t.changes[this.index++][1];
            input = {};
            FightTape.keys.forEach((k, i) => {
                if (this.mask & (1 << i)) input[k] = true;
            });
        } else {
            const bits = FightTape.keys.reduce(
                (n, k, i) => (input[k] && (k !== 'echo' || t.options.echo) ? n | (1 << i) : n),
                0
            );
            if (bits !== this.mask) {
                this.mask = bits;
                t.changes.push([this.tick, bits]);
            }
            t.frames++;
        }
        this.tick++;
        if (input.boost && t.type === 'pit') {
            const f = duel.fighters[t.side];
            f.meter = Math.min(100, f.meter + 60);
        }
        duel.step(1 / 60, input);
    }
}
if (typeof module !== 'undefined') module.exports = FightTape;
