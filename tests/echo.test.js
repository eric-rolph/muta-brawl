const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, ELEMENT_TYPES } = require('../genetics.js');
const Duel = require('../duel.js');
const Echo = require('../echo.js');

function bout(element, options = {}) {
    const rng = () => 0.51;
    const hero = new Creature('Solo', false, 'Normal', { rng });
    const rival = new Creature('Coach', false, 'Volcanic', { rng });
    const events = [];
    const duel = new Duel(hero, rival, {
        training: true,
        echo: element,
        ...options,
        rng,
        onEvent: (e) => events.push({ time: 60 - duel.remaining, ...e }),
    });
    duel.practiceTimer = Infinity;
    const [player, enemy] = duel.fighters;
    player.x = 480;
    enemy.x = 720;
    player.meter = 40;
    const advance = (frames, input = {}) => {
        for (let i = 0; i < frames; i++) duel.step(1 / 60, input);
    };
    const tap = (move, frames = 1) => {
        advance(1, { [move]: true });
        advance(frames - 1);
    };
    const log = (type) => events.filter((e) => e.type === type);
    return { duel, player, enemy, advance, tap, log, events };
}

describe('Echo recording and playback', () => {
    it('leaves legacy, invalid and spectator fights unchanged', () => {
        for (const [element, options] of [
            [undefined, {}],
            ['bogus', {}],
            ['Normal', { training: false, autoStyle: 'Slugger' }],
        ]) {
            const { duel, advance, log } = bout(element, options);
            advance(60, { jab: true, echo: true });
            assert.equal(duel.echo, null);
            assert.equal(log('echoCast').length, 0);
        }
    });

    it('does not take away a last-frame match-winning hit when equipped', () => {
        for (const element of [undefined, 'Normal']) {
            const { duel, player } = bout(element);
            duel.start(player, 'jab');
            player.age = player.duration - 1 / 240;
            duel.remaining = 1 / 120;
            duel.step(1 / 120);
            assert.equal(duel.reason, 'Time');
            assert.equal(duel.winner, 0);
        }
    });

    it('requires an attempt, 40 meter and a fresh press, spending only once', () => {
        const { duel, player, advance, tap, log } = bout('Normal');
        advance(1, { echo: true, jab: true });
        advance(32, { echo: true });
        assert.deepEqual(duel.echo.record, ['jab']);
        assert.equal(duel.echo.ready, true);
        assert.equal(log('echoCast').length, 0);
        advance(1);
        player.meter = 39;
        advance(2, { echo: true });
        player.meter = 40;
        advance(2, { echo: true });
        assert.equal(duel.echo.spent, false);
        advance(1);
        tap('echo');
        assert.equal(player.meter, 0);
        assert.equal(duel.echo.spent, true);
        assert.equal(duel.echo.ready, false);
        player.meter = 100;
        advance(130);
        tap('echo');
        assert.equal(log('echoCast').length, 1);
        assert.equal(player.meter, 100);
    });

    it('keeps the last three attacks including whiffs and caps only long gaps', () => {
        const { duel, player, enemy, advance, log } = bout('Normal');
        player.x = 122;
        enemy.x = 1078;
        const attempt = (key, frames) => {
            advance(1, { left: true, [key]: true });
            advance(frames - 1, { left: true });
        };
        attempt('heavy', 70);
        attempt('jab', 30);
        attempt('jab', 90);
        attempt('heavy', 70);
        assert.equal(log('whiff').length, 4);
        assert.deepEqual(duel.echo.record, ['jab', 'jab', 'heavy']);
        attempt('echo', 155);
        const misses = log('echoMiss');
        assert.deepEqual(
            misses.map((e) => e.move),
            ['jab', 'jab', 'heavy']
        );
        assert.ok(misses.every((e) => e.reason === 'range'));
        assert.ok(misses.every((e) => e.x < enemy.x - 240), 'miss feedback belongs on the double');
        assert.ok(Math.abs(misses[1].time - misses[0].time - 0.5) < 0.012);
        assert.ok(Math.abs(misses[2].time - misses[1].time - 0.85) < 0.012);
        assert.equal(duel.echo.mark, 0);
        assert.equal(duel.echo.ghost, null);
    });

    it('vaults behind at close range without moving the hero or stunning the rival', () => {
        const { duel, enemy, player, tap, advance, log } = bout('Toxic');
        tap('jab', 40);
        const hp = enemy.hp;
        const x = player.x;
        tap('echo', 17);
        assert.ok(duel.echo.ghost.x > enemy.x);
        assert.equal(duel.echo.ghost.facingRight, false);
        assert.equal(player.x, x);
        advance(9);
        assert.equal(enemy.hp, hp - 4);
        assert.equal(enemy.state, 'idle');
        assert.equal(log('echoMark').length, 1);
        assert.ok(duel.echo.mark > 1.3);
        advance(90);
        assert.equal(duel.echo.mark, 0);
        tap('jab', 30);
        assert.equal(log('echoReact').length, 0);
    });

    it('is stopped by guard, dodge and a telegraphed hazard', () => {
        for (const reason of ['guard', 'evade', 'armor']) {
            const { duel, enemy, player, tap, advance, log } = bout('Volcanic');
            tap('jab', 40);
            if (reason === 'guard') duel.defend(enemy);
            if (reason === 'armor') assert.ok(duel.practiceQuake());
            tap('echo', 14);
            if (reason === 'evade') duel.dodge(enemy, false);
            advance(15);
            assert.equal(log('echoMiss')[0].reason, reason);
            assert.equal(duel.echo.mark, 0);
            if (reason === 'armor') {
                advance(72);
                assert.ok(player.hp < player.maxHp);
                assert.equal(log('hazardHit').length, 1);
            }
        }
    });

    it('does not consume ordinary controls and freezes the recording during a summon', () => {
        const { duel, tap, advance, log } = bout('Toxic');
        tap('jab', 40);
        advance(1, { echo: true, heavy: true });
        advance(48);
        assert.deepEqual(duel.echo.record, ['jab']);
        assert.equal(log('windup').at(-1).move, 'heavy');
        assert.equal(log('echoReact').length, 1);
    });

    it('resets the lesson while preserving donor appearance, never resets a live bout', () => {
        const { duel, tap } = bout('Toxic');
        duel.echo.donor = duel.fighters[1].creature;
        tap('jab', 40);
        tap('echo', 30);
        const fresh = duel.resetEcho();
        assert.equal(fresh.element, 'Toxic');
        assert.equal(fresh.donor, duel.fighters[1].creature);
        assert.deepEqual(fresh.record, []);
        assert.equal(fresh.mark, 0);
        assert.equal(fresh.ghost, null);
        assert.equal(fresh.spent, false);
        assert.equal(bout('Toxic', { training: false }).duel.resetEcho(), null);
    });
});

describe('Borrowed attacks', () => {
    it('rejects incomplete, unknown and unordered moves and falls back to live recording', () => {
        for (const bad of [
            undefined,
            null,
            {},
            { record: 'jab', times: [1] },
            { record: [], times: [] },
            { record: ['jab'], times: [] },
            { record: ['special'], times: [1] },
            { record: ['jab', 'jab', 'jab', 'jab'], times: [0, 1, 2, 3] },
            { record: ['jab', 'heavy'], times: [4, 3] },
            { record: ['jab', 'heavy'], times: [1, 1] },
            ...[NaN, -1, 62, Infinity, '1', null].map((value) => ({ record: ['jab'], times: [value] })),
        ]) {
            assert.equal(Echo.validPattern(bad), false);
            const { duel, tap } = bout('Normal', { borrowed: bad });
            assert.equal(duel.echo.borrowed, false);
            tap('jab');
            assert.deepEqual(duel.echo.record, ['jab']);
        }
    });

    it('captures the rival after spending Echo and carries the last three attempts into the next bout', () => {
        const { duel, enemy, player, tap, advance, log } = bout('Volcanic');
        tap('jab', 40);
        tap('echo', 80);
        player.x = 122;
        enemy.x = 1078;
        for (const move of ['heavy', 'jab', 'special', 'heavy', 'jab']) {
            duel.start(enemy, move);
            advance(100, { left: true });
        }
        const attempts = log('windup')
            .filter((e) => e.source === 1 && e.move !== 'special')
            .slice(-3);
        const borrowed = { record: duel.echo.rivalRecord, times: duel.echo.rivalTimes };
        assert.deepEqual(borrowed.record, ['jab', 'heavy', 'jab']);
        assert.deepEqual(
            borrowed.times,
            attempts.map((e) => e.time)
        );
        assert.ok(Echo.validPattern(borrowed));
        assert.deepEqual(duel.echo.record, ['jab']);
        const next = bout('Toxic', { borrowed });
        assert.equal(next.duel.echo.ready, true);
        next.tap('heavy', 70);
        assert.deepEqual(next.duel.echo.record, borrowed.record);
        borrowed.record[1] = 'jab';
        borrowed.times[1] = 0;
        const fresh = next.duel.resetEcho();
        assert.equal(fresh.borrowed, true);
        assert.deepEqual(fresh.record, ['jab', 'heavy', 'jab']);
        assert.deepEqual(
            fresh.times,
            attempts.map((e) => e.time)
        );
        assert.equal(bout('Toxic').duel.echo.borrowed, false);
        assert.equal(bout(undefined, { borrowed }).duel.echo, null);
    });

    it('replays a borrowed rhythm immediately, reacting only once across three hits', () => {
        const borrowed = { record: ['jab', 'jab', 'heavy'], times: [0, 0.55, 1] };
        const { duel, player, tap, advance, log } = bout('Toxic', { borrowed });
        tap('echo', 27);
        assert.equal(player.meter, 0);
        tap('jab', 60);
        advance(52);
        const hits = log('echoStrike');
        assert.deepEqual(
            hits.map((e) => e.move),
            borrowed.record
        );
        assert.ok(Math.abs(hits[1].time - hits[0].time - 0.55) < 0.012);
        assert.ok(Math.abs(hits[2].time - hits[0].time - 1) < 0.012);
        assert.equal(log('echoMark').length, 1);
        assert.equal(log('echoReact').length, 1);
        assert.equal(duel.echo.mark, 0);
        assert.equal(duel.echo.ghost, null);
    });
});

describe('Stolen finales', () => {
    const clip = (signature) => ({ signature, record: ['jab'], times: [4.2] });

    it('preserves old clips and rejects unrelated signature names', () => {
        const legacy = { record: ['jab', 'heavy', 'jab'], times: [0, 0.5, 2] };
        assert.ok(Echo.validPattern(legacy));
        assert.deepEqual(Echo.playback(legacy), [
            { move: 'jab', windup: 0.13, impact: 0.36 },
            { move: 'heavy', windup: 0.23, impact: 0.86 },
            { move: 'jab', windup: 0.13, impact: 1.71 },
        ]);
        const { tap, log } = bout('Normal', { borrowed: legacy });
        tap('echo', 125);
        assert.equal(log('echoWarning').length, 0);
        assert.deepEqual(
            log('echoStrike').map((e) => e.damage),
            [4, 8, 4]
        );
        assert.ok(log('echoStrike').every((e) => !('signature' in e)));
        for (const invalid of ['Apex', '__proto__', {}, ['Viper'], null]) {
            assert.equal(Echo.validPattern(clip(invalid)), false);
        }
    });

    for (const signature of ['Viper', 'Phantom']) {
        it(signature + ' replaces only the final beat and matches the displayed timing', () => {
            const borrowed = { signature, record: ['jab', 'heavy', 'jab'], times: [0, 0.4, 0.75] };
            const { duel, tap, log } = bout('Toxic', { borrowed });
            const beats = Echo.playback(borrowed);
            assert.ok(Echo.validPattern(borrowed));
            assert.deepEqual(
                beats.slice(0, 2),
                Echo.playback({ ...borrowed, signature: undefined }).slice(0, 2)
            );
            assert.equal(beats[2].signature, signature);
            assert.equal(beats[2].windup, 0.75);
            assert.ok(Math.abs(beats[2].impact - 1.61) < 1e-8);
            tap('echo', 128);
            const strikes = log('echoStrike');
            assert.equal(strikes.length, 3);
            assert.deepEqual(
                strikes.map((e) => e.signature),
                [undefined, undefined, signature]
            );
            assert.deepEqual(
                strikes.map((e) => e.damage),
                [4, 8, signature === 'Viper' ? 10 : 14]
            );
            assert.equal(log('echoWarning').length, 1);
            assert.ok(Math.abs(strikes[2].time - beats[2].impact) < 0.01);
            assert.ok(Math.abs(strikes[2].time - log('echoWarning')[0].time - 0.75) < 0.01);
            assert.equal(duel.echo.warning, null);
            assert.equal(duel.echo.ghost, null);
            const fresh = duel.resetEcho();
            assert.equal(fresh.signature, signature);
            assert.deepEqual(Echo.playback(fresh), beats);
            assert.equal(fresh.spent, false);
            assert.equal(fresh.warning, null);
        });

        it(signature + ' shows its lane for 0.75s, marks on hit, and reacts once on confirmation', () => {
            const { duel, player, enemy, tap, advance, log } = bout('Volcanic', {
                borrowed: clip(signature),
            });
            tap('echo', 23);
            const zone = duel.echo.warning;
            assert.equal(zone.name, Echo.signatures[signature].name);
            assert.equal(zone.signature, signature);
            assert.equal(zone.x, enemy.x);
            assert.equal(zone.radius, signature === 'Viper' ? 160 : 210);
            assert.ok(zone.progress > 0.5 && zone.progress < 0.53);
            assert.equal(player.meter, 0);
            assert.equal(duel.hazard, null);
            assert.equal(enemy.hp, enemy.maxHp);
            advance(21);
            assert.ok(duel.echo.warning);
            advance(1);
            assert.equal(duel.echo.warning, null);
            assert.equal(duel.echo.ghost.state, 'strike');
            assert.equal(duel.echo.ghost.signature, signature);
            assert.equal(enemy.state, 'idle');
            const hit = log('echoStrike')[0];
            assert.equal(hit.laneX, zone.x);
            assert.equal(hit.direction, zone.direction);
            assert.equal(hit.radius, zone.radius);
            assert.equal(hit.name, zone.name);
            assert.equal(log('echoMark')[0].signature, signature);
            assert.equal(enemy.maxHp - enemy.hp, hit.damage);
            assert.ok(duel.echo.mark > 1.38);
            tap('jab', 32);
            tap('jab', 32);
            assert.equal(log('echoReact').length, 1);
            assert.equal(log('echoReact')[0].name, 'Rupture');
        });

        it(signature + ' misses a retreat, a dodge, armored windup or an enemy hazard', () => {
            for (const kind of ['retreat', 'dodge', 'windup', 'hazard']) {
                const { duel, enemy, tap, advance, log } = bout('Normal', { borrowed: clip(signature) });
                if (kind === 'windup') duel.start(enemy, 'heavy');
                if (kind === 'hazard') assert.ok(duel.practiceQuake());
                tap('echo');
                const { x, radius } = duel.echo.warning;
                for (let i = 1; i < 45; i++) {
                    if (kind === 'retreat') {
                        duel.walk(enemy, 1);
                        duel.walk(enemy, 1);
                        duel.walk(enemy, 1);
                    }
                    if (kind === 'dodge' && i === 38) duel.dodge(enemy, false);
                    assert.equal(duel.echo.warning.x, x);
                    advance(1);
                }
                if (kind === 'retreat') assert.ok(enemy.x > x + radius);
                const miss = log('echoMiss')[0];
                assert.equal(miss.signature, signature);
                assert.equal(miss.laneX, x);
                assert.equal(
                    miss.reason,
                    kind === 'retreat' ? 'range' : kind === 'dodge' ? 'evade' : 'armor'
                );
                assert.equal(log('echoStrike').length, 0);
                assert.equal(duel.echo.mark, 0);
                assert.equal(enemy.hp, enemy.maxHp);
            }
        });
    }

    it('Acid Wake penetrates guard while the stronger Ghost Step is blocked', () => {
        for (const signature of ['Viper', 'Phantom']) {
            const { duel, enemy, tap, log } = bout('Normal', { borrowed: clip(signature) });
            duel.defend(enemy);
            tap('echo', 48);
            assert.equal(enemy.state, 'guard');
            if (signature === 'Viper') {
                assert.equal(enemy.maxHp - enemy.hp, 10);
                assert.equal(log('echoMark').length, 1);
            } else {
                assert.equal(enemy.hp, enemy.maxHp);
                assert.equal(log('echoMiss')[0].reason, 'guard');
                assert.equal(duel.echo.mark, 0);
            }
        }
    });

    it('Ghost Step crosses either way, including at a wall, and never swaps the real fighters', () => {
        for (const [heroX, foeX] of [
            [480, 720],
            [720, 480],
            [840, 1078],
            [360, 122],
        ]) {
            const { duel, player, enemy, tap, advance, log } = bout('Normal', { borrowed: clip('Phantom') });
            player.x = heroX;
            enemy.x = foeX;
            tap('echo', 14);
            assert.ok(duel.echo.ghost.y < -125);
            const direction = Math.sign(heroX - foeX);
            assert.equal(duel.echo.warning.direction, direction);
            advance(19);
            assert.equal(Math.sign(duel.echo.ghost.x - enemy.x), -direction);
            assert.equal(duel.echo.ghost.facingRight, direction > 0);
            advance(14);
            assert.equal(log('echoStrike').length, 1);
            assert.equal(Math.sign(player.x - enemy.x), direction);
        }
    });
});

describe('Echo reactions', () => {
    it('turns excess Mend healing into a persistent shield against incoming damage', () => {
        for (const missing of [0, 12]) {
            const { duel, player, tap, log, advance } = bout('Normal');
            player.hp -= missing;
            tap('jab', 40);
            tap('echo', 30);
            tap('jab', 30);
            const e = log('echoReact')[0];
            assert.equal(e.amount, 30);
            assert.equal(e.heal, missing);
            assert.equal(e.shield, 30 - missing);
            assert.equal(player.hp, player.maxHp);
            advance(300);
            assert.equal(player.shield, e.shield);
            player.burn = 0.5;
            advance(40);
            assert.equal(player.hp, player.maxHp);
            assert.equal(player.shield, e.shield - 3);
            const tick = log('tick').at(-1);
            assert.equal(tick.damage, 0);
            assert.equal(tick.absorbed, 3);
            assert.deepEqual(duel.damage(player, e.shield + 4), { damage: 7, absorbed: e.shield - 3 });
            assert.equal(player.shield, 0);
            assert.equal(player.hp, player.maxHp - 7);
        }
    });

    it('stacks Blight with the full damage of a later Toxic special', () => {
        for (const paired of [false, true]) {
            const { player, enemy, tap, log } = bout('Toxic');
            player.genes.Head = 'Toxic';
            if (paired) player.creature.parts.LeftArm.element = 'Toxic';
            tap('jab', 40);
            tap('echo', 30);
            tap('jab', 30);
            assert.ok(enemy.poison > 0 && enemy.blight > 0);
            player.meter = 100;
            tap('special', 420);
            const poison = log('tick').filter((e) => e.move === 'poison');
            assert.equal(poison.filter((e) => e.blight).length * 3, paired ? 36 : 24);
            assert.equal(poison.filter((e) => !e.blight).length * 3, 18);
            assert.equal(enemy.poison, 0);
        }
    });

    for (const element of ELEMENT_TYPES) {
        it(element + ' reacts once and rewards matching the arm that confirmed', () => {
            for (const move of ['jab', 'heavy'])
                for (const paired of [true, false]) {
                    const { duel, player, enemy, tap, advance, log } = bout(element);
                    const other = element === 'Normal' ? 'Toxic' : 'Normal';
                    player.creature.parts.LeftArm.element = paired === (move === 'jab') ? element : other;
                    player.creature.parts.RightArm.element = paired === (move === 'heavy') ? element : other;
                    assert.equal(Duel.echoBoost(player.creature, element, move), paired);
                    assert.equal(Duel.echoBoost(player.creature, element, 'special'), false);
                    player.hp -= 80;
                    enemy.meter = 100;
                    tap('jab', 40);
                    tap('echo', 30);
                    const health = player.hp;
                    const hp = enemy.hp;
                    assert.ok(duel.echo.mark > 0);
                    tap(move);
                    for (let i = 0; i < 45 && !duel.echo.reacted; i++) advance(1);
                    const event = log('echoReact')[0];
                    const trait = Duel.echoTrait(element);
                    const amount = paired ? trait.boosted : trait.amount;
                    assert.equal(event.boosted, paired);
                    assert.equal(event.amount, amount);
                    assert.equal(event.name, trait.name);
                    assert.equal(duel.echo.mark, 0);
                    if (element === 'Normal') assert.equal(player.hp - health, amount);
                    if (element === 'Toxic') assert.ok(enemy.poison >= amount / 6);
                    if (element === 'Volcanic')
                        assert.equal(hp - enemy.hp, log('hit').at(-1).damage + amount);
                    if (element === 'Cybernetic') assert.equal(enemy.meter, 100 - amount);
                    advance(85, { jab: true });
                    assert.equal(log('echoReact').length, 1);
                }
        });
    }
});

describe('Echo result recap', () => {
    it('credits a stolen finisher when it recovers a missed mark but not after an earlier link', () => {
        for (const block of [false, true]) {
            const { duel, enemy, tap, advance } = bout('Toxic', {
                borrowed: { signature: 'Phantom', record: ['jab', 'jab', 'heavy'], times: [0, 0.4, 0.75] },
            });
            if (block) duel.defend(enemy);
            tap('echo', 48);
            if (block) enemy.state = 'idle';
            else tap('jab', 25);
            advance(54);
            tap('jab', 20);
            assert.equal(duel.echo.reacted, true);
            assert.equal(
                duel.echo.recap,
                block ? 'Ghost Step rescued the link · 14 damage' : 'Ghost Step · 14 damage'
            );
        }
    });
    it('distinguishes a blocked signature from a missed follow-up', () => {
        for (const guard of [false, true]) {
            const { duel, enemy, tap } = bout('Normal', {
                borrowed: { signature: 'Phantom', record: ['jab'], times: [1] },
            });
            if (guard) duel.defend(enemy);
            tap('echo', 60);
            assert.equal(
                duel.echo.recap,
                guard ? 'Ghost Step · blocked' : 'Ghost Step · 14 damage · No follow-up'
            );
        }
    });
});
