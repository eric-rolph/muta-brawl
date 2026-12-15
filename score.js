/* Undercity Circuit. Original six-stage score synthesized in Web Audio.
 * Each track uses 16th-note patterns, with fills and a changing response every
 * four bars. Heat brings in the bright lead, double kicks and open cymbals.
 */
(() => {
    'use strict';

    // Root is MIDI pitch of the tonic bass note. Harmony and melody use scale degrees.
    const minor = [0, 2, 3, 5, 7, 8, 10];
    const tracks = [
        // BPM, tonic, chord progression, phrase, bass rhythm, kick rhythm.
        [
            129,
            38,
            [0, 0, -2, -1, 0, 2, -2, -1],
            [4, 2, 0, 4, 3, 2, 1, 0],
            '0..0..4.07.0..4.',
            'x.....x.x..x....',
        ],
        [
            141,
            40,
            [0, 3, -1, 0, 0, 3, -2, -1],
            [2, 3, 4, 2, 6, 4, 3, 4],
            '0.0.7..4040.7..4',
            'x..x....x.x....x',
        ],
        [
            122,
            36,
            [0, -2, 2, -1, 0, 3, -2, 4],
            [7, 4, 6, 3, 2, 3, 4, 2],
            '0...04..0.7.04..',
            'x...x...x...x...',
        ],
        [
            146,
            41,
            [0, -1, 0, -1, 3, 2, 0, 4],
            [0, 1, 2, 4, 7, 6, 2, 3],
            '00..4.7.0.40.7.4',
            'x..x...x..x...x.',
        ],
        [
            134,
            39,
            [0, -2, -1, 3, 0, 2, -1, -2],
            [4, 7, 6, 4, 3, 4, 6, 2],
            '0.07..0.4..70.4.',
            'x.....x..x.x...x',
        ],
        [
            154,
            37,
            [0, 0, -1, -2, 3, -2, 0, 4],
            [0, 2, 3, 4, 7, 3, 4, 1],
            '0.004..70.004.7.',
            'x..x..x.x.x..x..',
        ],
    ];
    const melodies = [
        '0..1..2.3...4...',
        '5..6..7...4.....',
        '..0.12..3..4..5.',
        '6...7...2.......',
        '4..3.21..0..7...',
        '2...3.4...5.6...',
        '0.1...2.3..4.56.',
        '7.......3..2.1..',
    ];
    const kits = new WeakMap();
    let current = null;

    // Percussion is rendered once per context. The kick integrates an exponential
    // pitch drop, the snare layers a membrane with a short spray of filtered noise.
    function drums(ctx) {
        if (kits.has(ctx)) return kits.get(ctx);
        const kit = {};
        for (const [voice, length] of Object.entries({
            kick: 0.34,
            snare: 0.26,
            hat: 0.078,
            open: 0.31,
            tom: 0.29,
        })) {
            const hz = ctx.sampleRate;
            const sample = (kit[voice] = ctx.createBuffer(1, Math.ceil(length * hz), hz));
            const data = sample.getChannelData(0);
            let seed = 42,
                previous = 0,
                low = 0;
            for (let i = 0; i < data.length; i++) {
                const t = i / hz;
                seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
                const noise = seed / 2147483648 - 1;
                low += (noise - low) * 0.36;
                const sine = (cycles) => Math.sin(2 * Math.PI * cycles);
                if (voice === 'kick') {
                    const thump = sine(51 * t + 3.55 * (1 - Math.exp(-62 * t)));
                    data[i] = Math.tanh(thump * 1.85) * Math.exp(-14 * t) + 0.29 * noise * Math.exp(-430 * t);
                } else if (voice === 'snare') {
                    const skin = sine(176 * t + 0.46 * (1 - Math.exp(-170 * t)));
                    data[i] = 0.45 * skin * Math.exp(-32 * t) + 0.84 * (noise - low) * Math.exp(-19 * t);
                } else if (voice === 'tom') {
                    data[i] = sine(102 * t + 1.15 * (1 - Math.exp(-32 * t))) * Math.exp(-17 * t);
                } else {
                    data[i] = (noise - previous) * 0.6 * Math.exp((-5.7 * t) / length);
                }
                previous = noise;
            }
        }
        kits.set(ctx, kit);
        return kit;
    }

    function stop() {
        if (!current) return;
        const { timer, bus, ctx, echo, feedback } = current;
        current = null;
        clearInterval(timer);
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(0, now, 0.019);
        setTimeout(() => {
            echo.disconnect();
            feedback.disconnect();
            bus.disconnect();
        }, 155);
    }

    function start(engine, level = 1) {
        stop();
        const ctx = engine.ensureContext();
        if (!ctx || !engine.masterGain) return;
        const [tempo, key, chords, phrase, bass, kick] = tracks[level - 1] || tracks[0];
        const step = 15 / tempo,
            kit = drums(ctx);
        const bus = ctx.createGain();
        bus.gain.value = (engine.masterVolume || 0.18) * 1.05;
        bus.connect(engine.masterGain);
        const pan = (direction) => {
            if (!ctx.createStereoPanner) return bus;
            const node = ctx.createStereoPanner();
            node.pan.value = direction;
            node.connect(bus);
            return node;
        };
        const left = pan(-0.29),
            right = pan(0.29);
        const echo = ctx.createDelay(),
            feedback = ctx.createGain(),
            send = ctx.createGain();
        echo.delayTime.value = 3 * step;
        send.gain.value = 0.26;
        feedback.gain.value = 0.31;
        echo.connect(right);
        echo.connect(feedback).connect(echo);
        send.connect(echo);
        const session = (current = { bus, ctx, echo, feedback, key, heat: 0, gain: bus.gain.value });

        function drum(voice, time, level, speed = 1) {
            const source = ctx.createBufferSource(),
                vol = ctx.createGain();
            source.buffer = kit[voice];
            source.playbackRate.value = speed;
            vol.gain.value = level;
            source.connect(vol).connect(voice === 'hat' || voice === 'open' ? right : bus);
            source.start(time);
        }

        function frequency(degree) {
            const note = key + 12 * Math.floor(degree / 7) + minor[((degree % 7) + 7) % 7];
            return 440 * 2 ** ((note - 69) / 12);
        }

        function synth(time, duration, degree, volume, voice) {
            const bass = voice === 'bass',
                lead = voice === 'lead';
            const hz = frequency(degree);
            const amp = ctx.createGain(),
                filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(hz * (bass ? 18 : 6.5), time);
            filter.frequency.exponentialRampToValueAtTime(hz * (bass ? 2.6 : 2.22), time + duration);
            filter.Q.value = bass ? 1.3 : 0.56;
            amp.gain.setValueAtTime(0, time);
            amp.gain.linearRampToValueAtTime(volume, time + 0.006);
            amp.gain.linearRampToValueAtTime(volume * 0.46, time + duration * 0.69);
            amp.gain.exponentialRampToValueAtTime(0.0001, time + duration);
            filter.connect(amp).connect(bass ? bus : lead ? left : right);
            if (lead) amp.connect(send);
            const oscillator = (type, pitch) => {
                const osc = ctx.createOscillator();
                osc.type = type;
                osc.frequency.setValueAtTime(pitch, time);
                osc.connect(filter);
                osc.start(time);
                osc.stop(time + duration + 0.01);
            };
            const timbre = ['square', 'sawtooth', 'triangle', 'square', 'triangle', 'sawtooth'];
            oscillator(lead ? timbre[level - 1] || 'square' : 'sawtooth', hz);
            if (bass) oscillator('sine', hz);
            if (lead) oscillator('triangle', hz * (level % 2 ? 2.007 : 1.009));
        }

        function arrange(i, now) {
            const bar = Math.floor(i / 16),
                beat = i % 16;
            const root = chords[bar % chords.length];
            const heat = session.heat;
            const fill = bar % 4 === 3 && beat >= 12;
            const bridge = bar % 16 >= 12;
            if (kick[beat] === 'x' || (heat > 0.65 && beat === 14 && bar % 2 === 0)) {
                drum('kick', now, 0.88);
            }
            if (beat === 4 || beat === 12) drum('snare', now, 0.63);
            if (fill) {
                if (beat !== 12)
                    drum(
                        bar % 8 === 7 ? 'snare' : 'tom',
                        now,
                        0.27 + (beat - 12) * 0.05,
                        1.2 - 0.19 * (beat - 12)
                    );
            } else if (beat % 2 === 0) {
                const open = (beat === 6 || beat === 14) && (heat > 0.44 || bar % 2);
                drum(open ? 'open' : 'hat', now, beat % 4 ? 0.2 : 0.105);
            } else if (heat > 0.33 && (beat + bar) % 3 === 0) {
                drum('hat', now, 0.085, 1.21);
            }
            if (bass[beat] !== '.' && (!fill || beat === 12)) {
                synth(
                    now,
                    step * (bass[beat + 1] === '.' ? 1.86 : 0.93),
                    root + Number(bass[beat]),
                    0.246,
                    'bass'
                );
            }
            // Stabbed triads leave space around the snare and the fighter hit sounds.
            if (beat === (bar % 2 ? 2 : 0) || beat === 10) {
                for (const tone of [7, 9, 11])
                    synth(now, step * (bridge ? 4.1 : 2.17), root + tone, 0.088, 'chord');
            }
            const pattern = melodies[(bar + (level - 1) * 2) % 8];
            if (pattern[beat] !== '.' && (!bridge || beat < 8)) {
                const n = phrase[Number(pattern[beat])];
                const span = pattern[beat + 1] !== '.' ? 1 : pattern[beat + 2] === '.' ? 3 : 2;
                const degree = root + 14 + n + (bar % 8 === 3 ? 7 : 0);
                synth(now, (span + 0.56) * step, degree, 0.124 + heat * 0.035, 'lead');
            }
            if (heat > 0.55 && !fill && beat % 4 === 2) {
                synth(now, step * 1.1, root + [11, 14, 16, 14][beat >> 2], 0.062 * heat, 'chord');
            }
        }

        let tick = 0,
            next = ctx.currentTime + 0.024;
        function pump() {
            if (current !== session || ctx.state === 'closed') return;
            const now = ctx.currentTime;
            // Advance the clock after a suspended tab without replaying missed notes.
            if (next < now) {
                const missed = Math.ceil((now - next) / step);
                tick += missed;
                next += missed * step;
            }
            while (next < now + 0.13) {
                arrange(tick, next + (tick % 2 ? step * 0.045 : 0));
                tick++;
                next += step;
            }
        }
        pump();
        session.timer = setInterval(pump, 31);
    }

    // Leave a brief pocket in the music for contact without cutting any
    // scheduled notes. A second hit restarts the release from this level.
    function impact(heavy) {
        if (!current) return;
        const { ctx, bus, gain } = current;
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(gain * (heavy ? 0.54 : 0.66), now, 0.004);
        bus.gain.setTargetAtTime(gain, now + (heavy ? 0.075 : 0.043), 0.042);
    }

    function intensity(value) {
        if (current) current.heat = Math.min(1, Math.max(0, Number(value) || 0));
    }

    // Echo cues share the arena key when the music is on. They use the SFX bus
    // so players can hear the mark window even with the soundtrack disabled.
    function echo(engine, event) {
        if (engine.muted) return;
        const root = 440 * 2 ** (((current?.key ?? 38) + 36 - 69) / 12);
        const tone = (freq, endFreq, duration, gain, delay = 0, type = 'sine') =>
            engine.playTone({ freq, endFreq, duration, gain, delay, type });
        if (event.type === 'echoWarning') {
            // Distinct rising cues keep the player's assist audible under
            // the falling three-note alarm of hostile lanes.
            if (event.signature === 'Viper') {
                for (const [i, ratio] of [0.5, 0.75, 1, 1.5, 2].entries()) {
                    tone(root * ratio, root * ratio * 1.64, 0.145, 0.29, i * 0.126);
                }
            } else {
                tone(root, root * 3, 0.53, 0.29, 0, 'triangle');
                tone(root * 1.5, root * 4.5, 0.57, 0.22, 0.09);
            }
            return;
        }
        if (event.signature && (event.type === 'echoStrike' || event.type === 'echoMiss')) {
            const level = event.type === 'echoStrike' ? 1 : 0.55;
            if (event.signature === 'Viper') {
                engine.playNoiseBurst({ duration: 0.37, highpass: 1660, gain: 0.54 * level });
                for (let i = 0; i < 4; i++) {
                    tone(155 + 63 * i, 470 + i * 192, 0.153, 0.31 * level, i * 0.043);
                }
            } else {
                for (const delay of [0, 0.087]) {
                    engine.playNoiseBurst({ duration: 0.14, highpass: 2840, gain: 0.48 * level, delay });
                    tone(1260, 103, 0.18, 0.33 * level, delay, 'triangle');
                }
            }
        }
        switch (event.type) {
            case 'echoCast':
                engine.playNoiseBurst({ duration: 0.22, highpass: 2000, gain: 0.24 });
                tone(root * 0.36, root * 2, 0.26, 0.56, 0, 'triangle');
                for (const [i, step] of [1, 1.5, 2, 3].entries()) {
                    tone(root * step, root * step * 1.02, 0.31, 0.39 - i * 0.055, i * 0.047);
                }
                break;
            case 'echoStrike':
                tone(event.move === 'heavy' ? 248 : 363, 54, 0.145, 0.68, 0, 'triangle');
                engine.playNoiseBurst({ duration: 0.079, highpass: 905, gain: 0.29 });
                break;
            case 'echoMark':
                for (let i = 0; i < 3; i++) tone(root * 4, root * 3, 0.175, 0.37 / (i + 1), 0.1 * i);
                break;
            case 'echoMiss':
                tone(root, root / 2, 0.15, 0.27, 0, 'triangle');
                break;
            case 'echoReact': {
                const phrase = {
                    Normal: [1, 1.5, 2.5, 3],
                    Toxic: [2, 1.875, 1.5, 1],
                    Volcanic: [1, 0.75, 0.5, 0.25],
                    Cybernetic: [3, 1.5, 3, 4],
                }[event.element];
                if (!phrase) return;
                for (const [i, step] of phrase.entries()) {
                    const note = root * step;
                    tone(note * 1.013, note, 0.39, 0.32, i * 0.064, 'triangle');
                    tone(note, note, 0.32, 0.14, i * 0.064 + 0.117);
                }
                break;
            }
        }
    }

    // The swing accents sit on top of the normal hit. Save the second full
    // impact for a wall, where the low thud breaks into two little cracks.
    function chase(engine, event) {
        if (engine.muted) return;
        const slide = (freq, endFreq, duration, gain, delay = 0) =>
            engine.playTone({ freq, endFreq, duration, gain, delay, type: 'triangle' });
        if (event.type === 'chase') {
            engine.playNoiseBurst({ duration: 0.17, highpass: 830, gain: 0.34 });
            slide(140, 670, 0.25, 0.36);
            slide(290, 1250, 0.18, 0.19, 0.047);
        } else if (event.type === 'wall') {
            impact(true);
            slide(177, 44, 0.24, 0.89);
            engine.playNoiseBurst({ duration: 0.15, highpass: 420, gain: 0.63 });
            for (const delay of [0.023, 0.061]) {
                slide(490, 83, 0.074, 0.39, delay);
                engine.playNoiseBurst({ duration: 0.05, highpass: 1950, gain: 0.29, delay });
            }
        } else if (event.move === 'jab') slide(320, 1490, 0.19, 0.38, 0.028);
        else slide(645, 57, 0.16, 0.42, 0.021);
    }

    window.Score = { start, intensity, stop, echo, impact, chase };
})();
