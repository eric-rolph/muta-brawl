const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
    Creature,
    BodyPart,
    PART_TYPES,
    ELEMENT_TYPES
} = require('../genetics.js');

function createSeededRng(seed = 123456) {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 0x100000000;
    };
}

describe('Genetics: BodyPart & Creature generation', () => {
    it('creates valid BodyPart stats and hex colors for every part and element', () => {
        const rng = createSeededRng(42);
        for (const element of ELEMENT_TYPES) {
            for (const type of PART_TYPES) {
                const part = new BodyPart(type, element, rng);
                assert.equal(part.type, type);
                assert.equal(part.element, element);
                assert.ok(part.hp >= 1 && part.hp === part.maxHp);
                assert.ok(part.weight >= 1);
                assert.ok(part.speed >= 1);
                if (type === 'Torso') {
                    assert.equal(part.damage, 0);
                } else {
                    assert.ok(part.damage >= 1);
                }
                assert.equal(part.isSevered, false);
                assert.equal(part.mutated, false);
                assert.match(part.color, /^#[0-9a-fA-F]{6}$/);
            }
        }
    });

    it('creates a Gen 1 Creature with all 7 parts and accurate summed stats', () => {
        const rng = createSeededRng(100);
        const creature = new Creature('Alpha', false, 'Toxic', { rng });

        assert.equal(creature.name, 'Alpha');
        assert.equal(creature.generation, 1);
        assert.equal(creature.origin, 'starter');
        assert.deepEqual(creature.parents, []);
        assert.deepEqual(creature.ancestry, []);
        assert.deepEqual(creature.mutations, []);
        assert.equal(creature.wins, 0);
        assert.equal(creature.losses, 0);

        assert.deepEqual(Object.keys(creature.parts), PART_TYPES);
        const expectedMaxHp = PART_TYPES.reduce((sum, t) => sum + creature.parts[t].maxHp, 0);
        const expectedDamage = PART_TYPES.reduce((sum, t) => sum + creature.parts[t].damage, 0);
        assert.equal(creature.maxHp, expectedMaxHp);
        assert.equal(creature.currentHp, expectedMaxHp);
        assert.equal(creature.damage, expectedDamage);
        assert.ok(creature.effectiveSpeed >= 1);
    });

    it('heals damaged and severed body parts back to full health', () => {
        const rng = createSeededRng(77);
        const creature = new Creature('Bruiser', false, 'Volcanic', { rng });
        const fullHp = creature.maxHp;

        creature.parts.LeftArm.hp = 0;
        creature.parts.LeftArm.isSevered = true;
        creature.parts.Torso.hp = 5;
        creature.recalculateStats();
        assert.ok(creature.currentHp < fullHp);

        creature.heal();
        assert.equal(creature.parts.LeftArm.isSevered, false);
        assert.equal(creature.parts.LeftArm.hp, creature.parts.LeftArm.maxHp);
        assert.equal(creature.currentHp, fullHp);
        assert.equal(creature.maxHp, fullHp);
    });
});

describe('Genetics: Breeding, Mutations & Lineage', () => {
    it('inherits deep-cloned healed parts and increments generation across Gen 1 -> Gen 2 -> Gen 3', () => {
        const rng = createSeededRng(2026);
        const p1 = new Creature('Founder-A', false, 'Toxic', { rng });
        const p2 = new Creature('Founder-B', true, 'Volcanic', { rng });
        const p3 = new Creature('Founder-C', true, 'Cybernetic', { rng });

        // Damage and sever a part on parent 1 to confirm offspring starts healthy
        p1.parts.LeftArm.hp = 0;
        p1.parts.LeftArm.isSevered = true;
        p1.recalculateStats();

        const gen2 = Creature.breed(p1, p2, { rng, mutationRate: 0, name: 'Gen2-Child' });
        assert.equal(gen2.generation, 2);
        assert.equal(gen2.origin, 'spliced');
        assert.equal(gen2.parents.length, 2);
        assert.equal(gen2.parents[0].id, p1.id);
        assert.equal(gen2.parents[0].name, p1.name);
        assert.equal(gen2.parents[1].id, p2.id);
        assert.equal(gen2.parents[1].name, p2.name);
        assert.deepEqual(gen2.ancestry, []);
        assert.deepEqual(gen2.mutations, []);
        assert.match(gen2.getLineageSummary(), /Gen 2/);
        assert.match(gen2.getLineageSummary(), /Founder-A × Founder-B/);

        // Offspring parts must be healthy and decoupled from parents
        for (const type of PART_TYPES) {
            assert.equal(gen2.parts[type].isSevered, false);
            assert.equal(gen2.parts[type].hp, gen2.parts[type].maxHp);
            assert.notEqual(gen2.parts[type], p1.parts[type]);
            assert.notEqual(gen2.parts[type], p2.parts[type]);
        }

        // Mutating child part must not affect parent part
        gen2.parts.Head.hp = 1;
        assert.notEqual(p1.parts.Head.hp, 1);
        assert.notEqual(p2.parts.Head.hp, 1);

        // Gen 3 tracks grandparents in ancestry
        const gen3 = Creature.breed(gen2, p3, { rng, mutationRate: 0, name: 'Gen3-Apex' });
        assert.equal(gen3.generation, 3);
        assert.equal(gen3.parents[0].id, gen2.id);
        assert.equal(gen3.parents[1].id, p3.id);
        const ancestorIds = gen3.ancestry.map(a => a.id);
        assert.ok(ancestorIds.includes(p1.id));
        assert.ok(ancestorIds.includes(p2.id));
    });

    it('applies bounded mutations and records mutation metadata when mutation triggers', () => {
        const rng = createSeededRng(999);
        const p1 = new Creature('MutParent-1', false, 'Cybernetic', { rng });
        const p2 = new Creature('MutParent-2', false, 'Normal', { rng });

        const child = Creature.breed(p1, p2, { rng, mutationRate: 1 });
        assert.equal(child.mutations.length, PART_TYPES.length);

        for (const mut of child.mutations) {
            assert.ok(PART_TYPES.includes(mut.part));
            assert.ok(mut.factor >= 0.5 && mut.factor <= 1.5);
            assert.ok(mut.kind === 'beneficial' || mut.kind === 'unstable');
        }

        for (const type of PART_TYPES) {
            const part = child.parts[type];
            assert.equal(part.mutated, true);
            assert.ok(part.maxHp >= 1 && part.hp === part.maxHp);
            assert.ok(part.speed >= 1);
            if (type === 'Torso') {
                assert.equal(part.damage, 0);
            } else {
                assert.ok(part.damage >= 1);
            }
            assert.match(part.color, /^#[0-9a-fA-F]{6}$/);
        }
    });

    it('round-trips Creature JSON serialization and recovers partial data safely', () => {
        const rng = createSeededRng(555);
        const p1 = new Creature('Origin-1', false, 'Toxic', { rng });
        const p2 = new Creature('Origin-2', false, 'Volcanic', { rng });
        const child = Creature.breed(p1, p2, { rng, mutationRate: 1, name: 'Hybrid-X' });
        child.wins = 4;
        child.losses = 2;

        const restored = Creature.fromData(JSON.parse(JSON.stringify(child)), rng);
        assert.equal(restored.id, child.id);
        assert.equal(restored.name, 'Hybrid-X');
        assert.equal(restored.generation, 2);
        assert.equal(restored.wins, 4);
        assert.equal(restored.losses, 2);
        assert.equal(restored.parents.length, 2);
        assert.equal(restored.mutations.length, child.mutations.length);
        assert.equal(restored.maxHp, child.maxHp);

        // Partial/legacy object missing parts and lineage recovers cleanly
        const legacy = Creature.fromData({ name: 'OldMutt', parts: { Torso: { maxHp: 80, hp: 500, damage: 99 } } }, rng);
        assert.equal(legacy.name, 'OldMutt');
        assert.equal(legacy.generation, 1);
        assert.deepEqual(Object.keys(legacy.parts), PART_TYPES);
        assert.equal(legacy.parts.Torso.damage, 0);
        assert.equal(legacy.parts.Torso.hp, 80); // Clamped to maxHp
    });
});
