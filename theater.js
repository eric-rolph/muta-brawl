'use strict';

// Both films follow the same 60 Hz playhead. Each owns its RNG, camera and
// effects, with no live match, career settlement or sound callbacks.
function compareTitles() {
    const films = [
        { label: 'Current', tier: data.lastTier, tape: data.titleTape },
        { label: 'Previous', tier: data.previous?.tier, tape: data.previousTape },
    ];
    if (!films.every(({ tape }) => FightTape.valid(tape) && tape.type === 'circuit' && tape.frames)) {
        record();
        return;
    }
    const duration = Math.max(...films.map(({ tape }) => tape.frames));
    const clock = (tick) => {
        const tenths = Math.floor(tick / 6);
        const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, '0');
        return Math.floor(tenths / 600) + ':' + seconds + '.' + (tenths % 10);
    };
    function panel({ label, tier, tape }) {
        // The extracted champion may be renamed after taking the final graft.
        const names = tape.pair.map((fighter) => fighter.name);
        return `<section class="film" aria-label="${label} title">
            <div class="film-head"><b>${icon('circuit')}${label}</b>
                <span>${esc(tier || 'Unranked')}</span>
                <strong></strong><time>${clock(tape.frames)}</time>
            </div>
            <div class="film-hud">${names
                .map(
                    (fighter) => `
                <div><b title="${esc(fighter)}">${esc(fighter)}</b><span></span><i></i></div>`
                )
                .join('')}</div>
            <canvas aria-label="${esc(names.join(' vs '))}"></canvas>
        </section>`;
    }
    modal(
        'Title replays',
        `<div class="theater-player">
            <div class="film-pair">${films.map(panel).join('')}</div>
            <div class="film-track"><time></time>
                <input type="range" min="0" max="${duration}" value="0" step="1" aria-label="Replay position">
                <time>${clock(duration)}</time>
            </div>
            <div class="film-controls">
                <button type="button" data-film="back">${icon('prev')}Back</button>
                <button type="button" data-film="toggle"></button>
                <button type="button" data-film="restart" aria-label="Restart" title="Restart">${icon('refresh')}</button>
                <div role="group" aria-label="Playback speed">
                    ${[0.5, 1, 2]
                        .map(
                            (n) =>
                                `<button type="button" data-speed="${n}" aria-pressed="${n === 1}">${n}×</button>`
                        )
                        .join('')}
                </div>
            </div>
        </div>`,
        'theater'
    );
    const root = dialog.querySelector('.theater-player');
    const range = root.querySelector('input');
    const elapsed = root.querySelector('.film-track time');
    const toggle = root.querySelector('[data-film="toggle"]');
    const views = Array.from(root.querySelectorAll('.film'), (el, i) => {
        const { tape } = films[i];
        const ring = createRing(el.querySelector('canvas'), { replay: true });
        const result = el.querySelector('strong');
        const health = [...el.querySelectorAll('.film-hud div')];
        let reader, duel, skipping;
        function rewind() {
            ({ reader, duel } = FightTape.playback(tape, (event) => {
                if (!skipping) ring.event(event);
            }));
        }
        rewind();
        return (tick, seek, resize, reduce) => {
            const target = Math.min(tick, tape.frames);
            const delta = target - reader.tick;
            if (!delta && !resize && !seek) return;
            if (delta < 0) rewind();
            // Rebuild input history on a backward seek. Catch-up events must
            // never burst onto the same rendered frame after scrubbing.
            skipping = seek;
            while (reader.tick < target) reader.step(duel, null, true);
            const done = target === tape.frames;
            if (seek || done) ring.clear(target / 60);
            ring.battle(tape.venue, duel, reduce, seek || done ? 0 : delta / 60, done ? 1 : 0);
            result.textContent = done ? duel.reason || 'End' : '';
            duel.fighters.forEach((f, side) => {
                const hp = Math.max(0, Math.ceil(f.hp));
                const box = health[side];
                const value = hp + ' HP';
                const counter = box.querySelector('span');
                if (counter.textContent === value) return;
                counter.textContent = value;
                box.querySelector('i').style.setProperty('--hp', (100 * hp) / f.maxHp + '%');
            });
        };
    });
    let position = 0,
        speed = 1,
        playing = true,
        last = performance.now();
    let width, height, pending;
    function paint(seek = false, resize = false) {
        const tick = Math.floor(position);
        const reduce = reduced();
        views.forEach((draw) => draw(tick, seek, resize, reduce));
        range.value = tick;
        range.style.setProperty('--played', (100 * tick) / duration + '%');
        range.setAttribute('aria-valuetext', clock(tick));
        elapsed.textContent = clock(tick);
    }
    function transport(run) {
        playing = run;
        last = performance.now();
        toggle.innerHTML = run ? icon('pause') + 'Pause' : position >= duration ? 'Replay' : 'Play';
    }
    function frame(time) {
        if (!dialog.open || !root.isConnected) return;
        const resize = width !== root.clientWidth || height !== root.clientHeight;
        width = root.clientWidth;
        height = root.clientHeight;
        if (pending !== undefined) {
            position = pending;
            pending = undefined;
            paint(true);
            transport(false);
        } else if (playing) {
            const before = Math.floor(position);
            position = Math.min(duration, position + Math.min(100, Math.max(0, time - last)) * 0.06 * speed);
            if (before !== Math.floor(position) || resize) paint(false, resize);
            if (position >= duration) transport(false);
        } else if (resize) paint(false, true);
        last = time;
        requestAnimationFrame(frame);
    }
    range.oninput = () => {
        pending = range.valueAsNumber;
    };
    root.onclick = (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const action = button.dataset.film;
        if (action === 'back') return record();
        if (button.dataset.speed) {
            speed = Number(button.dataset.speed);
            for (const b of root.querySelectorAll('[data-speed]')) {
                b.setAttribute('aria-pressed', String(b === button));
            }
        } else if (action === 'restart' || position >= duration) {
            pending = undefined;
            position = 0;
            paint(true);
            transport(true);
        } else if (action === 'toggle') transport(!playing);
    };
    paint(true);
    transport(true);
    toggle.focus({ preventScroll: true });
    requestAnimationFrame(frame);
}
