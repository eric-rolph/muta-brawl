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
const places = [
    'Neon Heights',
    'The Spillway',
    'Cinderworks',
    'Arc Station',
    'The Blacklight',
    'Crown Tower',
];
const modes = { circuit: 'Circuit', lab: 'Gene Lab', wild: 'Scavenge', pit: 'The Pit' };
const paths = {
    circuit: 'M8 21h8M12 17v4M6 3h12v7a6 6 0 0 1-12 0zM6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5',
    lab: 'M5 2c-1 12 15 8 14 20M19 2c1 12-15 8-14 20M5 4h14M7 8h10M7 16h10M5 20h14',
    wild: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    pit: 'M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2M6 10h5m-5 4h3',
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
    route = data.run?.route || 0,
    pair,
    play,
    last,
    timer,
    paused = false;
let canvasList = [];
function portrait(c, size = 120, facing = true, pose = 'idle') {
    const i = canvasList.push({ c, facing, pose }) - 1;
    return `<canvas class="portrait" data-draw="${i}" width="${size * 2}" height="${size * 2}" style="width:${size}px"></canvas>`;
}
function drawPortraits() {
    const area = dialog.open ? dialog : view;
    for (const canvas of area.querySelectorAll('[data-draw]')) {
        const { c, facing, pose } = canvasList[canvas.dataset.draw];
        const ctx = canvas.getContext('2d'),
            d = canvas.width;
        ctx.clearRect(0, 0, d, d);
        Beasts.draw(ctx, c, d * 0.5, d * 0.96, d * 0.92, facing, { state: pose, time: 1.5, progress: 0.5 });
    }
}
function notice(msg) {
    $('#notice').textContent = msg;
    $('#notice').className = 'on';
    clearTimeout(timer);
    timer = setTimeout(() => ($('#notice').className = ''), 2600);
}
function modal(title, body, cls = '', locked = false) {
    dialog.className = cls;
    dialog.dataset.locked = locked ? '1' : '';
    dialog.innerHTML =
        `<div class="modal-head"><h2 id="title">${title}</h2>${locked ? '' : btn('close', icon('close'), 'square', 'aria-label="Close"')}</div>` +
        body;
    if (!dialog.open) dialog.showModal();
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
}
function select() {
    const r = data.run,
        n = league.level,
        fighter = league.player;
    const { enemy, style, amount, elite } = league.rival(route);
    const link = Fusion.pick(fighter, data.fusion);
    pair = [fighter, enemy];
    function nameplate(c, i) {
        const enable = i ? n < 6 : !r && wallet.roster.length > 1;
        const tag = i
            ? n === 6
                ? data.revenge
                    ? 'NEMESIS'
                    : 'BOSS'
                : elite
                  ? 'ELITE RIVAL'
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
            <span class="badge">${tag}</span>
            <div class="names">${arrow('prev', -1)}${btn('inspect-' + i, esc(c.name), 'name ' + (c.name.length > 10 ? 'long' : ''), 'title="View traits"')}${arrow('next', 1)}</div>
            ${btn(i ? 'inspect-1' : 'build', (i ? style : (r?.reserve ? 'Charged · ' : link ? link.name + ' · ' : '') + 'Build') + icon(i ? 'info' : 'lab'), 'detail')}
        </div>`;
    }
    return `<div class="topline">
        <div class="location">${icon('pin')}${places[n - 1]}</div>
        ${btn('record', `<strong>${data.revenge ? 'Nemesis' : 'Bout'} ${n} <i>/ 6</i></strong><span class="route">${Array.from({ length: 6 }, (_, j) => '<u class="' + (j === n - 1 ? 'here' : j < n ? 'done' : '') + '"></u>').join('')}${icon('circuit')}</span>`, 'ladder')}
        ${btn('help', icon('keys') + 'How to play', 'link')}
    </div>
    <div class="versus" aria-hidden="true"><span>VS</span></div>
    <div class="poster">${nameplate(fighter, 0)}
        <div class="start">${action('fight', 'FIGHT! <b>»</b>')}<small>Prize &nbsp;${coin(amount)}</small></div>
        ${nameplate(enemy, 1)}</div>
    <div class="strap">
        <div class="lives">${icon('heart')}<span class="${r?.losses || data.revenge ? 'spent' : ''}">${icon('heart')}</span> <span>${r?.losses || data.revenge ? 'Last life' : '2 lives'}</span></div>
        ${r ? `<div class="bank"><span>At risk</span> ${coin(r.pot)} ${btn('bank', r.wins ? 'Cash out' : 'Leave run', 'outline')}</div>` : data.champion ? btn('nemesis', icon('circuit') + (data.revenge ? 'Nemesis · Double stakes' : 'Nemesis circuit'), 'gold link') : '<span class="goal">Win six bouts. Steal rival genes. Claim the crown.</span>'}
        ${btn('train', 'Practice ' + icon('more'), 'link')}
    </div>`;
}
function cycle(i, step) {
    if (i && league.level < 6) route = 1 - route;
    if (!i && !data.run) {
        const a = wallet.roster;
        data.active = a[(a.indexOf(league.entrant) + step + a.length) % a.length].id;
    }
    if (data.run) data.run.route = route;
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
    ${i && data.revenge ? '<p>Champion memory · ' + memories[data.memory] + ' · ' + Duel.memoryHint(data.memory) + '</p>' : ''}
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
    ['special', 'I', 'Special'],
];
function guide() {
    return `<div class="instructions">
        <p>Beat six rivals. Take one of three genes from each win. Cash out between bouts to save your hybrid and credits. Lose twice and the pot and grafts are gone. Your original survives.</p>
        <p><kbd>A</kbd><kbd>D</kbd> Move or let your fighter close in automatically.</p>
        <p><kbd>J</kbd> Hold for a jab combo. Switch to <kbd>K</kbd> after two jabs for a faster heavy that breaks guards.</p>
        <p>See PARRY or DODGE above a rival? Stop after the second jab. Wait for the counter, then attack.</p>
        <p><kbd>L</kbd> Hold to block jabs. Tap just before impact to parry and charge your next hit.</p>
        <p><kbd>Space</kbd> Dodge a heavy. Hold toward your rival to slip behind them.</p>
        <p>A marked floor means danger. Move clear or dodge at impact, then hit back.</p>
        <p><kbd>I</kbd> At full meter, unleash <b>${head(league.player).name}</b>. ${head(league.player).description}</p>
        <p>Gamepad · Stick to move, X jab, Y heavy, LB guard, A dodge, B special. Start fights or pauses with Menu.</p>
        <p><kbd>Esc</kbd> Pause. At the bell, highest health percentage wins.</p>
    </div>`;
}
function help() {
    modal(
        'How to play',
        guide() +
            '<div class="actions">' +
            btn('train', 'Practice', 'outline') +
            action('fight', 'Fight!') +
            '</div>'
    );
}
function options() {
    const toggle = (a, n, v) => btn(a, n + '<b>' + (v ? 'On' : 'Off') + '</b>', 'setting');
    modal(
        'Settings',
        `
    ${toggle('sound', 'Sound', !audio.muted)}
    ${toggle('music', 'Arena music', data.music)}
    ${toggle('reduce', 'Reduce motion', data.reduce)}
    ${toggle('guide', 'First bout tips', data.guide)}
    <p>Difficulty ${data.run ? '· Finish your run to change' : ''}</p>
    <div class="group">${['Rookie', 'Arcade', 'Brutal'].map((n, i) => btn('difficulty-' + i, n, data.difficulty === [0.75, 1, 1.2][i] ? 'chosen' : '', data.run ? 'disabled' : '')).join('')}</div>
    <div class="actions">${btn('reset', 'Reset save', 'danger')}${action('close', 'Done')}</div>`
    );
}
function record() {
    modal(
        'Circuit record',
        `<div class="stats">${stat('Wins', data.wins) + stat('Losses', data.losses) + stat('Crowns', data.crowns) + stat('Best bout', data.best + '/6') + stat('Combo', data.bestCombo)}</div>
    <p>${coin(wallet.money)} in your wallet. Spend credits on custom splices or Pit wagers.</p>
    <div class="actions">${btn('mastery', icon('lab') + 'Fusion marks · ' + data.mastery.filter(Boolean).length + '/6', 'outline')}${data.champion ? btn('nemesis', 'Nemesis', 'outline') : ''}</div>
    <div class="line"><h3>Last fights</h3>${FightTape.valid(data.replay) ? btn('replay', icon('refresh') + ' Watch last bout', 'outline end') : ''}</div>${
        data.history
            .slice(0, 10)
            .map(
                (b) =>
                    `<p class="line"><b class="${b.won ? 'Toxic' : 'Volcanic'}">${b.won ? 'W' : 'L'}</b> ${esc(b.name)} vs ${esc(b.rival)}${b.nemesis ? ' (Nemesis)' : ''} <span class="end">${b.time}s</span></p>`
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
    Space: 'dodge',
};
function combatOptions() {
    return {
        reserve: !!data.run?.reserve,
        memory: data.revenge ? data.memory : null,
        fusion: data.fusion,
        catalyst: data.run?.catalyst || 0,
        level: league.level,
        style: league.rival(route).style,
        difficulty: data.difficulty * (route ? 1.14 : 1),
    };
}
function start(type = 'circuit', spec = {}, saved = null) {
    if (play) return;
    if (type === 'circuit' && !league.start(route)) return;
    $('#notice').className = '';
    close();
    document.activeElement?.blur();
    const [a, b] = spec.pair || pair;
    const opt = spec.options || combatOptions();
    const tape = new FightTape(type, [a, b], opt, spec.venue || league.level, spec, saved);
    const duel = new Duel(a, b, {
        ...opt,
        rng: Circuit.random(tape.tape.seed),
        training: type === 'train',
        onEvent: impact,
    });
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
        stylePoints: { pressure: 0, power: 0, defense: 0, elusive: 0, special: 0 },
        taken: {},
        boosted: false,
        tip: 0,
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
        <div class="line"><b>${esc(f.creature.name)}</b><span id="hp${i}"></span></div>
        <div class="track"><div id="loss${i}"></div><div id="health${i}"></div></div>
        <div class="meter"><div id="meter${i}"></div></div>
        <div class="sub"><span>${head(f.creature).name}</span> <b id="status${i}"></b></div>
        <div class="combo" id="combo${i}"></div></div>`
        )
        .join('')}
        <div class="clock"><b id="time">60</b>${btn('pause', icon('pause'), 'square', 'title="Pause (Esc)" aria-label="Pause"')}</div>
    </div>
    <div id="banner">Ready?</div><div id="hint"></div>
    <div class="controls">${
        type === 'replay'
            ? btn('speed', 'Replay · 1×', 'outline') + btn('homeReplay', 'Exit replay', 'outline')
            : type === 'pit'
              ? action('boost', 'Adrenaline <kbd>Space</kbd>')
              : controls
                    .map(
                        ([id, key, label]) =>
                            `<button type="button" data-key="${id}" aria-label="${label}"><kbd>${Pad.key(id, key)}</kbd><span>${label}</span></button>`
                    )
                    .join('')
    }</div>`;
    if (type === 'train' && spec.lesson && spec.lesson !== 'free')
        play.drill = Drills.begin(spec.lesson, duel);
    if (saved && type !== 'replay') {
        play.recovering = true;
        while (tape.tick < saved.frames && duel.winner === null) tape.step(duel, null, true);
        play.boosted = saved.changes.some((x) => x[1] & 128);
        if (play.boosted && type === 'pit') $('[data-act=boost]').disabled = true;
        play.recovering = false;
        play.intro = -1;
        hud();
        Ring.battle(play.venue, duel, reduced(), 0, 0);
        if (duel.winner === null) pause();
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
    if (!play.recovering) Ring.event(e);
    // Weight harder, rarer moves so every fighting style can be remembered.
    const points = play.stylePoints;
    if (e.type === 'evade' && e.source === 1) points.elusive += 7;
    if (e.type === 'hazardMiss') points.elusive += 5;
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
        if (e.damage) play.taken[e.move] = (play.taken[e.move] || 0) + e.damage;
    }
    if (play.recovering) return;
    if (e.type === 'warning') {
        for (const delay of [0, 0.15, 0.3])
            audio.playTone({
                freq: 440 + delay * 1100,
                endFreq: 180,
                type: 'triangle',
                gain: 1,
                duration: 0.18,
                delay,
            });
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
    } else if (['hit', 'break'].includes(e.type)) audio.playHit(e.move !== 'jab');
    else if (e.type === 'parry') {
        for (const freq of [1120, 1690, 2230])
            audio.playTone({ freq, type: 'sine', duration: 0.35, gain: 0.45 });
    } else if (e.type === 'block' || e.type === 'dodge' || e.type === 'whiff')
        audio.playNoiseBurst({ gain: 0.4, highpass: e.type === 'block' ? 2000 : 400, duration: 0.16 });
    else if (e.type === 'ready') audio.playCoin();
    else if (e.type === 'phase') audio.playAdrenaline();
    else if (e.type === 'finish') {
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
        textAt('hp' + i, f.hp + ' / ' + f.maxHp);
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
        textAt('combo' + i, f.combo > 1 ? f.combo + ' HIT!' : '');
    }
    textAt(
        'banner',
        intro > 0.48
            ? 'Ready?'
            : intro > -0.23
              ? 'Fight!'
              : after
                ? duel.reason === 'Time'
                    ? 'Time!'
                    : 'K.O.!'
                : ''
    );
    let tip = '';
    if (type === 'replay') tip = 'Replay · ' + duel.fighters.map((f) => f.creature.name).join(' vs ');
    else if (type === 'pit')
        tip = play.boosted
            ? 'Adrenaline used'
            : 'Give ' + duel.fighters[play.spec.side].creature.name + ' 60 meter once this bout.';
    else if (type === 'train')
        tip =
            'Watch the heavy. Tap Guard as the red bar fills.   •   Parries ' +
            play.parries +
            '   /   Dodges ' +
            play.evades;
    else if (data.guide && league.level === 1) {
        if (you.meter === 100) tip = 'Special ready! Press I or tap Special.';
        else if (play.hits === 0) tip = 'Hold Jab to punch. Tap Dodge when a heavy is about to land.';
        else if (duel.remaining > 47) tip = 'Two jabs, then a heavy. Tap Guard just before impact to parry.';
    }
    if (duel.winner === null && intro > 0.1 && type === 'circuit') tip = Duel.scout(duel.style);
    if (type === 'circuit' && intro < 0 && rival.intent && data.guide) play.tip = 1.3;
    if (type === 'circuit' && play.tip > 0) tip = 'Stop after two jabs. Let the rival commit, then punish!';
    else if (type === 'circuit' && !tip && you.link) tip = you.link.name + ' · ' + you.link.desc;
    if (duel.hazard) tip = duel.hazard.hint;
    if (play.drill) tip = play.drill.hint();
    if (Pad.active)
        tip = tip
            .replace(
                /\((J|K|I|L|Space|A|D)\)/g,
                (_, k) => '(' + { J: 'X', K: 'Y', L: 'LB', I: 'B', A: '←', D: '→', Space: 'A' }[k] + ')'
            )
            .replace('Press I', 'Press B')
            .replace('Tap L', 'Tap LB');
    textAt('hint', after ? '' : tip);
    if (type !== 'pit') {
        for (const el of document.querySelectorAll('[data-key]')) {
            const k = el.dataset.key;
            el.classList.toggle('ready', k === 'special' && you.meter === 100);
            el.classList.toggle('spent', k === 'dodge' && you.dodgeCooldown > 0);
            el.classList.toggle('held', [...pressed.values()].includes(k));
        }
    }
    window.Score?.intensity(1 - Math.min(you.hp / you.maxHp, rival.hp / rival.maxHp));
}
function frame(time) {
    Pad.poll();
    const dt = Math.min(0.09, Math.max(0, (time - last) / 1000 || 0));
    last = time;
    if (play && !paused) {
        const game = play,
            duel = play.duel;
        const before = play.intro;
        play.intro -= dt;
        play.tip -= dt;
        if (before > 0.48 && play.intro <= 0.48)
            audio.playTone({ freq: 670, endFreq: 580, duration: 0.3, type: 'triangle' });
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
    } else if (!play && mode === 'circuit' && pair) Ring.preview(league.level, ...pair, reduced(), dt);
    requestAnimationFrame(frame);
}
function pause() {
    if (!play || paused || play.duel.winner !== null) return;
    if (play.type === 'replay') {
        exitReplay();
        return;
    }
    if (data.live) league.save();
    paused = true;
    pressed.clear();
    tapped.clear();
    window.Score?.stop();
    const cost =
        play.type === 'circuit'
            ? 'Leaving costs one life.'
            : play.type === 'pit'
              ? 'Leaving forfeits your stake.'
              : '';
    modal(
        'Paused',
        `<p>${cost}</p><div class="actions">${btn('quit', 'Leave bout', 'outline')}${btn('muteFight', audio.muted ? 'Sound off' : 'Sound on', 'outline')}${action('resume', 'Resume')}</div>${play.type === 'pit' ? '' : guide()}`,
        '',
        true
    );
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
    };
    const feedback = hurt
        ? `<p>${hurt[0].toUpperCase()} accounted for ${hurt[1]} damage. ${lesson[hurt[0]] || 'Get outside the marked floor or dodge at impact.'}</p>`
        : '';
    const stats = summary(time, combo, parries);
    if (type === 'train')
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
    else
        modal(
            p.result.busted ? 'Run over' : 'One life left',
            report +
                stats +
                feedback +
                `<p>${p.result.busted ? 'Lost ' + coin(p.result.lost) + ' and your grafts. Your original is safe.' : 'Keep your grafts. Retry, switch rivals or cash out.'}</p>
        <div class="actions">${btn('home', p.result.busted ? 'New run' : 'Back to circuit', 'outline')}${action(p.result.busted ? 'train' : 'fight', p.result.busted ? 'Practice' : 'Rematch')}</div>`,
            '',
            true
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
    const rivals = next > 6 ? [] : [league.rival(0, next)];
    if (next < 6) rivals.push(league.rival(1, next));
    if (!d.options.length) {
        const last = r.wins === 5;
        modal(
            'Perfect match',
            `<div class="center">${portrait(r.fighter, 180, true, 'victory')}
            <p>You beat ${esc(d.enemy.name)} in ${d.time}s. All seven genes match.</p>
            <p class="gold">+${coin(d.amount)} · Pot ${coin(r.pot)}</p>
            <p>${last ? 'Take your final prize and 50 bonus credits.' : 'Start the next bout with a full special meter or add 50 credits to your pot.'}</p>
            <div class="actions">${last ? action('graft-skip', 'Claim crown + 50') : btn('graft-skip', 'Take +' + coin(50), 'outline') + action('graft-reserve', 'Charge special')}</div></div>`,
            '',
            true
        );
        return;
    }
    modal(
        'Take a gene',
        `<div class="line outcome">Beat ${esc(d.enemy.name)} in ${d.time}s · ${d.combo} hit combo · ${d.parries} ${d.parries === 1 ? 'parry' : 'parries'} · ${d.activations} ${d.activations === 1 ? 'fusion' : 'fusions'} <b class="end gold">+${coin(d.amount)}</b></div>
    ${rivals.length ? '<small class="forecast">Up next &nbsp; ' + rivals.map(({ enemy, style, elite }) => (elite ? 'Elite ' : '') + esc(enemy.name) + ' · ' + style).join(' &nbsp; / &nbsp; ') + '</small>' : ''}
    <div class="draft">${d.options
        .map((k) => {
            const c = Creature.fromData(r.fighter),
                old = c.parts[k],
                part = d.enemy.parts[k];
            c.parts[k] = part;
            c.recalculateStats();
            const fusion = Fusion.pick(c, data.fusion);
            const t = Duel.trait(k, part.element),
                former = Duel.trait(k, old.element);
            return btn(
                'graft-' + k,
                `<span class="${part.element}">${part.element} · ${partName(k)}</span>
        ${portrait(c, 138)}<strong>${t.name}</strong><span>${t.description}</span>
        <small>Replaces ${former.name}</small><small>${deltas(r.fighter, c)}</small>
        ${fusion ? `<small class="gold">${fusion.name} · Lv ${fusion.rank}<br>${fusion.desc}</small>` : ''}`,
                'gene'
            );
        })
        .join(
            ''
        )}</div><div class="actions"><span>${r.wins === 5 ? 'Final graft · Auto cash out' : 'Pot ' + coin(r.pot)}</span>
    ${btn('graft-skip', 'Skip for +' + coin(50), 'outline')}</div>`,
        'wide',
        true
    );
}
function banked(result) {
    route = 0;
    render();
    if (result.champion) return crown(result);
    modal(
        'Cashed out',
        `<div class="center">${portrait(result.fighter, 210, true, 'victory')}<h3>${esc(result.fighter.name)}</h3>
        <p>${result.changed ? 'A new hybrid joined your roster. ' : ''}Banked ${coin(result.amount)}.</p>

        <div class="actions">${btn('go-lab', 'Gene Lab', 'outline')}${action('close', 'New run')}</div></div>`
    );
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const [act, k] = b.dataset.act.split('-');
    audio.unlock();
    if (!['sound', 'muteFight'].includes(act)) audio.playClick();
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
        case 'build':
            build();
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
                route = 0;
                save();
            }
            close();
            mode = 'circuit';
            render();
            break;
        case 'train':
            Drills.open({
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
            });
            break;
        case 'pause':
            pause();
            break;
        case 'resume':
            resume();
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
                `<p>${data.run.wins ? 'Bank ' + coin(data.run.pot) + ' and save any new grafts as a separate fighter.' : 'Leave the circuit and choose a new fighter.'}</p><div class="actions">${btn('close', 'Keep fighting', 'outline')}${action('confirmBank', 'End run')}</div>`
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
