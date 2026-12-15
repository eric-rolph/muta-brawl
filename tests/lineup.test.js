const { test } = require('node:test');
const assert = require('node:assert/strict');
const Circuit = require('../circuit');
const { Creature, BodyPart, ELEMENT_TYPES } = require('../genetics');

function campaign(seed, hero = new Creature('Player', false, 'Normal', { rng: Circuit.random(seed) })) {
    return new Circuit({ roster: [hero], circuit: { seed }, saveGame() {} });
}

function reload(circuit) {
    const copy = JSON.parse(JSON.stringify(circuit.data));
    return new Circuit({ roster: circuit.wallet.roster, circuit: copy, saveGame() {} });
}

test('both routes deal all five opponents and even a mixed path avoids a repeated style', () => {
    const cards = new Set();
    for (let i = 0; i < 1000; i++) {
        const c = campaign(13579 + i * 3911);
        const left = [],
            right = [];
        for (let n = 1; n <= 5; n++) {
            const a = c.rival(0, n).style,
                b = c.rival(1, n).style;
            assert.notEqual(a, b);
            for (const previous of [left.at(-1), right.at(-1)]) {
                assert.notEqual(previous, a);
                assert.notEqual(previous, b);
            }
            left.push(a);
            right.push(b);
        }
        assert.deepEqual(left, ['Slugger', 'Flurry', 'Sentinel', 'Viper', 'Phantom']);
        assert.deepEqual([...right].sort(), [...left].sort());
        cards.add(right.join('/'));
        assert.equal(c.rival(0, 6).style, 'Apex');
    }
    assert.equal(cards.size, 4);
});

test('the two opening arms are genuine alternatives even for a hybrid and persist into settlement', () => {
    const rng = Circuit.random(999);
    for (const left of ELEMENT_TYPES)
        for (const right of ELEMENT_TYPES)
            for (let seed = 1; seed <= 12; seed++) {
                const hero = new Creature('Fighter', false, left, { rng });
                hero.parts.RightArm = new BodyPart('RightArm', right, rng);
                hero.recalculateStats();
                let c = campaign(seed, hero);
                const forecast = c.rival(1);
                const parts = forecast.enemy.parts;
                assert.notEqual(parts.LeftArm.element, left);
                assert.notEqual(parts.RightArm.element, right);
                assert.equal(
                    new Set([parts.Head, parts.LeftArm, parts.RightArm].map((p) => p.element)).size,
                    3
                );
                const offer = c.preview(1);
                assert.deepEqual(offer.slice(-2), ['LeftArm', 'RightArm']);
                c.start(1);
                c = reload(c);
                assert.deepEqual(c.rival(1), forecast);
                c.finish(true);
                c = reload(c);
                assert.deepEqual(c.data.run.draft.options, offer);
                const slot = offer.at(seed % 2 ? -1 : -2);
                assert.ok(c.graft(slot));
                assert.equal(c.player.parts[slot].element, parts[slot].element);
            }
});

test('a pre-change save keeps its old fight, perfect match, draft and repeat on reload', () => {
    const seed = 912377195;
    const c = campaign(seed, new Creature('Thorn', false, 'Toxic', { rng: Circuit.random(441) }));
    c.start(1);
    delete c.data.run.varied;
    const resumed = reload(c);
    assert.equal(resumed.rival(1).style, 'Viper');
    assert.equal(resumed.rival(1).enemy.name, 'Sludge');
    assert.deepEqual(resumed.preview(1), []);
    resumed.finish(true);
    const draft = reload(resumed);
    assert.deepEqual(draft.data.run.draft.options, []);
    assert.ok(draft.graft('reserve'));
    const second = reload(draft);
    assert.equal(second.rival(1).style, 'Viper');
    assert.equal(second.rival(1).enemy.name, 'Venom');
    assert.equal(second.data.run.reserve, true);
});
