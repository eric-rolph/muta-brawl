const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { Creature, PART_TYPES } = require('../genetics.js');
const { CombatEngine, simulateMatch, recordMatchOutcome } = require('../combat.js');

function createSeededRng(seed = 1337) {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 0x100000000;
    };
}

describe('CombatEngine: Deterministic Simulation & Rules', () => {
    it('produces identical outcomes when simulated with the same seeded RNG', () => {
        const makePair = () => {
            const cRng = createSeededRng(8080);
            return [
                new Creature('Left-Brawler', false, 'Volcanic', { rng: cRng }),
                new Creature('Right-Stalker', false, 'Cybernetic', { rng: cRng })
            ];
        };

        const [a1, b1] = makePair();
        const [a2, b2] = makePair();

        const run1 = simulateMatch(a1, b1, { rng: createSeededRng(9001) });
        const run2 = simulateMatch(a2, b2, { rng: createSeededRng(9001) });

        assert.ok(run1.winnerSide === 'left' || run1.winnerSide === 'right');
        assert.equal(run1.winnerSide, run2.winnerSide);
        assert.equal(run1.steps, run2.steps);
        assert.equal(run1.reason, run2.reason);
        assert.equal(run1.events.length, run2.events.length);
        assert.equal(a1.currentHp, a2.currentHp);
        assert.equal(b1.currentHp, b2.currentHp);
    });

    it('keeps part HP and overall HP within valid [0, maxHp] bounds and increments win/loss once', () => {
        const cRng = createSeededRng(404);
        const f1 = new Creature('Apex-1', false, 'Toxic', { rng: cRng });
        const f2 = new Creature('Apex-2', false, 'Normal', { rng: cRng });

        const result = simulateMatch(f1, f2, { rng: createSeededRng(777) });

        assert.ok(result.winner === f1 || result.winner === f2);
        assert.ok(result.loser === f1 || result.loser === f2);
        assert.notEqual(result.winner, result.loser);

        // Win/loss tracking incremented exactly once
        assert.equal(result.winner.wins, 1);
        assert.equal(result.winner.losses, 0);
        assert.equal(result.loser.wins, 0);
        assert.equal(result.loser.losses, 1);

        // HP bounds checked on both fighters and all body parts
        for (const fighter of [f1, f2]) {
            assert.ok(fighter.currentHp >= 0 && fighter.currentHp <= fighter.maxHp);
            for (const type of PART_TYPES) {
                const part = fighter.parts[type];
                assert.ok(part.hp >= 0 && part.hp <= part.maxHp, `${type} hp out of bounds: ${part.hp}/${part.maxHp}`);
                if (type === 'Torso' || type === 'Head') {
                    assert.equal(part.isSevered, false);
                }
            }
        }
    });

    it('severs non-vital limbs at 0 HP and emits sever/crit/hit events', () => {
        const cRng = createSeededRng(123);
        const attacker = new Creature('Cleaver', false, 'Cybernetic', { rng: cRng });
        const defender = new Creature('Target', false, 'Normal', { rng: cRng });

        // Force LeftArm to 1 HP and guarantee crit + targeting LeftArm (index 2 in PART_TYPES)
        defender.parts.LeftArm.hp = 1;
        defender.recalculateStats();

        const events = [];
        // RNG sequence in executeAttack:
        // 1. cooldown (0.0), 2. variance (0.5), 3. crit roll (0.01 < 0.15 => crit), 4. part index (2 / 7 => LeftArm)
        const seq = [0.0, 0.5, 0.01, 2 / 7 + 0.01];
        let idx = 0;
        const engine = new CombatEngine(null, {
            rng: () => seq[idx++] ?? 0.5,
            matchEndDelayMs: 0,
            onEvent: (evt) => events.push(evt)
        });

        engine.setupFighters(attacker, defender);
        const attackEvt = engine.executeAttack(engine.fighters[0], engine.fighters[1]);

        assert.equal(attackEvt.part, 'LeftArm');
        assert.equal(attackEvt.isCrit, true);
        assert.equal(attackEvt.severed, true);
        assert.equal(attackEvt.type, 'sever');
        assert.equal(defender.parts.LeftArm.hp, 0);
        assert.equal(defender.parts.LeftArm.isSevered, true);
        assert.equal(events.length, 1);
    });

    it('triggers ring-out win condition when a fighter exits arena bounds', () => {
        const cRng = createSeededRng(321);
        const f1 = new Creature('Lefty', false, 'Normal', { rng: cRng });
        const f2 = new Creature('Righty', false, 'Normal', { rng: cRng });

        let endedSide = null;
        const engine = new CombatEngine(null, {
            width: 600,
            height: 400,
            matchEndDelayMs: 0
        });
        engine.setupFighters(f1, f2);
        engine.onMatchEnd = (side) => { endedSide = side; };
        engine.isRunning = true;

        // Push left fighter out of the ring
        engine.fighters[0].x = -60;
        const resolved = engine.checkWinCondition();

        assert.equal(resolved, true);
        assert.equal(endedSide, 'right');
        assert.equal(engine.lastResult.reason, 'ringout');
        assert.equal(f2.wins, 1);
        assert.equal(f1.losses, 1);

        // Calling checkWinCondition again must not double-count wins/losses
        engine.checkWinCondition();
        assert.equal(f2.wins, 1);
        assert.equal(f1.losses, 1);
    });

    it('recordMatchOutcome safely initializes and increments win/loss counters', () => {
        const w = {};
        const l = { wins: 2, losses: 1 };
        recordMatchOutcome(w, l);
        assert.equal(w.wins, 1);
        assert.equal(l.losses, 2);
        assert.equal(l.wins, 2);
    });

    it('prevents a fighter whose Head or Torso hits 0 HP from counter-attacking on the same tick', () => {
        for (const vitalPart of ['Head', 'Torso']) {
            const cRng = createSeededRng(505);
            const f1 = new Creature('Striker', false, 'Cybernetic', { rng: cRng });
            const f2 = new Creature('Defender', false, 'Volcanic', { rng: cRng });

            // Leave Defender with plenty of overall HP, but vital part at 1 HP
            f2.parts[vitalPart].hp = 1;
            f2.recalculateStats();
            assert.ok(f2.currentHp > 10, 'Defender should still have non-zero overall HP');

            const partIdx = PART_TYPES.indexOf(vitalPart);
            // RNG sequence for executeAttack: cooldown, variance, crit roll, part selection
            const seq = [0.0, 0.5, 0.99, partIdx / PART_TYPES.length + 0.001];
            let idx = 0;
            const events = [];

            const engine = new CombatEngine(null, {
                rng: () => seq[idx++] ?? 0.5,
                matchEndDelayMs: 0,
                onEvent: (evt) => events.push(evt)
            });

            engine.setupFighters(f1, f2);
            // Place both fighters within melee attack range with 0 cooldown
            engine.fighters[0].x = 250;
            engine.fighters[1].x = 300;
            engine.fighters[0].cooldown = 0;
            engine.fighters[1].cooldown = 0;
            engine.isRunning = true;

            const f1StartHp = f1.currentHp;
            engine.update(1 / 60);

            assert.equal(f2.parts[vitalPart].hp, 0);
            assert.equal(engine.matchResolved, true);
            assert.equal(engine.isRunning, false);
            assert.equal(engine.lastResult.winnerSide, 'left');
            assert.equal(engine.lastResult.reason, 'knockout');

            // Defender must NOT have counter-attacked Striker on the same tick
            assert.equal(f1.currentHp, f1StartHp);
            const attackEvents = events.filter(e => e.type === 'hit' || e.type === 'crit' || e.type === 'sever');
            assert.equal(attackEvents.length, 1);
            assert.equal(attackEvents[0].attackerSide, 'left');

            // Calling processAI directly on the defeated fighter also must not attack
            engine.fighters[1].state = 'hit';
            engine.fighters[1].cooldown = 0;
            engine.processAI(engine.fighters[1], engine.fighters[0], 1 / 60);
            assert.equal(f1.currentHp, f1StartHp);
        }
    });

    it('rejects non-finite simulateMatch options and clamps negative loop dt safely', () => {
        const cRng = createSeededRng(818);
        const f1 = new Creature('Left-Inf', false, 'Toxic', { rng: cRng });
        const f2 = new Creature('Right-Inf', false, 'Normal', { rng: cRng });

        const res = simulateMatch(f1, f2, {
            rng: createSeededRng(4242),
            dt: Infinity,
            maxSteps: Infinity
        });

        assert.ok(res.winnerSide === 'left' || res.winnerSide === 'right');
        assert.ok(Number.isFinite(res.steps) && res.steps > 0 && res.steps <= 6000);

        // Negative dt in loop() must be clamped to 0 (cooldown must not increase)
        const engine = new CombatEngine(null, { matchEndDelayMs: 500 });
        const a = new Creature('A', false, 'Normal', { rng: createSeededRng(1) });
        const b = new Creature('B', false, 'Normal', { rng: createSeededRng(2) });
        engine.setupFighters(a, b);
        engine.fighters[0].cooldown = 0.5;
        engine.lastTime = 1000;
        engine.isRunning = true;
        engine.loop(900); // currentTime < lastTime => negative delta
        assert.equal(engine.fighters[0].cooldown, 0.5);
        assert.equal(engine.hasPendingEnd(), false);
        engine.stopMatch();
    });
});
