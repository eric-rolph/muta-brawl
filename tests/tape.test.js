const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');
const FightTape = require('../tape.js');

function final() {
    const rng = Circuit.random(84);
    const pair = [
        new Creature('Bolt', false, 'Cybernetic', { rng }),
        new Creature('Immortal', false, 'Volcanic', { rng, origin: 'arena' }),
    ];
    const options = {
        level: 6,
        style: 'Apex',
        rules: 2,
        difficulty: 0.75,
        fusion: 4,
        catalyst: 3,
        reserve: true,
        memory: 'power',
        sequence: 'JJK',
        inheritance: { name: 'Magma', signature: 'Phantom' },
        echo: 'Toxic',
        donor: new Creature('Thorn', false, 'Toxic', { rng }).toJSON(),
        borrowed: { record: ['jab', 'heavy', 'jab'], times: [0, 0.5, 1.05], signature: 'Viper' },
    };
    const film = new FightTape('circuit', pair, options, 6, {});
    film.tape.seed = 1;
    return film;
}

function controls(duel) {
    const [hero, rival] = duel.fighters;
    const h = duel.hazard;
    if (h) {
        if (!Duel.danger(h, hero.x)) return {};
        const dir = h.safeCenter ? Math.sign(h.x - hero.x) : h.direction || (h.x < 600 ? 1 : -1);
        return { left: dir < 0, right: dir > 0 };
    }
    if (duel.echo.ready && rival.state === 'hurt' && Math.abs(hero.x - rival.x) < 330) return { echo: true };
    if (rival.state === 'windup' && rival.duration - rival.age < 0.15) return { guard: true };
    if (hero.meter >= 100 && duel.echo.spent) return { special: true };
    if (hero.chain === 2 || hero.buff || rival.state === 'guard') return { heavy: true };
    return { jab: true };
}

function bout(film, watching = false) {
    const t = film.tape;
    const events = [];
    const duel = new Duel(...t.pair.map((c) => Creature.fromData(c)), {
        ...t.options,
        rng: Circuit.random(t.seed),
        onEvent: (e) => events.push({ frame: film.tick, ...e }),
    });
    duel.echo.donor = Creature.fromData(t.options.donor);
    const limit = watching ? t.frames : 7200;
    while (duel.winner === null && film.tick < limit)
        film.step(duel, watching ? null : controls(duel), watching);
    return {
        frames: film.tick,
        winner: duel.winner,
        reason: duel.reason,
        end: duel.fighters.map(({ hp, meter, x }) => ({ hp, meter, x })),
        events,
    };
}

test('a saved title fight still replays every event on the same frame after the source is changed', () => {
    const live = final();
    const original = bout(live);
    assert.equal(original.winner, 0);
    assert.ok(original.events.some((e) => e.type === 'warning' && e.inherited && e.signature === 'Phantom'));
    assert.ok(original.events.some((e) => e.type === 'echoStrike' && e.signature === 'Viper'));
    const t = live.tape;
    const copy = FightTape.archive(t);
    assert.ok(FightTape.valid(copy));
    assert.deepEqual(copy.changes, t.changes);
    const saved = JSON.stringify(copy);
    assert.ok(Buffer.byteLength(saved) <= Buffer.byteLength(JSON.stringify(t)));
    assert.ok(Buffer.byteLength(saved) < 5 * 1024, 'representative full film under 5 KiB');
    t.seed++;
    t.pair[0].name = 'Retired';
    t.pair[1].parts.Head.element = 'Normal';
    t.options.donor.parts.Tail.element = 'Cybernetic';
    t.options.borrowed.times[0] = 0.3;
    t.options.borrowed.record.pop();
    t.options.inheritance.name = 'Changed';
    t.changes[0][1] = 0;
    t.changes.length = 1;
    assert.equal(JSON.stringify(copy), saved);
    const reloaded = FightTape.archive(JSON.parse(saved));
    assert.deepEqual(reloaded, copy);
    assert.deepEqual(bout(new FightTape(null, null, null, null, null, reloaded), true), original);
    assert.deepEqual(reloaded, copy);
});

test('ordinary and pre-Echo finals retain their rules without capturing roster history or nested saves', () => {
    const t = final().tape;
    t.frames = 100;
    t.changes = [
        [1, 4],
        [8, 0],
    ];
    Object.assign(t.options, { memory: null, sequence: null, inheritance: null, borrowed: undefined });
    t.pair[0].ancestry = [{ name: 'Unneeded' }];
    t.pair[0].parts.Head.graft = { id: 'ab', name: 'Unneeded', from: 'Normal', generation: 2 };
    t.options.history = t;
    const copy = FightTape.archive(t);
    assert.ok(FightTape.valid(copy));
    assert.equal(copy.options.memory, null);
    assert.equal(copy.options.inheritance, null);
    assert.equal(copy.options.borrowed, undefined);
    assert.equal(copy.options.donor.parts.Head.element, 'Toxic');
    assert.ok(!JSON.stringify(copy).includes('Unneeded'));
    t.options = { level: 6, style: 'Apex' };
    const old = FightTape.archive(t);
    assert.ok(FightTape.valid(old));
    assert.deepEqual(old.options, t.options);
});

test('only final circuit films with usable inputs, loadouts and fully replayable bodies can be archived', () => {
    const t = final().tape;
    t.frames = 100;
    t.changes = [
        [0, 256],
        [1, 0],
    ];
    assert.equal(FightTape.archive(null), null);
    for (const change of [
        (f) => (f.venue = 5),
        (f) => (f.type = 'spar'),
        (f) => (f.type = 'pit'),
        (f) => (f.options.autoStyle = 'Viper'),
        (f) => (f.options.level = 5),
        (f) => (f.options.style = 'Phantom'),
        (f) => (f.options.training = true),
        (f) => (f.options.difficulty = Infinity),
        (f) => (f.options.reserve = 'yes'),
        (f) => (f.options.memory = 'unknown'),
        (f) => (f.options.sequence = 'JJX'),
        (f) => (f.options.inheritance.signature = 'Slugger'),
        (f) => (f.options.borrowed.times[1] = -1),
        (f) => (f.options.catalyst = 4),
        (f) => (f.options.fusion = -1),
        (f) => (f.options.donor.parts.Torso.hp = NaN),
        (f) => delete f.pair[0].parts.Head,
        (f) => (f.pair[1].parts.Tail.element = 'unknown'),
        (f) => (f.frames = 0),
        (f) => (f.changes[1][0] = 0),
        (f) => (f.changes[0][1] = 512),
        (f) => delete f.changes[0],
        (f) => delete f.changes[1],
    ]) {
        const sample = structuredClone(t);
        change(sample);
        assert.equal(FightTape.archive(sample), null, String(change));
    }
});

test('takeover keeps only past inputs, including on ordinary pre-Echo circuit tapes', () => {
    const t = final().tape;
    t.venue = 1;
    t.options = { level: 1, style: 'Slugger', rules: 1 };
    t.frames = 10;
    t.changes = [
        [0, 4],
        [4, 0],
        [5, 8],
        [9, 0],
    ];
    assert.deepEqual(FightTape.branch(t, 0), { ...t, frames: 0, changes: [] });
    assert.deepEqual(FightTape.branch(t, 5), { ...t, frames: 5, changes: t.changes.slice(0, 2) });
    assert.deepEqual(FightTape.branch(t, 9), { ...t, frames: 9, changes: t.changes.slice(0, 3) });
    for (const tick of [-1, 0.5, '2', null, NaN, t.frames, t.frames + 1]) {
        assert.equal(FightTape.branch(t, tick), null);
    }
    const pit = {
        ...t,
        type: 'pit',
        options: { ...t.options, autoStyle: 'Apex' },
        side: 0,
        stake: 10,
        odds: [2, 2],
    };
    assert.ok(FightTape.valid(pit));
    for (const source of [null, pit, { ...t, seed: null }, { ...t, changes: [[10, 4]] }]) {
        assert.equal(FightTape.branch(source, 0), null);
        assert.equal(FightTape.rewindPoint(source), null);
    }
});

function ring(t) {
    const duel = new Duel(...t.pair.map((c) => Creature.fromData(c)), {
        ...t.options,
        rng: Circuit.random(t.seed),
    });
    if (duel.echo) duel.echo.donor = Creature.fromData(t.options.donor);
    return duel;
}

test('takeover restores a live Echo and hazard, then records a different escape without changing the source', () => {
    const state = ({ rng, onEvent, ...rest }) => structuredClone(rest);
    const original = final();
    const live = ring(original.tape);
    original.step(live, { echo: true });
    while (original.tick < 60) original.step(live, { guard: true });
    assert.equal(live.echo.warning.name, 'Acid Wake');
    assert.equal(live.hazard.name, 'Crownquake');
    const atFork = state(live);
    while (original.tick < 124) original.step(live, {});
    const source = structuredClone(original.tape);

    const fork = FightTape.branch(original.tape, 60);
    assert.ok(FightTape.valid(fork));
    const practice = new FightTape('spar', null, null, null, null, fork);
    const alternate = ring(fork);
    while (practice.tick < fork.frames) practice.step(alternate, null, true);
    assert.deepEqual(state(alternate), atFork);
    while (practice.tick < original.tick) practice.step(alternate, { right: true });
    assert.ok(alternate.fighters[0].hp > live.fighters[0].hp, 'the player escaped Crownquake');
    while (alternate.winner === null && practice.tick < 7200) practice.step(alternate, controls(alternate));
    assert.notEqual(alternate.winner, null);
    assert.ok(FightTape.valid(fork));
    const saved = JSON.parse(JSON.stringify(fork));
    const reader = new FightTape('replay', null, null, null, null, saved);
    const playback = ring(saved);
    while (reader.tick < saved.frames) reader.step(playback, null, true);
    assert.deepEqual(state(playback), state(alternate));

    fork.pair[0].parts.Head.element = 'Normal';
    fork.pair[1].name = 'New rival';
    fork.options.donor.parts.Tail.element = 'Volcanic';
    fork.options.borrowed.record.pop();
    fork.options.borrowed.times[1] = 0.1;
    fork.options.inheritance.name = 'Different clone';
    fork.changes[0][1] = 0;
    assert.deepEqual(original.tape, source);
});

// Record the player's state immediately before each input, including tick zero.
// The modern fighter casts its borrowed Echo once, then takes the knockout.
function loss(legacy = false) {
    const film = final();
    const t = film.tape;
    if (legacy) {
        t.venue = 1;
        t.options = { level: 1, style: 'Slugger' };
    }
    const duel = ring(t);
    const states = [];
    while (duel.winner === null && film.tick < 7200) {
        states.push(duel.fighters[0].state);
        film.step(duel, !legacy && !film.tick ? { echo: true } : {});
    }
    assert.equal(duel.winner, 1);
    assert.ok(FightTape.valid(t));
    return { t, states };
}

function resume(t, tick) {
    const branch = FightTape.branch(t, tick);
    const film = new FightTape('spar', null, null, null, null, branch);
    const duel = ring(branch);
    while (film.tick < branch.frames) film.step(duel, null, true);
    return { film, duel };
}

test('automatic rewind uses five seconds of recorded time, clamped to the start of the bout', () => {
    const { t, states } = loss();
    for (const from of [0, 1, 185, 299, 300]) assert.equal(FightTape.rewindPoint(t, from), 0);
    for (const from of [-1, 0.5, '301', t.frames + 1]) assert.equal(FightTape.rewindPoint(t, from), null);
    assert.equal(FightTape.rewindPoint(FightTape.branch(t, 0)), null);
    const idle = states.indexOf('idle', 60);
    assert.ok(idle > 0 && idle + 300 < t.frames);
    assert.equal(FightTape.rewindPoint(t, idle + 300), idle);
    assert.equal(FightTape.rewindPoint(FightTape.branch(t, idle + 300)), idle);
});

test('holding attacks can rewind to a live Echo or a recovery that accepts a fresh defensive tap', () => {
    const attack = final();
    const arena = ring(attack.tape);
    let windup;
    while (attack.tick < 420) {
        if (arena.fighters[0].state === 'windup' && arena.echo.ready) windup ??= attack.tick;
        attack.step(arena, { jab: true });
    }
    assert.ok(windup > 0 && windup + 300 < attack.tick);
    const jab = FightTape.rewindPoint(attack.tape, windup + 300);
    assert.equal(jab, windup);
    const echo = resume(attack.tape, jab);
    assert.equal(echo.duel.fighters[0].state, 'windup');
    echo.film.step(echo.duel, { echo: true });
    assert.ok(echo.duel.echo.ghost);

    const rush = final();
    rush.tape.venue = 1;
    rush.tape.options = { level: 1, style: 'Slugger' };
    const street = ring(rush.tape);
    while (rush.tick < 460) rush.step(street, { heavy: true });
    const point = FightTape.rewindPoint(rush.tape);
    assert.ok(point > 0 && point <= 160);
    const retry = resume(rush.tape, point);
    assert.equal(retry.duel.fighters[0].state, 'strike');
    retry.film.step(retry.duel, { guard: true });
    for (let i = 0; i < 6 && retry.duel.fighters[0].state !== 'guard'; i++) retry.film.step(retry.duel, {});
    assert.equal(retry.duel.fighters[0].state, 'guard');
});

test('a ready Echo cannot rescue a rewind that starts with an unavoidable heavy', () => {
    const film = final();
    const t = film.tape;
    t.seed = 2;
    t.venue = 5;
    t.options = { level: 5, style: 'Slugger', rules: 3, echo: 'Toxic', donor: t.options.donor };
    const duel = ring(t);
    while (duel.winner === null) film.step(duel, { heavy: true });
    assert.equal(duel.winner, 1);
    const original = structuredClone(t);

    function tryGuard(point) {
        const { film, duel } = resume(t, point);
        const hero = duel.fighters[0];
        const state = hero.state;
        const before = hero.hp;
        assert.ok(duel.echo.ready);
        for (let i = 0; i < 15; i++) film.step(duel, { echo: true, guard: true });
        return [state, hero.state, before - hero.hp];
    }
    const exact = t.frames - 300;
    assert.deepEqual(tryGuard(exact), ['windup', 'hurt', 26]);
    const automatic = FightTape.rewindPoint(t);
    assert.ok(automatic < exact);
    assert.deepEqual(tryGuard(automatic), ['run', 'guard', 0]);
    assert.deepEqual(t, original);
});

for (const legacy of [false, true]) {
    test(
        'rewind escapes hitstun while exact takeover preserves it on a ' +
            (legacy ? 'pre-Echo' : 'modern') +
            ' tape',
        () => {
            const { t, states } = loss(legacy);
            const original = structuredClone(t);
            const hurt = states.findIndex((s, i) => i > 60 && s === 'hurt' && states[i - 6] === 'hurt');
            assert.ok(hurt > 0 && hurt + 300 < t.frames);
            const from = hurt + 300;
            const point = FightTape.rewindPoint(t, from);
            assert.ok(Number.isInteger(point) && point > 0 && point < hurt);
            assert.ok(['idle', 'run', 'guard'].includes(states[point]));
            const exact = resume(t, hurt);
            assert.equal(exact.film.tick, hurt);
            assert.equal(exact.duel.fighters[0].state, 'hurt');
            const retry = resume(t, point);
            assert.equal(retry.duel.fighters[0].state, states[point]);
            for (let i = 0; i < 60; i++) retry.film.step(retry.duel, { right: true });
            assert.equal(FightTape.rewindPoint(t, from), point);
            const saved = JSON.parse(JSON.stringify(t));
            assert.equal(FightTape.rewindPoint(saved, from), point);
            assert.equal(FightTape.rewindPoint(saved), FightTape.rewindPoint(t, t.frames));
            assert.deepEqual(t, original);
        }
    );
}
