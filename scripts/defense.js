// Play for a real first title, then compare defenses from the same save.
// This probes one baiting policy. It cannot grade how the game feels to play.
'use strict';
const Circuit = require('../circuit');
const Duel = require('../duel');
const { Creature } = require('../genetics');
const trials = Number(process.argv[2] || 60);
if (!Number.isSafeInteger(trials) || trials < 1) throw Error('Pass a positive seed count');

function react() {
    let warned = 0,
        open = 0;
    return (duel, frame) => {
        const [me, rival] = duel.fighters;
        const h = duel.hazard;
        if (h && h.progress >= 0.28) {
            if (!h.safeCenter) return { dodge: h.progress >= 0.89 };
            return { left: me.x > h.x + 10, right: me.x < h.x - 10 };
        }
        if (rival.state === 'windup' && rival.move !== 'hazard' && rival.age >= 0.24 && rival.heavy)
            return { guard: rival.duration - rival.age < 0.125 };
        open = rival.openFor > 0 && !rival.parry && !rival.buff ? open + 1 : 0;
        warned = rival.intent || rival.parry || open ? warned + 1 : 0;
        if (warned >= 9 && open < 10) return {};
        return {
            jab: open < 10,
            heavy: open >= 10,
            special: frame % 12 === 0,
            echo: frame % 5 === 0 && duel.echo.ready && ['hurt', 'strike'].includes(rival.state),
        };
    };
}

function campaign(c, seed, defense = false, remember = true) {
    const data = c.data;
    data.revenge = defense;
    data.difficulty = defense ? 1 : 0.75;
    for (let bout = 1; bout <= 7; bout++) {
        c.start(0);
        const { enemy, style } = c.rival(0);
        const stylePoints = { pressure: 0, power: 0, defense: 0, special: 0, elusive: 0 };
        const duel = new Duel(c.player, enemy, {
            level: c.level,
            style,
            difficulty: data.difficulty,
            memory: defense ? data.memory : null,
            inheritance: defense && c.level === 6 ? data.inheritance : null,
            sequence: defense && remember ? data.sequence : null,
            echo: c.donor.parts.Head.element,
            fusion: data.fusion,
            rng: Circuit.random(seed * 15 + bout),
            onEvent(e) {
                if (e.type === 'evade' && e.source === 1) stylePoints.elusive += 7;
                if (e.type === 'hazardMiss') stylePoints[e.blocked ? 'defense' : 'elusive'] += 5;
                if (e.source !== 0) return;
                if (e.type === 'parry') stylePoints.defense += 6;
                if (['hit', 'break'].includes(e.type) && !e.armored) {
                    if (e.move === 'jab') stylePoints.pressure++;
                    if (e.move === 'heavy') stylePoints.power += 2;
                    if (e.move === 'special') stylePoints.special += 5;
                }
            },
        });
        const buttons = react();
        for (let frame = 0; duel.winner === null; frame++) duel.step(1 / 60, buttons(duel, frame));
        const result = c.finish(duel.winner === 0, { duel, stylePoints });
        if (result.busted) return false;
        if (result.won) {
            const graft = c.graft(data.run.draft.options[0] || null);
            if (graft?.champion) return true;
        }
    }
    throw Error('Unexpected circuit length');
}
const results = {};
const original = Math.random;
try {
    for (let seed = 1; seed <= trials; seed++) {
        Math.random = Circuit.random(seed * 1903123);
        const c = new Circuit({
            roster: [new Creature('Knuckles', false, 'Normal')],
            saveGame() {
                return true;
            },
        });
        if (!campaign(c, seed)) continue;
        const record = (results[c.data.sequence || 'none'] ??= { crowns: 0, defenses: 0, control: 0 });
        record.crowns++;
        const save = JSON.stringify(c.wallet);
        for (const remember of [true, false]) {
            Math.random = Circuit.random((seed + 124) * 1903123);
            const { roster, circuit } = JSON.parse(save);
            const clone = new Circuit({
                roster: roster.map((x) => Creature.fromData(x)),
                circuit,
                saveGame() {
                    return true;
                },
            });
            if (campaign(clone, seed + 124, true, remember)) record[remember ? 'defenses' : 'control']++;
        }
    }
} finally {
    Math.random = original;
}
console.log(trials + ' Rookie circuits → Arcade Nemesis • control omits only the learned sequence');
console.table(results);
