// node scripts/elite.js
// Reproduce the delayed elite test with independent starters at each stage.
'use strict';
const Circuit = require('../circuit');
const Duel = require('../duel');
const { Creature } = require('../genetics');
const seeds = 40;

function button(duel, adapt) {
    const [hero, rival] = duel.fighters;
    const h = duel.hazard;
    if (h) {
        if (h.answer) return h.duration * (1 - h.progress) < 0.345 ? 'dodge' : null;
        if (!Duel.danger(h, hero.x)) return null;
        const right = h.safeCenter ? hero.x < h.x : h.direction ? h.direction > 0 : h.x < 600;
        return right ? 'right' : 'left';
    }
    if (adapt && rival.state === 'windup' && rival.attack?.read) {
        if (rival.duration - rival.age >= 0.345) return null;
        return rival.attack.read === 'parry' ? 'dodge' : 'guard';
    }
    if (duel.canChase && !duel.pendingChase) return 'dodge';
    if (duel.escapeReady || (rival.openFor && (rival.invincible || rival.parry))) return null;
    if (duel.pendingChase || hero.state === 'chase') return duel.chaseRead === 'heavy' ? 'jab' : 'heavy';
    if (rival.state === 'windup' && rival.move !== 'jab') return 'guard';
    if (rival.intent) return null;
    return hero.chain === 2 ? 'heavy' : 'jab';
}

function fight(level, seed, adapt) {
    const player = new Creature('Knuckles', false, 'Normal', { rng: Circuit.random(seed) });
    const league = new Circuit({ roster: [player], circuit: { seed }, money: 0, saveGame() {} });
    const { enemy, style } = league.rival(1, level);
    const threats = [];
    const reads = [];
    let early = true,
        evadedHazard = false;
    const duel = new Duel(player, enemy, {
        rules: 4,
        level,
        style,
        elite: level < 6,
        difficulty: level < 6 ? 1.14 : 1,
        echo: 'Toxic',
        rng: Circuit.random(seed + 55),
        onEvent(e) {
            const rival = duel.fighters[1];
            if (rival.hp * 2 <= rival.maxHp) early = false;
            if (e.type === 'windup' && e.source === 1 && e.read) reads.push({ kind: e.read });
            const read = reads.at(-1);
            const before = threats.length;
            if (e.type === 'parry' && e.source === 0) {
                threats.push({ kind: 'attack', defense: 'parry', early });
            } else if (e.source === 1 && e.type === 'evade') {
                evadedHazard = !!e.bands;
                threats.push({ kind: e.bands ? 'hazard' : 'attack', defense: 'evade', early });
            } else if (e.source === 1 && ['hit', 'break', 'block', 'whiff'].includes(e.type)) {
                threats.push({ kind: 'attack', early });
            } else if (e.source === 1 && (e.type === 'hazardHit' || e.type === 'hazardMiss')) {
                // An evade from danger also emits hazardMiss. Count that threat once.
                if (!evadedHazard) threats.push({ kind: 'hazard', early });
                evadedHazard = false;
            }
            // A parry clears the rival's attack before the defense event.
            // Pair the first resolution or interruption with its windup.
            if (read && !read.result) {
                if (threats.length > before && threats.at(-1).kind === 'attack') read.result = e.type;
                else if (e.source === 0 && (e.type === 'hit' || e.type === 'break') && !e.armored)
                    read.result = 'interrupted';
                else if (e.type === 'finish') read.result = 'unfinished';
            }
        },
    });
    const delay = Array(7).fill({});
    const random = Circuit.random(seed + 5);
    while (duel.winner === null) {
        const key = button(duel, adapt);
        const frames = 8 + Math.floor(random() * 9);
        for (let i = 0; i < frames; i++) {
            delay.push(key ? { [key]: true } : {});
            duel.step(1 / 60, delay.shift());
        }
    }
    return {
        reads,
        threats,
        win: duel.winner === 0,
        seconds: 60 - duel.remaining,
        margin: duel.fighters[0].hp - duel.fighters[1].hp,
    };
}

function runs(threats) {
    const repeated = new Set();
    let previous,
        early = false;
    for (const threat of threats) {
        if (threat.defense && threat.defense === previous) {
            repeated.add(previous);
            if (threat.early) early = true;
        }
        previous = threat.defense;
    }
    return { parry: repeated.has('parry'), evade: repeated.has('evade'), either: repeated.size > 0, early };
}

const groups = {
    'defenses only': (t) => t.defense,
    'all threats': () => true,
    'attacks only': (t) => t.kind === 'attack',
    'hazards only': (t) => t.kind === 'hazard',
};
const rows = [],
    summaries = [],
    responses = [];
for (const plan of ['baseline', 'adapt']) {
    const bouts = [];
    for (let level = 1; level <= 6; level++) {
        const stage = Array.from({ length: seeds }, (_, i) => fight(level, 9443 + i * 267, plan === 'adapt'));
        bouts.push(...stage);
        const sum = (key) => stage.reduce((total, b) => total + b[key], 0);
        const repeats = stage.map((b) => runs(b.threats.filter((t) => t.defense)));
        rows.push({
            plan,
            level,
            wins: sum('win'),
            seconds: Math.round(sum('seconds') / seeds),
            margin: Math.round(sum('margin') / seeds),
            reads: stage.flatMap((b) => b.reads).length,
            'repeat defense': repeats.filter((r) => r.either).length,
            'before half': repeats.filter((r) => r.early).length,
        });
    }
    const rate = (count) => ((100 * count) / bouts.length).toFixed(1) + '%';
    const wins = bouts.filter((b) => b.win).length;
    console.log(plan, wins + '/' + bouts.length + ' wins (' + rate(wins) + ')');
    for (const defense of ['parry', 'evade']) {
        const reads = bouts.flatMap((b) => b.reads).filter((r) => r.kind === defense);
        const count = (...keys) => reads.filter((r) => keys.includes(r.result)).length;
        responses.push({
            plan,
            defense,
            starts: reads.length,
            landed: count('hit', 'break'),
            parried: count('parry'),
            evaded: count('evade'),
            interrupted: count('interrupted'),
            other: count('whiff', 'block', 'unfinished'),
        });
    }
    for (const [scope, include] of Object.entries(groups)) {
        const logs = bouts.map((b) => b.threats.filter(include));
        const results = logs.map(runs);
        const count = (key) => results.filter((r) => r[key]).length;
        summaries.push({
            plan,
            scope,
            parries: logs.flat().filter((t) => t.defense === 'parry').length,
            evades: logs.flat().filter((t) => t.defense === 'evade').length,
            '2+ parries': count('parry'),
            '2+ evades': count('evade'),
            either: count('either'),
            rate: rate(count('either')),
            early: count('early'),
            'early rate': rate(count('early')),
        });
    }
}
console.log('Normal • 40 seeds/stage • elite 1.14 • Apex 1.0 • 7 frames of lag • 8–16 frames per choice');
console.log('Adapt dodges a parry read and guards an evade read in the last 345 ms of windup.');
console.log('Seconds and HP margin are stage means. Reads count rival windups. Repeats count bouts.');
console.table(rows);
console.log('Rival attacks by the defense they predicted. Landed includes guard breaks.');
console.table(responses);
console.log(
    'Parries and evades count events. Other columns count bouts with consecutive identical defenses.'
);
console.log(
    'Early means before rival HP first drops to 50% or less. Only defenses-only rows ignore failures.'
);
console.log('A walk, block, hit or whiff interrupts other rows within scope. These are scripted inputs.');
console.table(summaries);
