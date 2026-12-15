const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, BodyPart } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');
const FightTape = require('../tape.js');

function match(slot, element = 'Normal', options = {}) {
    const rng = Circuit.random(222);
    const hero = new Creature('One', false, 'Normal', { rng });
    const rival = new Creature('Rival', false, 'Normal', { rng });
    rival.parts[slot] = new BodyPart(slot, element, rng);
    rival.recalculateStats();
    const settings = {
        rules: 4,
        level: 3,
        style: 'Sentinel',
        difficulty: 1.14,
        elite: true,
        grudge: slot,
        ...options,
    };
    const events = [];
    const duel = new Duel(hero, rival, {
        ...settings,
        rng: Circuit.random(84),
        onEvent: (e) => events.push({ ...e, time: 60 - duel.remaining, ready: duel.grudgeReady }),
    });
    return { duel, events, rival: duel.fighters[1], pair: [hero, rival], settings };
}

function counter(rival, input) {
    return rival.state === 'windup' && rival.attack?.grudge && rival.progress > 0.86 ? { [input]: true } : {};
}

function punish(duel, input) {
    const [hero, rival] = duel.fighters;
    if (!duel.grudgeReady) return counter(rival, input);
    if (duel.canChase) return { dodge: true };
    if (hero.state === 'chase' && duel.grudge === 'LeftArm') return { jab: true };
    return { heavy: true };
}

test('an armored tell survives held jabs and still uses the stolen finishing arm', () => {
    for (const [slot, element, move] of [
        ['LeftArm', 'Normal', 'jab'],
        ['LeftArm', 'Toxic', 'jab'],
        ['RightArm', 'Normal', 'heavy'],
        ['RightArm', 'Volcanic', 'heavy'],
    ]) {
        const { duel, rival, events } = match(slot, element, { difficulty: 1.368 });
        for (let i = 0; i < 60 && !rival.attack?.grudge; i++) duel.step(1 / 60, { jab: true });
        assert.ok(rival.attack?.grudge && rival.armor);
        assert.equal(rival.duration, 0.82);
        assert.equal(rival.move, move);
        if (move === 'jab') {
            assert.ok(rival.attack.combo);
            assert.equal(rival.attack.power, element === 'Normal' ? 21 : 15);
        } else assert.equal(rival.attack.lunge, element === 'Normal' ? 158 : 93);
        for (let i = 0; i < 120 && rival.state === 'windup'; i++) duel.step(1 / 60, { jab: true });
        assert.ok(events.some((e) => e.type === 'hit' && !e.source && e.armored));
        assert.ok(events.some((e) => e.type === 'hit' && e.source === 1 && e.move === move));
        if (element === 'Toxic') assert.ok(duel.fighters[0].venom > 0);
        if (element === 'Volcanic') assert.ok(duel.fighters[0].burn > 0);
        assert.equal(duel.grudgeReady, false);
    }
});

for (const slot of ['LeftArm', 'RightArm']) {
    test(slot + ' accepts either defense before its Chase follow-up, even against a hazard rival', () => {
        for (const input of ['guard', 'dodge']) {
            const { duel, events } = match(slot, 'Normal', { style: 'Phantom' });
            assert.equal(duel.grudgeReady, false);
            for (let i = 0; i < 200; i++) duel.step(1 / 60, punish(duel, input));
            const defense = events.find((e) => e.type === (input === 'guard' ? 'parry' : 'evade'));
            assert.ok(defense.grudge && defense.ready);
            const chase = events.find((e) => e.type === 'hit' && e.chase);
            assert.ok(chase.ready && chase.time > defense.time);
            assert.equal(chase.move, slot === 'LeftArm' ? 'jab' : 'heavy');
            assert.ok(!events.some((e) => e.type === 'warning' && e.time < chase.time));
        }
    });
}

test('a wrong defense retries the rush or tail swing, then the correct defense ends the challenge', () => {
    for (const slot of ['LeftLeg', 'RightLeg', 'Tail']) {
        const { duel, rival, events } = match(slot);
        const tail = slot === 'Tail';
        const correct = tail ? 'guard' : 'dodge';
        const wrong = tail ? 'dodge' : 'guard';
        let braced = false;
        for (let i = 0; i < 720 && duel.winner == null; i++) {
            if (rival.parry) braced = true;
            duel.step(1 / 60, counter(rival, 60 - duel.remaining < 4 ? wrong : correct));
        }
        if (tail) assert.ok(braced);
        const tells = events.filter((e) => e.type === 'windup' && e.grudge);
        assert.equal(tells.length, 2);
        const gap = tells[1].time - tells[0].time;
        assert.ok(gap >= 4 && gap < 5);
        const results = events.filter((e) => e.grudge && e.type !== 'windup');
        assert.deepEqual(
            results.map((e) => e.ready),
            [false, true]
        );
        assert.equal(results[1].type, tail ? 'parry' : 'evade');
        assert.ok(duel.grudgeReady);
    }
});

test('interrupting the opener and parrying an ordinary strike cannot claim the grudge', () => {
    const { duel, rival, events } = match('RightArm');
    for (let i = 0; i < 260; i++) {
        const ordinary = rival.state === 'windup' && !rival.attack.grudge;
        duel.step(1 / 60, i < 54 ? { heavy: true } : { guard: ordinary && rival.progress > 0.75 });
    }
    assert.ok(events.some((e) => e.type === 'hit' && e.source === 0 && e.counter));
    assert.ok(events.some((e) => e.type === 'parry' && e.source === 0 && !e.grudge));
    assert.equal(duel.grudgeReady, false);
});

test('a torso needs no counter and only eligible elites use the opener', () => {
    for (const options of [
        { grudge: 'Torso' },
        { grudge: 'Head' },
        { grudge: 'other' },
        { grudge: undefined },
        { elite: false },
        { rules: 3 },
        { training: true },
        { autoStyle: 'Viper' },
        { level: 6, style: 'Apex' },
    ]) {
        const { duel, events } = match('RightArm', 'Toxic', options);
        for (let i = 0; i < 180; i++) duel.step(1 / 60);
        assert.ok(!events.some((e) => e.grudge));
        assert.equal(duel.grudgeReady, options.grudge === 'Torso');
    }
});

test('the elite completes a queued reversal before attempting a grudge opener', () => {
    const { duel, events } = match('RightArm');
    duel.reversal = { moves: ['jab', 'heavy'], cursor: 0 };
    for (let i = 0; i < 240; i++) duel.step(1 / 60);
    const attacks = events.filter((e) => e.type === 'windup');
    assert.deepEqual(
        attacks.slice(0, 2).map((e) => e.reversal),
        [true, true]
    );
    assert.ok(attacks[2].grudge);
});

test('replaying and resuming a recorded grudge restore the tell and the earned counter on the same frames', () => {
    const { duel, pair, settings } = match('LeftArm', 'Toxic', { style: 'Viper' });
    const film = new FightTape('circuit', pair, settings, 3, {});
    film.tape.seed = 84;
    const inputs = [];
    for (let i = 0; i < 200; i++) {
        const input = punish(duel, 'guard');
        inputs.push(input);
        film.step(duel, input);
    }
    assert.ok(duel.grudgeReady);
    for (const count of [40, 90, 200]) {
        const saved = count < 200 ? FightTape.branch(film.tape, count) : film.tape;
        const { reader, duel: copy } = FightTape.playback(JSON.parse(JSON.stringify(saved)));
        while (reader.tick < count) reader.step(copy, null, true);
        assert.equal(copy.grudgeReady, count >= 90);
        if (count === 40) assert.ok(copy.fighters[1].attack.grudge);
        while (reader.tick < inputs.length) reader.step(copy, inputs[reader.tick]);
        assert.deepEqual(copy.fighters, duel.fighters);
        assert.equal(copy.grudgeReady, duel.grudgeReady);
        assert.equal(copy.hazardWait, duel.hazardWait);
    }
});
