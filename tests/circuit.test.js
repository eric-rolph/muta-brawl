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

describe('Echo relay and recordings', () => {
    const capture = (element = 'Toxic', reacted = true) => ({
        duel: {
            fighters: [{ activations: 0 }],
            echo: { element, reacted, rivalRecord: ['heavy', 'jab', 'heavy'], rivalTimes: [1.1, 1.8, 2.47] },
        },
    });
    it('stores a rival’s attack pattern through draft, reload and loss, retiring it on extraction', () => {
        const load = career();
        let c = load();
        c.chooseDonor(2);
        assert.equal(c.donor.name, 'Bolt');
        c.start(0);
        const first = c.finish(true, capture('Cybernetic'));
        assert.equal(first.amount, 105);
        assert.equal(c.finish(true, capture('Cybernetic')), undefined);
        c = load();
        assert.equal(c.data.run.draft.reaction, 'Cybernetic');
        assert.equal(c.data.run.draft.bonus, 25);
        c.graft(null);
        c.chooseDonor(3);
        c = load();
        assert.equal(c.donor.name, 'Cinder');
        assert.deepEqual(c.recording(c.donor), {
            record: ['heavy', 'jab', 'heavy'],
            times: [1.1, 1.8, 2.47],
        });
        c.start(0);
        c.finish(false, capture('Volcanic'));
        c = load();
        assert.equal(c.donor.name, 'Cinder');
        assert.deepEqual(c.data.run.relay, ['Cybernetic']);
        assert.equal(c.donors.length, 4);
        assert.equal(c.bank().amount, 155);
        c = load();
        assert.equal(c.donor.name, 'Bolt');
        assert.equal(c.donors.length, 3);
        assert.equal(c.recording(c.donor), undefined);
    });
    it('pays 250 over four different confirmed elements and records full relay once', () => {
        const load = career();
        let c = load();
        let pot = 0;
        for (const [element, bonus] of [
            ['Toxic', 25],
            ['Toxic', 0],
            ['Volcanic', 50],
            ['Normal', 75],
            ['Cybernetic', 100],
            ['Cybernetic', 0],
        ]) {
            c.start(0);
            const prize = c.rival(0).amount;
            const result = c.finish(true, capture(element));
            assert.equal(result.bonus, bonus);
            assert.equal(result.amount, prize + bonus);
            pot += prize + bonus + 50;
            c = load();
            assert.equal(c.data.run.pot, pot - 50);
            const bank = c.graft(null);
            if (bank.champion) assert.equal(bank.relay, 4);
            c = load();
        }
        assert.equal(c.data.relays, 1);
        assert.equal(c.wallet.money, 1000 + pot);
        assert.equal(c.data.run, null);
    });
    it('gives no reward for a cast without a confirmed hit and no bank on bust', () => {
        const c = career()();
        c.start(0);
        assert.equal(c.finish(true, capture('Toxic', false)).bonus, 0);
        assert.deepEqual(c.data.run.echoes, []);
        c.graft(null);
        c.start(0);
        c.finish(true, capture());
        c.graft(null);
        c.chooseDonor(3);
        c.start(0);
        c.finish(false);
        c.start(0);
        c.finish(false);
        assert.equal(c.donors.length, 3);
        assert.equal(c.wallet.money, 1000);
    });
    it('rejects corrupt recordings and ignores the new input bit in legacy and Pit tapes', () => {
        const c = career()(),
            pair = [c.player, c.rival().enemy];
        const options = { style: 'Slugger', level: 1 };
        const saved = new FightTape('circuit', pair, options, 1, {});
        saved.step(new Duel(...pair, options), { jab: true, echo: true });
        assert.equal(saved.mask, 4);
        assert.ok(FightTape.valid(saved.tape));
        saved.tape.changes[0][1] = 256;
        assert.ok(!FightTape.valid(saved.tape));
        const opt = {
            ...options,
            echo: 'Toxic',
            donor: c.donor.toJSON(),
            borrowed: { record: ['jab', 'heavy'], times: [0.23, 0.61] },
        };
        const film = new FightTape('circuit', pair, opt, 1, {});
        film.step(new Duel(...pair, opt), { echo: true });
        assert.equal(film.mask, 256);
        assert.ok(FightTape.valid(film.tape));
        opt.borrowed.times.reverse();
        assert.ok(!FightTape.valid(film.tape));
        delete opt.borrowed;
        opt.echo = 'Normal';
        assert.ok(!FightTape.valid(film.tape));
        const pit = new FightTape('pit', pair, { ...options, autoStyle: 'Flurry' }, 1, {
            side: 1,
            stake: 20,
            odds: [2, 2],
        });
        pit.step(new Duel(...pair, pit.tape.options), { boost: true, echo: true });
        assert.equal(pit.mask, 128);
        assert.ok(FightTape.valid(pit.tape));
    });
    it('recreates a borrowed double in flight and the rest of the fight from the stored tape', () => {
        const c = career()(),
            pair = [c.player, c.rival().enemy];
        const opt = {
            level: 1,
            style: 'Slugger',
            reserve: true,
            echo: 'Toxic',
            donor: c.donor.toJSON(),
            borrowed: { record: ['jab', 'heavy', 'jab'], times: [0.55, 1.14, 1.57] },
        };
        const tape = new FightTape('circuit', pair, opt, 1, {});
        const create = (t) =>
            new Duel(...t.pair.map((c) => Creature.fromData(c)), {
                ...t.options,
                rng: Circuit.random(t.seed),
            });
        const d = create(tape.tape);
        function checkpoint() {
            const t = JSON.parse(JSON.stringify(tape.tape));
            assert.ok(FightTape.valid(t));
            const film = new FightTape(null, null, null, null, null, t);
            const other = create(t);
            while (film.tick < t.frames) film.step(other, null, true);
            assert.deepEqual(other.echo, d.echo);
            assert.deepEqual(other.fighters, d.fighters);
            assert.equal(other.winner, d.winner);
        }
        while (d.winner === null && tape.tick < 7200) {
            tape.step(d, { echo: tape.tick === 30, jab: tape.tick % 90 < 45, heavy: tape.tick % 90 >= 45 });
            if (tape.tick === 50) {
                assert.ok(d.echo.ghost);
                checkpoint();
            }
        }
        assert.notEqual(d.winner, null);
        checkpoint();
    });
});

describe('Free sparring', () => {
    it('keeps the exact rival, build, donor and AI seed but records inputs independently', () => {
        const c = career()();
        const options = {
            style: 'Sentinel',
            difficulty: 1.14,
            level: 3,
            catalyst: 2,
            echo: 'Toxic',
            donor: c.donor.toJSON(),
            borrowed: { record: ['heavy', 'jab'], times: [4.6, 5.3] },
        };
        const pair = [c.player, c.rival(1, 3).enemy];
        const live = new FightTape('circuit', pair, options, 3, {});
        const first = new Duel(...pair, { ...options, rng: Circuit.random(live.tape.seed) });
        const input = (i) => ({ heavy: i % 90 < 24, echo: i === 55, guard: i % 90 >= 72 });
        for (let i = 0; i < 150; i++) live.step(first, input(i));
        const original = JSON.stringify(live.tape);
        const spec = FightTape.spar(live.tape);
        const freshPair = spec.pair.map((c) => Creature.fromData(c));
        const practice = new FightTape('spar', freshPair, spec.options, spec.venue, spec);
        const spar = new Duel(...freshPair, { ...spec.options, rng: Circuit.random(practice.tape.seed) });
        assert.equal(practice.tape.frames, 0);
        assert.equal(practice.tape.venue, 3);
        for (let i = 0; i < 150; i++) practice.step(spar, input(i));
        assert.deepEqual(first.fighters, spar.fighters);
        assert.deepEqual(first.echo, spar.echo);
        for (let i = 0; i < 60; i++) practice.step(spar, { jab: true });
        assert.equal(JSON.stringify(live.tape), original);
        assert.equal(FightTape.spar(practice.tape), null);
        assert.equal(FightTape.spar(null), null);
    });
});

describe('Rival inheritance', () => {
    function fight(strings) {
        return {
            duel: {
                fighters: [{}],
                strings,
                echo: { reacted: true, element: 'Toxic', rivalRecord: ['jab', 'heavy'], rivalTimes: [1, 2] },
            },
        };
    }
    it('only steals the lane attack from a beaten Viper or Phantom and keeps it after reload', () => {
        const load = career();
        for (let i = 1; i <= 5; i++) {
            const c = load();
            c.start(0);
            const { style } = c.rival();
            c.finish(true, fight({}));
            c.graft(null);
            c.chooseDonor(c.donors.length - 1);
            const next = load();
            const clip = next.recording(next.donor);
            assert.ok(clip);
            assert.deepEqual(clip.record, ['jab', 'heavy']);
            assert.equal(clip.signature, i === 4 ? 'Viper' : i === 5 ? 'Phantom' : undefined);
            if (i >= 4) assert.equal(style, clip.signature);
        }
    });
    it('only a crown teaches the next challengers the most common successful finish from wins', () => {
        const load = career();
        const c = load();
        c.start(0);
        c.finish(false, fight({ KKK: 99 }));
        for (let i = 0; i < 6; i++) {
            const d = load();
            assert.equal(d.data.sequence, null);
            d.start(0);
            d.finish(true, fight(i === 5 ? { KJJ: 5 } : { JJK: 2, JKJ: 1, invalid: 100 }));
            d.graft(null);
        }
        const next = load();
        assert.equal(next.data.sequence, 'JJK');
        next.start(0);
        next.finish(true, fight({ KKK: 30 }));
        next.graft(null);
        next.bank();
        assert.equal(load().data.sequence, 'JJK');
    });
});

describe('On the victory screen', () => {
    const round = (league, linked = true) => {
        league.start(0);
        league.finish(true, {
            duel: {
                fighters: [{}],
                strings: { KJJ: 4, JKJ: 2 },
                echo: {
                    reacted: linked,
                    element: 'Toxic',
                    rivalRecord: ['jab', 'heavy'],
                    rivalTimes: [1, 2],
                },
            },
        });
    };
    it('equips, persists and reverses a borrow before committing the graft', () => {
        const load = career(),
            a = load(),
            starter = a.donor.id;
        assert.equal(a.toggleReward(), false);
        assert.equal(a.leadingSequence, null);
        round(a);
        assert.equal(a.leadingSequence, 'KJJ');
        assert.equal(a.toggleReward(), true);
        const borrowed = load().donor.id;
        assert.notEqual(borrowed, starter);
        a.graft(null);
        round(a);
        a.toggleReward();
        const b = load();
        assert.notEqual(b.donor.id, borrowed);
        assert.equal(b.donor.id, b.data.run.draft.enemy.id);
        assert.equal(b.toggleReward(), true);
        assert.equal(b.donor.id, borrowed);
        assert.equal(b.data.run.strings.KJJ, 8);
        assert.equal(b.data.wins, 2);
        b.graft(null);
        round(b, false);
        assert.equal(b.toggleReward(), false);
        assert.equal(b.donor.id, borrowed);
    });
});

describe('Title records', () => {
    it('keeps six separate tallies through reload without assigning old crowns a difficulty', () => {
        const load = career();
        let c = load();
        c.data.crowns = 2;
        c.data.defended = 1;
        c.save();
        c = load();
        assert.equal(c.data.lastTier, null);
        assert.equal(
            c.data.titles.flat().reduce((a, b) => a + b),
            0
        );
        for (const defense of [false, true])
            for (const difficulty of [1.2, 0.75, 1]) {
                c.data.revenge = defense;
                c.data.difficulty = difficulty;
                for (let n = 0; n < 6; n++) {
                    c.start(0);
                    c.finish(true);
                    c.graft(null);
                }
                c = load();
                assert.equal(c.data.lastTier, { 0.75: 'Rookie', 1: 'Arcade', 1.2: 'Brutal' }[difficulty]);
            }
        assert.deepEqual(c.data.titles, [
            [1, 1],
            [1, 1],
            [1, 1],
        ]);
        assert.equal(c.data.crowns, 8);
        assert.equal(c.data.defended, 4);
    });
});

describe('The next clone', () => {
    const hit = (name, signature, finale = 'hit') => ({
        duel: {
            fighters: [{}],
            strings: { JJK: 3 },
            echo: { donor: { name }, signature, finale, reacted: false },
        },
    });
    it('retains only the last successful stolen finisher from a win, with provenance and the previous champion', () => {
        const load = career();
        let c = load();
        function fight(won, result) {
            c.start(0);
            c.finish(won, result);
            if (won) c.graft(null);
            c = load();
        }
        fight(true, hit('Pixel', 'Viper'));
        fight(false, hit('Hex', 'Phantom'));
        assert.deepEqual(c.data.run.inheritance, { name: 'Pixel', signature: 'Viper' });
        fight(true, hit('Chroma', 'Phantom'));
        fight(true, hit('Kiln', 'Viper', 'armor'));
        assert.deepEqual(c.data.run.inheritance, { name: 'Chroma', signature: 'Phantom' });
        for (let i = 0; i < 3; i++) fight(true);
        assert.deepEqual(c.data.inheritance, { name: 'Chroma', signature: 'Phantom' });
        assert.equal(c.data.previous, null);
        c.data.revenge = true;
        c.data.difficulty = 1.2;
        fight(true, hit('Kiln', 'Viper'));
        c.bank();
        assert.equal(c.data.inheritance.name, 'Chroma');
        for (let i = 0; i < 6; i++) fight(true);
        assert.equal(c.data.inheritance, null);
        assert.deepEqual(c.data.previous.inheritance, { name: 'Chroma', signature: 'Phantom' });
        assert.equal(c.data.previous.sequence, 'JJK');
        assert.equal(c.data.previous.tier, 'Arcade');
        assert.equal(c.data.history[0].tier, 'Brutal');
        assert.equal(c.data.history[0].nemesis, true);
    });
});

describe('Remembering the mirror fight', () => {
    for (const signature of ['Phantom', 'Viper'])
        it('replays and spars the same ' + signature + ' inheritance after the current crown changes', () => {
            const c = career()();
            const pair = [c.player, c.rival(0, 6).enemy];
            const options = {
                rules: 2,
                level: 6,
                style: 'Apex',
                difficulty: 0.75,
                inheritance: { name: 'Magma', signature },
                sequence: 'JJJ',
            };
            const tape = new FightTape('circuit', pair, options, 6, {});
            tape.tape.seed = 98312;
            const seed = tape.tape.seed;
            const original = new Duel(...pair, { ...options, rng: Circuit.random(seed) });
            const commands = [];
            while (!original.hazard?.inherited && original.winner === null) {
                const [me, other] = original.fighters;
                const cmd = original.hazard
                    ? { dodge: original.hazard.progress > 0.9 }
                    : other.intent || other.parry
                      ? {}
                      : me.chain === 2
                        ? { heavy: true }
                        : { jab: true };
                commands.push(cmd);
                tape.step(original, cmd);
            }
            assert.ok(original.hazard?.inherited);
            const save = JSON.parse(JSON.stringify(tape.tape));
            assert.ok(FightTape.valid(save));
            const history = new FightTape(null, null, null, null, null, save);
            const spec = FightTape.spar(save);
            c.data.inheritance = null;
            const fresh = () =>
                new Duel(...spec.pair.map((x) => Creature.fromData(x)), {
                    ...spec.options,
                    rng: Circuit.random(spec.seed),
                });
            const replay = fresh(),
                spar = fresh();
            for (const cmd of commands) {
                history.step(replay, null, true);
                spar.step(1 / 60, cmd);
            }
            assert.deepEqual(replay.hazard, original.hazard);
            assert.deepEqual(spar.hazard, original.hazard);
            assert.equal(replay.hazard.donor, 'Magma');
            assert.equal(replay.hazard.signature, signature);
            for (let n = 0; n < 140; n++) {
                for (const battle of [original, replay, spar]) battle.step(1 / 60, { guard: true });
            }
            assert.deepEqual(replay.fighters, original.fighters);
            assert.deepEqual(spar.fighters, original.fighters);
        });
});

describe('Optional Chimera defense', () => {
    function start(count = 3) {
        const load = career();
        const c = load();
        c.data.seed = 1234;
        c.data.champion = Creature.fromData(c.player);
        c.data.crowns = 1;
        c.data.revenge = true;
        c.data.sequence = 'JJJ';
        c.data.titleFusion = 1;
        for (let n = 0; n < 5; n++) {
            c.start(0);
            c.finish(true);
            const offer = c.data.run.draft.options;
            const fresh = offer.find((slot) => c.challenge(slot).slots.length > c.challenge().slots.length);
            c.graft(c.challenge().slots.length < count && fresh ? fresh : null);
        }
        return load;
    }
    function final(load, key = 'KKJ', link = 0, activations = 1) {
        const c = load();
        c.start(0);
        c.finish(true, { duel: { fighters: [{ link: { id: link }, activations }], strings: { [key]: 3 } } });
        return load();
    }
    it('only pays +750 on a defense satisfying all three criteria, even through reload', () => {
        const load = start();
        const c = final(load);
        assert.equal(c.challenge().slots.length, 3);
        assert.equal(c.challenge().earned, true);
        const balance = c.wallet.money,
            pot = c.data.run.pot;
        const result = c.graft(null);
        assert.equal(result.medal, true);
        assert.equal(result.amount, pot + 50 + 750);
        const d = load();
        assert.equal(d.wallet.money, balance + result.amount);
        assert.equal(d.data.titleFusion, 0);
        assert.equal(d.data.previous.fusion, 1);
        assert.equal(d.data.lastMedal, true);
        assert.deepEqual(d.data.medals, [0, 1, 0]);
        assert.equal(d.graft(null), false);
        assert.equal(d.bank(), undefined);
    });
    it('a final reversion can cost the medal, and forecasts match the actual bank', () => {
        const c = final(start());
        const slot = c.data.run.draft.options.find((k) => c.challenge(k).slots.length === 2);
        assert.ok(slot);
        assert.equal(c.challenge(slot).earned, false);
        const result = c.graft(slot);
        assert.equal(result.medal, false);
        assert.equal(result.champion, true);
    });
    for (const [reason, count, seq, link, activations] of [
        ['too few grafts', 2, 'JJK', 0, 1],
        ['same pattern', 3, 'JJJ', 0, 2],
        ['same fusion', 3, 'JJK', 1, 1],
        ['no activation', 3, 'JJK', 2, 0],
    ])
        it('still grants a normal title with ' + reason, () => {
            const c = final(start(count), seq, link, activations);
            assert.equal(c.challenge().earned, false);
            const pot = c.data.run.pot;
            const result = c.graft(null);
            assert.equal(result.champion, true);
            assert.equal(result.medal, false);
            assert.equal(result.amount, pot + 50);
        });
});

describe('Chimera marks', () => {
    const blank = () => Array.from({ length: 3 }, () => Array(6).fill(0));

    it('leaves unknown fusion records empty without inventing marks from old medal totals', () => {
        const load = career();
        const c = load();
        c.data.medals = [2, 3, 1];
        c.data.lastMedal = true;
        c.data.lastTier = 'Arcade';
        c.data.titleFusion = 4;
        delete c.data.chimeraMarks;
        delete c.data.lastEliteMedal;
        c.save();
        const old = load();
        assert.deepEqual(old.data.medals, [2, 3, 1]);
        assert.deepEqual(old.data.chimeraMarks, blank());
        assert.equal(old.data.lastEliteMedal, false);
    });

    it('recovers the two recorded fusions from actual champions, never inferring stars or other awards', () => {
        const load = career(),
            c = load();
        c.data.champion = Creature.fromData(c.player);
        c.data.medals = [1, 3, 0];
        Object.assign(c.data, {
            lastTier: 'Arcade',
            titleFusion: 5,
            lastMedal: true,
            previous: { name: 'Bolt', tier: 'Arcade', fusion: 2, medal: true },
        });
        delete c.data.chimeraMarks;
        c.save();
        const old = load();
        const expected = blank();
        expected[1][2] = expected[1][5] = 1;
        assert.deepEqual(old.data.chimeraMarks, expected);
        assert.deepEqual(load().data.medals, [1, 3, 0]);
    });

    it('ignores malformed marks and an elite flag without a medal', () => {
        const load = career();
        const c = load();
        c.data.chimeraMarks = [[1, '2', -1, 3, true, 0.5, 2], null, [2]];
        c.data.lastMedal = false;
        c.data.lastEliteMedal = true;
        c.save();
        const saved = load().data;
        const expected = blank();
        expected[0][0] = 1;
        expected[2][0] = 2;
        assert.deepEqual(saved.chimeraMarks, expected);
        assert.equal(saved.lastEliteMedal, false);
    });

    it('keeps the best route per difficulty and final fusion while the latest crown reports its own result', () => {
        const load = career();
        const c = load();
        const entrant = c.data.active;
        c.data.champion = Creature.fromData(c.player);
        c.data.crowns = 1;
        c.data.revenge = true;
        c.data.sequence = 'JJJ';
        c.data.titleFusion = 1;
        c.save();
        const expected = blank();

        function defend(tier, elites, fusion, best, activations = 1) {
            const run = load();
            // Re-enter with the same starter against each new champion. The
            // seeded offers give this build three fresh slots on either route.
            run.data.active = entrant;
            run.data.seed = 3;
            run.data.difficulty = [0.75, 1, 1.2][tier];
            for (let stage = 0; stage < 5; stage++) {
                assert.ok(run.start(stage < elites ? 1 : 0));
                run.finish(true);
                const count = run.challenge().slots.length;
                const fresh = run.data.run.draft.options.find((s) => run.challenge(s).slots.length > count);
                assert.ok(run.graft(count < 3 && fresh ? fresh : null));
            }
            assert.equal(run.challenge().slots.length, 3);
            const link = Fusion.pick(run.player, fusion);
            assert.equal(link.id, fusion);
            const key = run.data.sequence === 'JJJ' ? 'KKJ' : 'JJJ';
            assert.ok(run.start(0));
            run.finish(true, { duel: { fighters: [{ link, activations }], strings: { [key]: 3 } } });
            const draft = load();
            assert.deepEqual(draft.data.chimeraMarks, expected, 'pending drafts cannot award marks');
            const result = draft.graft(null);
            assert.equal(result.elites, elites);
            assert.equal(result.medal, activations > 0);
            expected[tier][fusion] = best;
            const saved = load().data;
            assert.deepEqual(saved.chimeraMarks, expected);
            assert.equal(saved.previous.eliteMedal, run.data.lastEliteMedal);
            assert.equal(saved.lastEliteMedal, result.medal && elites === 5);
        }

        defend(0, 0, 0, 1);
        defend(1, 5, 3, 2);
        defend(2, 4, 4, 1); // Four elite opponents still earn the regular mark.
        defend(0, 5, 0, 2); // Upgrade the original Rookie mark.
        defend(0, 5, 2, 2);
        defend(0, 0, 0, 2); // A regular repeat cannot demote an elite mark.
        defend(1, 5, 5, 2);
        defend(2, 5, 1, 0, 0); // A five-elite crown without a medal earns nothing.
        defend(1, 5, 0, 2); // The same fusion gets an independent Arcade mark.
        assert.deepEqual(load().data.medals, [4, 3, 1]);
    });
});

describe('Both Elite Nemesis runs', () => {
    function nemesis(bothElite) {
        const load = career();
        const c = load();
        c.data.seed = 12;
        c.data.champion = Creature.fromData(c.player);
        c.data.crowns = 1;
        c.data.revenge = true;
        c.data.titleFusion = 1;
        c.data.sequence = 'JJJ';
        c.data.bothElite = bothElite;
        c.save();
        return load;
    }

    it('keeps both rival builds and graft offers while awarding a star for five first-route wins', () => {
        const regular = nemesis(false)();
        const load = nemesis(true);
        for (let stage = 1; stage <= 5; stage++) {
            const c = load();
            assert.equal(c.data.bothElite, true);
            assert.equal(regular.rival(0).elite, false);
            assert.equal(regular.rival(1).elite, true);
            const prize = regular.rival(1).amount;
            for (const route of [0, 1]) {
                const before = regular.rival(route);
                const after = c.rival(route);
                assert.equal(after.elite, true);
                assert.equal(after.amount, prize);
                assert.equal(after.style, before.style);
                assert.deepEqual(after.enemy.parts, before.enemy.parts);
                assert.deepEqual(c.preview(route), regular.preview(route));
                for (const slot of c.preview(route)) {
                    const projected = c.changedSlots(after.enemy, slot);
                    const alternate = load();
                    alternate.start(route);
                    alternate.finish(true);
                    assert.deepEqual(alternate.challenge(slot).slots, projected);
                    alternate.graft(slot);
                    assert.deepEqual(alternate.challenge().slots, projected);
                    // Each simulated branch writes into the shared test wallet.
                    // Restore the unplayed career before testing a different fork.
                    c.save();
                }
            }
            const offers = regular.preview(0);
            regular.start(0);
            regular.finish(true);
            c.start(0);
            assert.equal(c.finish(true).amount, prize);
            assert.equal(c.data.run.elites, stage);
            assert.equal(regular.data.run.elites, 0);
            assert.deepEqual(c.data.run.draft.options, offers);
            assert.deepEqual(c.data.run.draft.enemy.parts, regular.data.run.draft.enemy.parts);
            const count = c.challenge().slots.length;
            const fresh = offers.find((s) => c.challenge(s).slots.length > count);
            const pick = count < 3 && fresh ? fresh : null;
            assert.ok(regular.graft(pick));
            assert.ok(c.graft(pick));
        }
        const final = load();
        const clone = final.rival(0);
        assert.equal(clone.elite, false);
        assert.equal(clone.style, 'Apex');
        assert.equal(clone.amount, 1400);
        assert.deepEqual(clone.enemy.parts, final.data.champion.parts);
        const link = Fusion.pick(final.player, 0);
        assert.equal(link.id, 0);
        final.start(0);
        final.finish(true, { duel: { fighters: [{ link, activations: 1 }], strings: { KKJ: 3 } } });
        const title = load().graft(null);
        assert.equal(title.elites, 5);
        assert.equal(title.medal, true);
        const next = load();
        assert.equal(next.data.lastEliteMedal, true);
        assert.equal(next.data.chimeraMarks[1][0], 2);
        assert.equal(next.data.bothElite, false);
        assert.equal(next.rival(0).elite, false);
    });

    for (const ending of ['bank', 'bust']) {
        it('expires after a ' + ending + ' and restores normal Nemesis prices', () => {
            const load = nemesis(true);
            const c = load();
            c.start(1);
            c.finish(true);
            c.graft(null);
            const resumed = load();
            assert.equal(resumed.rival(0).elite, true);
            if (ending === 'bank') assert.equal(resumed.bank().elites, 1);
            else {
                resumed.start(0);
                assert.equal(resumed.finish(false).busted, true);
            }
            const next = load();
            assert.equal(next.data.run, null);
            assert.equal(next.data.bothElite, false);
            assert.equal(next.rival(0).elite, false);
            assert.equal(next.rival(0).amount, 160);
            assert.equal(next.rival(1).amount, 360);
        });
    }

    it('does not boost a standard Circuit even with a stale switch in the save', () => {
        const load = career();
        const c = load();
        c.data.bothElite = true;
        c.save();
        const standard = load();
        assert.equal(standard.rival(0).elite, false);
        assert.equal(standard.rival(0).amount, 80);
        assert.equal(standard.rival(1).amount, 180);
        standard.start(0);
        assert.equal(standard.finish(true).amount, 80);
        assert.equal(standard.data.run.elites, 0);
    });
});

describe('Nemesis graft previews', () => {
    function defense(seed) {
        const load = career();
        const c = load();
        const rng = Circuit.random(9);
        const champion = new Creature('Scout', false, 'Toxic', { rng });
        for (const k of ['Torso', 'LeftArm']) champion.parts[k] = new BodyPart(k, 'Cybernetic', rng);
        for (const k of ['RightArm', 'Tail']) champion.parts[k] = new BodyPart(k, 'Volcanic', rng);
        champion.recalculateStats();
        Object.assign(c.data, { champion, crowns: 1, revenge: true, seed });
        c.save();
        return load;
    }

    it('replaces the shared tail, keeps a different head first and pays out the preview after reload', () => {
        const load = defense(10);
        const c = load();
        const left = c.rival(0).enemy;
        const right = c.rival(1).enemy;
        assert.ok(c.preview(0).includes('Tail'));
        assert.equal(left.parts.Tail.element, right.parts.Tail.element);
        assert.notEqual(left.parts.Head.element, right.parts.Head.element);
        const offers = c.preview(1);
        assert.equal(offers[0], 'Head');
        assert.equal(offers.length, 3);
        assert.ok(!offers.includes('Tail'));
        c.data.bothElite = true;
        assert.deepEqual(c.preview(1), offers);
        c.start(1);
        c.finish(true);
        const draft = load();
        assert.deepEqual(draft.data.run.draft.options, offers);
        assert.equal(draft.graft('Tail'), false);
        assert.ok(draft.graft(offers[1]));
        assert.equal(load().player.parts[offers[1]].element, right.parts[offers[1]].element);
    });

    it('avoids repeats when possible without sacrificing fresh slots, swaps or head priority', () => {
        let protectedRepeat = false;
        for (const seed of [1, 4, 6, 10, 11, 12, 15]) {
            const c = defense(seed)();
            for (let level = 1; level <= 5; level++) {
                const left = c.rival(0).enemy;
                const right = c.rival(1).enemy;
                const first = c.preview(0);
                const offers = c.preview(1);
                const valid = PART_TYPES.filter((k) => right.parts[k].element !== c.player.parts[k].element);
                assert.equal(offers.length, Math.min(3, valid.length));
                assert.equal(new Set(offers).size, offers.length);
                assert.ok(offers.every((k) => valid.includes(k)));
                // Compare actual projected progress, independent of the preview's sorting code.
                const progress = (k) => c.changedSlots(right, k).length;
                const scores = offers.map(progress);
                assert.deepEqual(
                    scores,
                    [...scores].sort((a, b) => b - a)
                );
                if (valid.includes('Head')) {
                    assert.ok(offers.includes('Head'));
                    assert.equal(offers.indexOf('Head'), scores.indexOf(progress('Head')));
                }
                const repeated = (k) => first.includes(k) && left.parts[k].element === right.parts[k].element;
                const spare = valid.filter((k) => !offers.includes(k) && !repeated(k));
                for (const k of offers.filter(repeated)) {
                    if (k === 'Head') continue;
                    if (spare.length && progress(k) > c.changedSlots().length) protectedRepeat = true;
                    assert.ok(
                        spare.every((s) => progress(s) < progress(k)),
                        'avoidable repeat of ' + k
                    );
                }
                c.start(1);
                c.finish(true);
                assert.deepEqual(c.data.run.draft.options, offers);
                assert.ok(c.graft(offers.find((k) => !c.changedSlots().includes(k)) || null));
            }
        }
        assert.ok(protectedRepeat, 'a fresh repeated graft beats an unused swap or restoration');
    });
});

describe('Veteran Nemesis rotation', () => {
    function defense(seed, defended = 1) {
        const load = career();
        const c = load();
        Object.assign(c.data, {
            seed,
            revenge: true,
            champion: Creature.fromData(c.player),
            crowns: defended + 1,
            defended,
        });
        c.save();
        return load;
    }

    function schedule(c) {
        return [0, 1].map((side) =>
            Array.from({ length: 5 }, (_, i) => {
                const { style, enemy } = c.rival(side, i + 1);
                return { style, name: enemy.name, parts: enemy.parts };
            })
        );
    }

    it('cycles styles and elements per route and avoids consecutive repeats when switching sides', () => {
        const styles = new Set(['Slugger', 'Flurry', 'Sentinel', 'Viper', 'Phantom']);
        const openings = new Set();
        const elements = new Set();
        for (let n = 1; n <= 32; n++) {
            const c = defense(n * 104729)();
            const [left, right] = schedule(c);
            const a = left.map((r) => r.style);
            const b = right.map((r) => r.style);
            const heads = left.map((r) => r.parts.Head.element);
            const otherHeads = right.map((r) => r.parts.Head.element);
            assert.deepEqual(new Set(a), styles);
            assert.deepEqual(new Set(b), styles);
            assert.deepEqual(new Set(heads.slice(0, 4)), new Set(Fusion.elements));
            assert.deepEqual(new Set(otherHeads.slice(0, 4)), new Set(Fusion.elements));
            assert.equal(heads[4], heads[0]);
            const offset = a.indexOf(b[0]);
            assert.ok(offset === 2 || offset === 3);
            for (let stage = 0; stage < 5; stage++) {
                assert.equal(b[stage], a[(stage + offset) % 5]);
                assert.notEqual(a[stage], b[stage]);
                assert.equal(otherHeads[stage], heads[(stage + 2) % 4]);
                assert.notEqual(heads[stage], otherHeads[stage]);
                if (stage) {
                    assert.notEqual(a[stage], b[stage - 1]);
                    assert.notEqual(b[stage], a[stage - 1]);
                    assert.notEqual(heads[stage], otherHeads[stage - 1]);
                    assert.notEqual(otherHeads[stage], heads[stage - 1]);
                }
            }
            openings.add(a[0]);
            elements.add(heads[0]);
        }
        assert.ok(openings.size > 1);
        assert.ok(elements.size > 1);
    });

    it('preserves both lineups and offers across elite promotion, saves and replaying the same seed', () => {
        const load = defense(6700417);
        let c = load();
        const original = schedule(c);
        const repeat = defense(c.data.seed)();
        assert.deepEqual(schedule(repeat), original);
        c.data.bothElite = true;
        for (let level = 1; level <= 5; level++) {
            const side = level % 2;
            const choices = [repeat.preview(0), repeat.preview(1)];
            assert.deepEqual([c.preview(0), c.preview(1)], choices);
            c.start(side);
            c = load();
            assert.equal(c.data.run.rotating, true);
            assert.deepEqual(schedule(c), original);
            assert.deepEqual([c.preview(0), c.preview(1)], choices);
            repeat.start(side);
            for (const run of [c, repeat]) {
                run.finish(true);
                assert.deepEqual(run.data.run.draft.options, choices[side]);
                assert.ok(run.graft(choices[side][0] || null));
            }
        }
        const clone = load().rival(0);
        assert.equal(clone.style, 'Apex');
        assert.equal(clone.elite, false);
        assert.deepEqual(clone.enemy.parts, c.data.champion.parts);
    });

    it('keeps the original Circuit, first defense and already-running older saves on the old schedule', () => {
        const load = defense(6700417, 0);
        const first = load();
        const standard = career()();
        const retired = defense(first.data.seed)();
        retired.data.revenge = false;
        for (const c of [standard, first, retired]) {
            assert.equal(c.rival(0).enemy.name, 'Cinder');
            assert.equal(c.rival(0).style, 'Slugger');
        }
        const oldSchedule = schedule(first);
        first.start(0);
        first.finish(true);
        first.graft(null);
        const oldOffers = [first.preview(0), first.preview(1)];
        // A veteran save created before rotation was introduced.
        first.data.defended = 1;
        delete first.data.run.rotating;
        first.save();
        const resumed = load();
        assert.equal(resumed.level, 2);
        assert.deepEqual(schedule(resumed), oldSchedule);
        assert.deepEqual([resumed.preview(0), resumed.preview(1)], oldOffers);
        resumed.start(1);
        resumed.finish(true);
        assert.deepEqual(load().data.run.draft.options, oldOffers[1]);
    });
});
