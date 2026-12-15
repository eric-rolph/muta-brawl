const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature } = require('../genetics.js');
const Duel = require('../duel.js');
const Circuit = require('../circuit.js');

// Hold off unrelated AI attacks during setup. Teach the read with an actual
// launch and Chase, then restore the brain before making the second decision.
function rematch(first, options = {}, { meter = 60, frenzy = false, echo = false } = {}) {
    const rng = Circuit.random(31);
    const pair = ['Hero', 'Rival'].map((name) => new Creature(name, false, 'Normal', { rng }));
    const events = [];
    const duel = new Duel(...pair, {
        rules: 4,
        level: 3,
        style: 'Sentinel',
        reserve: true,
        rng,
        ...options,
        onEvent: (e) => events.push(e),
    });
    const [hero, rival] = duel.fighters;
    hero.x = 260;
    rival.x = 470;
    rival.meter = 60;
    duel.think = () => {};
    function run(frames, input = {}) {
        for (let i = 0; i < frames; i++) duel.step(1 / 60, input);
    }
    function launch(callEcho = false) {
        run(1, { heavy: true });
        if (callEcho) run(1, { echo: true });
        for (let i = 0; i < 60 && !duel.canChase; i++) run(1);
        assert.ok(duel.canChase);
    }
    function dash(move) {
        run(1, { dodge: true });
        if (move) run(1, { [move]: true });
    }
    launch();
    const gained = rival.meter - 60;
    assert.ok(!duel.escapeReady, 'meter alone cannot predict the first Chase');
    dash(first);
    run(80);
    assert.ok(events.some((e) => e.type === 'hit' && e.chase && e.move === first));
    assert.ok(!events.some((e) => e.type === 'escapeReady'));
    events.length = 0;
    // Include the launcher's own meter gain in the threshold under test.
    rival.meter = meter - gained;
    if (frenzy) rival.hp = Math.floor(rival.maxHp / 2) + 1;
    launch(echo);
    delete duel.think;
    return { duel, hero, rival, run, dash, events };
}

const moves = ['jab', 'heavy'];
for (const [style, response, defense] of [
    ['Sentinel', 'parry', 'parry'],
    ['Viper', 'dodge', 'evade'],
]) {
    test(style + ' reads only the repeated Chase finisher with 59 meter', () => {
        for (const first of moves)
            for (const next of moves) {
                const { duel, rival, dash, run, events } = rematch(first, { style }, { meter: 59 });
                assert.equal(rival.meter, 59);
                assert.equal(duel.chaseRead, first);
                assert.equal(duel.chaseResponse, response);
                assert.ok(!duel.escapeReady);
                dash(next);
                run(48);
                const read = events.find((e) => e.type === 'chaseRead');
                if (first === next) {
                    assert.equal(read.response, response);
                    assert.equal(read.move, next);
                    assert.ok(events.some((e) => e.type === defense && e.move === next));
                } else {
                    assert.equal(read, undefined);
                    assert.equal(duel.chaseRead, next);
                }
                assert.equal(
                    events.some((e) => e.type === 'hit' && e.chase),
                    first !== next
                );
                assert.ok(!events.some((e) => e.type === 'escape' || e.type === 'escapeReady'));
            }
    });

    test(style + ' quotes its escape at 60 but cannot spend if the player declines', () => {
        const { duel, rival, hero, run, events } = rematch('jab', { style });
        assert.equal(duel.escapeReady, response);
        assert.equal(events.find((e) => e.type === 'escapeReady').response, response);
        const before = hero.meter;
        run(26);
        assert.ok(!duel.canChase && !duel.escapeReady);
        assert.equal(rival.meter, 60);
        assert.equal(hero.meter, before);
        assert.ok(!events.some((e) => e.type === 'escape' || e.type === 'chase'));
    });

    test(style + ' commits against either eager punch and can be baited with an empty dash', () => {
        for (const move of [...moves, null]) {
            const { duel, rival, hero, run, dash, events } = rematch('heavy', { style });
            const before = hero.meter;
            const health = rival.hp;
            dash(move);
            run(12);
            assert.equal(hero.state, 'chase');
            assert.equal(duel.escapeReady, response);
            assert.equal(hero.meter, before - 25);
            assert.equal(rival.meter, 0);
            run(42);
            const escapes = events.filter((e) => e.type === 'escape');
            assert.equal(escapes.length, 1);
            assert.equal(escapes[0].response, response);
            assert.equal(escapes[0].cost, 60);
            assert.equal(duel.chaseRead, null);
            assert.equal(rival.hp, health);
            if (move) {
                assert.ok(events.some((e) => e.type === defense && e.move === move));
                assert.ok(!rival.openFor);
            } else {
                assert.ok(rival.openFor > 0.5 && !rival.parry && !rival.invincible);
                assert.equal(rival.meter, 0);
                const start = events.length;
                run(1, { heavy: true });
                run(36);
                const punish = events.slice(start).find((e) => e.type === 'hit');
                assert.equal(punish.move, 'heavy');
                assert.equal(punish.source, 0);
                assert.ok(!punish.chase && rival.hp < health);
            }
        }
    });
}

test('standard early bouts and Rookie rivals do not learn the Chase response', () => {
    for (const options of [
        { level: 1 },
        { level: 2 },
        { difficulty: 0.75 },
        { difficulty: 0.855, elite: true },
    ]) {
        const { duel, dash, run, events } = rematch('jab', options);
        assert.ok(!duel.chaseRead && !duel.escapeReady);
        dash('jab');
        run(48);
        assert.ok(events.some((e) => e.type === 'hit' && e.chase));
    }
    assert.equal(rematch('jab', { level: 2, elite: true }).duel.escapeReady, 'parry');
});

test('Apex saves the newly filled meter for the frenzy opener', () => {
    const { duel, rival, events } = rematch('jab', { style: 'Apex', level: 6 }, { frenzy: true });
    assert.equal(rival.phase, 2);
    assert.equal(rival.meter, 100);
    assert.equal(duel.chaseResponse, 'dodge');
    assert.ok(!duel.escapeReady && !events.some((e) => e.type === 'escapeReady'));
});

test('a Siphon confirmed by the launch removes the escape before the dash can spend the same meter', () => {
    const options = { echo: 'Cybernetic', borrowed: { record: ['jab'], times: [0] } };
    const { duel, rival, dash, run, events } = rematch('jab', options, { echo: true });
    assert.ok(duel.echo.reacted);
    assert.equal(rival.meter, 25);
    assert.ok(!duel.escapeReady && !events.some((e) => e.type === 'escapeReady'));
    dash('heavy');
    run(12);
    assert.equal(rival.meter, 25);
    run(36);
    assert.ok(events.some((e) => e.type === 'hit' && e.chase && e.move === 'heavy'));
});
