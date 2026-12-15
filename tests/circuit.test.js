const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { EconomyManager } = require('../economy.js');
const { Creature, BodyPart, PART_TYPES } = require('../genetics.js');
const Duel = require('../duel.js');
const Circuit = require('../circuit.js');
const Fusion = require('../fusion.js');
const FightTape = require('../tape.js');

function career(seed = 1212) {
    const map = new Map();
    const storage = {
        getItem: (k) => map.get(k),
        setItem: (k, v) => map.set(k, v),
        removeItem: (k) => map.delete(k),
    };
    return () => new Circuit(new EconomyManager({ storage, rng: Circuit.random(seed) }));
}

describe('Circuit settlement', () => {
    it('restores a pending draft without duplicating the win or losing the original', () => {
        const load = career(),
            a = load();
        const original = a.player.parts.Head.element;
        a.start(1);
        const reward = a.rival(1);
        a.finish(true);
        assert.equal(a.finish(true), undefined);
        const b = load();
        assert.equal(b.data.run.pot, reward.amount);
        assert.equal(b.data.wins, 1);
        assert.equal(b.data.run.route, 1);
        assert.equal(b.start(0), false);
        const part = b.data.run.draft.options[0];
        if (part) assert.notEqual(b.player.parts[part].element, reward.enemy.parts[part].element);
        assert.equal(b.graft(part), true);
        assert.equal(b.graft(part), false);
        assert.equal(b.entrant.parts.Head.element, original);
        const c = load(),
            balance = c.wallet.money;
        const bank = c.bank();
        assert.equal(bank.changed, !!part);
        assert.equal(c.wallet.money, balance + reward.amount + (part ? 0 : 50));
        assert.equal(c.bank(), undefined);
        assert.equal(load().wallet.money, c.wallet.money);
    });
    it('pays no credits after two losses and allows a new run at zero balance', () => {
        const c = career()();
        c.wallet.money = 0;
        c.start(0);
        c.finish(true);
        c.graft('Head');
        const original = c.entrant;
        c.start(0);
        c.finish(false);
        assert.equal(c.level, 2);
        c.start(0);
        assert.ok(c.finish(false).busted);
        assert.equal(c.wallet.money, 0);
        assert.equal(c.player, original);
        assert.equal(c.level, 1);
        assert.ok(c.start(1));
    });
    it('awards the sixth prize once and uses the champion as a one-life Nemesis', () => {
        const load = career();
        let c = load(),
            earned = 0;
        for (let i = 0; i < 6; i++) {
            c.start(i % 2);
            earned += c.finish(true).amount;
            const opt = c.data.run.draft.options[0];
            if (!opt) earned += 50;
            const result = c.graft(opt);
            if (i < 5) assert.equal(c.level, i + 2);
            else assert.ok(result.champion);
            c = load();
        }
        assert.equal(c.wallet.money, 1000 + earned);
        assert.equal(c.data.crowns, 1);
        assert.equal(c.data.run, null);
        c.data.revenge = true;
        c.start(0);
        assert.equal(c.data.run.losses, 1);
        assert.ok(c.finish(false).busted);
        for (let i = 0; i < 5; i++) {
            c.start(0);
            c.finish(true);
            c.graft(null);
        }
        assert.equal(c.rival().amount, 1400);
        assert.deepEqual(c.rival().enemy.parts, c.data.champion.parts);
    });
    it('only offers changes to actual techniques on both routes', () => {
        const c = career()();
        for (let n = 0; n < 100; n++) {
            c.data.seed = n + 1;
            for (const r of [0, 1]) {
                const foe = c.rival(r).enemy;
                const pool = c.preview(r);
                assert.equal(new Set(pool).size, pool.length);
                for (const part of pool)
                    assert.notEqual(c.player.parts[part].element, foe.parts[part].element);
            }
        }
    });
});

describe('Fusion builds', () => {
    const hero = new Creature('Mix');
    for (let i = 0; i < 4; i++) hero.parts[PART_TYPES[i]] = new BodyPart(PART_TYPES[i], Fusion.elements[i]);
    hero.recalculateStats();
    it('offers all six pairs when all four strains are present', () => {
        assert.equal(Fusion.list(hero).length, 6);
        assert.ok(Fusion.list(hero).every((f) => f.rank === 3));
        assert.deepEqual(Fusion.list(new Creature('Pure')), []);
    });
    it('requires the selected technique, respects cooldown and never recursively triggers', () => {
        for (let k = 0; k < 6; k++) {
            let n = 0;
            const duel = new Duel(hero, new Creature('Rival'), {
                fusion: k,
                onEvent: (e) => {
                    if (e.type === 'fusion') n++;
                },
            });
            const [a, b] = duel.fighters;
            a.hp -= 25;
            b.meter = 100;
            b.poison = 1;
            a.attack = { combo: true };
            const fire = () =>
                [
                    () => duel.event('parry', a),
                    () => duel.event('break', a),
                    () => duel.event('evade', b),
                    () => duel.event('hit', a, { move: 'heavy', damage: 15 }),
                    () => duel.event('hit', a, { move: 'special' }),
                    () => duel.event('hit', a, { move: 'jab' }),
                ][k]();
            fire();
            fire();
            assert.equal(n, 1);
            assert.equal(a.activations, 1);
            assert.ok(
                [a.hp > a.maxHp - 25, b.burn > 0, a.meter > 0, b.hp < b.maxHp, b.meter < 100, a.meter > 0][k]
            );
        }
    });
});

describe('Fight tapes', () => {
    for (const type of ['pit', 'circuit'])
        it('restores mid-fight and reproduces every ' + type + ' result', () => {
            const opts = {
                style: 'Phantom',
                autoStyle: type === 'pit' ? 'Flurry' : null,
                level: 4,
                fusion: 2,
                catalyst: 1,
            };
            const pair = [new Creature('One'), new Creature('Two')];
            pair[0].parts.Head = new BodyPart('Head', 'Cybernetic');
            pair[0].recalculateStats();
            const live = new FightTape(type, pair, opts, 4, { side: 1, odds: [1.8, 2], stake: 50 });
            const begin = (t) =>
                new Duel(...t.pair.map((c) => Creature.fromData(c)), {
                    ...t.options,
                    rng: Circuit.random(t.seed),
                });
            const d = begin(live.tape);
            const input = (i) => ({
                jab: i % 90 < 42,
                guard: i % 90 >= 63,
                heavy: i % 90 >= 42 && i % 90 < 63,
                boost: i === 198,
                special: i % 47 === 0,
            });
            const replay = (saved) => {
                const film = new FightTape(type, null, null, null, null, saved),
                    copy = begin(saved);
                for (let n = 0; n < saved.frames; n++) film.step(copy, null, true);
                assert.deepEqual(copy.fighters, d.fighters);
                assert.equal(copy.winner, d.winner);
            };
            while (d.winner === null && live.tick < 7200) {
                live.step(d, input(live.tick));
                if (live.tick === 304) replay(JSON.parse(JSON.stringify(live.tape)));
            }
            assert.notEqual(d.winner, null);
            replay(JSON.parse(JSON.stringify(live.tape)));
        });
});

describe('Late circuit counterplay', () => {
    it('offers a one-bout charge for identical genomes and persists the choice', () => {
        const load = career(),
            c = load();
        const entrant = c.rival().enemy;
        c.wallet.roster.push(entrant);
        c.data.active = entrant.id;
        c.start(0);
        c.finish(true);
        assert.deepEqual(c.data.run.draft.options, []);
        assert.equal(c.graft('reserve'), true);
        const restored = load();
        const d = new Duel(restored.player, restored.rival().enemy, { reserve: restored.data.run.reserve });
        assert.equal(d.fighters[0].meter, 100);
        restored.start(0);
        restored.finish(false);
        assert.equal(load().data.run.reserve, false);
    });
    it('keeps a newly named champion and saves the style that earned the crown', () => {
        const load = career(),
            c = load();
        for (let i = 0; i < 6; i++) {
            c.start(0);
            c.finish(true, { stylePoints: { pressure: 3, defense: 5 } });
            c.graft(c.data.run.draft.options[0]);
        }
        const b = load();
        assert.equal(b.data.memory, 'defense');
        assert.equal(b.data.champion.name, b.player.name);
    });
    it('changes the safe area between Ghost Step, Crownquake and Aftershock', () => {
        for (const direction of [-1, 1]) {
            const h = { x: 600, radius: 178, direction };
            assert.equal(Duel.danger(h, 600 + direction * 180), false);
            assert.equal(Duel.danger(h, 600 - direction * 255), true);
        }
        const slam = { x: 600, radius: 136 };
        const last = { ...slam, safeCenter: true };
        for (const x of [123, 400, 610, 920, 1078]) {
            assert.notEqual(Duel.danger(slam, x), Duel.danger(last, x));
        }
    });
    it('resolves the final quake on the exact bands the renderer highlights', () => {
        for (const move of [true, false]) {
            const q = new Duel(new Creature('Player'), new Creature('Boss'), { style: 'Apex', level: 6 });
            const [hero, boss] = q.fighters;
            boss.hp = Math.floor(boss.maxHp * 0.25);
            boss.phase = 2;
            q.hazardCount = 2;
            for (let i = 0; i < 100 && !q.hazard; i++) q.step(1 / 60);
            assert.equal(q.hazard.name, 'Aftershock');
            while (q.hazard) {
                const delta = q.hazard.x - hero.x;
                q.step(1 / 60, { right: move && delta > 20, left: move && delta < -20 });
            }
            assert.equal(hero.hp === hero.maxHp, move);
        }
    });
    it('keeps a Slugger’s native heavy after the inherited champion opening', () => {
        const d = new Duel(new Creature('A'), new Creature('B'), {
            style: 'Slugger',
            memory: 'pressure',
            level: 1,
        });
        const [a, b] = d.fighters;
        a.x = 450;
        b.x = 680;
        const ai = d.brains[1];
        ai.wait = 0;
        d.think(b, a);
        assert.equal(b.move, 'jab');
        b.state = 'idle';
        ai.wait = 0;
        ai.plan = '';
        d.think(b, a);
        assert.equal(b.move, 'heavy');
    });
    it('lets a single-frame heavy connect right after the second jab', () => {
        const d = new Duel(new Creature('A'), new Creature('B'), { training: true, catalyst: 2 });
        const [a, b] = d.fighters;
        a.x = 450;
        b.x = 680;
        for (let i = 0; i < 80 && a.chain !== 2; i++) d.step(1 / 60, { jab: true });
        assert.equal(a.chain, 2);
        d.step(1 / 60, { heavy: true });
        for (let i = 0; i < 25; i++) d.step(1 / 60);
        assert.equal(a.move, 'heavy');
        assert.equal(a.attack.combo, true);
    });
});
