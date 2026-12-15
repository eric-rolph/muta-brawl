const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');

// Start at either wall with a warning due. From here the normal AI runs,
// and only movement, attack, guard and dodge inputs decide the outcome.
function warning(style, side, options = {}) {
    const rng = Circuit.random(71);
    const pair = ['Hero', 'Rival'].map((name) => new Creature(name, false, 'Normal', { rng }));
    const events = [];
    const duel = new Duel(...pair, {
        style,
        level: style === 'Viper' ? 4 : 5,
        rules: 4,
        rng,
        ...options,
        onEvent: (e) => events.push(e),
    });
    const [hero, rival] = duel.fighters;
    hero.x = side > 0 ? 122 : 1078;
    rival.x = hero.x + side * 205;
    duel.hazardWait = 0;
    if (options.inheritance) {
        duel.hazardCount = 1;
        rival.hp = Math.floor(rival.maxHp * 0.7);
    }
    const step = (input = {}) => duel.step(1 / 60, input);
    function until(done, input = {}) {
        for (let n = 0; n < 140 && !done(); n++) step(input);
        assert.ok(done(), 'Timed out waiting for ' + done);
    }
    step();
    const h = duel.hazard;
    const inside = () => Duel.danger(h, hero.x);
    const forward = { right: side > 0, left: side < 0 };
    assert.ok(h && inside());
    function clear(method) {
        if (method === 'walk' || method === 'outside') until(() => !inside(), forward);
        if (method === 'early') step({ ...forward, dodge: true });
        if (method === 'late' || method === 'outside') {
            until(() => h.progress > 0.86);
            assert.equal(inside(), method === 'late');
            step({ dodge: true });
        }
        until(() => !duel.hazard);
        assert.equal(hero.hp, hero.maxHp);
        assert.equal(events.filter((e) => e.type === 'hazardMiss').length, 1);
        return events.find((e) => e.type === 'hazardMiss');
    }
    return { hero, rival, events, clear, step, until };
}

for (const [style, answer] of [
    ['Viper', 'fang'],
    ['Phantom', 'parry'],
]) {
    test(style + ' gives the long opening only for a live dodge begun in the danger zone', () => {
        for (const side of [-1, 1]) {
            for (const method of ['walk', 'early', 'late', 'outside']) {
                const { hero, rival, events, clear } = warning(style, side);
                const miss = clear(method);
                const timed = method === 'late';
                assert.equal(hero.invincible > 0, timed || method === 'outside');
                assert.equal(hero.meter, timed ? 24 : 8);
                assert.equal(
                    events.some((e) => e.type === 'evade'),
                    timed
                );
                assert.equal(miss.answer, timed ? undefined : answer);
                if (timed) {
                    assert.equal(rival.state, 'hurt');
                    assert.equal(rival.duration, style === 'Viper' ? 1.27 : 1.05);
                } else if (style === 'Viper') {
                    assert.ok(rival.attack?.fang && rival.armor);
                    assert.equal(rival.move, 'heavy');
                } else {
                    assert.equal(rival.state, 'guard');
                    assert.ok(rival.parry > 0);
                }
            }
        }
    });

    test(style + ' punishes an immediate jab after the player walks clear', () => {
        const { hero, events, clear, step, until } = warning(style, 1);
        clear('walk');
        step({ jab: true });
        until(() => hero.hp < hero.maxHp);
        if (style === 'Viper') assert.ok(events.some((e) => e.type === 'hit' && e.armored));
        else assert.ok(events.some((e) => e.type === 'parry' && e.source === 1 && e.move === 'jab'));
        assert.ok(events.some((e) => e.type === 'hit' && e.source === 1 && e.move === 'heavy'));
    });

    test(style + ' leaves a real heavy punish after the player answers the second beat', () => {
        for (const side of [-1, 1]) {
            const { hero, rival, events, clear, step, until } = warning(style, side, { difficulty: 1.368 });
            clear('walk');
            if (style === 'Viper') {
                until(() => rival.progress > 0.8);
                step({ guard: true });
                until(() => events.some((e) => e.type === 'parry' && e.source === 0 && e.move === 'heavy'));
                assert.equal(rival.state, 'hurt');
            } else {
                until(() => !rival.parry);
                assert.ok(rival.openFor > 0.5);
            }
            step({ heavy: true });
            until(() => rival.hp < rival.maxHp);
            assert.ok(
                events.some((e) => e.type === 'hit' && !e.armored && e.source === 0 && e.move === 'heavy')
            );
            assert.equal(hero.hp, hero.maxHp);
        }
    });

    test(style + ' still rewards a walk on Rookie, version 3 tapes and inherited Apex attacks', () => {
        for (const options of [
            { difficulty: 0.75 },
            { difficulty: 0.855, elite: true },
            { rules: 3, difficulty: 1.2 },
            { style: 'Apex', level: 6, inheritance: { signature: style, name: 'Scout' } },
        ]) {
            const { hero, rival, events, clear } = warning(style, 1, options);
            const miss = clear('walk');
            assert.equal(miss.name, style === 'Viper' ? 'Acid Wake' : 'Ghost Step');
            assert.equal(miss.answer, undefined);
            assert.equal(hero.meter, 24);
            assert.equal(rival.state, 'hurt');
            assert.ok(!events.some((e) => e.type === 'evade'));
        }
    });
}
