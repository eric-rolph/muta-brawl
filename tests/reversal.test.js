const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, BodyPart } = require('../genetics.js');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');

function match(options = {}) {
    const rng = Circuit.random(1234);
    const player = new Creature('Volt', false, 'Volcanic', { rng });
    const opponent = new Creature('Sentinel', false, 'Normal', { rng });
    player.parts.Head = new BodyPart('Head', 'Toxic', rng);
    player.parts.LeftArm = new BodyPart('LeftArm', 'Cybernetic', rng);
    if (options.fusion === 0) player.parts.Torso = new BodyPart('Torso', 'Normal', rng);
    player.recalculateStats();
    const events = [];
    const duel = new Duel(player, opponent, {
        level: 3,
        style: 'Sentinel',
        elite: true,
        fusion: 5,
        rules: Duel.currentRules,
        ...options,
        rng: Circuit.random(1),
        onEvent: (e) => events.push(e),
    });
    const [hero, rival] = duel.fighters;
    return { duel, hero, rival, events };
}

const tells = (events) => events.filter((e) => e.type === 'reversal');
const copies = (events) => events.filter((e) => e.type === 'windup' && e.reversal).map((e) => e.move);

function advance(duel, frames, input = {}) {
    for (let n = 0; n < frames; n++) duel.step(1 / 60, input);
}

// Use real player inputs through both triggers. The volcanic right arm burns
// on contact, which lets Meltdown activate when the heavy lands.
function opener() {
    const fight = match({ fusion: 3 });
    const { duel, hero, rival, events } = fight;
    for (let i = 0; i < 800 && hero.activations < 2; i++) {
        duel.step(1 / 60, hero.move === 'jab' || hero.chain ? { heavy: true } : { jab: true });
    }
    assert.deepEqual(
        events.filter((e) => e.type === 'fusion').map((e) => e.name),
        ['Meltdown', 'Meltdown']
    );
    assert.equal(rival.state, 'hurt');
    assert.equal(tells(events).length, 0);
    for (let i = 0; i < 120 && !tells(events).length; i++) duel.step(1 / 60);
    assert.equal(rival.state, 'windup');
    assert.deepEqual(copies(events), ['heavy']);
    return fight;
}

test('an elite waits out hitstun, announces the reversed pair and executes both attacks exactly once', () => {
    const { duel, hero, events } = opener();
    const [tell] = tells(events);
    assert.equal(tell.source, 1);
    assert.deepEqual(tell.moves, ['heavy', 'jab']);
    advance(duel, 120);
    assert.deepEqual(copies(events), ['heavy', 'jab']);
    const hits = events.slice(events.indexOf(tell)).filter((e) => e.type === 'hit' && e.source === 1);
    assert.deepEqual(
        hits.slice(0, 2).map((e) => e.move),
        ['heavy', 'jab']
    );
    hero.activations++;
    duel.event('fusion', hero, { name: hero.link.name });
    advance(duel, 180);
    assert.equal(tells(events).length, 1);
    assert.deepEqual(copies(events), ['heavy', 'jab']);
});

for (const [action, input, result] of [
    ['parrying', { guard: true }, 'parry'],
    ['dodging', { dodge: true }, 'evade'],
    ['moving out of reach', { left: true }, 'whiff'],
    ['staggering the elite', { heavy: true }, 'hit'],
]) {
    test(action + ' during the first reversal swing cancels the follow-up', () => {
        const { duel, rival, events } = opener();
        const start = events.length;
        if (input.guard || input.dodge) {
            for (let i = 0; i < 120 && rival.state === 'windup' && rival.progress < 0.9; i++)
                duel.step(1 / 60);
        }
        advance(duel, input.left ? 60 : 8, input);
        advance(duel, 150);
        assert.ok(Number.isFinite(duel.breakUntil));
        const contact = events.slice(start).find((e) => ['parry', 'evade', 'whiff', 'hit'].includes(e.type));
        assert.equal(contact.type, result);
        if (input.heavy) {
            assert.equal(contact.source, 0);
            assert.ok(contact.counter && !contact.armored);
        }
        assert.deepEqual(copies(events), ['heavy']);
    });
}

test('the elite remembers only the latest two started normals, including an interrupted attack', () => {
    const { duel, hero, events } = match();
    for (const move of ['jab', 'heavy', 'special', 'jab']) {
        duel.start(hero, move);
        duel.stagger(hero, 0.05);
        advance(duel, 4);
    }
    hero.activations = 2;
    duel.event('fusion', hero, { name: hero.link.name });
    // A later attack while the rival closes the gap cannot rewrite the pair.
    duel.start(hero, 'heavy');
    duel.stagger(hero, 0.05);
    advance(duel, 180);
    assert.deepEqual(
        tells(events).map((e) => e.moves),
        [['jab', 'heavy']]
    );
    assert.deepEqual(copies(events), ['jab', 'heavy']);
});

test('two defensive fusions before any attack wait for two real starts, including duplicate jabs', () => {
    const { duel, hero, rival, events } = match({ fusion: 0 });
    hero.x = 480;
    rival.x = 680;
    hero.hp -= 40;
    duel.event('parry', hero);
    hero.linkCooldown = 0;
    duel.event('parry', hero);
    assert.equal(hero.activations, 2);
    advance(duel, 5);
    assert.deepEqual(tells(events), []);
    duel.start(hero, 'jab');
    duel.stagger(hero, 0.05);
    advance(duel, 5);
    assert.deepEqual(tells(events), []);
    duel.start(hero, 'jab');
    duel.stagger(hero, 0.05);
    advance(duel, 150);
    assert.deepEqual(
        tells(events).map((e) => e.moves),
        [['jab', 'jab']]
    );
    assert.deepEqual(copies(events), ['jab', 'jab']);
});

for (const [mode, options] of [
    ['standard route', { elite: false }],
    ['practice', { training: true }],
    ['Pit', { autoStyle: 'Slugger' }],
    ['Apex', { level: 6, style: 'Apex' }],
    ['pre-elite save', { elite: undefined }],
    ['legacy combat rules', { rules: 1 }],
]) {
    test(mode + ' does not copy attacks after two fusion activations', () => {
        const { duel, hero, events } = match(options);
        duel.start(hero, 'jab');
        duel.start(hero, 'heavy');
        hero.activations = 2;
        duel.event('fusion', hero, { name: hero.link?.name });
        advance(duel, 240);
        assert.deepEqual(tells(events), []);
        assert.deepEqual(copies(events), []);
    });
}

test('holding jab cannot erase the reversal warning, even if the opener is a jab', () => {
    const { duel, hero, rival, events } = match();
    hero.x = 490;
    rival.x = 700;
    duel.scouted = ['heavy', 'jab'];
    hero.activations = 2;
    duel.event('fusion', hero, { name: hero.link.name });
    advance(duel, 32, { jab: true });
    assert.equal(rival.state, 'windup');
    assert.equal(rival.attack.reversal, true);
    assert.ok(rival.armor);
    assert.ok(events.some((e) => e.type === 'hit' && e.source === 0 && e.armored));
    advance(duel, 40, { jab: true });
    assert.ok(events.some((e) => e.type === 'hit' && e.source === 1 && e.move === 'jab'));
});

test('older elite recordings still allow the jab that interrupted the original windup', () => {
    const { duel, hero, rival } = match({ rules: 2 });
    hero.x = 490;
    rival.x = 700;
    duel.scouted = ['heavy', 'jab'];
    hero.activations = 2;
    duel.event('fusion', hero, { name: hero.link.name });
    advance(duel, 20, { jab: true });
    assert.equal(duel.reversal, null);
    assert.equal(rival.state, 'hurt');
});
