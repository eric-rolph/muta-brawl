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
function chimeraRules() {
    const other =
        data.titleFusion != null ? 'a fusion other than ' + Fusion.recipes[data.titleFusion][0] : 'a fusion';
    const previous = data.sequence
        ? data.sequence
              .split('')
              .map((k) => (k === 'J' ? 'Jab' : 'Heavy'))
              .join(' → ')
        : null;
    return (
        '<b class="gold">Chimera · Optional medal · +750 credits</b><p>Change at least 3 slots from your entrant. ' +
        (previous ? 'Replace ' + previous + ' as your top sequence.' : 'Establish a three-hit tell.') +
        ' Trigger ' +
        other +
        ' against the clone.</p><small class="gold">★ Win 5 elite bouts for a star. Compare can make both rivals elite.</small>'
    );
}
function marksSummary() {
    const row = data.chimeraMarks[league.tierIndex];
    return (
        league.tier +
        ' · ' +
        row.filter(Boolean).length +
        '/6 medal fusions · ' +
        row.filter((x) => x === 2).length +
        '/6 elite stars'
    );
}
function chimeraCollection() {
    const grid = Fusion.recipes
        .map(
            ([name], id) =>
                '<tr><th scope="row">' +
                name +
                '</th>' +
                data.chimeraMarks
                    .map(
                        (row) =>
                            '<td class="mark-' + row[id] + '">' + ['—', 'Medal', '★ Star'][row[id]] + '</td>'
                    )
                    .join('') +
                '</tr>'
        )
        .join('');
    modal(
        'Chimera medals',
        '<p>Each medal records the fusion you triggered against the clone. Face all five elite rivals on the way to that medal to earn its star.</p>' +
            '<table class="mark-book"><thead><tr><th>Fusion</th><th>Rookie</th><th>Arcade</th><th>Brutal</th></tr></thead><tbody>' +
            grid +
            '</tbody></table>' +
            '<p class="gold">' +
            marksSummary() +
            '</p><div class="actions">' +
            btn('record', 'Record', 'outline') +
            btn('mastery', 'Fusion guide', 'outline') +
            action('close', 'Done') +
            '</div>'
    );
}
function chimeraStatus() {
    const plan = league.challenge();
    if (!plan) return '';
    const r = data.run;
    const boss = r.wins === 5 && r.draft;
    const current = Fusion.pick(r.fighter, data.fusion);
    const required = data.titleFusion == null ? 'any fusion' : 'a new fusion';
    const label = boss
        ? plan.fusion
            ? 'New fusion ✓'
            : 'Fusion missed'
        : current && current.id !== data.titleFusion
          ? 'Trigger ' + current.name + ' vs clone'
          : 'Equip ' + required + ' for clone';
    return (
        '<div class="chimera-status"><b>Chimera +750' +
        (r.elites && r.elites === Math.min(5, r.wins + Number(!!r.draft)) ? ' · ★ ' + r.elites + '/5' : '') +
        '</b><span>' +
        plan.slots.length +
        (plan.slots.length >= 3 ? ' slots ✓' : '/3 slots') +
        '</span><span>' +
        (plan.tell ? 'New tell ✓' : boss ? 'Tell missed' : 'Change tell') +
        '</span><span>' +
        label +
        '</span></div>'
    );
}
function challengeInfo() {
    modal(
        'Chimera challenge',
        chimeraRules() +
            chimeraStatus() +
            nextTell() +
            '<p>Skip a graft or miss a goal and you can still win the regular title. Your last graft counts. Restoring the original element removes that slot from the challenge.</p><div class="actions">' +
            btn('collection', 'Medal book', 'outline') +
            btn('build', 'Fight build', 'outline') +
            action('close', 'Back') +
            '</div>'
    );
}
function build() {
    const c = league.player,
        r = data.run;
    const available = Fusion.list(c),
        selected = Fusion.pick(c, data.fusion);
    const locked = !!r?.catalyst;
    modal(
        'Fight build',
        `<div class="line build-summary">${portrait(c, 116)}<div><h3>${esc(c.name)}</h3>${attributes(c, r?.catalyst)}</div>${btn('inspect-0', 'See all genes', 'outline end')}</div>
        <p class="built-in"><b class="${c.parts.Head.element}">${head(c).name}</b> · ${head(c).description}</p>
        ${data.revenge ? chimeraRules() + chimeraStatus() : ''}<h3>Fusion</h3><p>Each pair of elements unlocks a technique. Choose one. Mixing three or four elements makes it stronger.</p>
        ${available.map((f) => btn('link-' + f.id, `<b>${f.name} · Lv ${f.rank}${data.revenge ? ['', ' · Medal', ' · ★ Elite'][data.chimeraMarks[league.tierIndex][f.id]] : ''}</b><span>${f.desc}</span>`, 'setting ' + (f.id === selected.id ? 'chosen' : ''))).join('') || '<p class="gold">Graft a rival gene or splice a hybrid in the lab to activate your first fusion.</p>'}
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
        <div class="actions">${action('close', 'Done')}</div>`,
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
function nextTell(compact = false) {
    const key = league.leadingSequence;
    const current = cloneForecast();
    if (!key) return current;
    const count = data.run.strings[key];
    const moves = key
        .split('')
        .map((k) => (k === 'J' ? 'Jab' : 'Heavy'))
        .join(' → ');
    return compact
        ? '<small class="gold run-tell">Crown tell · ' + moves + ' ×' + count + '</small>' + current
        : '<p><b class="gold">Leading sequence · ' +
              moves +
              ' ×' +
              count +
              '</b><br>If you take the crown, Nemesis rivals will anticipate your most frequent finish from winning bouts.</p>' +
              current;
}
function cloneForecast(explain = false) {
    const r = data.run;
    const ability = r?.inheritance;
    const rule = !r?.recordings.some((c) => c.signature)
        ? ''
        : explain
          ? 'If you take the crown, your clone copies the last stolen finisher you land in a win.'
          : !ability && r.wins < 5
            ? 'Land a stolen finisher in a win to teach your next clone.'
            : '';
    const move = ability
        ? '<b>If crowned · ' + esc(ability.name) + '’s ' + Echo.signatures[ability.signature].name + '</b>'
        : '';
    return rule || move
        ? '<small class="clone-forecast">' + [move, rule].filter(Boolean).join(' · ') + '</small>'
        : '';
}
function inheritedDescription(prize) {
    if (!prize) return '';
    const ghost = prize.signature === 'Phantom';
    return (
        'Clone inherits ' +
        esc(prize.name) +
        '’s ' +
        Echo.signatures[prize.signature].name +
        ' · ' +
        (ghost ? 'Guard or run clear' : 'Leave the acid lane')
    );
}
function championHistory() {
    if (!data.champion) return '';
    const previous = data.previous;
    const row = (label, c, tape) => {
        const inherited = c.inheritance;
        const tell = c.sequence
            ?.split('')
            .map((k) => (k === 'J' ? 'Jab' : 'Heavy'))
            .join(' → ');
        return (
            '<div class="crown-history">' +
            (tape
                ? btn(
                      'titleFilm-' + (label === 'Champion' ? 'current' : 'previous'),
                      'Watch',
                      'outline watch-film',
                      'aria-label="Watch ' + label.toLowerCase() + ' title fight"'
                  )
                : '') +
            '<b class="gold">' +
            label +
            ' · ' +
            esc(c.name) +
            (c.tier ? ' · ' + c.tier : '') +
            '</b><br>' +
            (tape && tape.pair[0].name !== c.name
                ? '<small>Fought as ' + esc(tape.pair[0].name) + '</small><br>'
                : '') +
            [c.memory && memories[c.memory], tell, c.fusion != null && Fusion.recipes[c.fusion][0]]
                .filter(Boolean)
                .join(' · ') +
            (inherited
                ? '<br><span class="steal">' +
                  esc(inherited.name) +
                  '’s ' +
                  Echo.signatures[inherited.signature].name +
                  '</span>'
                : '') +
            (c.medal
                ? '<small class="gold"> · Chimera&nbsp;' + (c.eliteMedal ? '★' : '✓') + '</small>'
                : '') +
            '</div>'
        );
    };
    return (
        row(
            'Champion',
            {
                memory: data.memory,
                sequence: data.sequence,
                inheritance: data.inheritance,
                name: data.champion.name,
                tier: data.lastTier,
                medal: data.lastMedal,
                eliteMedal: data.lastEliteMedal,
                fusion: data.titleFusion,
            },
            data.titleTape
        ) +
        (previous ? row('Previous', previous, data.previousTape) : '') +
        (data.titleTape && data.previousTape
            ? '<div class="actions film-actions">' +
              btn('duet', icon('refresh') + ' Compare title fights', 'outline') +
              '</div>'
            : '')
    );
}
function learned() {
    const inheritance = data.inheritance
        ? '<small class="inherited-move">' + inheritedDescription(data.inheritance) + '</small>'
        : '';
    if (!data.sequence) return inheritance;
    const moves = data.sequence.split('').map((k) => (k === 'J' ? 'Jab' : 'Heavy'));
    return (
        '<p class="steal">Your champion’s tell · ' +
        moves.join(' → ') +
        '<br>Switch the third hit or wait for OPEN to fool your Nemesis.</p>' +
        inheritance
    );
}
function nemesis() {
    modal(
        'Nemesis circuit',
        `<div class="defense-brief"><div class="defense-rival">${portrait(data.champion, 118, true, 'victory')}<div><h3>${esc(data.champion.name)}</h3>
        <b class="gold">Champion memory · ${memories[data.memory]}</b>
        <p>${data.lastTier ? 'Last title · ' + data.lastTier + ' · ' : ''}${data.defended} Nemesis ${data.defended === 1 ? 'crown' : 'crowns'}</p></div></div>
        <p>One life. Double credits. Each rival inherits more of your champion’s body. Beat its full clone at Crown Tower to take the title.</p>${learned()}
        <div class="defense-goal">${chimeraRules()}</div></div><div class="actions">${btn('close', 'Back', 'outline')}${data.run ? '<small>Finish this run to change circuits.</small>' : action('revenge', data.revenge ? 'Play standard' : 'Enter Nemesis')}</div>`,
        'defense'
    );
}
function crown(result) {
    const title = data.revenge ? 'Nemesis conquered!' : 'Circuit champion!';
    const summary = data.revenge
        ? `Defenses · ${data.defended}. Next up, five shuffled styles on each route. The clone remembers your habits.`
        : (data.crowns === 1 ? 'Nemesis unlocked. ' : '') +
          'Face your own champion with a single life for double credits.';
    modal(
        title,
        `<div class="center">
        <div class="laurels">${icon('circuit')}${portrait(result.fighter, 220, true, 'victory')}</div>
        <h3>${esc(result.fighter.name)}</h3>
        <div class="stats">${stat('Wins', 6) + stat('Elite wins', result.elites) + stat('Grafts', result.grafts) + stat('Credits', result.amount.toLocaleString())}</div>
        ${result.medal ? '<strong class="chimera-won">' + (data.lastEliteMedal ? '★ Elite Chimera' : 'Chimera medal') + ' · ' + (data.titleFusion != null ? Fusion.recipes[data.titleFusion][0] + ' · ' : '') + '+750 included</strong>' : ''}${EchoUI.relaySummary(result)}
        <b class="gold">${league.tier} · Champion memory · ${memories[data.memory]}</b>${learned()}<p>${result.changed ? 'Hybrid saved to your roster. ' : ''}${summary}</p>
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
