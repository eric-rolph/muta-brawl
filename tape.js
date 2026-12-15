// Compact input changes at 60 Hz + seeded opponent decisions. The same timeline
// drives live play, resuming an interrupted fight, and footage in the record book.
class FightTape {
    static keys = ['left', 'right', 'jab', 'heavy', 'guard', 'dodge', 'special', 'boost'];
    static valid(t) {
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
            Duel.styles.includes(t.options.style) &&
            Number.isInteger(t.options.level) &&
            t.options.level >= 1 &&
            t.options.level <= 6 &&
            (t.options.difficulty === undefined ||
                (Number.isFinite(t.options.difficulty) && t.options.difficulty > 0)) &&
            (t.type !== 'pit' ||
                ([0, 1].includes(t.side) &&
                    Duel.styles.includes(t.options.autoStyle) &&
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
                    (!i || t.changes[i - 1][0] < x[0]) &&
                    Number.isInteger(x[1]) &&
                    x[1] >= 0 &&
                    x[1] < 256
            )
        );
    }
    constructor(type, pair, options, venue, spec, saved) {
        this.tape = saved || {
            version: 1,
            seed: Math.floor(Math.random() * 2147483646) + 1,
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
            const bits = FightTape.keys.reduce((n, k, i) => (input[k] ? n | (1 << i) : n), 0);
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
