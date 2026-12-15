// Standard gamepad layout. Held inputs share the same buffer as keyboard and touch.
const Pad = (() => {
    const keys = {
        left: '←',
        right: '→',
        jab: 'X',
        heavy: 'Y',
        guard: 'LB',
        dodge: 'A',
        special: 'B',
        echo: 'RB',
    };
    let previous = [],
        active = false,
        unavailable = false;
    let touch = matchMedia('(pointer: coarse)').matches;
    document.documentElement.classList.toggle('touch-active', touch);
    function labels(on, tapped = false) {
        if (active === on && touch === tapped) return;
        touch = tapped;
        document.documentElement.classList.toggle('touch-active', touch);
        active = on;
        // Programmatic focus after a pointer click need not match :focus-visible.
        document.documentElement.classList.toggle('pad-active', active);
        const hotkey = document.querySelector('[data-act="takeOver"] kbd');
        if (hotkey) hotkey.textContent = active ? 'X' : 'T';
        document.querySelectorAll('[data-key]').forEach((el) => {
            const id = el.dataset.key;
            el.querySelector('kbd').textContent = active ? keys[id] : controls.find((k) => k[0] === id)[1];
        });
    }
    document.addEventListener('keydown', () => labels(false));
    document.addEventListener('pointerdown', (e) => labels(false, e.pointerType === 'touch'), true);
    function poll() {
        if (unavailable || !navigator.getGamepads || document.hidden) return;
        let pad;
        try {
            pad = Array.from(navigator.getGamepads()).find((p) => p?.connected && p.mapping === 'standard');
        } catch {
            unavailable = true;
            return;
        }
        if (!pad) {
            if (previous.length) {
                for (const k in keys) pressed.delete('pad' + k);
                if (active && play) pause();
                labels(false);
                previous = [];
            }
            return;
        }
        const held = pad.buttons.map((b) => b.pressed);
        held[14] ||= pad.axes[0] < -0.48;
        held[15] ||= pad.axes[0] > 0.48;
        const down = held.map((v, i) => v && !previous[i]);
        previous = held;
        if (down.some(Boolean)) labels(true);
        if (play && !paused) {
            if (down[9]) {
                pause();
                return;
            }
            if (play.type === 'replay') {
                if (down[2]) {
                    document.querySelector('[data-act=takeOver]')?.click();
                    return;
                }
                if (down[0]) document.querySelector('[data-act=speed]')?.click();
                if (down[1]) exitReplay();
                return;
            }
            if (play.type === 'pit') {
                if (down[0]) boost();
                return;
            }
            for (const [button, id] of [
                [14, 'left'],
                [15, 'right'],
                [0, 'dodge'],
                [1, 'special'],
                [2, 'jab'],
                [3, 'heavy'],
                [4, 'guard'],
                [5, 'echo'],
            ]) {
                // Release the replay shortcut before using the same button as a jab.
                if (play.waitForInput && held[button] && !down[button]) continue;
                if (held[button]) pressed.set('pad' + id, id);
                else pressed.delete('pad' + id);
                if (down[button]) tapped.add(id);
            }
            return;
        }
        if (!down.some(Boolean)) return;
        if (paused && down[9]) {
            resume();
            return;
        }
        if (dialog.open && down[1]) {
            dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
            return;
        }
        if (!dialog.open && mode === 'circuit') {
            if (down[9]) {
                start();
                return;
            }
            if (down[4] || down[5]) {
                cycle(0, down[4] ? -1 : 1);
                return;
            }
            if (down[2]) {
                cycle(1, 1);
                return;
            }
        }
        const buttons = [
            ...(dialog.open ? dialog : document).querySelectorAll('button:not(:disabled)'),
        ].filter((b) => b.offsetWidth);
        const selected = buttons.indexOf(document.activeElement);
        const first = buttons.findIndex((b) => b.dataset.act === 'fight');
        if (down[0]) {
            buttons[selected >= 0 ? selected : Math.max(0, first)]?.click();
            return;
        }
        const dx = down[12] || down[14] ? -1 : down[13] || down[15] ? 1 : 0;
        if (dx && buttons.length) {
            buttons[
                (selected < 0 ? Math.max(0, first) : selected + dx + buttons.length) % buttons.length
            ].focus();
        }
    }
    return {
        poll,
        key(id, fallback) {
            return active ? keys[id] : fallback;
        },
        get touch() {
            return touch;
        },
        get active() {
            return active;
        },
    };
})();
