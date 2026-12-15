const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');
const FightTape = require('../tape.js');

// No injected combat events, meter changes or hand-positioned fighters.
// The saved fighters, seed and actual button edges must reproduce the loss.
function record(options, controls = () => ({}), seed = 1) {
    const rng = Circuit.random(13);
    const pair = ['Hero', 'Rival'].map((name) => new Creature(name, false, 'Normal', { rng }));
    const settings = { style: 'Sentinel', rules: 4, level: 3, reserve: true, ...options };
    const film = new FightTape('circuit', pair, settings, settings.level, {});
    film.tape.seed = seed;
    const events = [];
    const duel = new Duel(...pair, {
        ...settings,
        rng: Circuit.random(seed),
        onEvent: (e) => events.push({ ...e, tick: film.tick }),
    });
    while (duel.winner === null && film.tick < 7200) film.step(duel, controls(duel));
    assert.notEqual(duel.winner, null);
    return { tape: JSON.parse(JSON.stringify(film.tape)), winner: duel.winner, events };
}

function tap(tape, turn) {
    const prefix = FightTape.branch(tape, turn.tick);
    const events = [];
    const { reader, duel } = FightTape.playback(prefix, (e) => events.push(e));
    while (reader.tick < turn.tick) reader.step(duel, null, true);
    const before = duel.fighters.map((f) => f.hp);
    assert.ok(!duel.buttons[turn.key], 'The hinted input needs a fresh edge');
    events.length = 0;
    // The first live frame belongs to the player. Tap once, then release.
    reader.step(duel, { [turn.key]: true });
    for (let i = 0; i < 44 && duel.winner === null; i++) reader.step(duel, {});
    return { duel, events, before, turn };
}

function takeover(loss, key) {
    const { tape } = loss;
    assert.equal(loss.winner, 1);
    const original = structuredClone(tape);
    const turn = FightTape.missedTurn(tape);
    assert.equal(turn?.key, key);
    assert.deepEqual(FightTape.missedTurn(tape), turn);
    const result = tap(tape, turn);
    assert.deepEqual(tape, original);
    return result;
}

function repeatJab(duel) {
    if (duel.canChase) return { dodge: true };
    if (duel.fighters[0].state === 'chase') return { jab: true };
    return { heavy: true };
}

test('switching a repeated Chase jab to the suggested heavy turns a 2 HP loss into a win', () => {
    const loss = record({ difficulty: 1.2 }, repeatJab);
    const { duel, events, before, turn } = takeover(loss, 'heavy');
    assert.deepEqual(before, [2, 6]);
    assert.ok(loss.events.some((e) => e.tick > turn.tick && e.type === 'chaseRead' && e.move === 'jab'));
    assert.ok(events.some((e) => e.type === 'hit' && e.move === 'heavy' && e.chase));
    assert.equal(duel.winner, 0);
});

test('a repeated Chase heavy can be replaced with one fresh jab at the suggested frame', () => {
    const repeatHeavy = (duel) => (duel.canChase ? { dodge: true } : { heavy: true });
    const loss = record({ difficulty: 1.2 }, repeatHeavy, 6);
    const { events, turn } = takeover(loss, 'jab');
    assert.ok(loss.events.some((e) => e.tick > turn.tick && e.type === 'chaseRead' && e.move === 'heavy'));
    assert.ok(events.some((e) => e.type === 'hit' && e.move === 'jab' && e.chase));
});

test('the suggested guard tap baits Escape instead of losing a jab to the parry', () => {
    const loss = record({}, repeatJab);
    const { duel, events, before, turn } = takeover(loss, 'guard');
    assert.ok(loss.events.some((e) => e.tick > turn.tick && e.type === 'parry' && e.source === 1));
    assert.ok(events.some((e) => e.type === 'escape'));
    assert.ok(!events.some((e) => e.chase || e.type === 'parry'));
    assert.equal(duel.fighters[0].hp, before[0]);
    assert.ok(duel.fighters[1].openFor > 0);
});

for (const [slot, key, event] of [
    ['RightArm', 'guard', 'parry'],
    ['RightLeg', 'dodge', 'evade'],
]) {
    test(slot + ' hint defeats the same stolen attack that hit on the original tape', () => {
        const loss = record({ elite: true, grudge: slot });
        const { duel, events, before, turn } = takeover(loss, key);
        assert.ok(loss.events.some((e) => e.tick > turn.tick && e.grudge && e.type === 'hit'));
        assert.ok(events.some((e) => e.grudge && e.type === event));
        assert.equal(duel.fighters[0].hp, before[0]);
        assert.equal(duel.grudgeReady, true);
    });
}

for (const [habit, key, event] of [
    ['guard', 'dodge', 'evade'],
    ['dodge', 'guard', 'parry'],
]) {
    test('switching from ' + habit + ' to ' + key + ' counters the recorded habit read', () => {
        const loss = record({ style: 'Slugger', elite: true, difficulty: 1.14 }, (duel) => {
            const rival = duel.fighters[1];
            return !duel.answered && rival.state === 'windup' && rival.progress > 0.8
                ? { [habit]: true }
                : {};
        });
        const { duel, events, before, turn } = takeover(loss, key);
        assert.ok(loss.events.some((e) => e.tick > turn.tick && e.type === 'hit' && e.read));
        assert.ok(events.some((e) => e.type === event && e.source === Number(event === 'evade')));
        assert.equal(duel.fighters[0].hp, before[0]);
    });
}

test('wins with real missed responses, old losses and unfinished tapes receive no hint', () => {
    const won = record({ style: 'Slugger' }, repeatJab);
    assert.equal(won.winner, 0);
    assert.ok(won.events.some((e) => e.type === 'chaseRead'));
    assert.equal(FightTape.missedTurn(won.tape), null);
    const legacy = record({ elite: true, rules: 3 });
    assert.equal(legacy.winner, 1);
    assert.equal(FightTape.missedTurn(legacy.tape), null);
    const { tape } = record({ elite: true, grudge: 'RightArm' });
    assert.equal(FightTape.missedTurn(FightTape.branch(tape, tape.frames - 1)), null);
});

for (const [grudge, seed, tick, reason] of [
    ['LeftArm', 49, 92, 'stopping the approach makes the jab miss instead of parrying'],
    ['Tail', 22, 2215, 'the lethal strike resolves before the next input'],
]) {
    test('withholds the guard hint when ' + reason, () => {
        const rng = Circuit.random(seed);
        const controls = () => {
            if (rng() < 0.09) return { dodge: true };
            return rng() < 0.09 ? { guard: true } : {};
        };
        const loss = record({ elite: true, difficulty: 1.368, style: 'Slugger', grudge }, controls, seed);
        assert.equal(loss.winner, 1);
        assert.ok(
            loss.events.some((e) => e.grudge && e.type === 'hit' && e.tick > tick && e.tick <= tick + 8)
        );
        const failed = tap(loss.tape, { tick, key: 'guard' });
        assert.ok(!failed.duel.grudgeReady);
        if (grudge === 'Tail') assert.equal(failed.duel.winner, 1);
        else assert.ok(failed.events.some((e) => e.type === 'whiff' && e.move === 'jab'));
        assert.equal(FightTape.missedTurn(loss.tape), null);
    });
}
