const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');
const FightTape = require('../tape.js');

function pair() {
    const rng = Circuit.random(71);
    return ['Scout', 'Coach'].map((name) => new Creature(name, false, 'Normal', { rng }));
}

function jab({ speed = 1, reverse = false, miss = false, rules = Duel.currentRules } = {}) {
    const events = [];
    const duel = new Duel(...pair(), { training: true, rules, onEvent: (e) => events.push(e) });
    const [hero, rival] = duel.fighters;
    hero.speed = speed;
    hero.x = reverse ? 700 : 500;
    rival.x = miss ? 825 : reverse ? 500 : 700;
    // Holding away permits a deliberate whiff just outside jab range.
    duel.step(1 / 60, { jab: true, left: miss });
    for (let i = 0; i < 20 && hero.state === 'windup'; i++) duel.step(1 / 60);
    assert.equal(events.at(-1).type, miss ? 'whiff' : 'hit');
    if (!miss) assert.ok(duel.hitstop > 0);
    return { hero, rival, events, duel };
}

function advance(duel, frames, buttons = {}) {
    for (let n = 0; n < frames; n++) duel.step(1 / 60, buttons);
}

const attacks = (events) => events.filter((e) => e.type === 'windup').map((e) => e.move);

test('a single jab or heavy tapped during contact starts once, on the same frame as holding', () => {
    for (const speed of [0.87 * 0.9, 1, 1.14 * 1.16]) {
        for (const move of ['jab', 'heavy']) {
            const tap = jab({ speed });
            const hold = jab({ speed });
            for (let i = 0; i < 24; i++) {
                tap.duel.step(1 / 60, { [move]: i === 0 });
                hold.duel.step(1 / 60, { [move]: true });
                assert.deepEqual(attacks(tap.events), attacks(hold.events));
                if (hold.hero.state === 'windup') break;
            }
            assert.deepEqual(attacks(tap.events), ['jab', move]);
            advance(tap.duel, 65);
            assert.deepEqual(attacks(tap.events), ['jab', move]);
        }
    }
});

test('a later guard tap replaces the follow-up and parries at the existing jab cancel point', () => {
    const { duel, hero, events } = jab();
    const hold = jab();
    advance(duel, 1, { heavy: true });
    advance(duel, 1, { guard: true });
    advance(hold.duel, 2, { guard: true });
    for (let i = 0; i < 12 && !hold.hero.parry; i++) {
        advance(duel, 1);
        advance(hold.duel, 1, { guard: true });
        assert.equal(hero.parry, hold.hero.parry);
    }
    assert.ok(hero.parry > 0);
    advance(duel, 40);
    assert.deepEqual(attacks(events), ['jab']);
    assert.equal(hero.state, 'idle');
});

test('a missed jab keeps its full recovery and cannot store an early follow-up', () => {
    for (const key of ['heavy', 'guard', 'dodge']) {
        const { duel, hero, events } = jab({ miss: true });
        advance(duel, 1, { [key]: true });
        advance(duel, 10);
        assert.equal(hero.state, 'strike');
        advance(duel, 12);
        assert.deepEqual(attacks(events), ['jab']);
        assert.equal(hero.parry, 0);
        assert.equal(hero.dodgeCooldown, 0);
    }
});

test('old combat rules still drop a brief attack or guard input at first contact', () => {
    for (const rules of [1, 2, 3]) {
        for (const key of ['jab', 'heavy', 'guard']) {
            const { duel, hero, events } = jab({ rules });
            advance(duel, 1, { [key]: true });
            advance(duel, 17);
            assert.deepEqual(attacks(events), ['jab']);
            assert.equal(hero.guardCooldown, 0);
        }
    }
});

test('a buffered dodge remembers the last deliberate direction, including a late touch roll', () => {
    for (const reverse of [false, true]) {
        const toward = reverse ? 'left' : 'right';
        const away = reverse ? 'right' : 'left';
        for (const [first, next, cross] of [
            [{ [toward]: true }, {}, true],
            [{}, { [toward]: true }, true],
            [{ [toward]: true }, { [away]: true }, false],
            [{}, {}, false],
        ]) {
            const { duel, hero, rival, events } = jab({ reverse });
            advance(duel, 1, { dodge: true, ...first });
            advance(duel, 1, next);
            advance(duel, 35);
            assert.equal(hero.x > rival.x, reverse !== cross);
            assert.equal(events.filter((e) => e.type === 'dodge').length, 1);
        }
    }
});

test('recording, replay and takeover retain the original dodge rules even without a rules field', () => {
    for (const rules of [undefined, 1, 2, 3, 4]) {
        const fighters = pair();
        const options = { training: true, level: 1, style: 'Slugger' };
        if (rules !== undefined) options.rules = rules;
        const film = new FightTape('circuit', fighters, options, 1, {});
        film.tape.seed = 23;
        const live = new Duel(...fighters, { ...options, rng: Circuit.random(film.tape.seed) });
        const [hero, rival] = live.fighters;
        while (film.tick < 90 && rival.x - hero.x > 220) film.step(live, {});
        film.step(live, { jab: true });
        while (film.tick < 110 && hero.state === 'windup') film.step(live, {});
        assert.ok(live.hitstop > 0);
        film.step(live, { dodge: true, right: true });
        film.step(live, {});
        const fork = film.tick;
        for (let i = 0; i < 35; i++) film.step(live, {});
        assert.equal(hero.x > rival.x, rules === 4);
        const saved = JSON.parse(JSON.stringify(film.tape));
        for (const tape of [saved, FightTape.branch(saved, fork)]) {
            assert.ok(FightTape.valid(tape));
            const { reader, duel } = FightTape.playback(tape);
            assert.equal(duel.rules, rules ?? 1);
            while (reader.tick < tape.frames) reader.step(duel, null, true);
            while (reader.tick < saved.frames) reader.step(duel, {});
            assert.deepEqual(
                duel.fighters.map((f) => f.x),
                live.fighters.map((f) => f.x)
            );
        }
    }
});
