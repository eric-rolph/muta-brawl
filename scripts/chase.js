// node scripts/chase.js [seeds per stage] [starter] [Rookie|Arcade|Brutal]
// Six independent standard fights per seed. Only the response to a launch varies.
'use strict';
const Circuit = require('../circuit');
const Duel = require('../duel');
const { Creature, ELEMENT_TYPES } = require('../genetics');
const [requested = '30', body = 'Normal', mode = 'Arcade'] = process.argv.slice(2);
const count = Number(requested);
const difficulty = { Rookie: 0.75, Arcade: 1, Brutal: 1.2 }[mode];
if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    !ELEMENT_TYPES.includes(body) ||
    !Number.isFinite(difficulty)
)
    throw Error('Expected positive seed count, starter element and Rookie, Arcade or Brutal');

function buttons(duel, plan, escaped) {
    const [hero, foe] = duel.fighters;
    const h = duel.hazard;
    if (h) {
        if (!Duel.danger(h, hero.x)) return {};
        const right = h.safeCenter ? hero.x < h.x : h.direction ? h.direction > 0 : h.x < 600;
        return { right, left: !right };
    }
    if (hero.state === 'chase') {
        if (plan === 'feint' && duel.escapeReady) return {};
        if (duel.chaseRead && ['adapt', 'feint', 'bank'].includes(plan))
            return { jab: duel.chaseRead === 'heavy', heavy: duel.chaseRead === 'jab' };
        // Judge the outer third by eye. No prediction of recoil or armor.
        const nearWall = hero.x < foe.x ? foe.x > 760 : foe.x < 440;
        const heavy = plan === 'heavy' || (plan !== 'jab' && nearWall);
        return { heavy, jab: !heavy };
    }
    if (plan === 'feint' && escaped && foe.openFor) return foe.parry || foe.invincible ? {} : { heavy: true };
    const echo = duel.echo;
    const save =
        plan === 'save' || (plan === 'Echo first' && !echo.spent) || (plan === 'bank' && duel.escapeReady);
    if (duel.canChase && !save) return { dodge: true };
    const cast = echo.ready && echo.record.length === 3 && foe.state === 'hurt';
    if (foe.state === 'windup' && foe.duration - foe.age < 0.31) return { guard: true };
    if (foe.intent || foe.parry) return {};
    if (hero.meter === 100 && echo.spent) return { special: true };
    const heavy = hero.chain === 2 || foe.state === 'guard';
    return { heavy, jab: !heavy, echo: cast };
}

function fight(plan, level, seed, stats) {
    const hero = new Creature('Probe', false, body, { rng: Circuit.random(seed) });
    const league = new Circuit({ roster: [hero], circuit: { seed }, saveGame() {} });
    const { enemy, style } = league.rival(0, level);
    let best = 0,
        escaped = false;
    const duel = new Duel(hero, enemy, {
        rules: 4,
        level,
        style,
        difficulty,
        echo: 'Toxic',
        rng: Circuit.random(seed + 41),
        onEvent(e) {
            if (e.type === 'chaseRead') stats[e.response]++;
            if (e.type === 'escape') {
                stats.escapes++;
                escaped = true;
            }
            if (e.source !== 0) return;
            if (e.type === 'windup' && e.move === 'special') stats.specials++;
            if (e.type === 'chase') {
                stats.chases++;
                stats.cost += e.cost;
            }
            if (e.type === 'wall') stats.walls++;
            if ((e.type === 'hit' || e.type === 'break') && !e.armored) {
                best = Math.max(best, e.combo);
                if (e.chase) stats[e.move]++;
            }
        },
    });
    // Observe every 150 ms and press those buttons one beat later. The previous
    // choice stays down for nine frames, including any freeze on impact.
    let held = {};
    while (duel.winner === null) {
        if (!duel.fighters[1].openFor) escaped = false;
        const next = buttons(duel, plan, escaped);
        for (let i = 0; i < 9 && duel.winner === null; i++) duel.step(1 / 60, held);
        held = next;
    }
    stats.combo += best;
    stats.casts += duel.echo.spent;
    stats.links += duel.echo.reacted;
    return duel.winner === 0;
}

const outcomes = [],
    usage = [],
    control = [];
const n = count * Duel.styles.length;
for (const plan of ['save', 'jab', 'heavy', 'wall read', 'Echo first', 'adapt', 'feint', 'bank']) {
    const s = {
        chases: 0,
        jab: 0,
        heavy: 0,
        walls: 0,
        parry: 0,
        dodge: 0,
        escapes: 0,
        cost: 0,
        casts: 0,
        links: 0,
        specials: 0,
        combo: 0,
    };
    const row = { plan };
    let wins = 0,
        gained = 0,
        lost = 0;
    for (const [stage, style] of Duel.styles.entries()) {
        row[style] = 0;
        for (let i = 0; i < count; i++) {
            const win = fight(plan, stage + 1, 13579 + i * 3911, s);
            const index = stage * count + i;
            if (plan === 'save') control[index] = win;
            gained += win && !control[index];
            lost += !win && control[index];
            row[style] += win;
            wins += win;
        }
    }
    outcomes.push({ ...row, wins, 'win %': +((100 * wins) / n).toFixed(1), gained, lost });
    usage.push({
        plan,
        'mean best combo': +(s.combo / n).toFixed(2),
        chases: s.chases,
        jabs: s.jab,
        slams: s.heavy,
        rebounds: s.walls,
        'read parry / dodge': s.parry + ' / ' + s.dodge,
        escapes: s.escapes,
        'spent / returned': s.cost + ' / ' + s.jab * 10,
        'links / casts': s.links + ' / ' + s.casts,
        specials: s.specials,
    });
}
console.log(mode, body, 'with Thorn •', count, 'paired seeds per stage •', n, 'independent bouts per plan');
console.log('Stage wins and paired wins gained or lost vs save. No grafts, catalyst or fusion.');
console.table(outcomes);
console.log('Chase totals, nominal meter spent / returned, Echo links / casts and special starts.');
console.table(usage);
console.log(
    'All plans use Jab, Jab, Heavy, guard late and walk clear of hazards. Save uses Echo then Special.'
);
console.log('Jab and Heavy chase on sight. Wall read chooses Heavy in the outer third and Jab elsewhere.');
console.log('Echo first waits for a cast before wall read. Decisions every 150 ms take effect 150 ms later.');
console.log('Adapt follows wall read until the rival signals a counter, then switches punches.');
console.log('Feint and bank also adapt. Against Escape, feint dashes empty and punishes with Heavy.');
console.log('Bank skips that Chase to keep 25 meter. Escapes count actual rival spends of 60 meter.');
console.log(
    'Read counts are rival responses to repeated punches. These scripts cannot predict human win rates.'
);
