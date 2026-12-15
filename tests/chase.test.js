const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, ELEMENT_TYPES } = require('../genetics');
const Duel = require('../duel');
const Circuit = require('../circuit');
const FightTape = require('../tape');

function ring({ rules = 4, reverse = false, meter = 30, wall = false, body = 'Normal', speed = 1 } = {}) {
    const rng = Circuit.random(41);
    const events = [];
    const pair = [body, 'Normal'].map((kind) => new Creature(kind, false, kind, { rng }));
    const duel = new Duel(...pair, { rules, training: true, onEvent: (e) => events.push(e) });
    const [me, them] = duel.fighters;
    duel.practiceTimer = Infinity;
    me.speed = speed;
    me.meter = meter;
    them.x = wall ? 1000 : 560;
    me.x = them.x - 210;
    if (reverse) for (const f of duel.fighters) f.x = 1200 - f.x;
    const run = (frames, keys = {}) => {
        for (let t = 0; t < frames; t++) duel.step(1 / 60, keys);
    };
    const open = () => {
        run(1, { heavy: true });
        for (let t = 0; t < 48 && me.state === 'windup'; t++) run(1);
    };
    return { duel, me, them, run, events, open };
}

test('every species can chase early and late from either side, with a new follow-up tap', () => {
    for (const body of ELEMENT_TYPES)
        for (const reverse of [false, true])
            for (const speed of [0.87 * 0.9, 1.14 * 1.16])
                for (const delay of [0, 21])
                    for (const move of ['heavy', 'jab']) {
                        const { duel, me, them, run, events, open } = ring({ reverse, speed, body });
                        open();
                        const before = me.meter;
                        run(delay);
                        assert.ok(duel.canChase);
                        run(1, { dodge: true });
                        run(delay ? 13 : 0);
                        run(1, { [move]: true });
                        run(42);
                        const hit = events.filter((e) => e.type === 'hit' && e.chase);
                        assert.equal(hit.length, 1, JSON.stringify({ reverse, speed, delay, move, body }));
                        assert.equal(hit[0].move, move);
                        assert.equal(hit[0].combo, 2);
                        assert.equal(me.meter, before - 25 + (move === 'jab' ? 10 : 0));
                        assert.ok(!duel.canChase);
                        assert.equal(events.filter((e) => e.type === 'chase').length, 1);
                        assert.ok(them.x >= 122 && them.x <= 1078);
                    }
});

test('holding Dodge cannot buy a chase retroactively, and empty pursuit cannot auto-slam', () => {
    const a = ring();
    a.run(2, { heavy: true });
    a.run(56, { dodge: true });
    assert.ok(!a.events.some((e) => e.type === 'chase'));
    const b = ring();
    b.run(32, { heavy: true });
    assert.ok(b.duel.canChase);
    b.run(1, { heavy: true, dodge: true });
    b.run(65, { heavy: true });
    assert.equal(b.events.filter((e) => e.type === 'chase').length, 1);
    assert.ok(!b.events.some((e) => e.chase));
});

test('underfunding, guard breaks, late input and rules 1–3 cannot spend', () => {
    for (const opt of [
        { meter: 9 },
        { guard: true },
        { late: true },
        { rules: 1 },
        { rules: 2 },
        { rules: 3 },
    ]) {
        const { duel, me, them, run, events, open } = ring(opt);
        if (opt.guard) duel.defend(them);
        open();
        if (opt.late) run(26);
        const before = me.meter;
        assert.ok(!duel.canChase);
        run(1, { dodge: true });
        run(24);
        assert.equal(me.meter, before);
        assert.ok(!events.some((e) => e.type === 'chase'));
    }
});

test('only the slam rebounds and it scores one extra impact, with no second chase', () => {
    for (const reverse of [true, false])
        for (const wall of [true, false])
            for (const move of ['jab', 'heavy']) {
                const { duel, me, them, run, events, open } = ring({ wall, reverse, meter: 100 });
                open();
                run(1, { dodge: true });
                run(2);
                run(1, { [move]: true });
                run(85);
                const ricochets = events.filter((e) => e.type === 'wall');
                assert.equal(ricochets.length, Number(wall && move === 'heavy'));
                if (ricochets.length) {
                    assert.equal(ricochets[0].damage, 8);
                    assert.equal(ricochets[0].side, reverse ? -1 : 1);
                }
                assert.equal(them.hp, them.maxHp - events.reduce((sum, e) => sum + (e.damage || 0), 0));
                assert.equal(them.y, 0);
                assert.ok(!them.flight && !them.wall);
                assert.ok(!duel.canChase);
                assert.equal(me.meter, move === 'heavy' ? 75 : 85);
            }
});

test('a tape can resume inside the dash, or branch into a different follow-up', () => {
    const pair = ring().duel.fighters.map((f) => f.creature);
    const options = { level: 2, style: 'Slugger', training: true, rules: 4, reserve: true };
    const tape = new FightTape('circuit', pair, options, 2, {});
    const duel = new Duel(...pair, { ...options, rng: Circuit.random(tape.tape.seed) });
    let branch;
    for (let n = 0; n < 130; n++) {
        const f = duel.fighters[0];
        const chase = f.state === 'chase';
        if (chase && !branch) branch = n;
        tape.step(duel, { heavy: n < 43 || n === branch + 5, dodge: duel.canChase });
    }
    assert.ok(branch);
    function watch(t) {
        const p = FightTape.playback(t);
        while (p.reader.tick < t.frames) p.reader.step(p.duel, null, true);
        return p.duel;
    }
    const state = (d) => d.fighters.map((f) => [f.hp, f.x, f.vx, f.y, f.meter, f.state]);
    assert.deepEqual(state(watch(tape.tape)), state(duel));
    const alt = watch(FightTape.branch(tape.tape, branch));
    assert.equal(alt.fighters[0].state, 'chase');
    for (let i = branch; i < 130; i++) alt.step(1 / 60, { jab: i === branch + 5 });
    assert.equal(alt.fighters[0].meter, 85);
    assert.equal(duel.fighters[0].meter, 75);
    assert.ok(alt.fighters[1].hp > duel.fighters[1].hp);
});

test('grudges count a qualifying player action, never a rival, blocked or unrelated hit', () => {
    const jab = { source: 0, type: 'hit', chase: true, move: 'jab' };
    assert.ok(Circuit.earned('LeftArm', jab));
    assert.ok(!Circuit.earned('RightArm', jab));
    assert.ok(Circuit.earned('RightArm', { ...jab, move: 'heavy' }));
    for (const fields of [{ type: 'block' }, { armored: true }, { source: 1 }, { chase: false }])
        assert.ok(!Circuit.earned('LeftArm', { ...jab, ...fields }));
    for (const [slot, type] of [
        ['Torso', 'echoReact'],
        ['Tail', 'parry'],
        ['RightLeg', 'evade'],
        ['LeftLeg', 'evade'],
    ]) {
        const source = Number(type === 'evade');
        assert.ok(Circuit.earned(slot, { type, source, target: 1 - source }));
        assert.ok(!Circuit.earned(slot, { type, source: 1 - source, target: source }));
    }
});
