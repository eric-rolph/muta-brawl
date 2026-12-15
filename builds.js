// Display the actual in-ring values, including any active tradeoffs.
function profile(c, catalyst = 0) {
    const f = new Duel(c, c, { catalyst }).fighters[0];
    return [f.maxHp, Math.round(f.power * 100), Math.round(f.speed * 100)];
}
function attributes(c, catalyst = 0) {
    const [hp, pow, speed] = profile(c, catalyst);
    return (
        '<div class="stats">' +
        stat('HP', hp) +
        stat('Power', pow + '%') +
        stat('Speed', speed + '%') +
        '</div>'
    );
}
function deltas(from, to) {
    const before = profile(from, data.run?.catalyst);
    return (
        profile(to, data.run?.catalyst)
            .map((val, i) => {
                const d = val - before[i];
                if (!d) return '';
                return `<span class="${d > 0 ? 'Toxic' : 'Volcanic'}">${d > 0 ? '+' : ''}${d}${[' HP', '% power', '% speed'][i]}</span>`;
            })
            .filter(Boolean)
            .join(' · ') || 'Same base stats'
    );
}
const catalysts = [
    ['Unaltered', 'Base stats'],
    ['Glass heart', '+15% power, −16% HP'],
    ['Head start', '+55 starting meter, −10% speed'],
    ['Quicksilver', '+16% speed, −10% power'],
];
function build() {
    const c = league.player,
        r = data.run;
    const available = Fusion.list(c),
        selected = Fusion.pick(c, data.fusion);
    const locked = !!r?.catalyst;
    modal(
        'Fight build',
        `<div class="line">${portrait(c, 116)}<div><h3>${esc(c.name)}</h3>${attributes(c, r?.catalyst)}</div></div>
        <h3>Fusion</h3><p>Each pair of elements unlocks a technique. Choose one. Mixing three or four elements makes it stronger.</p>
        ${available.map((f) => btn('link-' + f.id, `<b>${f.name} · Lv ${f.rank}</b><span>${f.desc}</span>`, 'setting ' + (f.id === selected.id ? 'chosen' : ''))).join('') || '<p class="gold">Graft a rival gene or splice a hybrid in the lab to activate your first fusion.</p>'}
        <h3>Catalyst</h3><p>${locked ? 'Locked until you finish this run.' : 'An optional tradeoff for this run only. Buying one locks your fighter.'}</p>
        ${catalysts
            .slice(1)
            .map(([label, desc], i) =>
                btn(
                    'cat-' + (i + 1),
                    `<span>${label}<small>${desc}</small></span><b>${r?.catalyst === i + 1 ? 'Active' : coin(300)}</b>`,
                    'setting ' + (r?.catalyst === i + 1 ? 'chosen' : ''),
                    locked || !wallet.canAfford(300) ? 'disabled' : ''
                )
            )
            .join('')}
        <div class="actions">${btn('inspect-0', 'See all genes', 'outline')}${action('close', 'Done')}</div>`,
        'wide'
    );
}
function buy(i) {
    if (data.run?.catalyst || !wallet.canAfford(300)) return;
    modal(
        catalysts[i][0],
        `<p>${catalysts[i][1]} for the rest of this run. Locks in ${esc(league.player.name)}.</p><div class="actions">${btn('build', 'Back', 'outline')}${action('activate-' + i, 'Spend ' + coin(300))}</div>`
    );
}
function activate(i) {
    if (data.run?.catalyst || !wallet.canAfford(300)) return;
    league.start(route);
    data.run.catalyst = i;
    wallet.spendMoney(300);
    audio.playCoin();
    render();
    build();
}
function mastery() {
    modal(
        'Fusion mastery',
        `<p>Trigger a technique and win the bout to earn its mark. Earn all six to complete the collection.</p>
    ${Fusion.recipes
        .map(
            (
                [name, desc, , amount],
                i
            ) => `<div class="recipe"><b class="${data.mastery[i] ? 'gold' : ''}">${name} · ${data.mastery[i]}W</b> <span>${Fusion.pairs[i].map((k) => Fusion.elements[k]).join(' + ')}</span>
        <small>${desc.replace('@', amount)}</small></div>`
        )
        .join('')}
    <div class="actions">${btn('record', 'Record', 'outline')}${action('go-lab', 'Gene Lab')}</div>`
    );
}
function nemesis() {
    modal(
        'Nemesis circuit',
        `<div class="center">${portrait(data.champion, 200, false, 'victory')}<h3>${esc(data.champion.name)}</h3></div>
        <p>One life. Double credits. Each rival inherits more of your last champion’s body, until you face its full clone on Crown Tower. Win to replace it with your new build.</p>
        <p class="gold">Champion memory · ${memories[data.memory]}</p><p>${data.defended} Nemesis crowns</p>
        <div class="actions">${btn('close', 'Back', 'outline')}${data.run ? '<small>Finish this run to change circuits.</small>' : action('revenge', data.revenge ? 'Play standard' : 'Enter Nemesis')}</div>`
    );
}
function crown(result) {
    const title = data.revenge ? 'Nemesis conquered!' : 'Circuit champion!';
    const summary = data.revenge
        ? `Successful title defenses · ${data.defended}. Your next challenger will inherit this fighter’s habits.`
        : (data.crowns === 1 ? 'Nemesis unlocked. ' : '') + 'Face your own champion with a single life for double credits.';
    modal(
        title,
        `<div class="center">
        <div class="laurels">${icon('circuit')}${portrait(result.fighter, 220, true, 'victory')}</div>
        <h3>${esc(result.fighter.name)}</h3>
        <div class="stats">${stat('Wins', 6) + stat('Elite wins', result.elites) + stat('Grafts', result.grafts) + stat('Credits', result.amount.toLocaleString())}</div>
        <b class="gold">Champion memory · ${memories[data.memory]}</b><p>${result.changed ? 'Hybrid saved to your roster. ' : ''}${summary}</p>
        <div class="actions">${btn('go-lab', 'Gene Lab', 'outline')}${data.revenge ? action('close', 'Defend again') : action('nemesis', 'Nemesis')}</div>
    </div>`,
        'champion'
    );
    if (!reduced()) {
        for (let i = 0; i < 66; i++) {
            const dot = document.createElement('i');
            dot.className = 'confetti';
            dot.style.left = Math.random() * 100 + '%';
            dot.style.background = ['#ffce29', '#49f6ef', '#ff4971'][i % 3];
            dialog.append(dot);
            dot.animate(
                [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(90vh) rotate(740deg)' }],
                { duration: 1650 + Math.random() * 1550, delay: Math.random() * 1130 }
            ).onfinish = () => dot.remove();
        }
    }
    for (let i = 0; i < 9; i++)
        audio.playTone({
            freq: [196, 294, 392, 494, 587, 784, 988, 1175, 1568][i],
            duration: 0.62,
            delay: i * 0.115,
            gain: 0.53,
            type: 'triangle',
        });
}
