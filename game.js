'use strict';
const $ = (s) => document.querySelector(s);
const view = $('#view'),
    dialog = $('dialog'),
    wallet = window.Economy,
    audio = window.AudioEngine;
const memories = {
    pressure: 'Jab pressure',
    power: 'Heavy finishers',
    defense: 'Counterattacks',
    special: 'Special rush',
    elusive: 'Evasive footwork',
};
let league = new Circuit(wallet),
    data = league.data;
audio.setMuted(wallet.isMuted());
const places = ['Laundry Heights', 'Pier 08', 'Cinder Mill', 'Last Express', 'Catfish Alley', 'Crown Gate'];
const modes = { circuit: 'Circuit', lab: 'Gene Lab', wild: 'Scavenge', pit: 'The Pit' };
const paths = {
    circuit: 'M8 21h8M12 17v4M6 3h12v7a6 6 0 0 1-12 0zM6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5',
    lab: 'M5 2c-1 12 15 8 14 20M19 2c1 12-15 8-14 20M5 4h14M7 8h10M7 16h10M5 20h14',
    wild: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    pit: 'M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2M6 10h5m-5 4h3',
    lock: 'M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
    echo: 'M13 5a8 8 0 1 0 0 14M17 4c6 3 6 13 0 16M14 8l-5 4 5 4M6 3l-2 2M6 21l-2-2',
    sound: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0l6-6',
    gear: 'M9 2h6l.5 2 2 1.2 2-.5 2.8 4.9L21 11v2l1.3 1.4-2.8 4.9-2-.5-2 1.2-.5 2H9l-.5-2-2-1.2-2 .5-2.8-4.9L3 13v-2L1.7 9.6l2.8-4.9 2 .5 2-1.2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    keys: 'M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
    pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    close: 'M5 5l14 14M5 19L19 5',
    prev: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
    more: 'M4 12h16m-7-7 7 7-7 7',
    bolt: 'M13 2L4 14h6l-1 8 11-13h-7z',
    heart: 'M12 21 3 12a5.8 5.8 0 0 1 9-7 5.8 5.8 0 0 1 9 7z',
    info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5M12 7.5v.2',
    edit: 'M3 21l1-5L17 3l4 4L8 20zM14 6l4 4',
    check: 'M4 12l5 5L20 6',
    refresh: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
};
const icon = (i) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="icon ' + i + '"><path d="' + paths[i] + '"/></svg>';
const esc = (str) =>
    String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
const coin = (n) => '<span class="coin"></span> ' + n.toLocaleString('en-US');
const btn = (act, content, cls = '', attr = '') =>
    `<button class="${cls}" data-act="${act}" ${attr}>${content}</button>`;
const action = (act, content, attr = '') => btn(act, '<span>' + content + '</span>', 'action', attr);
const stat = (label, value) => `<div class="stat"><b>${value}</b><small>${label}</small></div>`;
const partName = (p) => p.replace(/(Left|Right)/, '$1 ');
const head = (c) => Duel.trait('Head', c.parts.Head.element);
const reduced = () => data.reduce || matchMedia('(prefers-reduced-motion:reduce)').matches;
let mode = 'circuit',
    route = data.run?.route ?? data.firstRoute,
    pair,
    previewStyle,
    play,
    last,
    timer,
    paused = false;
$('h1').innerHTML = Lettering.logo();
Beasts.sculpted = data.sculpted;
let canvasList = [];
function portrait(c, size = 120, facing = true, pose = 'idle', alternate) {
    const i = canvasList.push({ c, facing, pose, alternate }) - 1;
    // Extra transparent bleed for the large ticket cutouts. Small icons
    // retain a square cell for the dense builds and comparison grids.
    const bleed = size >= 400 ? 1.42 : 1;
    return `<canvas class="portrait" data-draw="${i}" width="${Math.round(size * 2 * bleed)}" height="${size * 2}" style="width:${size}px"></canvas>`;
}
function drawPortraits() {
    const area = dialog.open ? dialog : view;
    for (const cell of area.querySelectorAll('[data-part]')) {
        Beasts.printPart(cell.getContext('2d'), cell.dataset.kind, cell.dataset.part);
    }
    for (const canvas of area.querySelectorAll('[data-draw]')) {
        const { c, facing, pose, alternate } = canvasList[canvas.dataset.draw];
        const ctx = canvas.getContext('2d'),
            d = canvas.height;
        ctx.clearRect(0, 0, canvas.width, d);
        const full = d >= 800;
        const crowned = pose === 'champion';
        const victory = crowned || pose === 'victory';
        Beasts.draw(
            ctx,
            c,
            canvas.width * 0.5 + (full ? 0 : (facing ? 1 : -1) * 0.025 * d),
            d * (full ? 0.96 : 0.933),
            d * (full ? 0.92 : crowned ? 0.782 : victory ? 0.826 : 0.855),
            facing,
            { alternate, crowned, state: victory ? 'victory' : pose, time: 1.5, progress: 0.5 }
        );
    }
}
function notice(msg) {
    $('#notice').textContent = msg;
    $('#notice').className = 'on';
    clearTimeout(timer);
    timer = setTimeout(() => ($('#notice').className = ''), 2600);
}
function modal(title, body, cls = '', locked = false) {
    const titleArt = title.length <= 22 ? Lettering.word(title) : null;
    const heading = titleArt ? '<span class="sr-only">' + title + '</span>' + titleArt : title;
    dialog.className = cls;
    dialog.dataset.locked = locked ? '1' : '';
    dialog.innerHTML =
        `<div class="modal-head"><h2 id="title">${heading}</h2>${locked ? '' : btn('close', icon('close'), 'square', 'aria-label="Close"')}</div>` +
        body;
    if (!dialog.open) {
        dialog.showModal();
        if (!reduced() && dialog.animate)
            dialog.animate(
                [
                    { transform: 'translateY(12px) rotate(1.2deg)', opacity: 0.25 },
                    { transform: 'none', opacity: 1 },
                ],
                { duration: 130, easing: 'ease-out' }
            );
    }
    dialog.scrollTop = 0;
    drawPortraits();
}
function close() {
    dialog.close();
    dialog.innerHTML = '';
}
dialog.oncancel = (e) => {
    e.preventDefault();
    if (paused) resume();
    else if (!dialog.dataset.locked) close();
};
dialog.onclick = (e) => {
    if (e.target === dialog && !dialog.dataset.locked) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    }
};
function toolbar() {
    $('#wallet').innerHTML = coin(wallet.money);
    $('#sound').innerHTML = icon(audio.muted ? 'mute' : 'sound');
    $('#sound').title = audio.muted ? 'Turn on sound' : 'Mute sound';
    $('#sound').setAttribute('aria-pressed', String(!audio.muted));
    $('#gear').innerHTML = icon('gear');
    $('nav').innerHTML = Object.entries(modes)
        .map(([id, label]) =>
            btn(
                'go-' + id,
                icon(id) + label,
                mode === id ? 'selected' : '',
                mode === id ? 'aria-current="page"' : ''
            )
        )
        .join('');
}
function save() {
    if (!league.save()) notice('Storage unavailable. Progress will last for this session.');
    toolbar();
}
function render() {
    if (dialog.open) close();
    $('#notice').className = '';
    canvasList = [];
    toolbar();
    document.body.className = mode;
    view.innerHTML = { circuit: select, lab, wild, pit }[mode]();
    drawPortraits();
    if (mode !== 'circuit') GarageArt();
}
function grudgePlan(slot, short = false) {
    if (slot.endsWith('Arm'))
        return (short ? 'Parry/dodge → ' : 'Parry or evade the stolen swing, then land a ') +
            (slot === 'LeftArm' ? 'Chase jab' : 'Chase heavy');
    if (slot === 'Tail') return 'Parry the stolen swing';
    if (slot.endsWith('Leg')) return 'Evade the stolen rush';
    return Circuit.goal(slot);
}
function grudgeOffer(g) {
    if (!g) return '';
    const former = Duel.trait(g.slot, g.element);
    return `<span class="grudge-note"><b>Grudge · Your old ${former.name}</b>
        ${grudgePlan(g.slot)} and win to start the next bout at full meter.</span>`;
}
function select() {
    const r = data.run,
        n = league.level,
        fighter = league.player;
    const { enemy, style, amount, elite, handoff } = league.rival(route);
    const option = r?.handoff && league.rival(1).handoff;
    const link = Fusion.pick(fighter, data.fusion);
    const clone = n === 6 && data.revenge && data.inheritance;
    const rivalLabel = clone ? 'Apex · ' + Echo.signatures[clone.signature].name : style;
    pair = [fighter, enemy];
    previewStyle = style;
    function nameplate(c, i) {
        const enable = i ? n < 6 : !r && wallet.roster.length > 1;
        const tag = i
            ? n === 6
                ? data.revenge
                    ? 'NEMESIS'
                    : 'BOSS'
                : elite
                  ? handoff ? 'GRUDGE' : 'ELITE RIVAL'
                  : 'RIVAL'
            : 'YOUR FIGHTER';
        const arrow = (str, dir) =>
            enable
                ? btn(
                      'cycle-' + i + '-' + dir,
                      icon(str),
                      'cycle',
                      'aria-label="' + (dir === 1 ? 'Next' : 'Previous') + (i ? ' rival' : ' fighter') + '"'
                  )
                : '';
        return `<div class="plate side${i}">
            ${!i && data.revenge ? btn('chimera', 'Chimera +750', 'badge challenge-badge', 'title="Optional defense challenge"') : '<span class="badge">' + tag + '</span>'}
            <div class="names">${arrow('prev', -1)}${btn('inspect-' + i, Lettering.word(c.name) || esc(c.name), 'name ' + (c.name.length > 10 ? 'long' : ''), 'aria-label="' + esc(c.name) + '" title="View traits"')}${arrow('next', 1)}</div>
            <div class="loadout">${btn(i ? 'inspect-1' : 'build', (i ? rivalLabel + (Echo.signatures[style] ? ' <span class="steal steal-tag">· Steal ' + Echo.signatures[style].name + '</span>' : '') : (r?.reserve ? 'Charged · ' : link ? link.name + ' · ' : '') + 'Build') + icon(i ? 'info' : 'lab'), 'detail')}${i ? '' : EchoUI.link()}</div>
        </div>`;
    }
    return `<div class="topline">
        <div class="location">${icon('pin')}${places[n - 1]}</div>
        ${btn('record', `<strong>${data.revenge ? 'Nemesis' : 'Bout'} ${n} <i>/ 6</i></strong><span class="route">${Array.from({ length: 6 }, (_, j) => '<u class="' + (j === n - 1 ? 'here' : j < n ? 'done' : '') + '"></u>').join('')}${icon('circuit')}</span>`, 'ladder')}
        ${btn('help', icon('keys') + 'How to play', 'link')}
    </div>
    <div class="versus" aria-hidden="true">${Lettering.vs()}</div>
    ${option ? btn(handoff ? 'grudgeInfo' : 'grudge',
        '<b>' + (handoff ? '✓ Grudge · ' : 'Pick grudge · ') + esc(option.name) +
        (handoff ? '' : ' →') + '</b><span>' + grudgePlan(option.slot, true) + ' + win</span>',
        'grudge-bill' + (handoff ? ' taken' : ''), 'title="Their ' + Duel.trait(option.slot, option.element).name +
        ' came from you. Win the grudge for full meter next bout."') : ''}
    <div class="poster">${nameplate(fighter, 0)}
        <div class="start">${action('fight', Lettering.word('FIGHT!'), 'aria-label="Fight!"')}${n === 6 ? '<small>Prize &nbsp;' + coin(amount) + '</small>' : btn('compare', 'Prize ' + coin(amount) + ' · Compare', 'compare', 'title="Compare rivals and prizes"')}</div>
        ${nameplate(enemy, 1)}</div>
    <div class="strap">
        <div class="lives">${icon('heart')}<span class="${r?.losses || data.revenge ? 'spent' : ''}">${icon('heart')}</span> <span>${r?.losses || data.revenge ? 'Last life' : '2 lives'}</span></div>
        ${r ? `<div class="bank"><span>At risk</span> ${coin(r.pot)} ${btn('bank', r.wins ? 'Cash out' : 'Leave run', 'outline')}</div>` : data.champion ? btn('nemesis', icon('circuit') + (data.revenge ? 'Nemesis · Double stakes' : 'Nemesis circuit'), 'gold link') : '<span class="goal">Steal a gene after each win. Six wins earn the crown.</span>'}
        ${btn('train', 'Practice ' + icon('more'), 'link')}
    </div>`;
}
function eliteSwitch() {
    if (!data.revenge) return '';
    const r = data.run;
    const count = r?.elites || 0;
    const progress =
        r?.wins > count
            ? 'Standard win · Star missed this run'
            : '★ ' + count + '/5 elite wins for a Chimera star';
    const note = data.bothElite
        ? 'Same elite prize and difficulty on both paths.'
        : 'Raise the left rival to elite for this run.';
    return (
        '<div class="elite-choice"><div><b class="gold">' +
        progress +
        '</b><small>' +
        note +
        '</small></div>' +
        btn(
            'bothElite',
            'Both elite <b>' + (data.bothElite ? 'On' : 'Off') + '</b>',
            'outline',
            'aria-pressed="' + data.bothElite + '"'
        ) +
        '</div>'
    );
}
function projectGraft(donor, slot) {
    const c = Creature.fromData(league.player);
    const old = c.parts[slot],
        part = donor.parts[slot];
    c.parts[slot] = part;
    c.recalculateStats();
    return { c, old, part, fusion: Fusion.pick(c, data.fusion) };
}
function graftForecast(offer, slots) {
    if (!slots.length) return '<span class="route-genes">No new genes · Charge or +50</span>';
    const count = league.changedSlots().length;
    const rows = slots.map((slot) => {
        const element = offer.parts[slot].element;
        const trait = Duel.trait(slot, element);
        const next = league.changedSlots(offer, slot).length;
        const progress = next < count ? 'Restore −1' : next === count ? 'Swap · ±0' : '+1 slot';
        const from = Duel.trait(slot, league.player.parts[slot].element);
        const { fusion } = projectGraft(offer, slot);
        const detail =
            'Replaces ' +
            from.name +
            '. ' +
            trait.description +
            (fusion ? ' · ' + fusion.name + ' · Lv ' + fusion.rank : ' · No fusion');
        return (
            '<span class="graft-line" title="' +
            esc(detail) +
            '"><span>' +
            partName(slot) +
            '</span><b class="' +
            element +
            '">' +
            element +
            '</b><span>' +
            trait.name +
            '</span>' +
            (data.revenge
                ? '<b class="' +
                  (next < count ? 'Volcanic' : next > count ? 'Toxic' : '') +
                  '">' +
                  progress +
                  '</b>'
                : '') +
            '</span><small class="graft-detail">' +
            esc(detail) +
            '</small>'
        );
    });
    return (
        '<span class="graft-list"><small>Grafts' +
        (data.revenge ? ' · ' + count + ' changed' : '') +
        '</small>' +
        rows.join('') +
        '</span>'
    );
}
function compareRivals(expanded = false) {
    if (league.level >= 6) return;
    const cards = [0, 1].map((i) => {
        const { enemy, amount, style, elite, handoff } = league.rival(i);
        const element = enemy.parts.Head.element;
        const finisher = Echo.signatures[style];
        const trait = Duel.echoTrait(element);
        const genes = league.preview(i);
        const label = finisher
            ? 'Steal ' +
              finisher.name +
              (style === 'Phantom' ? ' · Copy can be blocked' : ' · Cuts through guard')
            : 'Borrow their last swings';
        return btn(
            'rival-' + i,
            '<span class="route-top">' +
                (elite ? 'Elite' : 'Standard') +
                '<span>' +
                coin(amount) +
                '</span></span>' +
                '<span class="rival-print">' +
                portrait(enemy, 144, !i, 'idle', Beasts.alternate(league.player, enemy)) +
                '</span>' +
                '<strong>' +
                esc(enemy.name) +
                ' · ' +
                style +
                '</strong>' +
                '<span>' +
                Duel.scout(style) +
                '</span>' +
                '<span class="payout ' +
                element +
                '">' +
                trait.name +
                ' · ' +
                label +
                '</span>' +
                grudgeOffer(handoff) +
                graftForecast(enemy, genes) +
                '<b class="rival-choice-label">' +
                (i === route ? '✓ Selected' : 'Select rival') +
                '</b>',
            'rival-offer',
            'aria-pressed="' + (i === route) + '"'
        );
    });
    modal(
        'Choose a rival',
        '<p>' +
            btn('graftDetails', 'Graft details', 'show-grafts', 'aria-expanded="' + expanded + '"') +
            ' · Elites hit harder and reverse your last two punches after two fusion activations. Stop the opener with a parry, dodge or heavy.</p>' +
            eliteSwitch() +
            '<div class="offers' +
            (expanded ? ' expanded' : '') +
            '">' +
            cards.join('') +
            '</div>',
        'wide'
    );
}
function cycle(i, step) {
    if (i && league.level < 6) route = 1 - route;
    if (!i && !data.run) {
        const a = wallet.roster;
        data.active = a[(a.indexOf(league.entrant) + step + a.length) % a.length].id;
    }
    if (data.run) data.run.route = route;
    else data.firstRoute = route;
    save();
    render();
}
function traits(c) {
    return PART_TYPES.map((k) => {
        const p = c.parts[k],
            t = Duel.trait(k, p.element);
        return `<div class="trait"><span class="${p.element}">${partName(k)}</span><b>${t.name}</b><span>${t.description}</span></div>`;
    }).join('');
}
function inspect(i) {
    const c = pair[i],
        info = league.rival(route);
    const { hp, power, speed } = new Duel(pair[0], pair[1], combatOptions()).fighters[i];
    modal(
        esc(c.name),
        `<div class="line">${portrait(c, 115, !i)}<div><div class="stats">${stat('HP', hp) + stat('Power', Math.round(power * 100) + '%') + stat('Speed', Math.round(speed * 100) + '%')}</div>
    <p>${i ? info.style + ' · ' + Duel.scout(info.style) : 'Generation ' + c.generation + ' · ' + c.wins + ' wins · ' + c.losses + ' losses'}</p></div></div>
    ${i ? grudgeOffer(info.handoff) : ''}
    ${i && Echo.signatures[info.style] ? '<p class="steal">Link an Echo and win to steal ' + Echo.signatures[info.style].name + ' as the last attack in this rival’s sequence. ' + Echo.signatures[info.style].description + '</p>' : ''}
    ${i && data.revenge ? '<p>Champion memory · ' + memories[data.memory] + ' · ' + Duel.memoryHint(data.memory) + '</p>' + learned() : ''}
    ${i ? '<p class="gold">' + (league.preview(route).length ? 'Take a gene · ' + league.preview(route).map(partName).join(' / ') : 'Matching genome · Bonus reward') + '</p>' : ''}
    ${traits(c)}<div class="actions">${i ? '' : btn('build', 'Build', 'outline')}${action('fight', 'Fight!')}</div>`,
        'wide'
    );
}
const controls = [
    ['left', 'A', 'Left'],
    ['right', 'D', 'Right'],
    ['jab', 'J', 'Jab'],
    ['heavy', 'K', 'Heavy'],
    ['guard', 'L', 'Guard'],
    ['dodge', 'Space', 'Dodge'],
    ['echo', 'U', 'Echo'],
    ['special', 'I', 'Special'],
];
function goal() {
    if (play?.type === 'train')
        return 'Practice freely. No entry fee, lost lives or changes to your circuit build.';
    if (play?.type === 'spar')
        return 'Same rival, build and starting conditions as the recorded bout. Test a new plan with no rewards or losses.';
    if (play?.type === 'wild')
        return 'Win to recruit this fighter. Losing lets it escape. Your circuit lives and pot are safe.';
    const risk = data.revenge
        ? 'Nemesis gives you one life for double bout prizes.'
        : data.run?.losses
          ? 'One life left.'
          : 'You have two lives.';
    return (
        risk +
        ' Beat six rivals. Choose one graft from up to three options or take a bonus. Cash out between bouts to keep the hybrid and credits. Lose your last life and the pot and grafts are gone. Your original survives.'
    );
}
function guide(title, stakes, actions) {
    const special = head(play?.duel.fighters[0].creature || league.player);
    const echo = !play || play.duel.echo;
    const chase = !play || play.duel.rules >= 4;
    const move = (id, label, keys, pad, tip) =>
        `<div class="move-${id}"><dt>
            <span class="guide-keys">${keys.map((key) => '<kbd>' + key + '</kbd>').join('')}</span>
            <kbd class="guide-pad">${pad}</kbd><b>${label}</b>
        </dt><dd>${tip}</dd></div>`;
    const moves = `
        <dl class="guide-moves">
            ${move('jab', 'Jab', ['J'], 'X', 'Hold for a combo.')}
            ${move('heavy', 'Heavy', ['K'], 'Y', 'Break guards. Faster after two jabs.')}
            ${move('guard', 'Guard', ['L'], 'LB', 'Hold to block. Tap late to parry.')}
            ${move('dodge', 'Dodge', ['Space'], 'A', chase ? 'Evade or chase a clean Heavy for 25.' : 'Dodge a heavy just before impact.')}
            ${echo ? move('echo', 'Echo', ['U'], 'RB', '40 meter. Hit the mark within 1.4s.') : ''}
            ${move('special', 'Special', ['I'], 'B', special.name + ' at full meter.')}
            ${move('walk', 'Move', ['A', 'D'], 'Stick', 'Move left or right, or close in automatically.')}
            ${move('pause', 'Pause', ['Esc'], 'Menu', 'Check moves or resume the bout.')}
        </dl>`;
    const tips = `
        <div id="guide-tips" hidden>
            <p><b>${play?.type === 'wild' ? 'Scavenge' : play && play.type !== 'circuit' ? 'Practice' : 'Circuit'}</b> ${goal()}</p>
            ${chase ? '<p><b>Chase</b> Land a clean Heavy. Tap Dodge during the hit for 25 meter, then tap Jab to stay close and recover 10 meter or Heavy to slam them away. A wall rebound deals 8 more damage. Later rivals can read a repeated follow-up. Switch punches when warned. At ESCAPE, save the meter or chase without punching. The rival spends 60 meter and leaves an opening.</p>' : ''}
            ${chase ? '<p><b>Grudge</b> If an elite takes a part you shed, pick the Grudge on the poster. Complete their challenge and win to start your next fight with a full special meter.</p>' : ''}
            ${echo ? '<p><b>Echo</b> Replay your last three jabs and heavies or a borrowed sequence once per bout. Call after a parry or stagger, then hit the mark. Boost the reaction by matching the donor’s head element to your left arm for jabs or right for heavies.</p>' : ''}
            <p><b>Counter</b> A parry powers up your next hit. See Rival Parry or Rival Dodge? Stop after two jabs. Strike when OPEN appears.</p>
            ${chase ? '<p><b>Habits</b> On Arcade and Brutal, elites and the boss can read two parries or two evades. Dodge the twin palms. Parry the tracking sweep. Mixing defenses, triggering a fusion or linking an Echo clears the pattern before they commit.</p>' : ''}
            <p><b>Footwork</b> Dodge forward to slip behind. Clear marked ground or dodge on impact. Stay in the green gap for both Aftershock pulses. On Arcade and Brutal, dodge late from inside Acid Wake or Ghost Step for a clean opening. If you walk out, expect Viper’s Lash or Phantom’s parry.</p>
            <p><b>${special.name}</b> ${special.description}</p>
            <p><b>At the bell</b> Higher health percentage wins.</p>
            <p class="guide-alt">Arrow keys and D-pad also move. Menu starts or pauses a bout.</p>
        </div>`;
    modal(
        title,
        `
        <div class="guide-bar">
            <p>${stakes}</p>
            <button type="button" class="guide-more" aria-expanded="false" aria-controls="guide-tips">More tips ${icon('next')}</button>
        </div>
        <div class="guide-body">${moves}${tips}</div>
        <div class="actions">${actions}</div>`,
        'fight-guide',
        !!play
    );
    // Use a native button so D-pad navigation can reach the second page too.
    const more = dialog.querySelector('.guide-more');
    more.onclick = () => {
        const list = dialog.querySelector('.guide-moves');
        list.hidden = !list.hidden;
        dialog.querySelector('#guide-tips').hidden = !list.hidden;
        more.setAttribute('aria-expanded', String(list.hidden));
        more.innerHTML = list.hidden ? icon('prev') + ' Move list' : 'More tips ' + icon('next');
        dialog.querySelector('.guide-body').scrollTop = 0;
    };
}
function help() {
    guide(
        'How to play',
        'Beat six rivals. Take a graft or bonus after each win.',
        btn('train', 'Practice', 'outline') + action('fight', 'Fight!')
    );
}
function options() {
    const toggle = (a, n, v) => btn(a, n + '<b>' + (v ? 'On' : 'Off') + '</b>', 'setting');
    modal(
        'Settings',
        `
    ${toggle('sound', 'Sound', !audio.muted)}
    ${toggle('music', 'Arena music', data.music)}
    ${btn('sculpted', 'Fighter art<b>' + (data.sculpted ? 'Blender' : 'India ink') + '</b>', 'setting')}
    ${toggle('reduce', 'Reduce motion', data.reduce)}
    ${toggle('guide', 'First bout tips', data.guide)}
    <p>Difficulty ${data.run ? '· Finish your run to change' : ''}</p>
    <div class="group">${['Rookie', 'Arcade', 'Brutal'].map((n, i) => btn('difficulty-' + i, n, data.difficulty === [0.75, 1, 1.2][i] ? 'chosen' : '', data.run ? 'disabled' : '')).join('')}</div>
    <div class="actions">${btn('reset', 'Reset save', 'danger')}${action('close', 'Done')}</div>`
    );
}
function unratedTitles() {
    const n = data.crowns - data.titles.flat().reduce((a, b) => a + b, 0);
    return n > 0 ? '<small>Earlier titles without a saved difficulty · ' + n + '</small>' : '';
}
function record() {
    modal(
        'Circuit record',
        `<div class="stats">${stat('Wins', data.wins) + stat('Losses', data.losses) + stat('Crowns', data.crowns) + stat('Best bout', data.best + '/6') + stat('Combo', data.bestCombo)}</div>
    ${data.crowns ? `<h3>Titles by difficulty</h3><div class="title-counts">${data.titles.map(([standard, defense], i) => '<span>' + ['Rookie', 'Arcade', 'Brutal'][i] + '</span><b>' + standard + ' Circuit</b><b>' + defense + ' Nemesis</b>').join('')}</div>${unratedTitles()}` : ''}
    ${data.crowns ? btn('collection', '<span>Chimera medals · ' + data.medals.map((n, i) => ['Rookie', 'Arcade', 'Brutal'][i] + ' ' + n).join(' / ') + '<br>' + marksSummary() + '</span>' + icon('next'), 'medal-list') : ''}
    ${championHistory()}${nextTell()}<p>${data.relays} full Echo ${data.relays === 1 ? 'relay' : 'relays'}  · Win with all four donor reactions in one run.</p>
    <p>${coin(wallet.money)} in your wallet. Spend credits on custom splices or Pit wagers.</p>
    <div class="actions">${btn('mastery', icon('lab') + 'Fusion marks · ' + data.mastery.filter(Boolean).length + '/6', 'outline')}${data.champion ? btn('nemesis', 'Nemesis', 'outline') : ''}</div>
    <h3>Last fights</h3>${FightTape.valid(data.replay) ? '<div class="actions rematch">' + btn('replay', icon('refresh') + ' Watch last bout', 'outline') + btn('spar-record', 'Practice last bout', 'outline') + '</div>' : ''}${
        data.history
            .slice(0, 10)
            .map(
                (b) =>
                    `<p class="line"><b class="${b.won ? 'Toxic' : 'Volcanic'}">${b.won ? 'W' : 'L'}</b> <span>${esc(b.name)} vs ${esc(b.rival)}${b.nemesis ? ' (clone)' : ''}</span> <span class="end">${b.tier ? esc(b.tier) + ' · ' : ''}${b.time}s</span></p>`
            )
            .join('') || '<p>No bouts yet. Beat the first rival to start a streak.</p>'
    }`
    );
}

const pressed = new Map(),
    tapped = new Set();
const keyMap = {
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyJ: 'jab',
    KeyK: 'heavy',
    KeyL: 'guard',
    KeyI: 'special',
    KeyU: 'echo',
    Space: 'dodge',
};
function combatOptions() {
    const { elite, style } = league.rival(route);
    return {
        reserve: !!data.run?.reserve,
        memory: data.revenge ? data.memory : null,
        sequence: data.revenge ? data.sequence : null,
        inheritance: data.revenge && league.level === 6 ? data.inheritance : null,
        fusion: data.fusion,
        catalyst: data.run?.catalyst || 0,
        level: league.level,
        elite,
        style,
        difficulty: data.difficulty * (elite ? 1.14 : 1),
    };
}
function rewindLabel(source, from) {
    const target = FightTape.rewindPoint(source, from);
    return target ? 'Rewind to ' + (target / 60).toFixed(1) + 's' : 'From start';
}
// Practice branches own their input history. Every retry starts from the
// original recording, even if the last attempt outlasted the recorded KO.
function rewindBout(source, tick, rematch = false, response = null) {
    const prefix = FightTape.branch(source, tick);
    if (!prefix) return;
    const spec = FightTape.spar(prefix);
    start(
        'spar',
        {
            ...spec,
            pair: prefix.pair.map((c) => Creature.fromData(c)),
            rematch,
            branch: { source, tick, response },
        },
        prefix
    );
}
function takeOver(earlier = false) {
    if (play?.type !== 'replay') return;
    const { tape, tick } = play.tape;
    window.Score?.stop();
    play = null;
    paused = false;
    const target =
        earlier || tick >= tape.frames ? FightTape.rewindPoint(tape, Math.min(tick, tape.frames)) : tick;
    rewindBout(tape, target);
}
function start(type = 'circuit', spec = {}, saved = null) {
    if (play) return;
    if (type === 'circuit' && !league.start(route)) return;
    $('#notice').className = '';
    close();
    document.activeElement?.blur();
    const [a, b] = spec.pair || pair;
    const opt = { ...(spec.options || combatOptions()) };
    if (
        !saved &&
        type !== 'pit' &&
        type !== 'spar' &&
        (!spec.lesson || ['echo', 'free'].includes(spec.lesson))
    ) {
        const donor = league.donor;
        opt.echo = donor.parts.Head.element;
        opt.donor = donor.toJSON();
        opt.borrowed = league.recording(donor);
    }
    opt.rules ??= saved || type === 'spar' || type === 'pit' ? 1 : Duel.currentRules;
    if (type === 'circuit' && !saved) {
        const g = league.rival(route).handoff;
        if (g) opt.grudge = g.slot;
    }
    const tape = new FightTape(type, [a, b], opt, spec.venue || league.level, spec, saved);
    const duel = new Duel(a, b, {
        ...opt,
        rng: Circuit.random(tape.tape.seed),
        training: type === 'train',
        onEvent: impact,
    });
    if (duel.echo) duel.echo.donor = Creature.fromData(opt.donor);
    if (type === 'circuit' || type === 'pit') {
        data.live = tape.tape;
        league.save();
    }
    play = {
        duel,
        tape,
        type,
        spec,
        venue: spec.venue || league.level,
        intro: 1.24,
        after: 0,
        combo: 0,
        parries: 0,
        evades: 0,
        hits: 0,
        grudge: PART_TYPES.includes(opt.grudge) && Circuit.goal(opt.grudge) ? opt.grudge : null,
        bounty: false,
        stylePoints: { pressure: 0, power: 0, defense: 0, elusive: 0, special: 0 },
        taken: {},
        boosted: false,
    };
    Ring.clear();
    pressed.clear();
    tapped.clear();
    document.body.className = 'playing';
    view.innerHTML = `
    <div class="hud">
    ${duel.fighters
        .map(
            (f, i) => `<div class="health side${i}">
        <canvas class="corner" aria-hidden="true" width="200" height="200"></canvas>
        <div class="line"><b aria-label="${esc(f.creature.name)}">${Lettering.word(f.creature.name) || esc(f.creature.name)}</b><span id="hp${i}"></span></div>
        <div class="track"><div id="loss${i}"></div><div id="health${i}"></div></div>
        <div class="meter${!i && duel.echo ? ' threshold' : ''}"><div id="meter${i}"></div></div>
        <div class="sub"><span>${head(f.creature).name}</span> <b id="status${i}"></b></div>
        ${!i && duel.echo ? EchoUI.panel(duel.echo) : ''}
        ${i && play.grudge ? '<div id="grudge"></div>' : ''}
        <div class="combo" id="combo${i}"></div></div>`
        )
        .join('')}
        <div class="clock"><b id="time">60</b>${btn('pause', icon('pause'), 'square', 'title="Pause (Esc)" aria-label="Pause"')}</div>
    </div>
    <div id="banner" role="status"></div><div id="hint"></div>${type === 'spar' ? '<div class="sparring">Practice</div>' : ''}
    <div class="controls">${
        type === 'replay'
            ? btn('speed', 'Replay · 1×', 'outline') +
              btn(
                  'takeOver',
                  'Take over <kbd>' + (Pad.active ? 'X' : 'T') + '</kbd>',
                  'outline takeover',
                  'title="Practice freely from this moment"'
              ) +
              btn('homeReplay', 'Exit replay', 'outline')
            : type === 'pit'
              ? action('boost', 'Adrenaline <kbd>Space</kbd>')
              : controls
                    .filter(([id]) => id !== 'echo' || duel.echo)
                    .map(
                        ([id, key, label]) =>
                            `<button type="button" data-key="${id}" aria-label="${label}"><kbd>${Pad.key(id, key)}</kbd><span>${label}</span></button>`
                    )
                    .join('')
    }</div>`;
    view.querySelectorAll('.corner').forEach((canvas, i) => {
        const c = canvas.getContext('2d'),
            face = duel.fighters[i].creature.parts.Head.element;
        c.translate(100, 115);
        c.scale(i ? -0.46 : 0.46, 0.46);
        const palette = i
            ? Beasts.away[Beasts.alternate(duel.fighters[0].creature, duel.fighters[1].creature)]
            : undefined;
        InkHeads(c, face, 0, palette);
        InkHeads(c, face, 11, palette);
    });
    if (type === 'train' && spec.lesson && spec.lesson !== 'free')
        play.drill = Drills.begin(spec.lesson, duel);
    if (saved && type !== 'replay') {
        play.recovering = true;
        while (tape.tick < saved.frames && duel.winner === null) tape.step(duel, null, true);
        play.boosted = saved.changes.some((x) => x[1] & 128);
        if (play.boosted && type === 'pit') $('[data-act=boost]').disabled = true;
        play.recovering = false;
        play.intro = -1;
        if (spec.branch) {
            play.waitForInput = true;
            play.fromHp = duel.fighters.map((f) => f.hp);
            // Measure the portion the player actually controls.
            play.combo = play.parries = play.evades = play.hits = 0;
            play.taken = {};
            const state = duel.fighters[0].state;
            const response = spec.branch.response;
            const key = response && { guard: 'Guard', dodge: 'Dodge', jab: 'Jab', heavy: 'Heavy' }[response.key];
            const message = response ? 'Tap ' + key + ' now' :
                state === 'hurt'
                    ? 'Recovering from hit'
                    : ['windup', 'strike', 'special'].includes(state) && duel.echo?.ready
                      ? 'Mid-attack · Echo ready'
                      : 'Your turn';
            view.insertAdjacentHTML(
                'beforeend',
                '<div class="takeover-prompt">' +
                    (tape.tick / 60).toFixed(1) +
                    's · ' +
                    message +
                    (response ? ' · Practice only' : ' · Press any fight control') + '</div>'
            );
        }
        hud();
        Ring.battle(play.venue, duel, reduced(), 0, 0);
        if (duel.winner === null && !spec.branch) pause();
        return;
    }
    hud();
    audio.playTone({ freq: 222, endFreq: 110, type: 'triangle', duration: 0.4 });
    music();
}
function music() {
    if (data.music && !audio.muted && play && !paused) window.Score?.start(audio, play.venue);
}
function impact(e) {
    play.drill?.onEvent(e);
    const branch = play.spec.branch;
    if (!play.recovering && branch?.response && play.tape.tick <= branch.tick + 48)
        play.corrected ||= FightTape.corrected(branch.response, e, play.duel);
    const completed = play.grudge && !play.bounty && play.duel.grudgeReady && Circuit.earned(play.grudge, e);
    if (completed) play.bounty = true;
    if (completed || (play.grudge && !play.bounty && e.grudge && e.type !== 'windup')) {
        play.grudgeUntil = play.duel.remaining - 2.3;
        play.grudgeStep = play.bounty ? 'Grudge complete! Win for full meter next bout.'
            : play.duel.grudgeReady ? 'Countered! Now ' + Circuit.goal(play.grudge).toLowerCase() + '.'
            : 'Missed it! ' + grudgePlan(play.grudge, true) + ' on the next try.';
    }
    if (!play.recovering) Ring.event(e);
    // Weight harder, rarer moves so every fighting style can be remembered.
    const points = play.stylePoints;
    if (e.type === 'evade' && e.source === 1) points.elusive += 7;
    if (e.type === 'hazardMiss') points[e.blocked ? 'defense' : 'elusive'] += 5;
    if (e.source === 0) {
        if (e.type === 'parry') points.defense += 6;
        if (['hit', 'break'].includes(e.type) && !e.armored) {
            if (e.move === 'jab') points.pressure++;
            if (e.move === 'heavy') points.power += 2;
            if (e.move === 'special') points.special += 5;
        }
        play.combo = Math.max(e.combo || 0, play.combo);
        if (e.type === 'parry') play.parries++;
        if (['break', 'hit'].includes(e.type)) play.hits++;
    } else {
        if (e.type === 'evade') play.evades++;
        if (e.damage) {
            const key = e.read === 'parry' ? 'Twin palms' : e.read === 'evade' ? 'Sweep' : e.move;
            play.taken[key] = (play.taken[key] || 0) + e.damage;
        }
    }
    if (play.recovering) return;
    if (e.type === 'chase' || e.type === 'wall' || (e.chase && ['hit', 'break'].includes(e.type)))
        window.Score?.chase?.(audio, e);
    if (e.type === 'escapeReady' || (e.type === 'windup' && e.read)) {
        for (const i of [0, 1]) audio.playTone({
            freq: i ? 410 : 690, endFreq: i ? 265 : 510, type: 'triangle',
            duration: 0.11, gain: 0.62, delay: i * 0.084,
        });
    }
    if (e.type === 'reversal') {
        for (const i of [0, 1])
            audio.playTone({
                freq: i ? 330 : 880,
                endFreq: i ? 180 : 520,
                gain: 0.8,
                type: 'triangle',
                duration: 0.21,
                delay: i * 0.12,
            });
    } else if (e.type.startsWith('echo')) window.Score?.echo(audio, e);
    else if (e.type === 'warning') {
        for (const delay of [0, 0.15, 0.3])
            audio.playTone({
                freq: 440 + delay * 1100,
                endFreq: 180,
                type: 'triangle',
                gain: 1,
                duration: 0.18,
                delay,
            });
    } else if (e.type === 'hazardPulse') {
        audio.playTone({ freq: 180, endFreq: 42, gain: 0.8, duration: 0.32 });
        audio.playTone({ freq: 640, endFreq: 420, gain: 0.5, duration: 0.15, delay: 0.23 });
    } else if (e.type === 'hazardHit' || e.type === 'hazardMiss') {
        audio.playNoiseBurst({ gain: 0.75, highpass: 280, duration: 0.34 });
        audio.playTone({ freq: 162, endFreq: 28, gain: 1.1, duration: 0.38 });
    } else if (e.type === 'fusion') audio.playBreed();
    else if (e.type === 'windup' && e.move !== 'jab') {
        audio.playTone({
            freq: e.move === 'special' ? 350 : 110,
            endFreq: e.move === 'special' ? 1100 : 330,
            type: 'triangle',
            gain: 0.63,
            duration: e.duration,
        });
    } else if (['hit', 'break'].includes(e.type)) {
        window.Score?.impact(e.move !== 'jab');
        audio.playHit(e.move !== 'jab');
    } else if (e.type === 'parry') {
        for (const freq of [1120, 1690, 2230])
            audio.playTone({ freq, type: 'sine', duration: 0.35, gain: 0.45 });
    } else if (e.type === 'block' || e.type === 'dodge' || e.type === 'whiff') {
        audio.detail?.(e.type === 'block' ? 'block' : 'miss');
        audio.playNoiseBurst({ gain: 0.4, highpass: e.type === 'block' ? 2000 : 400, duration: 0.16 });
    } else if (e.type === 'ready') audio.playCoin();
    else if (e.type === 'phase') audio.playAdrenaline();
    else if (e.type === 'finish') {
        audio.detail?.('recover');
        window.Score?.stop();
        audio.playTone({ freq: 100, endFreq: 27, duration: 0.65, gain: 1.4, type: 'triangle' });
        settle();
    }
}
function textAt(id, value) {
    const node = document.getElementById(id);
    if (node.textContent !== String(value)) node.textContent = value;
}
function hud() {
    const { duel, type, intro, after } = play;
    const [you, rival] = duel.fighters;
    textAt('time', Math.ceil(duel.remaining));
    for (const f of duel.fighters) {
        const i = f.index;
        textAt('hp' + i, f.hp + ' / ' + f.maxHp + (f.shield ? ' +' + f.shield + ' shield' : ''));
        const fraction = f.hp / f.maxHp;
        for (const element of ['loss', 'health'])
            $('#' + element + i).style.transform = 'scaleX(' + fraction + ')';
        $('#meter' + i).style.transform = 'scaleX(' + f.meter / 100 + ')';
        textAt(
            'status' + i,
            [
                f.meter === 100 ? 'READY' : Math.floor(f.meter) + '%',
                f.poison ? 'Poison' : '',
                f.burn ? 'Burn' : '',
                f.phase === 2 ? 'Frenzy' : '',
            ]
                .filter(Boolean)
                .join(' · ')
        );
        const broken = i === 1 && duel.remaining > duel.readBrokenUntil && f.combo <= 1;
        textAt('combo' + i, broken ? 'READ BROKEN!' : f.combo > 1 ? f.combo + ' HIT!' : '');
        if (i) $('#combo1').classList.toggle('read-broken', broken);
    }
    const faceOff = play.grudge && !duel.grudgeReady;
    const answer = play.grudge === 'Tail' ? 'Parry' : play.grudge?.endsWith('Leg') ? 'Dodge' : 'Parry or dodge';
    if (play.grudge) {
        textAt('grudge', play.bounty ? '✓ Grudge' : faceOff
            ? answer + ' · ' + Duel.trait(play.grudge, rival.genes[play.grudge]).name
            : Circuit.goal(play.grudge));
        $('#grudge').classList.toggle('met', play.bounty);
    }
    const call =
        intro > 0.48
            ? 'Ready?'
            : intro > -0.23
              ? 'Fight!'
              : after
                ? duel.reason === 'Time'
                    ? 'Time!'
                    : 'K.O.!'
                : '';
    const banner = $('#banner');
    if (banner.dataset.call !== call) {
        banner.dataset.call = call;
        banner.innerHTML = call ? '<span class="sr-only">' + call + '</span>' + Lettering.word(call) : '';
        if (call && !reduced() && banner.animate)
            banner.animate(
                [{ scale: 1.65, opacity: 0.1 }, { scale: 0.92, opacity: 1, offset: 0.55 }, { scale: 1 }],
                { duration: 170, easing: 'ease-out' }
            );
    }
    let tip = '';
    if (type === 'replay') tip = 'Replay · ' + duel.fighters.map((f) => f.creature.name).join(' vs ');
    else if (type === 'pit')
        tip = play.boosted
            ? 'Adrenaline used'
            : 'Give ' + duel.fighters[play.spec.side].creature.name + ' 60 meter once this bout.';
    else if (type === 'spar') tip = 'No stakes · ' + Duel.scout(duel.style);
    else if (type === 'train')
        tip =
            'Watch the heavy. Tap Guard as the red bar fills.   •   Parries ' +
            play.parries +
            '   /   Dodges ' +
            play.evades;
    else if (data.guide && league.level === 1) {
        if (you.meter === 100)
            tip = Pad.touch ? 'Full meter! Tap Special.' : 'Special ready! Press I or tap Special.';
        else if (play.hits === 0) tip = 'Hold Jab to punch. Tap Dodge when a heavy is about to land.';
        else if (duel.remaining > 47) tip = 'Two jabs, then a heavy. Tap Guard just before impact to parry.';
    }
    if (duel.winner === null && intro > 0.1 && type === 'circuit')
        tip =
            duel.elite && you.link
                ? 'Elite · Your second fusion triggers a reversal!'
                : Duel.scout(duel.style);
    if (duel.inheritance && duel.winner === null && duel.remaining > 57 && type !== 'replay') {
        const copy = duel.inheritance;
        tip =
            copy.donor +
            '’s ' +
            Echo.signatures[copy.signature].name +
            ' replaces the second quake · ' +
            (copy.signature === 'Phantom' ? 'Guard or run clear' : 'Run clear of the acid');
    }
    if (
        type === 'circuit' &&
        intro <= 0 &&
        !tip && !faceOff &&
        Echo.signatures[duel.style] &&
        duel.echo &&
        !duel.echo.spent
    )
        tip = 'Link an Echo and win to steal ' + Echo.signatures[duel.style].name + '!';
    if (type === 'circuit' && !tip && you.link && !faceOff) tip = you.link.name + ' · ' + you.link.desc;
    if (duel.echo) EchoUI.update(duel);
    // Use the live counter and mark states. A fixed-duration coaching message
    // can linger into the very punish window it asks the player to wait for.
    if (type !== 'replay' && intro < 0) {
        if (duel.echo?.mark) tip = EchoUI.hint(duel, false);
        else if (rival.openFor > 0 && !rival.parry && !rival.invincible && !rival.buff)
            tip = duel.brains[1]?.testing
                ? 'Open! Hit back now. You fooled your Nemesis.'
                : 'Open! Hit back now.';
        else if (rival.counterMove)
            tip =
                (duel.legacy ? 'Nemesis' : duel.style) +
                ' expects ' +
                rival.counterMove +
                ' · Wait for OPEN!';
        else if (data.guide && rival.reading) tip = 'Flurry read your heavy. Mix in a jab next time.';
        else if (data.guide && (rival.intent || (rival.openFor && rival.parry)))
            tip = 'Stop after two jabs. Let the rival commit, then punish!';
        else if (duel.echo)
            tip = EchoUI.hint(duel, type === 'circuit' && data.guide && league.level === 1) || tip;
    }
    const reversal = duel.reversal;
    if (
        reversal?.moves.length === 2 &&
        !rival.intent &&
        !rival.reading &&
        !rival.buff &&
        !rival.openFor &&
        duel.winner === null
    ) {
        const swings = reversal.moves.map((k) => (k === 'jab' ? 'Jab' : 'Heavy')).join(' → ');
        tip =
            'Reversal · ' +
            swings +
            ' · ' +
            (reversal.cursor === 2 ? 'Dodge or parry the last hit!' : 'Dodge or parry to stop both!');
    }
    if (duel.remaining > duel.breakUntil && !rival.openFor && !rival.intent && !rival.reading && !duel.echo?.mark)
        tip = 'Reversal broken!' + (rival.state === 'hurt' ? ' Hit back now.' : '');
    const chase = duel.canChase && !duel.pendingChase;
    const dashing = you.state === 'chase' || duel.pendingChase;
    const punchQueued = dashing && ['jab', 'heavy'].includes(duel.buffer?.key);
    if (type !== 'replay' && type !== 'pit') {
        if (play.grudge && (intro > 0.1 || (!tip && !play.bounty)))
            tip = (faceOff ? grudgePlan(play.grudge, true) : Circuit.goal(play.grudge)) +
                ' and win for a full meter next bout.';
        if (!tip && data.guide && duel.rules >= 4 && you.meter >= Duel.chaseCost)
            tip = 'Land Heavy, then tap Dodge to chase for 25 meter.';
        if (play.grudge && duel.remaining > play.grudgeUntil && !duel.echo?.mark && !rival.intent && !rival.openFor)
            tip = play.grudgeStep;
        if (rival.state === 'windup' && rival.attack?.read)
            tip = rival.attack.read === 'parry'
                ? 'They read your parries! Dodge (Space) as the bar fills.'
                : 'Sweep tracks dodges! Tap Guard (L) as the bar fills.';
        if (rival.state === 'windup' && rival.attack?.fang)
            tip = 'Lash! Parry at the end of the bar or dodge.';
        if (chase)
            tip = 'Dodge (Space) to chase · 25 meter';
        if (dashing) tip = duel.buffer?.key === 'jab' ? 'Jab queued · Stay close'
            : duel.buffer?.key === 'heavy' ? 'Heavy queued · Slam'
            : 'Jab (J) to stay close or Heavy (K) to slam!';
        if (duel.chaseRead && (chase || dashing)) {
            const safe = duel.chaseRead === 'jab' ? 'Heavy (K)' : 'Jab (J)';
            tip = chase ? 'Dodge (Space) → ' + safe + ' · 25 meter'
                : duel.buffer?.key === duel.chaseRead ? 'They read it! Switch to ' + safe
                : punchQueued ? safe + ' queued' : 'Switch to ' + safe + '!';
        }
        if (duel.escapeReady) {
            tip = chase ? 'Escape ready! Save 25 or chase without punching.'
                : punchQueued ? 'Tap Guard to cancel your punch!'
                : 'Baited! Wait for OPEN before punching.';
        } else if (rival.openFor > 0 && (rival.invincible || rival.parry) && !rival.buff)
            tip = 'Wait for OPEN to hit back!';
        if (faceOff && rival.state === 'windup' && rival.attack?.grudge) {
            const name = Duel.trait(play.grudge, rival.genes[play.grudge]).name;
            tip = answer + ' your old ' + name + ' as the bar fills!';
        }
    }
    if (duel.hazard) tip = duel.hazard.hint;
    if (play.drill) tip = play.drill.hint();
    if (Pad.touch)
        tip = tip.replace(/ \((J|K|I|L|U|Space|A|D)\)/g, '').replace('Tap L ', 'Tap Guard ');
    else if (Pad.active)
        tip = tip
            .replace(
                /\((J|K|I|L|U|Space|A|D)\)/g,
                (_, k) =>
                    '(' + { J: 'X', K: 'Y', U: 'RB', L: 'LB', I: 'B', A: '←', D: '→', Space: 'A' }[k] + ')'
            )
            .replace('Press I', 'Press B')
            .replace('Tap L', 'Tap LB');
    textAt('hint', after ? '' : tip);
    $('#hint').classList.toggle('chase-tip', type !== 'replay' && !!(chase || dashing));
    if (type !== 'pit') {
        for (const el of document.querySelectorAll('[data-key]')) {
            const k = el.dataset.key;
            const follow = dashing && (k === 'jab' || k === 'heavy');
            const offer = k === 'dodge' && chase;
            const bait = punchQueued && duel.escapeReady && k === 'guard';
            const unsafe = !!follow && !!(duel.escapeReady || duel.chaseRead === k);
            el.classList.toggle('scouted', unsafe);
            el.classList.toggle('chase-open', !!(offer || bait || (follow && !unsafe)));
            if (offer || follow || bait) {
                const remaining = offer ? 1 - you.age / Duel.chaseWindow
                    : duel.pendingChase ? 1 : 1 - you.progress;
                el.style.setProperty('--left', remaining);
            }
            el.classList.toggle(
                'ready',
                (k === 'special' && you.meter === 100) ||
                    (k === 'echo' && duel.echo?.ready && EchoUI.opportunity(duel) !== 'wait')
            );
            el.classList.toggle(
                'opening',
                k === 'echo' && duel.echo?.ready && EchoUI.opportunity(duel) === 'open'
            );
            el.classList.toggle(
                'spent',
                (k === 'dodge' && !chase && you.dodgeCooldown > 0) || (k === 'echo' && duel.echo?.spent)
            );
            el.classList.toggle('held', [...pressed.values()].includes(k));
        }
    }
    window.Score?.intensity(1 - Math.min(you.hp / you.maxHp, rival.hp / rival.maxHp));
}
// Redraw the paused simulation at its new aspect ratio without consuming
// input, animation time or any frames of its recording.
window.addEventListener('resize', () => {
    if (play && paused) Ring.battle(play.venue, play.duel, reduced(), 0, play.after);
});
function frame(time) {
    Pad.poll();
    const dt = Math.min(0.09, Math.max(0, (time - last) / 1000 || 0));
    last = time;
    if (play && !paused) {
        if (play.waitForInput) {
            if (!pressed.size && !tapped.size) {
                Ring.battle(play.venue, play.duel, reduced(), 0, 0);
                requestAnimationFrame(frame);
                return;
            }
            play.waitForInput = false;
            $('.takeover-prompt')?.remove();
            music();
        }
        const game = play,
            duel = play.duel;
        const before = play.intro;
        play.intro -= dt;
        if (before > 0.48 && play.intro <= 0.48) audio.bell();
        if (duel.winner !== null) play.after += dt;
        else if (play.intro <= 0) {
            const input = {};
            for (const key of [...pressed.values(), ...tapped]) input[key] = true;
            const film = game.tape;
            film.lag += dt * film.speed;
            while (film.lag >= 1 / 60 && duel.winner === null) {
                film.lag -= 1 / 60;
                if (game.type === 'replay' && film.tick === film.tape.frames) {
                    exitReplay();
                    break;
                }
                film.step(duel, input, game.type === 'replay');
                game.drill?.tick(1 / 60);
                for (const k of tapped) if (![...pressed.values()].includes(k)) input[k] = false;
                tapped.clear();
                if (data.live && film.tick % 90 === 0) league.save();
            }
        }
        if (play) {
            Ring.battle(play.venue, duel, reduced(), dt, play.after);
            hud();
        }
        if (game.after > 1.22 || game.drill?.done) post();
    } else if (!play && mode === 'circuit' && pair) Ring.preview(league.level, ...pair, reduced(), dt, previewStyle);
    requestAnimationFrame(frame);
}
function pause() {
    if (!play || paused || play.duel.winner !== null) return;
    if (data.live) league.save();
    paused = true;
    pressed.clear();
    tapped.clear();
    window.Score?.stop();
    if (play.type === 'replay') {
        const { tick } = play.tape;
        modal(
            'Replay paused',
            '<p>At ' +
                (tick / 60).toFixed(1) +
                's · Take control for free practice. Your recording and result will stay intact.</p>' +
                '<div class="actions">' +
                btn('homeReplay', 'Exit replay', 'outline') +
                (tick ? btn('takeOver-earlier', rewindLabel(play.tape.tape, tick), 'outline') : '') +
                btn('takeOver', 'Take over here', 'outline takeover') +
                action('resume', 'Resume') +
                '</div>',
            'wide',
            true
        );
        dialog.querySelector('[data-act=resume]').focus();
        return;
    }
    const actions =
        btn('quit', 'Leave bout', 'outline') +
        btn('muteFight', audio.muted ? 'Sound off' : 'Sound on', 'outline') +
        action('resume', 'Resume');
    if (play.type === 'pit') {
        modal('Paused', `<p>Leaving forfeits your stake.</p><div class="actions">${actions}</div>`, '', true);
    } else {
        const cost =
            play.type === 'circuit'
                ? data.run?.losses
                    ? 'Last life. Leaving ends this run.'
                    : 'Leaving costs one life.'
                : play.type === 'wild'
                  ? 'Leave and this fighter escapes.'
                  : 'Leaving ends this practice bout.';
        guide('Paused', cost, actions);
    }
    $('[data-act=resume]').focus();
}
function resume() {
    paused = false;
    close();
    music();
}
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
});
document.addEventListener('keydown', (e) => {
    if (play?.type === 'replay' && e.code === 'KeyT' && !e.repeat) {
        e.preventDefault();
        takeOver();
        return;
    }
    if (dialog.open) return;
    if (play) {
        if (e.key === 'Escape' || e.code === 'KeyP') {
            e.preventDefault();
            pause();
            return;
        }
        const k = keyMap[e.code];
        if (!k) return;
        e.preventDefault();
        if (e.repeat) return;
        if (play.type === 'pit' && e.code === 'Space') boost();
        else {
            pressed.set(e.code, k);
            tapped.add(k);
        }
    } else if (mode === 'circuit' && !e.repeat && !e.target.closest('button,input,select')) {
        if (e.key === 'Enter') {
            e.preventDefault();
            start();
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') cycle(0, e.code === 'ArrowLeft' ? -1 : 1);
        if (e.key === '?') help();
    }
});
document.addEventListener('keyup', (e) => pressed.delete(e.code));
view.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-key]');
    if (!b || !play || paused) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, b.dataset.key);
    tapped.add(b.dataset.key);
});
for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    document.addEventListener(evt, (e) => pressed.delete(e.pointerId));
view.oncontextmenu = (e) => {
    if (play) e.preventDefault();
};
function boost() {
    if (!play || play.boosted || play.intro > 0 || play.duel.winner !== null) return;
    tapped.add('boost');
    play.boosted = true;
    audio.playAdrenaline();
    $('[data-act=boost]').disabled = true;
}

function settle() {
    const p = play,
        won = p.duel.winner === 0;
    if (p.type === 'replay') return;
    if (p.type === 'circuit' || p.type === 'pit') {
        if (p.type === 'circuit' && p.duel.reason !== 'forfeit') data.replay = p.tape.tape;
        data.live = null;
    }
    p.time = Math.round(60 - p.duel.remaining);
    if (p.type === 'circuit') p.result = league.finish(won, p);
    if (p.type === 'wild' && won) {
        wallet.roster.push(p.spec.pair[1]);
        data.hunts++;
        save();
    }
    if (p.type === 'pit') settlePit(p);
}
function playCorrection(corrected) {
    return corrected
        ? '<p class="grudge-win">✓ ' + corrected + ' · Practice goal met</p>'
        : '<p class="grudge-win missed">Missed the counter · Retry moment to try again</p>';
}
function post() {
    if (play.type === 'replay') {
        exitReplay();
        return;
    }
    const p = play,
        { type, duel, time, combo, parries } = p;
    play = null;
    paused = false;
    if (p.drill) {
        window.Score?.stop();
        p.drill.result();
        return;
    }
    const won = p.duel.winner === (type === 'pit' ? p.spec.side : 0);
    if (won) audio.playVictory();
    else audio.playDefeat();
    if (type === 'circuit' && won) {
        draft();
        return;
    }
    if (type === 'circuit' && p.result.busted) route = 0;
    const win = duel.fighters[duel.winner];
    const report = `<p>${esc(win.creature.name)} wins by ${duel.reason === 'Time' ? 'health at the bell' : duel.reason} with ${win.hp} HP left.</p>`;
    if (type === 'pit') {
        modal(
            won ? 'Bet won' : 'Bet lost',
            report +
                `<p>Net ${won ? '+' : '−'}${coin(Math.abs(p.net))} · Balance ${coin(wallet.money)}</p><div class="actions">${action('home', 'Next match')}</div>`,
            '',
            true
        );
        return;
    }
    const hurt = Object.entries(p.taken).sort((a, b) => b[1] - a[1])[0];
    const lesson = {
        heavy: 'Dodge near the end of the red tell, then punish the miss.',
        jab: 'Block the jab string and retaliate with a heavy.',
        special: 'Watch their meter. Save a dodge for their special.',
        burn: 'Sidestep the attack that ignites you.',
        poison: 'Dodge the venom strike to avoid poison.',
        'Twin palms': 'Two parries drew a guard crusher. Dodge as the pink tell fills.',
        Sweep: 'They followed your dodge. Try a parry as the pink tell fills.',
        'Acid Wake': duel.style === 'Viper' && duel.rules >= 4 && duel.difficulty >= 1
            ? 'Dodge from the acid just before impact. If you ran clear, parry the Lash.'
            : 'Run clear of the acid or dodge at impact.',
        'Ghost Step':
            duel.inheritance?.signature === 'Phantom'
                ? 'The clone uses a copy. Guard to block it or run clear for a longer opening.'
                : duel.rules >= 4 && duel.difficulty >= 1
                    ? 'Dodge from inside the stripe just before impact, or run clear and wait out the parry.'
                    : 'Run beyond the stripe or dodge late. The original slash pierces guard.',
        Aftershock: 'Move into the green gap and stay for both pulses. One dodge won’t cover both.',
    };
    const feedback = hurt
        ? `<p>${hurt[0].toUpperCase()} accounted for ${hurt[1]} damage. ${lesson[hurt[0]] || 'Get outside the marked floor or dodge at impact.'}</p>`
        : '';
    const stats =
        summary(time, combo, parries) +
        (duel.echo?.recap ? '<small class="echo-recap">' + esc(duel.echo.recap) + '</small>' : '');
    if (type === 'spar' && p.spec.branch) {
        const { source, tick, response } = p.spec.branch;
        const [you, foe] = p.fromHp;
        const retry = (offset, label, cls) =>
            '<button class="' + cls + '" data-offset="' + offset + '">' + label + '</button>';
        modal(
            won ? 'Practice win' : 'Practice loss',
            report +
                (response ? playCorrection(p.corrected) : '') +
                '<p class="spar-note">Took over at ' +
                (tick / 60).toFixed(1) +
                's · Started with ' +
                you +
                ' HP vs ' +
                foe +
                ' HP.</p>' +
                feedback +
                '<p>Practice only. Your original result, lives and credits are unchanged.</p>' +
                '<div class="actions rematch">' +
                btn('home', 'Back', 'outline') +
                (p.spec.rematch ? btn('fight', 'Circuit rematch', 'outline') : '') +
                (tick ? retry(300, rewindLabel(source, tick), 'outline') : '') +
                retry(0, 'Retry moment', 'outline takeover') +
                '</div>',
            'wide branch-result',
            true
        );
        for (const button of dialog.querySelectorAll('[data-offset]')) {
            button.onclick = () => {
                audio.unlock();
                const target = Number(button.dataset.offset) ? FightTape.rewindPoint(source, tick) : tick;
                rewindBout(source, target, p.spec.rematch, target === tick ? response : null);
            };
        }
        dialog.querySelector('[data-offset="0"]').focus();
    } else if (type === 'spar') {
        modal(
            won ? 'Practice win' : 'Practice loss',
            report +
                stats +
                feedback +
                '<p>Practice only. Your lives, rewards and record are unchanged.</p>' +
                '<div class="actions">' +
                btn('home', 'Back', 'outline') +
                (p.spec.rematch ? btn('fight', 'Circuit rematch', 'outline') : '') +
                action(p.spec.rematch ? 'spar-run' : 'spar-record', 'Spar again') +
                '</div>',
            '',
            true
        );
    } else if (type === 'train')
        modal(
            'Practice report',
            report +
                stats +
                feedback +
                '<div class="actions">' +
                btn('home', 'Circuit', 'outline') +
                action('train', 'Again') +
                '</div>',
            '',
            true
        );
    else if (type === 'wild')
        modal(
            won ? 'Recruited!' : 'It got away',
            report +
                stats +
                (won
                    ? '<p>' +
                      esc(win.creature.name) +
                      ' captured ' +
                      esc(p.spec.pair[1].name) +
                      '. Find your new fighter in the Gene Lab.</p>'
                    : feedback) +
                '<div class="actions">' +
                action('home', 'Continue') +
                '</div>',
            '',
            true
        );
    else {
        const turn = duel.reason === 'forfeit' ? null : FightTape.missedTurn(data.replay);
        modal(
            p.result.busted ? 'Run over' : 'One life left',
            report +
                stats +
                (turn ? btn('retryRead', turn.label + ' · Practice at ' + (turn.tick / 60).toFixed(1) + 's',
                    'outline takeover') : feedback) +
                `<p>${lossAdvice(p.result)}</p>
        ${duel.reason !== 'forfeit' ? `<p class="spar-note">Practice for free. Start from the bell or rewind to a moment when you can still act.</p>` : ''}
        <div class="actions rematch">${btn('home', p.result.busted ? 'New run' : 'Back to circuit', 'outline')}${duel.reason !== 'forfeit' ? (p.result.busted ? action('spar-record', 'Spar again') : btn('spar-run', 'Free spar', 'outline')) : ''}${duel.reason !== 'forfeit' ? btn(p.result.busted ? 'rewind-record' : 'rewind-run', rewindLabel(data.replay), 'outline takeover') : ''}${p.result.busted ? btn('train', 'Drills', 'outline') : action('fight', 'Rematch')}</div>`,
            'loss-result',
            true
        );
        if (turn) dialog.querySelector('[data-act=retryRead]').onclick = () => {
            audio.unlock();
            rewindBout(data.replay, turn.tick, !p.result.busted, turn);
        };
    }
}
function lossAdvice(result) {
    if (result.busted)
        return (
            (result.lost
                ? 'Lost ' + coin(result.lost) + (result.grafts ? ' and your grafts' : '') + '. '
                : 'No pot lost. ') + 'Your original fighter is safe.'
        );
    const r = data.run;
    if (!r.wins) return 'Retry, switch rivals or leave the run to choose another fighter.';
    return (
        'Your pot of ' +
        coin(r.pot) +
        (r.grafts ? ' and grafts are' : ' is') +
        ' still at risk. ' +
        (r.wins === 5 ? 'Rematch the boss or cash out.' : 'Retry, switch rivals or cash out.')
    );
}
const summary = (time, combo, parries) =>
    '<div class="stats">' +
    stat('Time', time + 's') +
    stat('Best combo', combo) +
    stat('Parries', parries) +
    '</div>';
function draft() {
    const r = data.run,
        d = r.draft;
    const next = league.level + 1;
    const final = r.wins === 5;
    const keepMedal = final && league.challenge()?.earned;
    const award = r.elites === 5 ? '★ star' : 'medal';
    const medalSlot = final && d.options.find((k) => league.challenge(k)?.earned);
    const rivals = next > 6 ? [] : [league.rival(0, next)];
    if (next < 6) rivals.push(league.rival(1, next));
    const missed = r.route === 1 && r.handoff?.part.type;
    const charge = d.bounty ? '<p class="grudge-win">✓ Grudge won · Full meter next bout</p>'
        : missed ? '<p class="grudge-win missed">Grudge missed · Needed ' +
            grudgePlan(missed, true) + ' for full meter</p>' : '';
    if (!d.options.length) {
        const last = r.wins === 5 || d.bounty;
        modal(
            'Perfect match',
            `<div class="center">${portrait(r.fighter, 180, true, 'victory')}
            ${charge}${EchoUI.reward(d, r)}
            ${nextTell(true)}${chimeraStatus()}<p>You beat ${esc(d.enemy.name)} in ${d.time}s. All seven genes match.</p>
            <p class="gold">+${coin(d.amount)} · Pot ${coin(r.pot)}</p>
            <p>${last ? 'Take your final prize and 50 bonus credits.' : 'Start the next bout with a full special meter or add 50 credits to your pot.'}</p>
            <div class="actions">${last ? action('graft-skip', keepMedal ? 'Keep ' + award + ' +750 · Claim crown +50' : 'Claim crown + 50') : btn('graft-skip', 'Take +' + coin(50), 'outline') + action('graft-reserve', 'Charge special')}</div></div>`,
            '',
            true
        );
        return;
    }
    const offers = d.options.map((slot) => ({ slot, ...projectGraft(d.enemy, slot) }));
    const first = offers[0].fusion;
    const shared =
        first &&
        offers.length > 1 &&
        offers.every(({ fusion }) => fusion?.id === first.id && fusion.rank === first.rank);
    modal(
        'Take a gene',
        `<div class="line outcome">Beat ${esc(d.enemy.name)} in ${d.time}s · ${d.combo} hit combo · ${d.parries} ${d.parries === 1 ? 'parry' : 'parries'}${d.activations ? ' · ' + d.activations + (d.activations === 1 ? ' fusion' : ' fusions') : ''} <b class="end gold">+${coin(d.amount)}</b></div>
    ${charge}${EchoUI.reward(d, r)}
    ${rivals.length ? '<div class="next-match"><small class="forecast">Up next &nbsp; ' + rivals.map(({ enemy, style, elite, amount }) => (elite ? 'Elite ' : '') + esc(enemy.name) + ' · ' + (Echo.signatures[style] ? 'Steal ' + Echo.signatures[style].name : style) + ' ' + coin(amount)).join(' &nbsp; / &nbsp; ') + '</small>' + nextTell(true) + '</div>' : cloneForecast()}
    ${chimeraStatus()}
    ${shared ? `<p class="shared-fusion"><b>Any graft · ${first.name} Lv ${first.rank}</b> ${first.desc}</p>` : ''}
    <div class="draft">${offers
        .map(({ slot: k, c, old, part, fusion }) => {
            const t = Duel.trait(k, part.element),
                former = Duel.trait(k, old.element);
            const trait = Duel.echoTrait(part.element);
            const move = k === 'LeftArm' ? 'Jab' : k === 'RightArm' ? 'Heavy' : '';
            const pairBonus =
                league.donor.parts.Head.element === part.element
                    ? 'Active Echo'
                    : (league.donors.some((d) => d.parts.Head.element === part.element)
                          ? 'Equip '
                          : 'Needs ') +
                      part.element +
                      ' donor';
            const passed = league.handoff(k);
            const returning = league.entrant.parts[k].element === part.element;
            const plan = league.challenge(k);
            let projection = '';
            if (plan) {
                const n = plan.slots.length;
                if (final && plan.earned) projection = r.elites === 5 ? ' · ★ Star +750' : ' · Medal +750';
                else if (keepMedal) projection = ' · <b class="lost-medal">Lose ' + award + '</b>';
                else projection = ' · ' + (n >= 3 ? n + ' slots ✓' : n + '/3');
            }
            return btn(
                'graft-' + k,
                `<span class="${part.element}">${part.element} · ${partName(k)}${projection}</span>
        <span class="part-proof ${part.element}" aria-hidden="true"><canvas width="304" height="260" data-part="${k}" data-kind="${part.element}"></canvas>${portrait(c, 138)}</span><strong>${t.name}</strong><span>${t.description}</span>${returning ? '<small class="restored">Restores ' + esc(league.entrant.name) + '’s trait</small>' : ''}
        <small class="lost-trait"><b>${passed ? esc(passed.name) + ' gets your ' : 'Lose '}${former.name}</b> · ${former.description}</small>
        ${passed ? '<small class="grudge-tag">Grudge · ' + grudgePlan(k, true) + ' and win for full meter next bout</small>' : ''}
        <small class="stat-delta">${deltas(r.fighter, c)}</small>
        ${move ? '<small class="arm-bonus ' + part.element + '">' + pairBonus + '<br>' + move + ' · ' + trait.name + ' ' + trait.amount + ' → ' + trait.boosted + '</small>' : ''}
        ${fusion && !shared ? `<small class="gold">${fusion.name} · Lv ${fusion.rank}<br>${fusion.desc}</small>` : ''}`,
                'gene'
            );
        })
        .join(
            ''
        )}</div><div class="actions"><span>${r.wins === 5 ? 'Final graft · Auto cash out' : 'Pot ' + coin(r.pot)}</span>
    ${btn('graft-skip', (keepMedal ? 'Keep ' + award + ' +750 · ' : '') + 'Skip for +' + coin(50), keepMedal ? 'outline keep-medal' : 'outline')}</div>`,
        'wide',
        true
    );
    // Don't let a stray Enter or A throw away an earned bonus on the last draft.
    if (keepMedal || medalSlot) {
        const pick = keepMedal ? 'skip' : medalSlot;
        dialog.querySelector('[data-act="graft-' + pick + '"]').focus({ preventScroll: true });
    }
}
function banked(result) {
    route = 0;
    render();
    if (result.champion) return crown(result);
    modal(
        'Cashed out',
        `<div class="center">${portrait(result.fighter, 210, true, 'victory')}<h3>${esc(result.fighter.name)}</h3>
        ${EchoUI.relaySummary(result)}
        <p>${result.changed ? 'A new hybrid joined your roster. ' : ''}Banked ${coin(result.amount)}.</p>

        <div class="actions">${btn('go-lab', 'Gene Lab', 'outline')}${action('close', 'New run')}</div></div>`
    );
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const [act, k] = b.dataset.act.split('-');
    audio.unlock();
    if (['go', 'cycle', 'focus', 'side'].includes(act)) audio.turnPage();
    else if (!['sound', 'muteFight'].includes(act)) audio.playClick();
    switch (act) {
        case 'go':
            mode = k;
            focused = wallet.roster.indexOf(league.entrant);
            close();
            render();
            break;
        case 'home':
            close();
            render();
            break;
        case 'close':
            close();
            break;
        case 'graftDetails': {
            const active = dialog.querySelector('.offers').classList.toggle('expanded');
            b.setAttribute('aria-expanded', String(active));
            break;
        }
        case 'bothElite':
            if (data.revenge && league.level < 6 && !play && !data.run?.draft) {
                data.bothElite = !data.bothElite;
                const expanded = dialog.querySelector('.offers').classList.contains('expanded');
                save();
                render();
                compareRivals(expanded);
                dialog.querySelector('[data-act="bothElite"]').focus({ preventScroll: true });
            }
            break;
        case 'grudge':
            if (!route && data.run?.handoff) cycle(1, 1);
            $('[data-act=fight]').focus();
            break;
        case 'grudgeInfo':
        case 'compare':
            compareRivals();
            break;
        case 'rival':
            close();
            if (route !== Number(k)) cycle(1, 1);
            $('[data-act=fight]').focus({ preventScroll: true });
            break;
        case 'cycle':
            cycle(+k, b.dataset.act.endsWith('--1') ? -1 : 1);
            break;
        case 'inspect':
            inspect(+k);
            break;
        case 'help':
            help();
            break;
        case 'record':
            record();
            break;
        case 'fight':
            start();
            break;
        case 'echoes':
            EchoUI.choose();
            break;
        case 'borrow':
            if (league.toggleReward()) {
                canvasList = [];
                draft();
                dialog.querySelector('[data-act=borrow]')?.focus({ preventScroll: true });
            }
            break;
        case 'donor':
            league.chooseDonor(+k);
            render();
            notice(
                league.donor.name +
                    ' · ' +
                    (league.recording(league.donor) ? 'Borrowed sequence · ' : '') +
                    Duel.echoTrait(league.donor.parts.Head.element).description
            );
            break;
        case 'build':
            build();
            break;
        case 'collection':
            chimeraCollection();
            break;
        case 'mastery':
            mastery();
            break;
        case 'link':
            data.fusion = +k;
            save();
            render();
            build();
            break;
        case 'cat':
            buy(+k);
            break;
        case 'activate':
            activate(+k);
            break;
        case 'nemesis':
            nemesis();
            break;
        case 'revenge':
            if (!data.run) {
                data.revenge = !data.revenge;
                data.bothElite = false;
                data.firstRoute = route = 0;
                save();
            }
            close();
            mode = 'circuit';
            render();
            break;
        case 'train':
            Drills.open(
                {
                    borrowed: !!league.recording(league.donor),
                    complete: (id) => {
                        if (!data.clearIds.includes(id)) {
                            data.clearIds.push(id);
                            league.save();
                        }
                    },
                    start: (lesson) => start('train', { lesson }),
                    close: () => {
                        close();
                        render();
                    },
                },
                k
            );
            break;
        case 'pause':
            pause();
            break;
        case 'resume':
            resume();
            break;
        case 'spar': {
            const spec = FightTape.spar(data.replay);
            if (spec)
                start('spar', {
                    ...spec,
                    pair: spec.pair.map((c) => Creature.fromData(c)),
                    rematch: k === 'run' && !!data.run,
                });
            break;
        }
        case 'chimera':
            challengeInfo();
            break;
        case 'takeOver':
            takeOver(k === 'earlier');
            break;
        case 'rewind':
            rewindBout(data.replay, FightTape.rewindPoint(data.replay), k === 'run' && !!data.run);
            break;
        case 'titleFilm':
            loadTape(k === 'current' ? data.titleTape : data.previousTape, true);
            break;
        case 'duet':
            compareTitles();
            break;
        case 'replay':
            loadTape(data.replay, true);
            break;
        case 'speed':
            play.tape.speed = play.tape.speed === 1 ? 0.5 : play.tape.speed === 0.5 ? 2 : 1;
            b.textContent = 'Replay · ' + play.tape.speed + '×';
            break;
        case 'homeReplay':
            exitReplay();
            break;
        case 'quit':
            if (play.type === 'spar') {
                play = null;
                paused = false;
                render();
                break;
            }
            modal(
                'Forfeit bout?',
                `<p>${play.type === 'pit' ? 'Your stake will be lost.' : play.type === 'train' ? 'End this practice session.' : play.type === 'wild' ? 'This creature will escape.' : 'Lose one life. Losing your last life ends the run.'}</p><div class="actions">${action('resume', 'Resume')}${btn('forfeit', 'Forfeit', 'danger')}</div>`,
                '',
                true
            );
            break;
        case 'forfeit': {
            if (play.drill) {
                play = null;
                paused = false;
                close();
                render();
                break;
            }
            play.duel.winner = play.type === 'pit' ? 1 - play.spec.side : 1;
            play.duel.reason = 'forfeit';
            settle();
            post();
            break;
        }
        case 'boost':
            boost();
            break;
        case 'graft': {
            const result = league.graft(k === 'skip' ? null : k);
            if (!result) break;
            audio.playBreed();
            close();
            route = 0;
            if (result.champion) banked(result);
            else {
                render();
                notice(
                    k === 'reserve'
                        ? 'Special fully charged for the next bout.'
                        : k === 'skip'
                          ? 'Added 50 credits to your pot.'
                          : partName(k) + ' grafted · ' + Duel.trait(k, league.player.parts[k].element).name
                );
            }
            break;
        }
        case 'bank':
            modal(
                'End this run?',
                `<p>${data.run.wins ? 'Bank ' + coin(data.run.pot) + ' and save any new grafts as a separate fighter.' : 'Leave the circuit and choose a new fighter.'}</p>${nextTell()}<div class="actions">${btn('close', 'Keep fighting', 'outline')}${action('confirmBank', 'End run')}</div>`
            );
            break;
        case 'confirmBank':
            banked(league.bank());
            break;
        case 'sound':
        case 'muteFight':
            wallet.setMuted(audio.toggleMute());
            toolbar();
            if (!audio.muted) audio.playClick();
            if (paused) b.textContent = audio.muted ? 'Sound off' : 'Sound on';
            else if (dialog.open) options();
            break;
        case 'settings':
            options();
            break;
        case 'sculpted':
            Beasts.sculpted = data.sculpted = !data.sculpted;
            save();
            render();
            options();
            break;
        case 'guide':
        case 'reduce':
        case 'music':
            data[act] = !data[act];
            save();
            options();
            break;
        case 'difficulty':
            if (!data.run) data.difficulty = [0.75, 1, 1.2][k];
            save();
            options();
            break;
        case 'reset':
            modal(
                'Delete this save?',
                `<p>This permanently erases your roster, credits, trophies and records in this browser.</p><div class="actions">${btn('close', 'Cancel', 'outline')}${btn('erase', 'Erase everything', 'danger')}</div>`
            );
            break;
        case 'erase':
            wallet.resetSave();
            league = new Circuit(wallet);
            data = league.data;
            Beasts.sculpted = data.sculpted;
            route = 0;
            mode = 'circuit';
            Drills.restore(data.clearIds);
            audio.setMuted(false);
            close();
            render();
            break;
        default:
            garage(act, k);
    }
});
function exitReplay() {
    window.Score?.stop();
    play = null;
    paused = false;
    render();
    record();
}
function loadTape(t, replay) {
    if (!replay) mode = t.type;
    start(
        replay ? 'replay' : t.type,
        {
            pair: t.pair.map((c) => Creature.fromData(c)),
            venue: t.venue,
            options: t.options,
            side: t.side,
            stake: t.stake,
            odds: t.odds,
        },
        t
    );
}
window.addEventListener('pagehide', () => {
    if (data.live) league.save();
});
Beasts.ready
    .then(() => {
        Drills.restore?.(data.clearIds);
        render();
        if (data.run?.draft) draft();
        else if (FightTape.valid(data.live)) loadTape(data.live, false);
        if (!league.save()) notice('Storage unavailable. Progress will last for this session.');
        requestAnimationFrame(frame);
    })
    .catch((err) => {
        view.textContent =
            'Could not load fighter art. Keep the assets folder next to index.html and reload.';
        console.error(err);
    });
