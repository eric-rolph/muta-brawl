const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Circuit = require('../circuit.js');
const Duel = require('../duel.js');
const { EconomyManager } = require('../economy.js');
const { Creature, PART_TYPES } = require('../genetics.js');

function career(seed = 1) {
    const map = new Map();
    const storage = {
        getItem: (key) => map.get(key),
        setItem: (key, value) => map.set(key, value),
        removeItem: (key) => map.delete(key),
    };
    const load = () => new Circuit(new EconomyManager({ storage, rng: Circuit.random(seed) }));
    const c = load();
    c.data.seed = seed;
    c.save();
    return load;
}

function firstWin(c) {
    c.start(0);
    assert.equal(c.finish(true, { bounty: true }).bounty, false);
}

describe('Discarded genes', () => {
    it('previews a real trait change on the right, then fights and rewards the same body after a retry', () => {
        const load = career();
        let c = load();
        assert.equal(c.handoff('RightArm'), null);
        const left = c.rival(0, 2);
        const right = c.rival(1, 2);
        const original = c.player.parts.RightArm.clone();
        firstWin(c);
        const forecast = { slot: 'RightArm', element: 'Normal', level: 2, name: 'Rumble' };
        assert.deepEqual(c.handoff('RightArm'), forecast);
        assert.equal(c.handoff('Tail'), null); // Not in this offer.
        assert.equal(c.graft('Tail'), false);
        assert.deepEqual(c.rival(1, 2), right);
        c = load();
        assert.deepEqual(c.handoff('RightArm'), forecast);
        assert.ok(c.graft('RightArm'));
        assert.equal(c.player.parts.RightArm.element, 'Volcanic');
        assert.deepEqual(c.entrant.parts.RightArm, original);
        assert.equal(c.handoff('RightArm'), null);
        assert.deepEqual(c.rival(0), left);
        const carrier = c.rival(1);
        assert.deepEqual(carrier.handoff, forecast);
        assert.notEqual(right.enemy.parts.RightArm.element, original.element);
        right.enemy.parts.RightArm = original;
        right.enemy.recalculateStats();
        assert.deepEqual(carrier, { ...right, handoff: forecast });
        assert.equal(new Duel(c.player, carrier.enemy).fighters[1].genes.RightArm, 'Normal');
        const options = c.preview(1);
        c.start(1);
        assert.equal(c.finish(false, { bounty: true }).bounty, false);
        c = load();
        assert.equal(c.data.run.reserve, false);
        assert.deepEqual(c.rival(1), carrier);
        c.start(1);
        assert.equal(c.finish(true).bounty, false);
        assert.deepEqual(c.data.run.draft.enemy.parts, carrier.enemy.parts);
        assert.deepEqual(c.data.run.draft.options, options);
        assert.equal(c.data.run.reserve, false);
        c.graft(null);
        assert.equal(load().rival(1).handoff, null);
    });

    it('leaves the draw alone for a skip, a head, or a rival with the same trait', () => {
        for (const slot of [null, 'Head', 'LeftArm']) {
            const c = career()();
            const right = c.rival(1, 2);
            firstWin(c);
            assert.equal(c.handoff(slot), null);
            assert.ok(c.graft(slot));
            assert.deepEqual(c.rival(1), right);
            c.start(1);
            assert.equal(c.finish(true, { bounty: true }).bounty, false);
        }
    });

    it('grants one full opening charge, keeps the draft and prize, and spends it even on a loss', () => {
        const load = career();
        let c = load();
        firstWin(c);
        c.graft('RightArm');
        c.start(1);
        const { amount } = c.rival(1);
        const before = c.data.run.pot;
        const reward = c.finish(true, { bounty: true });
        assert.equal(reward.bounty, true);
        assert.equal(reward.amount, amount);
        c = load();
        assert.equal(c.data.run.draft.bounty, true);
        assert.equal(c.data.run.reserve, true);
        assert.equal(c.finish(true, { bounty: true }), undefined);
        assert.equal(c.graft('reserve'), false);
        assert.ok(c.graft('RightArm'));
        c = load();
        assert.equal(c.data.run.pot, before + amount);
        assert.equal(c.rival(1).handoff.element, 'Volcanic');
        assert.equal(c.rival(1).enemy.parts.RightArm.graft, undefined);
        c.start(0);
        const ring = new Duel(c.player, c.rival().enemy, { reserve: c.data.run.reserve });
        assert.equal(ring.fighters[0].meter, 100);
        c.finish(false);
        assert.equal(load().data.run.reserve, false);
    });

    it('requires the actual carrier even when both opponents are elite', () => {
        const load = career(2);
        const c = load();
        const champion = new Creature('Scout', false, 'Toxic', { rng: Circuit.random(7) });
        Object.assign(c.data, { champion, revenge: true, defended: 1, bothElite: true });
        firstWin(c);
        c.graft('RightLeg');
        assert.ok(c.rival(1).handoff);
        assert.equal(c.rival(0).elite, true);
        c.start(0);
        assert.equal(c.finish(true, { bounty: true }).bounty, false);
        c.graft(null);
        assert.equal(c.rival(1).handoff, null);
        assert.equal(load().data.run.reserve, false);
    });

    it('can pass a part after each of the first four wins without altering the title clone', () => {
        const load = career(2);
        let c = load();
        const champion = new Creature('Scout', false, 'Toxic', { rng: Circuit.random(7) });
        Object.assign(c.data, { champion, revenge: true, defended: 1, bothElite: true });
        for (const slot of ['RightLeg', 'LeftLeg', 'Torso', 'LeftArm']) {
            c.start(c.level === 1 ? 0 : 1);
            assert.equal(c.finish(true, { bounty: true }).bounty, c.level > 1);
            const forecast = c.handoff(slot);
            assert.equal(forecast.level, c.level + 1);
            assert.ok(c.graft(slot));
            c = load();
            assert.deepEqual(c.rival(1).handoff, forecast);
        }
        c.start(1);
        assert.ok(c.finish(true, { bounty: true }).bounty);
        for (const slot of c.data.run.draft.options) assert.equal(c.handoff(slot), null);
        assert.ok(c.graft(null));
        c = load();
        assert.equal(c.data.run.reserve, true);
        assert.equal(c.rival().handoff, null);
        assert.deepEqual(c.rival().enemy.parts, champion.parts);
        c.start(0);
        assert.equal(c.finish(true, { bounty: true }).bounty, false);
        for (const slot of PART_TYPES) assert.equal(c.handoff(slot), null);
        assert.equal(c.graft(null).elites, 5);
    });

    it('drops stale and malformed parts on restore and retains a single chase lesson mark', () => {
        const load = career();
        const c = load();
        firstWin(c);
        c.graft('RightArm');
        c.data.clearIds = ['chase', 'chase', 'invalid'];
        const { level, part } = c.data.run.handoff;
        for (const bad of [
            { level: 3, part },
            { level },
            { level, part: c.player.parts.Head },
            { level, part: { type: part.type, element: part.element } },
        ]) {
            c.data.run.handoff = bad;
            c.save();
            const resumed = load();
            assert.deepEqual(resumed.data.clearIds, ['chase']);
            assert.equal(resumed.rival(1).handoff, null);
        }
    });
});
