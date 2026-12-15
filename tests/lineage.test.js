const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { EconomyManager } = require('../economy.js');
const { Creature, PART_TYPES } = require('../genetics.js');
const Circuit = require('../circuit.js');

function career() {
    const saved = new Map();
    const storage = {
        getItem: (key) => saved.get(key),
        setItem: (key, value) => saved.set(key, value),
        removeItem: (key) => saved.delete(key),
    };
    return () => new Circuit(new EconomyManager({ storage, rng: Circuit.random(50) }));
}

function win(c, route = 0) {
    assert.ok(c.start(route));
    c.finish(true);
    return c.data.run.draft;
}

describe('Extracted fighters', () => {
    it('starts a distinct career and preserves the source, donor and run through reloads', () => {
        const load = career();
        let c = load();
        const id = c.entrant.id;
        c.entrant.wins = 18;
        c.entrant.losses = 3;
        c.start(0);
        c.finish(false);
        const { enemy } = win(c);
        c = load();
        assert.equal(c.graft('Head'), true);
        c = load();
        assert.equal(c.bank().changed, true);
        c = load();
        const f = c.entrant;
        const parent = c.wallet.roster.find((x) => x.id === id);
        assert.notEqual(f.id, id);
        assert.deepEqual([f.wins, f.losses], [0, 0]);
        assert.deepEqual([parent.wins, parent.losses], [19, 4]);
        assert.equal(parent.parts.Head.graft, undefined);
        assert.equal(f.origin, 'grafted');
        assert.equal(f.generation, 2);
        assert.deepEqual(f.parents, [{ id, name: 'Knuckles', generation: 1 }]);
        assert.deepEqual(f.extraction, { result: 'Cash-out', wins: 1, losses: 1 });
        assert.equal(f.getLineageSummary(), 'Gen 2 · Grafted from Knuckles · Cash-out');
        assert.deepEqual(f.parts.Head.graft, {
            id: enemy.id,
            name: 'Cinder',
            from: 'Normal',
            generation: 2,
        });
        c.start(0);
        c.finish(false);
        c.bank();
        assert.deepEqual([f.wins, f.losses], [0, 1]);
        assert.deepEqual([parent.wins, parent.losses], [19, 4]);
        assert.deepEqual(f.extraction, load().entrant.extraction);
    });

    it('distinguishes both crowns and never counts the handicapped life as a loss', () => {
        const load = career();
        let c = load();
        for (const revenge of [false, true]) {
            c.data.revenge = revenge;
            const source = c.entrant;
            for (let n = 0; n < 6; n++) {
                const options = win(c).options;
                const result = c.graft(n === 0 ? options[0] : null);
                if (n === 5) assert.ok(result.changed && result.champion);
                c = load();
            }
            const f = c.entrant;
            const title = revenge ? 'Nemesis crown' : 'Circuit crown';
            assert.deepEqual(f.extraction, { result: title, wins: 6, losses: 0, tier: 'Arcade' });
            assert.deepEqual([f.wins, f.losses], [0, 0]);
            assert.equal(f.generation, source.generation + 1);
            assert.equal(
                f.getLineageSummary(),
                'Gen ' + f.generation + ' · Grafted from ' + source.name + ' · ' + title
            );
            assert.deepEqual(c.data.champion.toJSON(), f.toJSON());
            const old = c.wallet.roster.find((x) => x.id === source.id);
            assert.deepEqual([old.wins, old.losses], [6, 0]);
        }
    });

    it('keeps the latest donor per slot, and preserves inherited grafts through a splice', () => {
        const load = career();
        let c = load();
        win(c);
        c.graft('Head');
        const second = win(c);
        const slot = second.options.find((key) => key !== 'Head');
        assert.ok(slot);
        c.graft(slot);
        const a = c.bank().fighter;
        const next = win(c);
        const replacement = next.options.find((key) => key !== 'Head' && key !== slot);
        c.graft(replacement);
        const b = c.bank().fighter;
        assert.equal(b.parts.Head.graft.name, 'Cinder');
        assert.equal(b.parts[slot].graft.id, second.enemy.id);
        assert.equal(b.parts[replacement].graft.generation, 3);
        assert.deepEqual(b.parts[slot].graft, a.parts[slot].graft);
        assert.notEqual(b.parts[slot].graft, a.parts[slot].graft);
        const child = Creature.breed(b, a, { mutationRate: 0, rng: () => 0.82 });
        assert.deepEqual(child.parts.Head.graft, b.parts.Head.graft);
        assert.notEqual(child.parts.Head.graft, b.parts.Head.graft);
        assert.equal(child.extraction, undefined);
        assert.equal(child.origin, 'spliced');
        c = load();
        const replacementDraft = win(c, 1);
        assert.ok(replacementDraft.options.includes('Head'));
        c.graft('Head');
        const newest = c.bank().fighter;
        assert.equal(newest.parts.Head.graft.id, replacementDraft.enemy.id);
        assert.equal(newest.parts.Head.graft.from, 'Volcanic');
        assert.equal(newest.parts.Head.graft.generation, 4);
        assert.equal(newest.mutations.filter((m) => m.part === 'Head').length, 1);
    });

    it('bounds ancestry, keeps the closest predecessor first and survives releasing earlier fighters', () => {
        const load = career();
        let c = load();
        const ids = [];
        for (let i = 0; i < 12; i++) {
            ids.unshift(c.entrant.id);
            const { options } = win(c, i % 2);
            assert.ok(options.length);
            c.graft(options[0]);
            const f = c.bank().fighter;
            assert.deepEqual(
                f.parents.map((p) => p.id),
                ids.slice(0, 1)
            );
            assert.deepEqual(
                f.ancestry.map((p) => p.id),
                ids.slice(1, 9)
            );
            c.wallet.removeCreature(ids[0]);
            c = load();
            assert.deepEqual(f.toJSON(), c.entrant.toJSON());
            assert.equal(c.entrant.generation, i + 2);
        }
    });

    it('keeps the original after a run without grafts or a bust', () => {
        const load = career();
        const c = load();
        const source = c.entrant;
        win(c);
        c.graft(null);
        assert.equal(c.bank().changed, false);
        win(c);
        c.graft('Head');
        c.start(0);
        c.finish(false);
        c.start(0);
        assert.ok(c.finish(false).busted);
        assert.equal(c.entrant, source);
        assert.equal(c.entrant.parts.Head.graft, undefined);
        assert.equal(c.entrant.extraction, undefined);
        assert.deepEqual([source.wins, source.losses], [2, 2]);
        assert.deepEqual(load().entrant.toJSON(), source.toJSON());
    });

    it('never guesses legacy origins or donors and rejects invalid graft metadata', () => {
        const old = new Creature('Knuckles MK5', false, 'Normal', { wins: 19, losses: 4 }).toJSON();
        old.mutations = [{ part: 'Head', factor: 1, kind: 'beneficial' }];
        old.parts.Head.mutated = true;
        assert.deepEqual(Creature.fromData(old).toJSON(), old);
        old.origin = 'grafted';
        old.parents = [{ id: 'base', name: 'Knuckles', generation: 1 }];
        old.extraction = { result: 'Nemesis crown', wins: 6, losses: 1 };
        old.parts.Head.graft = {
            id: 'test',
            name: 'x'.repeat(900),
            generation: 2,
            from: 'Toxic',
            extra: 'x',
        };
        old.parts.Torso.graft = { id: 'test', name: 'Fake', generation: 1, from: 'Toxic' };
        old.parts.LeftArm.graft = { id: 'test', name: 'Fake', generation: 2, from: '<script>' };
        old.parts.RightArm.graft = { id: 'test', name: null, generation: 2, from: 'Toxic' };
        const restored = Creature.fromData(old);
        assert.equal(restored.extraction, undefined);
        assert.equal(restored.parts.Head.graft.name.length, 60);
        assert.equal(restored.parts.Head.graft.extra, undefined);
        assert.deepEqual(
            PART_TYPES.filter((k) => restored.parts[k].graft),
            ['Head']
        );
    });
});
