const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, BodyPart } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');

function match(options = {}) {
    const rng = Circuit.random(13);
    const pair = ['Hero', 'Rival'].map((name) => new Creature(name, false, 'Normal', { rng }));
    if (options.fusion === 0) {
        pair[0].parts.LeftArm = new BodyPart('LeftArm', 'Toxic', rng);
        pair[0].recalculateStats();
    }
    const events = [];
    const duel = new Duel(...pair, {
        style: 'Slugger',
        rules: 4,
        level: 3,
        difficulty: 1.14,
        elite: true,
        rng,
        ...options,
        onEvent: (e) => events.push({ ...e, time: 60 - duel.remaining }),
    });
    const [hero, rival] = duel.fighters;
    hero.x = 420;
    rival.x = 626;
    duel.hazardWait = Infinity; // Isolate the response from the boss's three slams.
    const step = (input = {}) => duel.step(1 / 60, input);
    const reads = () => events.filter((e) => e.type === 'windup' && e.read);
    // Parry events come from the defender. Evade events come from the attacker.
    const seed = (...types) => types.forEach((type) => duel.event(type, type === 'evade' ? rival : hero));
    return { duel, hero, rival, events, reads, seed, step };
}

const apex = { style: 'Apex', level: 6, difficulty: 1, elite: false };

// Earn both defenses and the counter through actual player inputs. Stop just
// before the rival's attack connects so we can change the third defense.
function learn(habit, options) {
    const fight = match(options);
    const { events, reads, rival, step } = fight;
    const defense = habit === 'parry' ? { guard: true } : { dodge: true };
    for (let i = 0; i < 800 && !reads().length; i++)
        step(rival.state === 'windup' && rival.progress > 0.8 ? defense : {});
    assert.equal(reads().length, 1);
    const [tell] = reads();
    assert.equal(tell.read, habit);
    assert.equal(tell.source, 1);
    assert.equal(tell.move, 'heavy');
    const successful = events.filter((e) => e.type === habit && e.source === Number(habit === 'evade'));
    assert.equal(successful.length, 2);
    assert.ok(successful[1].time <= tell.time);
    for (let i = 0; i < 90 && rival.progress < 0.84; i++) step();
    assert.equal(rival.attack.read, habit);
    return fight;
}

for (const [name, options] of [
    ['an elite', {}],
    ['Apex', apex],
]) {
    test(name + ' breaks a timed guard with Twin Palms but can be dodged', () => {
        for (const guard of [true, false]) {
            const { hero, events, step } = learn('parry', options);
            const hp = hero.hp;
            step(guard ? { guard: true } : { dodge: true });
            assert.ok(guard ? hero.parry : hero.invincible);
            for (let i = 0; i < 14; i++) step();
            const impact = events.at(-1);
            assert.equal(impact.type, guard ? 'break' : 'evade');
            assert.equal(impact.source, 1);
            if (guard) assert.equal(impact.read, 'parry');
            assert.equal(hero.hp < hp, guard);
        }
    });

    test(name + ' tracks a late cross with Sweep but leaves a parry opportunity', () => {
        for (const guard of [true, false]) {
            const { hero, rival, events, reads, step } = learn('evade', options);
            const hp = hero.hp;
            const [tell] = reads();
            assert.ok(hero.x < rival.x);
            step(guard ? { guard: true } : { right: true, dodge: true });
            assert.ok(guard ? hero.parry : hero.invincible);
            for (let i = 0; i < 60 && rival.state === 'windup'; i++) step();
            const impact = events.at(-1);
            if (guard) {
                assert.equal(impact.type, 'parry');
                assert.equal(impact.source, 0);
                assert.equal(hero.hp, hp);
            } else {
                assert.ok(hero.x > rival.x && rival.facingRight);
                assert.equal(impact.type, 'hit');
                assert.equal(impact.read, 'evade');
                assert.ok(impact.time > tell.time + tell.duration);
                assert.equal(hero.invincible, 0);
                assert.ok(hero.hp < hp);
            }
        }
    });
}

test('a different defense changes the prediction before commitment, and a rival commits only once', () => {
    const { duel, hero, rival, reads, seed, step } = match();
    duel.event('evade', hero);
    duel.event('evade', hero);
    assert.ok(!duel.answer);
    duel.event('parry', rival);
    duel.event('parry', rival);
    assert.ok(!duel.answer);
    seed('parry', 'evade', 'parry');
    step();
    assert.equal(reads().length, 0);
    seed('parry');
    assert.equal(duel.answer, 'parry');
    seed('evade');
    step();
    assert.equal(reads().length, 0);
    seed('evade');
    step();
    assert.equal(reads()[0].read, 'evade');
    seed('parry', 'parry');
    assert.equal(rival.attack.read, 'evade');
    for (let i = 0; i < 240; i++) step();
    seed('evade', 'evade');
    for (let i = 0; i < 180; i++) step();
    assert.equal(reads().length, 1);
});

test('a fusion on the triggering parry erases the read on the same frame', () => {
    const { hero, duel, events, seed, reads, step } = match({ fusion: 0 });
    seed('parry'); // Full health prevents Antidote from consuming the first parry.
    hero.hp -= 12;
    seed('parry');
    assert.ok(events.some((e) => e.type === 'fusion' && e.name === 'Antidote'));
    assert.equal(duel.answer, null);
    assert.ok(duel.readBrokenUntil < duel.remaining);
    seed('parry');
    step();
    assert.equal(reads().length, 0);
    seed('parry');
    step();
    assert.equal(reads()[0].read, 'parry');
});

test('a confirmed Echo clears a pending read, while summoning and marking alone do not', () => {
    const { duel, rival, reads, seed, step } = match({
        echo: 'Normal',
        reserve: true,
        borrowed: { record: ['jab'], times: [0] },
    });
    duel.stagger(rival, 0.7);
    seed('evade', 'evade');
    step({ heavy: true });
    step({ echo: true });
    for (let i = 0; i < 30 && !duel.echo.mark; i++) step();
    assert.ok(duel.echo.mark);
    assert.equal(duel.answer, 'evade');
    assert.equal(duel.readBrokenUntil, undefined);
    for (let i = 0; i < 70; i++) step();
    assert.ok(duel.echo.reacted);
    assert.ok(duel.readBrokenUntil < duel.remaining);
    assert.equal(duel.answer, null);
    assert.equal(duel.lastDefense, null);
    assert.equal(reads().length, 0);
});

test('ordinary rivals, Rookie, old rules, drills and the Pit keep their existing responses', () => {
    for (const options of [
        { elite: false },
        { difficulty: 0.855 },
        { ...apex, difficulty: 0.75 },
        { rules: 3 },
        { ...apex, rules: 3 },
        { training: true },
        { autoStyle: 'Sentinel' },
    ]) {
        const { duel, seed, reads, step } = match(options);
        for (const habit of ['parry', 'evade']) {
            seed(habit, habit);
            assert.ok(!duel.answer);
            for (let i = 0; i < 150; i++) step();
        }
        assert.equal(reads().length, 0);
    }
});
