// Reusable balance probes. No pass thresholds or automatic ratings.
// Run from the project root with: node scripts/playtest.js [seeds] [body] [difficulty]
'use strict';
const Circuit = require('../circuit');
const Duel = require('../duel');
const { Creature, ELEMENT_TYPES } = require('../genetics');
const [requested = '24', body = 'Normal', mode = 'Arcade'] = process.argv.slice(2);
const difficulty = { Rookie: 0.75, Arcade: 1, Brutal: 1.2 }[mode];
const count = Number(requested);
if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    !ELEMENT_TYPES.includes(body) ||
    !Number.isFinite(difficulty)
) {
    throw Error('Expected a positive trial count, a starter element, and Rookie, Arcade or Brutal');
}

// Select moves at 150 ms intervals. The game still receives them at 60 Hz.
// Reuse each seed across policies, with separate random streams for AI and buttons.
function keys(policy, ring, random, turn) {
    const [me, foe] = ring.fighters,
        e = ring.echo;
    if (policy === 'jab' || policy === 'heavy') return { [policy]: true };
    if (policy === 'mash')
        return { jab: random() < 0.5, heavy: random() < 0.5, special: random() < 0.5, echo: random() < 0.5 };
    const pressure = { heavy: true, special: turn % 2 === 0 };
    if (policy === 'press') return pressure;
    const open = e.ready && e.record.length === 3 && foe.state === 'hurt';
    if (ring.hazard) {
        const h = ring.hazard;
        const echo = policy === 'rush' && e.ready;
        if (!Duel.danger(h, me.x)) return { echo };
        const right = h.safeCenter ? me.x < h.x : h.direction ? h.direction > 0 : h.x < 600;
        return { right, left: !right, echo };
    }
    if (policy === 'move + mash') return { [random() < 0.5 ? 'jab' : 'heavy']: true, echo: open };
    const echo = policy === 'rush' ? e.ready : (policy === 'stagger' || policy === 'defend + Echo') && open;
    if (foe.state === 'windup' && foe.duration - foe.age < 0.18) return { guard: true, echo };
    if (foe.intent || (foe.state === 'guard' && foe.parry)) return { echo };
    if (policy === 'defend' || policy === 'defend + Echo') return { ...pressure, echo };
    if (me.meter >= 100 && turn % 2 === 0 && !echo) return { special: true };
    return { [me.chain === 2 || foe.state === 'guard' ? 'heavy' : 'jab']: true, echo };
}

function career(seed) {
    const a = new Creature('Probe', false, body, { rng: Circuit.random(seed) });
    return new Circuit({ roster: [a], circuit: { seed }, money: 0, saveGame() {} });
}

function match(policy, stage, seed, league = career(seed), campaign = false) {
    const a = league.player;
    const { enemy, style } = league.rival(0, stage);
    const duel = new Duel(a, enemy, {
        level: stage,
        style,
        difficulty,
        echo: 'Toxic',
        ...(campaign ? { fusion: 0 } : {}),
        rng: Circuit.random(seed + 41),
    });
    const random = Circuit.random(seed + 101);
    for (let turn = 0; duel.winner === null; turn++) {
        if (turn > 810) throw Error('Unfinished duel at ' + stage + ' seed ' + seed);
        const input = keys(policy, duel, random, turn);
        for (let frame = 0; frame < 9 && duel.winner === null; frame++) duel.step(1 / 60, input);
    }
    return {
        duel,
        win: duel.winner === 0,
        cast: duel.echo.spent,
        confirm: duel.echo.reacted,
        seconds: 60 - duel.remaining,
    };
}

console.log(
    mode + ' • ' + body + ' with Thorn • ' + count + ' seeds per standard rival • no grafts or catalyst'
);
const rows = [];
for (const policy of ['jab', 'heavy', 'mash', 'move + mash', 'save special', 'rush', 'stagger']) {
    const row = { policy };
    let casts = 0,
        confirms = 0,
        duration = 0;
    for (let stage = 1; stage <= 6; stage++) {
        let wins = 0;
        for (let i = 0; i < count; i++) {
            const m = match(policy, stage, 13579 + i * 3911);
            wins += m.win;
            casts += m.cast;
            confirms += m.confirm;
            duration += m.seconds;
        }
        row[Duel.styles[stage - 1]] = wins;
    }
    row['reactions / casts'] = confirms + ' / ' + casts;
    row['mean seconds'] = +(duration / (6 * count)).toFixed(1);
    rows.push(row);
}
console.table(rows);
console.log(
    'Rival columns show wins. The last two columns combine all six stages. These are synthetic trials.'
);

// Compare whole two-life runs, including stage falloff. Keep the draw and
// opponent stream fixed for every stage/attempt even after an earlier loss.
const campaigns = [];
for (const policy of ['press', 'defend', 'defend + Echo', 'stagger']) {
    const record = { policy, ...Object.fromEntries(Duel.styles.map((s) => [s, 0])) };
    for (let i = 0; i < count; i++) {
        const seed = 13579 + i * 3911;
        const league = career(seed);
        let retry = false;
        while (true) {
            const stage = league.level;
            league.start(0);
            const m = match(policy, stage, seed + stage * 214 + Number(retry), league, true);
            const outcome = league.finish(m.win, m);
            if (outcome.busted) break;
            retry = !m.win;
            if (m.win) {
                record[Duel.styles[stage - 1]]++;
                league.graft(league.data.run.draft.options[0] || null);
                if (stage === 6) break;
            }
        }
    }
    campaigns.push(record);
}
console.log(
    'Full circuits clearing each stage • two lives • standard route • take the first gene • no purchases'
);
console.table(campaigns);
