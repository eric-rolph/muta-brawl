// One non-colliding double. It shares the ring's fixed clock and the player's
// meter, but has no AI, hurtbox, hitstun, combo counter or source of randomness.
class Echo {
    static cost = 40;
    static window = 1.4;
    static signatures = {
        Viper: {
            name: 'Acid Wake',
            description: '0.75s warning · Trap their position for 10 damage through guard.',
            radius: 160,
            color: '#b7f53a',
            damage: 10,
        },
        Phantom: {
            name: 'Ghost Step',
            description: '0.75s warning · Vault and slash a wider lane for 14 damage. Guard stops it.',
            radius: 210,
            color: '#d77dff',
            damage: 14,
        },
    };
    static traits = {
        Normal: {
            name: 'Mend',
            description: 'Heal 20 HP. Excess becomes a shield.',
            amount: 20,
            boosted: 30,
        },
        Toxic: {
            name: 'Blight',
            description: 'Add 24 poison damage over 4 seconds.',
            amount: 24,
            boosted: 36,
        },
        Volcanic: {
            name: 'Rupture',
            description: 'Deal 18 extra damage immediately.',
            amount: 18,
            boosted: 27,
        },
        Cybernetic: { name: 'Siphon', description: 'Steal up to 35 meter.', amount: 35, boosted: 52 },
    };

    static boosted(creature, element, move) {
        const key = move === 'jab' ? 'LeftArm' : move === 'heavy' ? 'RightArm' : null;
        const arm = key && creature?.parts?.[key];
        return !!arm && !arm.isSevered && arm.element === element;
    }

    static validPattern(pattern) {
        if (!pattern) return false;
        const { record, times, signature } = pattern;
        if (signature !== undefined && signature !== 'Viper' && signature !== 'Phantom') return false;
        if (!Array.isArray(record) || !Array.isArray(times)) return false;
        if (!record.length || record.length > 3 || record.length !== times.length) return false;
        for (let i = 0; i < record.length; i++) {
            if (record[i] !== 'jab' && record[i] !== 'heavy') return false;
            const time = times[i];
            if (!Number.isFinite(time) || time < 0 || time > 61 || (i && time <= times[i - 1])) return false;
        }
        return true;
    }

    static playback({ record, times, signature }) {
        // Retain the attack rhythm, compressing long pauses. Leave enough
        // room for the next windup after a very fast or interrupted attack.
        const beats = [];
        for (let i = 0; i < record.length; i++) {
            // Replace the final beat. The copy recovers for a tenth of a
            // second, then shows the complete tell even on very fast clips.
            if (i === record.length - 1 && (signature === 'Viper' || signature === 'Phantom')) {
                const windup = 0.75;
                const impact = (i ? beats[i - 1].impact + 0.1 : 0) + windup;
                beats.push({ move: record[i], windup, impact, signature });
                continue;
            }
            const windup = record[i] === 'jab' ? 0.13 : 0.23;
            const gap = i ? Math.max(0.32, Math.min(0.85, times[i] - times[i - 1])) : 0;
            const impact = i ? beats[i - 1].impact + gap : 0.23 + windup;
            beats.push({ move: record[i], windup, impact });
        }
        return beats;
    }

    constructor(player, element, pattern) {
        this.player = player;
        this.element = element;
        this.borrowed = Echo.validPattern(pattern);
        this.signature = this.borrowed ? pattern.signature : undefined;
        this.record = this.borrowed ? [...pattern.record] : [];
        this.times = this.borrowed ? [...pattern.times] : [];
        this.rivalRecord = [];
        this.rivalTimes = [];
        this.active = true;
        this.spent = this.reacted = this.pending = false;
        this.mark = 0;
        this.ghost = null;
    }

    get ready() {
        return (
            this.active &&
            !this.spent &&
            this.record.length > 0 &&
            this.player.meter >= Echo.cost &&
            this.player.hp > 0
        );
    }

    // Explain the decisive beat even when it was buried under a hit effect.
    get recap() {
        if (!this.spent) return '';
        const why = { guard: 'blocked', evade: 'dodged', range: 'out of range', armor: 'stopped by armor' };
        if (this.signature) {
            const { name, damage } = Echo.signatures[this.signature];
            if (!this.finale) return name + ' · Bout ended before impact';
            if (this.finale !== 'hit') return name + ' · ' + why[this.finale];
            if (this.savedLink && this.reacted) return name + ' rescued the link · ' + damage + ' damage';
            return name + ' · ' + damage + ' damage' + (this.reacted ? '' : ' · No follow-up');
        }
        if (this.reacted) return '';
        if (this.didMark) return 'Echo marked · Follow with a clean hit within 1.4s';
        if (this.lastMiss) return 'Echo ' + why[this.lastMiss] + ' · Try after a stagger';
        if (this.cursor) return 'Echo · Knockout';
        return 'Bout ended before Echo connected';
    }

    get warning() {
        return this.ghost?.warning || null;
    }

    remember(move, time, rival) {
        if (move !== 'jab' && move !== 'heavy') return;
        // Continue scouting the rival even after the player's copy has faded.
        if (!rival && (this.spent || this.borrowed)) return;
        const record = rival ? this.rivalRecord : this.record;
        const times = rival ? this.rivalTimes : this.times;
        record.push(move);
        times.push(time);
        if (record.length > 3) {
            record.shift();
            times.shift();
        }
    }

    cast(ring) {
        const [hero, foe] = ring.fighters;
        this.spent = true;
        hero.meter -= Echo.cost;
        // Commit to the current line. A close summon vaults to the other side
        // when there is room. Neither the copy nor its reach tracks a retreat.
        const facing = hero.x < foe.x ? 1 : -1;
        const distance = Math.abs(foe.x - hero.x);
        const farEdge = facing > 0 ? 1080 - foe.x : foe.x - 120;
        const cross =
            (distance <= 330 && farEdge >= 145) || (this.signature === 'Phantom' && this.record.length === 1);
        const anchor = cross
            ? foe.x + facing * Math.min(225, farEdge)
            : hero.x + facing * Math.min(224, distance - 218);
        this.origin = hero.x;
        this.anchor = Math.max(120, Math.min(1080, anchor));
        this.direction = cross ? -facing : facing;
        this.cross = cross;
        this.age = 0;
        this.cursor = 0;
        this.beats = Echo.playback(this);
        this.ghost = {
            creature: hero.creature,
            x: hero.x,
            y: 0,
            facingRight: facing > 0,
            state: 'run',
            move: null,
            heavy: false,
            progress: 0,
            alpha: 0,
        };
        ring.event('echoCast', hero, { element: this.element, move: null, cross });
    }

    emit(ring, type, move, extra = {}) {
        const foe = ring.fighters[1];
        ring.event(type, this.player, {
            element: this.element,
            x: foe.x,
            y: foe.y - 140,
            move,
            ...extra,
        });
    }

    windupSignature(ring, beat, time) {
        const g = this.ghost;
        const { signature, move, windup, impact } = beat;
        const phantom = signature === 'Phantom';
        if (!g.warning) {
            const foe = ring.fighters[1];
            const { name, radius, color } = Echo.signatures[signature];
            g.signature = signature;
            g.takeoff = g.x;
            // Acid pins the rival's current position. Ghost Step jumps across
            // them and slashes back into the ring from its fixed landing point.
            if (phantom) {
                this.direction = g.x < foe.x ? -1 : 1;
                this.anchor = Math.max(60, Math.min(1140, foe.x - this.direction * radius));
            }
            const x = phantom ? this.anchor + this.direction * radius : foe.x;
            g.warning = {
                signature,
                name,
                x,
                radius,
                color,
                direction: this.direction,
                duration: windup,
                progress: 0,
            };
            this.emit(ring, 'echoWarning', move, { ...g.warning, y: 0 });
        }
        const p = (g.warning.progress = Math.max(0, Math.min(1, 1 - (impact - time) / windup)));
        const flight = phantom ? 0.6 : 0.32;
        g.move = move;
        g.heavy = true;
        if (p < flight) {
            const u = (g.progress = p / flight);
            g.state = 'run';
            g.facingRight = this.anchor > g.takeoff;
            g.x = g.takeoff + (this.anchor - g.takeoff) * u;
            g.y = -(phantom ? 145 : this.cursor ? 0 : this.cross ? 94 : 27) * Math.sin(u * Math.PI);
        } else {
            g.state = 'windup';
            g.facingRight = this.direction > 0;
            g.y = 0;
            g.progress = (p - flight) / (1 - flight);
            g.x = this.anchor + this.direction * 44 * g.progress ** 2;
        }
    }

    strike(ring, move, warning) {
        const foe = ring.fighters[1];
        const distance = (foe.x - this.ghost.x) * this.direction;
        const heavy = move === 'heavy';
        const details = warning
            ? {
                  signature: warning.signature,
                  name: warning.name,
                  laneX: warning.x,
                  radius: warning.radius,
                  direction: warning.direction,
              }
            : {};
        const outOfRange = warning
            ? Math.abs(foe.x - warning.x) > warning.radius
            : distance < -20 || distance > (heavy ? 305 : 245);
        let reason;
        if (ring.hazard || foe.armor) reason = 'armor';
        else if (foe.invincible > 0) reason = 'evade';
        else if (outOfRange) reason = 'range';
        else if (foe.state === 'guard' && warning?.signature !== 'Viper') reason = 'guard';
        if (warning) {
            this.finale = reason || 'hit';
            this.savedLink = !reason && !this.reacted && !this.mark && this.record.length > 1;
        }
        if (reason) {
            this.lastMiss = reason;
            return this.emit(ring, 'echoMiss', move, { reason, x: this.ghost.x, ...details });
        }

        // Never stagger or displace the opponent. Even three heavies cannot
        // interrupt a counter, and only a real follow-up can cash in the mark.
        const damage = warning ? Echo.signatures[warning.signature].damage : heavy ? 8 : 4;
        ring.damage(foe, damage);
        this.emit(ring, 'echoStrike', move, { damage, ...details });
        if (!this.reacted && foe.hp > 0) {
            this.didMark = true;
            const fresh = this.mark <= 0;
            this.mark = Echo.window;
            if (fresh) this.emit(ring, 'echoMark', move, { duration: this.mark, ...details });
        }
    }

    confirm(ring, move) {
        if (!this.mark || this.reacted) return;
        this.reacted = true;
        this.mark = 0;
        const [hero, foe] = ring.fighters;
        const trait = Echo.traits[this.element];
        const boosted = Echo.boosted(hero.creature, this.element, move);
        let amount = boosted ? trait.boosted : trait.amount;
        const details = {};
        switch (this.element) {
            case 'Normal':
                details.heal = Math.min(amount, hero.maxHp - hero.hp);
                details.shield = amount - details.heal;
                hero.shield += details.shield;
                ring.heal(hero, details.heal);
                break;
            case 'Toxic':
                foe.blight = amount / 6;
                break;
            case 'Volcanic':
                ring.damage(foe, amount);
                break;
            case 'Cybernetic':
                amount = Math.min(amount, foe.meter);
                foe.meter -= amount;
                ring.charge(hero, amount);
                break;
        }
        this.emit(ring, 'echoReact', move, { name: trait.name, boosted, amount, ...details });
    }

    tick(ring, dt) {
        this.mark = Math.max(0, this.mark - dt);
        if (this.pending) {
            this.pending = false;
            if (this.ready) this.cast(ring);
        }
        const g = this.ghost;
        if (!g) return;
        const t = (this.age += dt);
        const timeLeft = this.beats[this.beats.length - 1].impact + 0.34 - t;
        if (timeLeft <= 0) {
            this.ghost = null;
            return;
        }
        g.alpha = Math.min(1, t / 0.09, timeLeft / 0.16);
        const beat = this.beats[this.cursor];
        if (beat?.signature && t + 1e-9 >= beat.impact - beat.windup) {
            this.windupSignature(ring, beat, t);
            if (t + 1e-9 >= beat.impact) {
                g.state = 'strike';
                g.progress = 0;
                this.cursor++;
                const warning = g.warning;
                g.warning = null;
                this.strike(ring, beat.move, warning);
            }
            return;
        }
        if (t < 0.23) {
            const u = (g.progress = t / 0.23);
            g.x = this.origin + (this.anchor - this.origin) * u;
            g.y = -(this.cross ? 94 : 27) * Math.sin(u * Math.PI);
            return;
        }
        g.y = 0;
        g.facingRight = this.direction > 0;
        const prior = this.beats[this.cursor - 1];
        if (beat && t >= beat.impact - beat.windup) {
            g.move = beat.move;
            g.heavy = beat.move === 'heavy';
            g.state = 'windup';
            g.progress = Math.min(1, 1 - (beat.impact - t) / beat.windup);
            g.x = this.anchor + this.direction * (g.heavy ? 44 : 25) * g.progress ** 2;
            if (t >= beat.impact) {
                g.state = 'strike';
                g.progress = 0;
                this.cursor++;
                this.strike(ring, beat.move);
            }
        } else if (prior && t - prior.impact < 0.18) {
            g.progress = (t - prior.impact) / 0.18;
            g.x = this.anchor + this.direction * (g.heavy ? 44 : 25) * (1 - g.progress);
        } else {
            g.state = 'idle';
            g.x = this.anchor;
            g.progress = 0;
            g.move = null;
            g.heavy = false;
        }
    }
}
if (typeof module !== 'undefined') module.exports = Echo;
else window.Echo = Echo;
