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

describe('Flurry learns repeated openings', () => {
    function challenge(policy, echo = 'Toxic') {
        const { duel, p, enemy, events } = match({ training: false, style: 'Flurry', level: 2, echo });
        let read = false,
            opening = false,
            punished = false;
        for (let i = 0; i < 3600 && duel.winner === null; i++) {
            if (enemy.reading || enemy.intent === 'PARRY') read = true;
            const open = enemy.openFor > 0 && !enemy.parry && !enemy.buff;
            if (open) opening = true;
            const prior = events.length;
            const wait = policy === 'bait' && (enemy.intent || enemy.parry);
            const heavy = policy === 'repeat' || p.chain === 2;
            duel.step(1 / 60, wait ? {} : { heavy, jab: !heavy });
            if (open && events.slice(prior).some((e) => e.type === 'hit' && e.source === 0)) punished = true;
        }
        return { duel, read, opening, punished, events };
    }
    it('telegraphs and parries repeated heavy attacks', () => {
        const trial = challenge('repeat');
        assert.ok(trial.read);
        assert.ok(trial.events.some((e) => e.type === 'parry' && e.source === 1 && e.move === 'heavy'));
    });
    it('leaves a real opening when the player stops at the warning', () => {
        const trial = challenge('bait');
        assert.ok(trial.read && trial.opening && trial.punished);
    });
    it('keeps the old opponent behavior for pre-Echo tapes', () => {
        const trial = challenge('repeat', null);
        assert.equal(trial.duel.flurryRead, false);
        assert.equal(trial.opening, false);
    });
});

describe('Nemesis inherited finisher', () => {
    function clone(signature, options = {}) {
        return match({
            training: false,
            style: 'Apex',
            level: 6,
            rules: 2,
            inheritance: { name: 'Magma', signature },
            ...options,
        });
    }

    function secondMove(signature, side, options) {
        const fixture = clone(signature, options);
        const { duel, p, enemy } = fixture;
        p.x = side > 0 ? 122 : 1078;
        enemy.x = p.x + side * 250;
        enemy.hp = Math.floor(enemy.maxHp * 0.7);
        duel.hazardCount = 1;
        duel.hazardWait = 0;
        duel.step(1 / 120, { guard: true });
        assert.ok(duel.hazard);
        return fixture;
    }

    function resolve(duel, buttons = () => ({})) {
        for (let i = 0; i < 420 && duel.hazard; i++) duel.step(1 / 120, buttons(duel.hazard));
        assert.equal(duel.hazard, null);
    }

    for (const signature of ['Viper', 'Phantom']) {
        const acid = signature === 'Viper';
        const name = acid ? 'Acid Wake' : 'Ghost Step';
        for (const side of [-1, 1]) {
            const wall = side === 1 ? 'left' : 'right';
            it(name + ' keeps its timing, movement, hit area and damage at the ' + wall + ' wall', () => {
                const { duel, p, enemy, events } = secondMove(signature, side, { difficulty: 1.2 });
                const h = duel.hazard;
                assert.equal(h.name, name);
                assert.equal(h.inherited, true);
                assert.equal(h.donor, 'Magma');
                assert.equal(h.signature, signature);
                assert.equal(h.blockable, !acid);
                assert.equal(h.duration, (acid ? 1.18 : 1.08) / Math.sqrt(1.2));
                assert.equal(h.radius, acid ? 160 : 178);
                assert.equal(h.color, acid ? '#b7f53a' : '#d77dff');
                assert.equal(h.x, p.x);
                assert.equal(h.direction, acid ? undefined : side);
                assert.ok(h.hint.includes('Magma'));
                if (!acid) assert.ok(h.hint.includes('Guard or run ' + (side > 0 ? 'right' : 'left')));
                assert.ok(Duel.danger(h, p.x));
                assert.ok(!Duel.danger(h, p.x + side * (h.radius + 1)));
                assert.equal(events.find((e) => e.type === 'warning').inherited, true);
                advance(duel, 30);
                assert.equal(enemy.x, acid ? h.start + side * 145 : h.warp);
                resolve(duel);
                const hit = events.find((e) => e.type === 'hazardHit');
                assert.equal(hit.inherited, true);
                assert.equal(hit.name, name);
                assert.equal(hit.damage, Math.round((acid ? 32 : 39) * 1.2));
                assert.equal(p.hp, p.maxHp - hit.damage);
                assert.equal(p.venom, acid ? 1.5 : 0);
                assert.equal(p.vy, 0);
                assert.equal(duel.hazardWait, 2.8);
                assert.equal(duel.style, 'Apex');
            });

            it(name + ' rewards a walk or a late dodge at the ' + wall + ' wall', () => {
                for (const dodge of [false, true]) {
                    const { duel, p, enemy, events } = secondMove(signature, side);
                    resolve(duel, (h) =>
                        dodge ? { dodge: h.progress > 0.91 } : { left: side < 0, right: side > 0 }
                    );
                    const miss = events.find((e) => e.type === 'hazardMiss');
                    assert.equal(miss.name, name);
                    assert.equal(miss.donor, 'Magma');
                    assert.equal(miss.inherited, true);
                    assert.ok(!miss.blocked);
                    assert.equal(
                        events.some((e) => e.type === 'evade'),
                        dodge
                    );
                    assert.equal(p.hp, p.maxHp);
                    assert.equal(p.poison, 0);
                    assert.equal(p.meter, 24);
                    assert.equal(enemy.state, 'hurt');
                    assert.equal(enemy.duration, acid ? 1.27 : 1.05);
                    assert.equal(duel.hazardWait, 2.8);
                }
            });
        }

        it(name + ' replaces only the middle quake and leaves the two Aftershock pulses intact', () => {
            const { duel, p, enemy, events } = clone(signature);
            for (const [hp, expected] of [
                [1, 'Crownquake'],
                [0.7, name],
                [0.35, 'Aftershock'],
            ]) {
                if (hp < 1) duel.damage(enemy, enemy.hp - Math.floor(enemy.maxHp * hp));
                for (let i = 0; i < 540 && !duel.hazard; i++) duel.step(1 / 60, { guard: true });
                const h = duel.hazard;
                assert.equal(h.name, expected);
                assert.equal(!!h.inherited, hp === 0.7);
                if (hp === 1) assert.equal(h.duration, 1.3);
                if (hp === 0.35) {
                    assert.equal(h.duration, 1.65);
                    assert.equal(h.pulse, 1);
                    assert.equal(h.safeCenter, true);
                }
                resolve(duel, (zone) => {
                    if (!Duel.danger(zone, p.x)) return {};
                    const direction = zone.safeCenter
                        ? Math.sign(zone.x - p.x)
                        : zone.direction || (zone.x < 600 ? 1 : -1);
                    return { right: direction > 0, left: direction < 0 };
                });
            }
            assert.equal(events.filter((e) => e.type === 'hazardPulse').length, 1);
            assert.equal(events.filter((e) => e.type === 'hazardMiss').length, 3);
            assert.equal(events.filter((e) => e.type === 'phase').length, 1);
        });
    }

    it('lets guard stop a copied slash but not the original or acid, with a smaller reward', () => {
        for (const side of [-1, 1]) {
            for (const conduit of [false, true]) {
                const { duel, p, enemy, events } = secondMove('Phantom', side);
                if (conduit) p.genes.Tail = 'Cybernetic';
                resolve(duel, () => ({ guard: true }));
                assert.equal(p.hp, p.maxHp);
                assert.equal(p.meter, conduit ? 17 : 5);
                assert.equal(enemy.duration, 0.65);
                assert.equal(events.filter((e) => e.type === 'hazardMiss' && e.blocked).length, 1);
                assert.ok(!events.some((e) => e.type === 'evade' || e.type === 'hazardHit'));
            }
            for (const [signature, style] of [
                ['Phantom', 'Phantom'],
                ['Viper', 'Apex'],
            ]) {
                const { duel, p } = secondMove(signature, side, { style });
                resolve(duel, () => ({ guard: true }));
                assert.equal(p.hp, p.maxHp - (signature === 'Viper' ? 32 : 39));
            }
        }
    });

    it('skips the copy on a burst through half health, preserving the frenzy opener', () => {
        const { duel, enemy, events } = clone('Viper');
        duel.hazardCount = 1;
        duel.hazardWait = 0;
        duel.damage(enemy, enemy.hp - Math.floor(enemy.maxHp * 0.32));
        for (let i = 0; i < 400 && !duel.hazard; i++) duel.step(1 / 60);
        assert.equal(events.find((e) => e.type === 'windup').move, 'special');
        assert.equal(events.filter((e) => e.type === 'warning').length, 1);
        assert.equal(duel.hazard.name, 'Aftershock');
        assert.equal(duel.hazard.pulse, 1);
        assert.equal(duel.hazardCount, 3);
    });

    it('leaves ordinary, legacy and invalid setups with the original middle Crownquake', () => {
        for (const opts of [
            { rules: 1 },
            { level: 5 },
            { inheritance: undefined },
            { inheritance: { signature: 'Apex', name: 'Magma' } },
            { inheritance: { signature: 'Phantom', name: '<script>' } },
            { inheritance: { signature: 'Viper', name: '' } },
        ]) {
            const { duel, events } = secondMove('Phantom', 1, opts);
            assert.equal(duel.inheritance, null);
            assert.equal(duel.hazard.name, 'Crownquake');
            assert.equal(duel.hazard.duration, 1.3);
            assert.equal(duel.hazard.inherited, undefined);
            assert.ok(events.every((e) => !('inherited' in e)));
        }
        for (const opts of [{ training: true }, { autoStyle: 'Phantom' }, { style: 'Viper' }]) {
            assert.equal(clone('Phantom', opts).duel.inheritance, null);
        }
    });
});

describe('Aftershock', () => {
    function lastWave(side, strategy, rules = 2) {
        const { duel, p, enemy, events } = match({
            training: false,
            rules,
            style: 'Apex',
            level: 6,
            difficulty: 1.2,
            catalyst: 2,
            echo: 'Toxic',
        });
        enemy.hp = Math.round(enemy.maxHp * 0.29);
        enemy.phase = 2;
        duel.hazardCount = 2;
        duel.hazardWait = 0;
        p.x = side === 1 ? 122 : 1078;
        enemy.x = p.x + side * 300;
        duel.step(1 / 60);
        const { x } = duel.hazard;
        let t = 0;
        while (duel.hazard && t++ < 300) {
            const h = duel.hazard;
            assert.equal(h.x, x);
            const towards = strategy === 'hold' && t > 19 && Math.abs(p.x - x) > 28;
            duel.step(1 / 60, {
                left: towards && x < p.x,
                right: towards && x > p.x,
                dodge: strategy === 'late' && h.progress > 0.91 && h.pulse !== 2,
            });
        }
        assert.equal(duel.hazard, null);
        return { p, enemy, events: events.map((e) => e.type).filter((type) => type.startsWith('hazard')) };
    }
    for (const side of [-1, 1]) {
        it(
            'leaves a walkable escape even with a slow build at the ' +
                (side === 1 ? 'left' : 'right') +
                ' wall',
            () => {
                const { p, enemy, events } = lastWave(side, 'hold');
                assert.ok(Math.abs(p.x - enemy.x) > 170, 'boss lands outside the safe gap');
                assert.equal(p.hp, p.maxHp);
                assert.deepEqual(events, ['hazardPulse', 'hazardMiss']);
            }
        );
        it(
            'punishes a last-second neutral dodge only once at the ' +
                (side === 1 ? 'left' : 'right') +
                ' wall',
            () => {
                assert.deepEqual(lastWave(side, 'late').events, ['hazardPulse', 'hazardHit']);
                assert.deepEqual(lastWave(side, 'idle').events, ['hazardHit']);
            }
        );
    }
    it('uses a single pulse for a legacy recording', () => {
        assert.deepEqual(lastWave(1, 'late', 1).events, ['hazardMiss']);
    });
});

describe('Nemesis counterplay', () => {
    const challenge = (options = {}) =>
        match({ training: false, style: 'Slugger', level: 1, rules: 2, sequence: 'JJK', ...options });
    it('names its predicted finisher before the player commits to the third attack', () => {
        const { duel, p, enemy, events } = challenge();
        for (let n = 0; n < 60 && p.chain < 2; n++) duel.step(1 / 60, { jab: true });
        assert.equal(duel.sequence, 'JJ');
        assert.equal(enemy.counterMove, 'Heavy');
        assert.equal(enemy.intent, 'PARRY');
        advance(duel, 35, { heavy: true });
        assert.ok(events.some((e) => e.type === 'parry' && e.source === 1 && e.move === 'heavy'));
        assert.equal(duel.strings.JJK, undefined);
    });
    it('catches precisely the learned finisher at every body and catalyst speed', () => {
        for (const body of ELEMENT_TYPES)
            for (const catalyst of [0, 2, 3])
                for (const sequence of ['JJJ', 'JJK'])
                    for (const move of ['jab', 'heavy']) {
                        const { duel, p, enemy, events } = match(
                            { training: false, style: 'Slugger', level: 1, rules: 2, sequence, catalyst },
                            body
                        );
                        for (let n = 0; n < 90 && p.chain < 2; n++) duel.step(1 / 60, { jab: true });
                        assert.equal(enemy.counterMove, sequence === 'JJJ' ? 'Jab' : 'Heavy');
                        const offset = events.length;
                        advance(duel, 49, { [move]: true });
                        const response = events
                            .slice(offset)
                            .find((e) => e.type === 'hit' || e.type === 'parry');
                        const predicted = (move === 'jab') === (sequence === 'JJJ');
                        assert.equal(
                            response?.type,
                            predicted ? 'parry' : 'hit',
                            [body, catalyst, sequence, move].join(' ')
                        );
                        assert.equal(response.source, predicted ? 1 : 0);
                    }
    });
    it('exposes an opening when the player holds back', () => {
        const { duel, p, enemy, events } = challenge();
        for (let n = 0; n < 60 && p.chain < 2; n++) duel.step(1 / 60, { jab: true });
        advance(duel, 40);
        assert.ok(enemy.openFor && !enemy.parry);
        advance(duel, 32, { heavy: true });
        assert.ok(events.some((e) => e.type === 'hit' && e.source === 0 && e.move === 'heavy'));
        assert.equal(duel.strings.JJK, 1);
    });
    it('ignores a corrupt or absent champion sequence and never adds it to older tapes', () => {
        for (const options of [{ sequence: '???' }, { sequence: null }, { rules: 1 }]) {
            const { duel, p, enemy } = challenge(options);
            for (let n = 0; n < 60 && p.chain < 2; n++) duel.step(1 / 60, { jab: true });
            assert.equal(duel.legacy, null);
            assert.ok(!enemy.counterMove);
        }
    });
    it('recognizes a repeated jab into heavy in a Flurry bout without a prior crown', () => {
        const { duel, p, enemy } = challenge({ style: 'Flurry', level: 2, sequence: null });
        for (let n = 0; n < 3600 && duel.winner === null; n++) {
            duel.step(1 / 60, p.chain ? { heavy: true } : { jab: true });
            if (enemy.counterMove === 'Heavy') return;
        }
        assert.fail('Expected a warning when alternating');
    });
});

describe('Nemesis adapts to a bluff', () => {
    it('stops offering free parries once baited, and only trusts the original finish after two more clean repeats', () => {
        const { duel, p, enemy } = match({
            training: false,
            style: 'Slugger',
            level: 1,
            rules: 2,
            sequence: 'JJK',
        });
        const ai = duel.brains[1];
        // Only throw the heavy at the first OPEN. This delayed hit must not
        // make the opponent confident in a quick heavy again.
        for (let n = 0; n < 90 && p.chain < 2; n++) duel.step(1 / 60, { jab: true });
        assert.equal(enemy.intent, 'PARRY');
        advance(duel, 45);
        advance(duel, 36, { heavy: true });
        assert.equal(ai.distrust, 2);
        let predictedAgain = false;
        for (let i = 0; i < 2400 && duel.winner === null; i++) {
            const before = ai.distrust;
            duel.step(1 / 60, p.chain === 2 ? { heavy: true } : { jab: true });
            if (enemy.counterMove) {
                assert.equal(before, 0);
                predictedAgain = true;
                break;
            }
        }
        assert.ok(predictedAgain);
    });
});

describe('Heavy sequence recovery', () => {
    it('relearns an uninterrupted heavy string after being baited but excludes delayed hits', () => {
        const { duel, enemy } = match({
            training: false,
            style: 'Slugger',
            level: 1,
            difficulty: 0.75,
            rules: 2,
            sequence: 'KKK',
        });
        const ai = duel.brains[1];
        for (let i = 0; i < 450 && !enemy.counterMove; i++) duel.step(1 / 60, { heavy: true });
        assert.equal(enemy.counterMove, 'Heavy');
        for (let i = 0; i < 130 && (enemy.intent || enemy.parry); i++) duel.step(1 / 60);
        assert.ok(enemy.openFor > 0);
        let previous = 2;
        for (let i = 0; i < 3000 && duel.winner === null; i++) {
            duel.step(1 / 60, { heavy: true });
            if (ai.distrust !== previous) {
                assert.equal(ai.distrust, previous - 1);
                assert.ok(duel.swings.at(-2) - duel.swings.at(-1) > 0.8, 'a full heavy completed');
                previous = ai.distrust;
                if (previous === 0) return;
            }
        }
        assert.fail('Two on-tempo heavies should restore the prediction');
    });
});
