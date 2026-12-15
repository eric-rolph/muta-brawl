// Roster, selective inheritance, field captures and simulated Pit markets.
let kFocus = 0,
    focused = 0,
    donor = 0,
    chosen = new Set(),
    market,
    hunts,
    wager = 0;
function lab() {
    focused = Math.min(focused, wallet.roster.length - 1);
    const c = wallet.roster[focused];
    const selected = c === league.entrant;
    const grafts = PART_TYPES.filter((slot) => c.parts[slot].graft).map(
        (slot) => partName(slot) + ' from ' + esc(c.parts[slot].graft.name)
    );
    // A newly banked fighter sits at the end of a scrolling roster.
    queueMicrotask(() => {
        const active = $('.roster .chosen');
        if (!active) return;
        const roster = active.parentElement;
        const row = active.getBoundingClientRect();
        const box = roster.getBoundingClientRect();
        if (row.right > box.right) roster.scrollLeft += row.right - box.right + 8;
        if (row.bottom > box.bottom) roster.scrollTop += row.bottom - box.bottom + 8;
    });
    return `<section class="page"><div class="page-head"><h2>Gene Lab</h2>${action('splice', 'Splice genes', 'title="Breed two fighters"' + (wallet.roster.length < 2 ? ' disabled' : ''))}</div>
    <div class="lab-grid">
        <div class="roster">${wallet.roster.map((f, i) => btn('focus-' + i, portrait(f, 68) + `<div><b>${esc(f.name)}</b><small>Gen ${f.generation} · ${f.wins}W ${f.losses}L</small></div>` + (league.entrant === f ? icon('check') : ''), i === focused ? 'chosen' : '')).join('')}</div>
        <div class="sheet"><div class="specimen">${portrait(c, 210)}
        <div><h3>${esc(c.name)} ${btn('rename', icon('edit'), 'link', 'aria-label="Rename fighter"')}</h3>
        <p>${esc(c.getLineageSummary())}</p>
        ${attributes(c)}
        <div class="line">${btn('equip', selected ? 'Back to circuit' : data.run ? 'Run in progress' : 'Select fighter', 'outline', !selected && data.run ? 'disabled' : '')}${btn('lineage', 'Lineage', 'link')}${btn('mastery', 'Fusions', 'link')}</div></div></div>
        ${grafts.length ? '<p class="traits-help">' + grafts.join(' · ') + '</p>' : ''}
        ${traits(c)}
        ${!selected && wallet.roster.length > 2 ? btn('release', 'Release fighter', 'danger') : ''}
        </div>
    </div></section>`;
}
function lineage() {
    const c = wallet.roster[focused];
    const family = (list) =>
        list.map((f) => esc(f.name) + ' (Gen ' + f.generation + ')').join(', ') || 'None recorded';
    const source = c.origin === 'grafted' && wallet.roster.find((f) => f.id === c.parents[0]?.id);
    const record = (f) => f.wins + 'W ' + f.losses + 'L';
    const grafts = PART_TYPES.filter((slot) => c.parts[slot].graft);
    const swaps = (title, inherited) => {
        const rows = grafts
            .filter((slot) => c.parts[slot].graft.generation < c.generation === inherited)
            .map((slot) => {
                const { element, graft } = c.parts[slot];
                const oldTrait = Duel.trait(slot, graft.from).name;
                const newTrait = Duel.trait(slot, element).name;
                return `<div class="trait">
                    <span class="${element}">${partName(slot)}</span>
                    <b>${esc(graft.name)}</b>
                    <span>${oldTrait} → <strong class="${element}">${newTrait}</strong></span>
                </div>`;
            })
            .join('');
        return rows ? '<h3>' + title + '</h3>' + rows : '';
    };
    const mutations = c.mutations
        .filter((m) => !c.parts[m.part].graft || m.factor !== 1)
        .map((m) => partName(m.part) + ' ' + m.factor + '×')
        .join(', ');
    modal(
        'Lineage',
        `<div class="center"><h3>${esc(c.name)}</h3><p>${esc(c.getLineageSummary())}</p></div>
        <div class="specimen">
            ${source ? portrait(source, 128) + icon('more') : ''}
            ${portrait(c, 128, !source)}
        </div>
        <div class="stats">
        ${c.extraction ? stat('Run at extraction' + (c.extraction.tier ? ' · ' + c.extraction.tier : ''), record(c.extraction)) : ''}
        ${stat('Own record', record(c))}</div>
        ${swaps('Grafts by donor', false)}
        ${swaps('Inherited grafts by donor', true)}
        ${mutations ? '<p>Mutations &amp; grafts · ' + mutations + '</p>' : ''}
        ${c.parents.length ? '<p>' + (c.origin === 'grafted' ? 'Source' : 'Parents') + ' · ' + family(c.parents) + '</p>' : ''}
        ${c.ancestry.length ? '<p>Earlier generations · ' + family(c.ancestry) + '</p>' : ''}`,
        grafts.length ? 'wide' : ''
    );
}
function child() {
    const a = wallet.roster[focused],
        b = wallet.roster[donor];
    const offspring = Creature.breed(a, b, { mutationRate: 0, name: 'Hybrid ' + (wallet.roster.length + 1) });
    for (const k of PART_TYPES) offspring.parts[k] = (chosen.has(k) ? b : a).parts[k].clone();
    offspring.recalculateStats();
    return offspring;
}
function splice() {
    const a = wallet.roster[focused],
        b = wallet.roster[donor],
        c = child();
    const can = wallet.canAfford(BREED_COST) && chosen.size > 0 && chosen.size < 7;
    modal(
        'Splice genes',
        `<p>Choose the parts to inherit from ${esc(b.name)}. Both parents stay on your roster.</p>
    <div class="specimen">${portrait(c, 136)}<div><b>${esc(a.name)} × </b>
        <select aria-label="Second parent" id="donor">${wallet.roster.map((f, i) => (i === focused ? '' : `<option value="${i}" ${i === donor ? 'selected' : ''}>${esc(f.name)}</option>`)).join('')}</select>
        ${attributes(c)}<small>${
            Fusion.list(c)
                .map((l) => l.name)
                .join(' · ') || 'Pure strain'
        }</small></div></div>
        ${PART_TYPES.map((k) =>
            btn(
                'inherit-' + k,
                `<span>${partName(k)}</span>${[a, b]
                    .map((f, i) => {
                        const el = f.parts[k].element,
                            t = Duel.trait(k, el);
                        return `<span title="${t.description}" class="${chosen.has(k) === !!i ? el : 'dim'}">${chosen.has(k) === !!i ? '✓ ' : ''}${t.name}</span>`;
                    })
                    .join('')}`,
                'pick'
            )
        ).join('')}
    <div class="actions"><small>${!wallet.canAfford(BREED_COST) ? 'Earn more credits in the circuit.' : 'Pick at least one part from each.'}</small>
    ${action('breed', 'Splice ' + coin(BREED_COST), can ? '' : 'disabled')}</div>`,
        'wide'
    );
    const readout = document.createElement('p');
    readout.className = 'traits-help';
    $('.pick').before(readout);
    document.querySelectorAll('.pick').forEach((b, i) => {
        const describe = () => {
            const k = PART_TYPES[i],
                t = Duel.trait(k, c.parts[k].element);
            readout.textContent = t.name + ' · ' + t.description;
        };
        b.onfocus = b.onpointerenter = describe;
        if (kFocus === i) describe();
    });
    $('#donor').onchange = (e) => {
        donor = +e.target.value;
        splice();
    };
}
function wild() {
    const a = ['Toxic', 'Volcanic', 'Cybernetic'],
        land = ['Toxic Swamp', 'Volcanic Crater', 'Abandoned Facility'];
    const rng = Circuit.random(data.seed + data.hunts * 793);
    hunts = a.map((el, i) => {
        const enemy = new Creature(Circuit.names[i + 1][Math.floor(rng() * 6)], true, el, {
            rng,
            origin: 'feral',
        });
        enemy.parts.Head = new BodyPart('Head', el, rng);
        enemy.recalculateStats();
        const style = Duel.styles[(i + data.hunts) % 5];
        return { enemy, style };
    });
    return `<section class="page"><div class="page-head"><h2>Scavenge</h2>${btn('go-lab', icon('lab') + ' ' + esc(league.entrant.name), 'link')}</div>
        <p>Win a wild bout to recruit your opponent. Your circuit lives and pot are safe.</p>
        <div class="zones">${hunts
            .map(
                ({ enemy, style }, i) => `<article><h3>${land[i]}</h3>${portrait(enemy, 205, false)}
        <h3 class="${a[i]}">${enemy.name}</h3><b>${style} · ${head(enemy).name}</b><p>${Duel.scout(style)}</p>
        ${action('hunt-' + i, 'Challenge')}</article>`
            )
            .join('')}</div></section>`;
}
// Price a fixed matchup with seeded exhibitions. Visiting another screen can't
// reroll either contender and the player's one-shot coach boost is discretionary.
function book() {
    if (market?.seed === data.pitSeed) return market;
    const seed = data.pitSeed,
        rng = Circuit.random(seed);
    const styles = [],
        pair = [];
    for (let i = 0; i < 2; i++) {
        const e = (seed + i * 3) % 4;
        styles.push(Duel.styles[Math.floor(rng() * 5)]);
        pair.push(
            new Creature(Circuit.names[e][Math.floor(rng() * 6)], true, ELEMENT_TYPES[e], {
                rng,
                origin: 'arena',
            })
        );
    }
    const options = { style: styles[1], autoStyle: styles[0], level: 4 };
    let left = 0;
    for (let j = 0; j < 32; j++) {
        const test = new Duel(...pair, { ...options, rng });
        while (test.winner === null) test.step(0.25);
        if (test.winner === 0) left++;
    }
    const odds = [left, 32 - left].map((n) =>
        Math.min(4, Math.max(1.1, Math.round(((0.94 * 40) / (n + 4)) * 100) / 100))
    );
    return (market = { seed, pair, styles, options, odds });
}
function pit() {
    const m = book(),
        stats = wallet.arenaStats;
    return `<section class="page"><div class="page-head"><h2>The Pit</h2>${btn('bets', 'History · ' + stats.betsWon + 'W ' + stats.betsLost + 'L', 'outline')}</div>
    <p>Back a fighter with game credits. Watch the AI bout and time a single adrenaline boost.</p>
    <div class="market">${m.pair
        .map((c, i) =>
            btn(
                'bet-' + i,
                `${portrait(c, 210, !i)}<strong>${c.name}</strong>
        <span>${m.styles[i]} · ${head(c).name}</span><b>${m.odds[i].toFixed(2)}×</b>`,
                i === wager ? 'chosen' : ''
            )
        )
        .join('')}</div>
    <div class="actions"><label>Stake <input id="stake" type="number" min="10" max="${wallet.money}" step="1" value="${Math.min(100, wallet.money)}"></label>
    ${action('watch', 'Back ' + m.pair[wager].name, wallet.money < 10 ? 'disabled' : '')}</div>
    <p class="center">${wallet.money < 10 ? 'Earn credits in the free circuit.' : 'Returns include your stake. Odds estimated from 32 exhibition bouts.'}</p></section>`;
}
function watch() {
    const stake = Number($('#stake').value);
    if (!Number.isSafeInteger(stake) || stake < 10 || !wallet.canAfford(stake))
        return notice('Choose a whole stake between 10 and your balance.');
    const m = book();
    data.pitSeed = Math.floor(Math.random() * 2147483646) + 1;
    wallet.spendMoney(stake);
    start('pit', { ...m, venue: 5, side: wager, stake });
}
function settlePit(p) {
    const { side, stake, odds, pair } = p.spec;
    const won = p.duel.winner === side;
    const payout = won ? EconomyUtils.calculatePayout(stake, odds[side]) : 0;
    wallet.money += payout;
    wallet.recordArenaMatch({
        leftName: pair[0].name,
        rightName: pair[1].name,
        winnerName: pair[p.duel.winner].name,
        winnerSide: p.duel.winner ? 'right' : 'left',
        betSide: side ? 'right' : 'left',
        betAmount: stake,
        payout,
        wonBet: won,
    });
    p.net = payout - stake;
}
function bets() {
    const s = wallet.arenaStats;
    modal(
        'Pit history',
        '<p>Net credits &nbsp; ' +
            (s.totalWon - s.totalWagered).toLocaleString() +
            '</p>' +
            s.history
                .map(
                    (b) =>
                        `<p class="line">${esc(b.leftName)} vs ${esc(b.rightName)} · ${esc(b.winnerName)} won<b class="end ${b.wonBet ? 'Toxic' : 'Volcanic'}">${b.wonBet ? '+' : ''}${b.payout - b.betAmount}</b></p>`
                )
                .join('')
    );
}
function garage(act, k) {
    const c = wallet.roster[focused];
    switch (act) {
        case 'focus':
            focused = +k;
            render();
            break;
        case 'lineage':
            lineage();
            break;
        case 'equip':
            if (!data.run) data.active = c.id;
            mode = 'circuit';
            save();
            render();
            break;
        case 'release':
            modal(
                'Release ' + esc(c.name) + '?',
                `<p>This permanently removes this fighter from your roster.</p><div class="actions">${btn('close', 'Cancel', 'outline')}${btn('confirmRelease', 'Release', 'danger')}</div>`
            );
            break;
        case 'confirmRelease':
            if (c !== league.entrant && wallet.roster.length > 2) wallet.removeCreature(c.id);
            focused = 0;
            close();
            render();
            break;
        case 'rename':
            modal(
                'Rename fighter',
                `<form id="rename"><input name="nickname" aria-label="Fighter name" required maxlength="15" value="${esc(c.name)}"><div class="actions"><button class="action"><span>Save</span></button></div></form>`
            );
            $('#rename').onsubmit = (e) => {
                e.preventDefault();
                const name = e.target.nickname.value.trim();
                if (!name) return;
                c.name = name;
                if (data.run?.base === c.id) data.run.fighter.name = name;
                save();
                close();
                render();
            };
            break;
        case 'splice':
            donor = focused === 0 ? 1 : 0;
            chosen = new Set(['Head', 'LeftArm', 'RightArm']);
            splice();
            break;
        case 'inherit':
            kFocus = PART_TYPES.indexOf(k);
            chosen.has(k) ? chosen.delete(k) : chosen.add(k);
            splice();
            document.querySelectorAll('.pick')[kFocus].focus({ preventScroll: true });
            break;
        case 'breed':
            if (chosen.size === 0 || chosen.size === 7 || !wallet.canAfford(BREED_COST)) return;
            wallet.money -= BREED_COST;
            wallet.addCreature(child());
            audio.playBreed();
            focused = wallet.roster.length - 1;
            close();
            render();
            notice('Hybrid added to the roster.');
            break;
        case 'hunt': {
            const { enemy, style } = hunts[k];
            start('wild', {
                pair: [league.entrant, enemy],
                venue: 2 + Number(k),
                options: { style, level: 2 + Number(k), difficulty: data.difficulty },
            });
            break;
        }
        case 'bet': {
            const stake = $('#stake').value;
            wager = +k;
            render();
            $('#stake').value = stake;
            break;
        }
        case 'watch':
            watch();
            break;
        case 'bets':
            bets();
            break;
    }
}
