// Reproduce the repeated Heavy test with node scripts/repeat.js.
// Decisions last 8–16 frames. All buttons enter the ring six frames later.
'use strict';
const Circuit = require('../circuit');
const Duel = require('../duel');
const { Creature } = require('../genetics');

const plans = [
    { name: 'H' },
    { name: 'H → Dodge → Jab', punch: 'jab' },
    { name: 'H → Dodge → Heavy', punch: 'heavy' },
    { name: 'H → Dodge → adapt', punch: 'jab', adapt: true },
    { name: 'JJH → Dodge → adapt + wait', punch: 'heavy', adapt: true, chain: true },
];

function button(duel, plan) {
    const [hero, rival] = duel.fighters;
    const h = duel.hazard;
    if (h) {
        if (!Duel.danger(h, hero.x)) return null;
        const right = h.safeCenter ? hero.x < h.x : h.direction ? h.direction > 0 : h.x < 600;
        return right ? 'right' : 'left';
    }
    if (plan.punch && duel.canChase && !duel.pendingChase) return 'dodge';
    if (duel.pendingChase || hero.state === 'chase') {
        if (plan.adapt && duel.chaseRead) return duel.chaseRead === 'jab' ? 'heavy' : 'jab';
        return plan.punch;
    }
    if (!plan.chain) return 'heavy';
    if (rival.intent) return null;
    return hero.chain === 2 ? 'heavy' : 'jab';
}

function fight(level, seed, plan, row) {
    const player = new Creature('Knuckles', false, 'Normal', { rng: Circuit.random(seed) });
    const league = new Circuit({ roster: [player], circuit: { seed }, money: 0, saveGame() {} });
    const { enemy, style } = league.rival(0, level);
    const duel = new Duel(player, enemy, {
        rules: 4,
        level,
        style,
        difficulty: 1,
        echo: 'Toxic',
        rng: Circuit.random(seed + 55),
        onEvent(e) {
            if (e.type === 'chase') row.chases++;
            if (e.type === 'chaseRead') row.counters++;
        },
    });
    const delay = Array(6).fill({});
    const random = Circuit.random(seed + 5);
    while (duel.winner === null) {
        const key = button(duel, plan);
        const frames = 8 + Math.floor(random() * 9);
        for (let i = 0; i < frames; i++) {
            delay.push(key ? { [key]: true } : {});
            duel.step(1 / 60, delay.shift());
        }
    }
    return duel;
}

const rows = [];
for (const plan of plans) {
    const row = { plan: plan.name, chases: 0, counters: 0 };
    let total = 0;
    for (const [index, style] of Duel.styles.entries()) {
        let wins = 0,
            seconds = 0,
            margin = 0;
        for (let i = 0; i < 40; i++) {
            const duel = fight(index + 1, 9443 + i * 267, plan, row);
            wins += duel.winner === 0;
            seconds += 60 - duel.remaining;
            margin += duel.fighters[0].hp - duel.fighters[1].hp;
        }
        total += wins;
        row[style] = wins + '/' + Math.round(seconds / 40) + 's/' + Math.round(margin / 40);
    }
    rows.push({ ...row, wins: total, 'win %': +((total * 100) / (40 * Duel.styles.length)).toFixed(1) });
}
console.log('Normal • Arcade • 40 paired seeds per standard rival • 6 frames of input latency at 60 Hz');
console.log('Stage cells show wins / mean bout seconds / mean HP margin. Counters count rival Chase reads.');
console.table(rows);
console.log('All plans avoid hazards. None use Guard, Echo or Special. Only JJH waits on a rival tell.');
console.log(
    'Adapt opens with Jab after H or Heavy after JJH, then chooses the opposite of the displayed read.'
);
