const assert = require('node:assert/strict');
const { describe, it } = require('node:test');
const Duel = require('../duel.js');
const Drills = require('../drills.js');
const { Creature, ELEMENT_TYPES } = require('../genetics.js');

// Play through the actual Duel, sending only controls and reading confirmed events.
function practice(id, element, controls, fps = 60, limit = 12, drills = Drills) {
    const rng = () => 0.5;
    const player = new Creature('Student', false, element, { rng });
    const rival = new Creature('Coach', false, 'Toxic', { rng });
    const before = JSON.stringify([player, rival]);
    const events = [];
    const duel = new Duel(player, rival, {
        training: true,
        echo: id === 'echo' ? element : undefined,
        rng,
        onEvent(e) {
            events.push(e);
            session.onEvent(e);
        },
    });
    const session = drills.begin(id, duel);
    const [you, opponent] = duel.fighters;
    for (let frame = 0; frame < fps * limit && !session.done; frame++) {
        const incoming = opponent.state === 'windup' && opponent.progress >= 0.86;
        assert.ok(session.hint());
        const keys = controls(you, opponent, incoming, events, duel);
        duel.step(1 / fps, keys);
        session.tick(1 / fps);
    }
    assert.equal(JSON.stringify([player, rival]), before);
    return { session, events };
}

const exercises = {
    echo: (you, rival, incoming, events, { echo }) => ({
        jab: !echo.record.length || !!echo.mark,
        echo: echo.ready,
    }),
    combo: (you) => (you.chain === 2 ? { heavy: true } : { jab: true }),
    guard: (you, opponent, incoming, events) => ({
        guard: incoming || !events.some((e) => e.type === 'block'),
    }),
    cross: (you, opponent, incoming, events) => ({
        dodge: incoming,
        right: incoming && events.some((e) => e.type === 'evade'),
    }),
    super: (you, opponent, incoming) => ({ guard: incoming, special: you.buff > 0 }),
    bait: (you, opponent) =>
        opponent.state === 'guard' ? { heavy: opponent.parry <= 0 } : { jab: !opponent.intent },
    quake: (you, opponent, incoming, events, duel) => {
        const zone = duel.hazard;
        if (zone) return { right: zone.progress > 0.18 && you.x <= zone.x + zone.radius };
        return { heavy: opponent.state === 'hurt' };
    },
};

describe('Practice drills', () => {
    for (const { id } of Drills.list) {
        it(id + ' is achievable by each starting body plan', () => {
            for (const element of ELEMENT_TYPES) {
                for (const fps of [30, 60]) {
                    const { session } = practice(id, element, exercises[id], fps);
                    assert.ok(session.success && session.done, element + ' ' + fps + ' Hz');
                }
            }
        });
    }

    it('only awards Echo for a confirmed reaction and resets a missed mark', () => {
        const { session, events } = practice(
            'echo',
            'Cybernetic',
            (you, foe, incoming, events, { echo }) => ({
                jab:
                    !echo.record.length ||
                    (echo.mark > 0 && events.filter((e) => e.type === 'echoCast').length === 2),
                echo: echo.ready,
            })
        );
        assert.equal(events.filter((e) => e.type === 'echoCast').length, 2);
        assert.equal(events.filter((e) => e.type === 'echoReact').length, 1);
        assert.ok(session.success);
    });
    it('does not award parry for holding Guard through a heavy', () => {
        const { session, events } = practice('guard', 'Normal', () => ({ guard: true }));
        assert.ok(events.some((e) => e.type === 'block'));
        assert.ok(events.some((e) => e.type === 'break'));
        assert.equal(session.success, false);
    });

    it('requires a real side switch after the first dodge', () => {
        const { session, events } = practice('cross', 'Cybernetic', (you, foe, incoming) => ({
            dodge: incoming,
        }));
        assert.ok(events.filter((e) => e.type === 'evade').length >= 2);
        assert.equal(session.success, false);
    });

    it('rejects a repeated jab string in the feint lesson and lets the player retry', () => {
        const { session, events } = practice('bait', 'Normal', (you, opponent, incoming, events) => {
            if (!events.some((e) => e.type === 'parry')) return { jab: true };
            if (you.state === 'hurt') return {};
            return exercises.bait(you, opponent);
        });
        assert.ok(events.some((e) => e.type === 'parry'));
        assert.ok(events.some((e) => e.type === 'break'));
        assert.ok(session.success);
    });

    it('ends an idle session without awarding credit', () => {
        const { session } = practice('combo', 'Normal', () => ({}), 30, 62);
        assert.equal(session.done, true);
        assert.equal(session.success, false);
    });

    it('requires both a walking escape and a heavy during Crownquake recovery', () => {
        const walking = practice('quake', 'Normal', (you, foe, incoming, events, duel) => ({
            right: !!duel.hazard,
        }));
        assert.ok(walking.events.some((e) => e.type === 'hazardMiss'));
        assert.equal(walking.session.success, false);
        const dodging = practice('quake', 'Normal', (you, foe, incoming) => ({
            dodge: incoming,
            heavy: foe.state === 'hurt',
        }));
        assert.ok(dodging.events.some((e) => e.type === 'evade'));
        assert.equal(dodging.session.success, false);
    });

    it('restores saved checkmarks, reports new clears once and clears them on reset', () => {
        const source = require('node:fs').readFileSync(require.resolve('../drills.js'), 'utf8');
        const ids = [];
        const complete = (id) => ids.push(id);
        let html;
        function reload() {
            const window = {};
            require('node:vm').runInNewContext(source, {
                window,
                document: {
                    body: { classList: { contains: () => false } },
                    getElementById: () => ({ addEventListener() {} }),
                },
                modal(title, body) {
                    html = body;
                },
                btn: (id, text) => text,
                action: (id, text) => text,
            });
            window.Drills.restore(JSON.parse(JSON.stringify(ids)));
            window.Drills.open({ complete });
            return window.Drills;
        }
        const first = reload();
        practice('combo', 'Normal', exercises.combo, 60, 12, first);
        assert.deepEqual(ids, ['combo']);
        const next = reload();
        assert.match(html, /✓ One, two, smash/);
        practice('combo', 'Normal', exercises.combo, 60, 12, next);
        practice('guard', 'Normal', () => ({ guard: true }), 60, 12, next);
        assert.deepEqual(ids, ['combo']);
        practice('guard', 'Normal', exercises.guard, 60, 12, next);
        assert.deepEqual(ids, ['combo', 'guard']);
        next.restore([]);
        next.open({ complete });
        assert.doesNotMatch(html, /✓/);
    });
});
