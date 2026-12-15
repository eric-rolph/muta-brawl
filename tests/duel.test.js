const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, PART_TYPES, ELEMENT_TYPES } = require('../genetics.js');
const Duel = require('../duel.js');

function generator(seed) {
    let value = seed;
    return () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function match(options = {}, element = 'Normal', seed = 3434) {
    const rng = generator(seed);
    const a = new Creature('A', false, element, { rng });
    const b = new Creature('B', false, 'Volcanic', { rng });
    const events = [];
    const duel = new Duel(a, b, { rng, training: true, ...options, onEvent: (e) => events.push(e) });
    const [p, enemy] = duel.fighters;
    p.x = 500;
    enemy.x = 700;
    return { duel, p, enemy, events };
}

function advance(duel, frames, buttons = {}) {
    for (let n = 0; n < frames; n++) duel.step(1 / 60, buttons);
}

describe('Duel controls and combat timing', () => {
    it('closes distance automatically, but lets players move away', () => {
        const { duel, p } = match();
        advance(duel, 32, { left: true });
        assert.ok(p.x < 400);
        advance(duel, 32);
        assert.ok(Math.abs(p.x - 480) < 6);
    });

    it('links jabs, launches a finisher, and consumes a buffered heavy once', () => {
        const { duel, p, enemy, events } = match();
        while (p.chain !== 2 && !duel.reason) duel.step(1 / 60, { jab: true });
        // Tap once near the end of recovery.
        advance(duel, 9);
        advance(duel, 1, { heavy: true });
        advance(duel, 30);
        const hits = events.filter((e) => e.type === 'hit');
        assert.deepEqual(
            hits.map((e) => e.move),
            ['jab', 'jab', 'heavy']
        );
        assert.equal(hits[2].combo, 3);
        assert.ok(hits[2].damage > hits[1].damage);
        assert.ok(enemy.y < 0);
    });

    it('distinguishes a late parry, a passive broken guard, and a timed evade', () => {
        for (const kind of ['parry', 'break', 'evade']) {
            const { duel, p, enemy, events } = match();
            advance(duel, 125, kind === 'break' ? { guard: true } : {});
            assert.equal(enemy.state, 'windup');
            assert.equal(enemy.move, 'heavy');
            while (enemy.progress < 0.87 && enemy.state === 'windup') {
                duel.step(1 / 60, kind === 'break' ? { guard: true } : {});
            }
            advance(duel, 15, kind === 'evade' ? { dodge: true } : { guard: true });
            assert.ok(events.some((e) => e.type === kind));
            assert.equal(p.hp < p.maxHp, kind === 'break');
            if (kind === 'parry') {
                assert.ok(p.buff > 0);
                assert.equal(enemy.state, 'hurt');
            }
            if (kind === 'evade') assert.ok(p.dodgeCooldown > 0);
        }
    });

    it('forward dodge crosses sides and cannot loop while held', () => {
        const { duel, p, enemy, events } = match();
        advance(duel, 24, { right: true, dodge: true });
        assert.ok(p.x > enemy.x);
        assert.equal(p.facingRight, false);
        advance(duel, 60, { dodge: true });
        assert.equal(events.filter((e) => e.type === 'dodge').length, 1);
    });

    it('can cross a cornered rival without leaving either fighter off screen', () => {
        const { duel, p, enemy } = match();
        p.x = 872;
        enemy.x = 1078;
        advance(duel, 24, { right: true, dodge: true });
        assert.ok(p.x <= 1078);
        assert.ok(p.x - enemy.x >= 180);
        assert.equal(p.facingRight, false);
        assert.equal(enemy.facingRight, true);
    });

    it('each head spends meter on a distinct special, with no mutation of the source creature', () => {
        for (const element of ELEMENT_TYPES) {
            const { duel, p, enemy } = match({}, element);
            const before = JSON.stringify(p.creature);
            p.hp -= 40;
            p.meter = 100;
            if (element === 'Cybernetic') p.x = 125;
            advance(duel, 30, { special: true });
            assert.equal(p.meter, 0);
            assert.ok(enemy.hp < enemy.maxHp);
            if (element === 'Normal') assert.equal(p.hp, p.maxHp - 28);
            if (element === 'Toxic') assert.ok(enemy.poison > 2.8);
            if (element === 'Volcanic') assert.ok(enemy.burn > 1.8);
            if (element === 'Cybernetic') assert.ok(enemy.duration > 0.8);
            assert.equal(JSON.stringify(p.creature), before);
        }
    });

    it('every graft offers a distinct named trait', () => {
        const names = new Set();
        for (const part of PART_TYPES)
            for (const element of ELEMENT_TYPES) {
                const trait = Duel.trait(part, element);
                assert.ok(trait.description && trait.name);
                names.add(trait.name);
            }
        assert.equal(names.size, PART_TYPES.length * ELEMENT_TYPES.length);
    });
});

describe('Duel match progression', () => {
    it('agrees at 30, 60 and 144 Hz on the same held inputs', () => {
        const results = [30, 60, 144].map((rate) => {
            const { duel, events } = match({ training: false, style: 'Viper', level: 4 });
            for (let n = 0; n < rate * 90 && !duel.reason; n++) duel.step(1 / rate, { jab: true });
            assert.notEqual(duel.winner, null);
            return events;
        });
        assert.deepEqual(results[0], results[1]);
        assert.deepEqual(results[0], results[2]);
    });

    it('settles every pit style once, even if updates keep arriving', () => {
        for (const style of Duel.styles) {
            const { duel, events } = match({ training: false, autoStyle: style, style, level: 3 });
            advance(duel, 60 * 90);
            assert.equal(events.filter((e) => e.type === 'finish').length, 1);
            assert.equal(duel.fighters[duel.winner].state, 'victory');
            assert.equal(duel.fighters[1 - duel.winner].state, 'ko');
            assert.ok(duel.fighters.every((f) => f.meter <= 100 && f.hp >= 0 && f.hp <= f.maxHp));
        }
    });

    it('Apex enters frenzy once at half health, charging a special followed by two heavies', () => {
        const { duel, enemy, events } = match({ training: false, style: 'Apex', level: 6 });
        enemy.hp = Math.ceil(enemy.maxHp / 2) + 1;
        advance(duel, 1, { jab: true });
        advance(duel, 300);
        assert.equal(enemy.phase, 2);
        assert.equal(events.filter((e) => e.type === 'phase').length, 1);
        const tells = events.filter((e) => e.source === 1 && e.type === 'windup');
        assert.deepEqual(
            tells.slice(0, 3).map((e) => e.move),
            ['special', 'heavy', 'heavy']
        );
    });

    it('cannot farm the last round by holding a single attack', () => {
        for (const attack of ['jab', 'heavy'])
            for (const element of ELEMENT_TYPES) {
                let wins = 0;
                for (let seed = 1; seed <= 12; seed++) {
                    const { duel } = match({ training: false, style: 'Apex', level: 6 }, element, seed * 719);
                    advance(duel, 60 * 90, { [attack]: true });
                    if (duel.winner === 0) wins++;
                }
                assert.ok(wins < 6, element + ' ' + attack + ' won ' + wins + ' of 12');
            }
    });
});

describe('Signature moves and champion memories', () => {
    function warning(style, corner = false) {
        const fixture = match({ training: false, style, level: Duel.styles.indexOf(style) + 1 });
        const { duel, p, enemy, events } = fixture;
        if (corner) {
            p.x = 122;
            enemy.x = 324;
        }
        for (let i = 0; i < 600 && !duel.hazard; i++) duel.step(1 / 60, { guard: true });
        const tell = events.find((e) => e.type === 'warning');
        assert.ok(tell && tell.duration >= 1);
        assert.equal(tell.source, 1);
        assert.equal(tell.target, 0);
        assert.equal(tell.x, p.x);
        return fixture;
    }

    for (const style of ['Viper', 'Phantom', 'Apex']) {
        it(style + ' locks a target, pierces guard and rewards leaving the marked lane', () => {
            for (const move of [false, true]) {
                const { duel, p, enemy, events } = warning(style);
                const { name, x } = duel.hazard;
                const hp = p.hp;
                const start = events.length;
                p.meter = 0;
                const buttons = !move ? { guard: true } : p.x < 600 ? { right: true } : { left: true };
                let progress = 0;
                for (let i = 0; i < 120 && duel.hazard; i++) {
                    assert.equal(duel.hazard.x, x);
                    assert.ok(duel.hazard.progress >= progress);
                    progress = duel.hazard.progress;
                    duel.step(1 / 60, buttons);
                }
                const outcomes = events.filter((e) => e.type === 'hazardHit' || e.type === 'hazardMiss');
                const priorBurn = events
                    .slice(start)
                    .filter((e) => e.type === 'tick' && e.target === 0)
                    .reduce((total, e) => total + e.damage, 0);
                assert.equal(outcomes.length, 1);
                assert.equal(outcomes[0].name, name);
                assert.equal(outcomes[0].type, move ? 'hazardMiss' : 'hazardHit');
                if (move) {
                    assert.equal(p.hp, hp - priorBurn);
                    assert.equal(p.meter, 24);
                    assert.equal(enemy.state, 'hurt');
                    assert.ok(enemy.duration >= 1);
                } else {
                    assert.ok(outcomes[0].damage > 0);
                    assert.equal(hp - p.hp, outcomes[0].damage + priorBurn);
                }
            }
        });
    }

    it('a late dodge beats the slam even at a wall, while early mash cannot interrupt it', () => {
        const { duel, p, enemy, events } = warning('Apex', true);
        for (let i = 0; i < 130 && duel.hazard; i++) {
            const dodge = duel.hazard.progress > 0.86;
            duel.step(1 / 60, dodge ? { dodge: true } : { heavy: true });
        }
        assert.ok(events.some((e) => e.armored && e.source === 0));
        assert.ok(events.some((e) => e.type === 'evade' && e.source === 1));
        assert.ok(events.some((e) => e.type === 'hazardMiss' && e.name === 'Crownquake'));
        assert.equal(p.hp, p.maxHp);
        assert.equal(enemy.state, 'hurt');
    });

    it('reserves the follow-up slams for the two health thresholds', () => {
        const { duel, enemy, events } = warning('Apex');
        const count = () => events.filter((e) => e.type === 'warning').length;
        advance(duel, 295);
        assert.equal(count(), 1);
        for (const [fraction, expected] of [
            [0.7, 2],
            [0.35, 3],
        ]) {
            duel.damage(enemy, enemy.hp - Math.floor(enemy.maxHp * fraction));
            for (let i = 0; i < 420 && !duel.hazard; i++) duel.step(1 / 60, {});
            assert.equal(count(), expected);
            advance(duel, 110);
        }
    });

    it('credits the Flashback gene only for a timed dodge through the hazard', () => {
        const rng = generator(92);
        const p = new Creature('Flash', false, 'Normal', { rng });
        const rival = new Creature('Apex', false, 'Cybernetic', { rng });
        p.parts.Head = rival.parts.Head.clone();
        p.recalculateStats();
        const duel = new Duel(p, rival, { style: 'Apex', level: 6, fusion: 2, rng });
        const hero = duel.fighters[0];
        for (let i = 0; i < 100; i++) {
            duel.step(1 / 60, { dodge: duel.hazard?.progress > 0.84 });
        }
        assert.equal(hero.activations, 1);
        assert.equal(hero.meter, 24 + hero.link.amount);
        assert.equal(hero.dodgeCooldown, 0);
    });

    it('keeps training and AI wagers free of player-only hazards', () => {
        for (const mode of [{ training: true }, { training: false, autoStyle: 'Viper' }]) {
            const { duel, events } = match({ ...mode, level: 6, style: 'Apex' });
            advance(duel, 420);
            assert.equal(duel.hazard, null);
            assert.ok(!events.some((e) => e.type === 'warning'));
        }
    });

    it('a champion opens with the signature behavior of the saved fighting style', () => {
        const openers = {
            pressure: 'jab',
            power: 'heavy',
            defense: 'guard',
            special: 'special',
            elusive: 'dodge',
        };
        for (const [memory, opener] of Object.entries(openers)) {
            const { duel, enemy } = match({ training: false, style: 'Flurry', memory });
            advance(duel, 32);
            assert.equal(enemy.move || enemy.state, opener);
            assert.ok(Duel.memoryHint(memory));
        }
    });
});
