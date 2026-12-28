// Zero-dependency procedural Web Audio API sound synthesizer

class SoundEngine {
    constructor(options = {}) {
        const opts = options && typeof options === 'object' ? options : {};
        this.muted = Boolean(opts.muted);
        this.masterVolume = typeof opts.masterVolume === 'number' ? opts.masterVolume : 0.132;
        this.audioContextFactory = typeof opts.audioContextFactory === 'function'
            ? opts.audioContextFactory
            : null;
        this.ctx = null;
        this.masterGain = null;
    }

    _updateMasterGain() {
        if (!this.masterGain || !this.masterGain.gain) return;
        const target = this.muted ? 0 : 1;
        try {
            if (this.ctx && typeof this.masterGain.gain.setValueAtTime === 'function') {
                this.masterGain.gain.setValueAtTime(target, this.ctx.currentTime || 0);
            }
            this.masterGain.gain.value = target;
        } catch (_err) {
            // Ignore gain update errors on partially mocked AudioContexts
        }
    }

    isMuted() {
        return this.muted;
    }

    setMuted(muted) {
        this.muted = Boolean(muted);
        if (this.muted) this.foley?.stop();
        this._updateMasterGain();
        return this.muted;
    }

    toggleMute() {
        return this.setMuted(!this.muted);
    }

    ensureContext() {
        if (this.muted) return null;

        if (!this.ctx) {
            try {
                if (this.audioContextFactory) {
                    this.ctx = this.audioContextFactory();
                } else if (typeof window !== 'undefined') {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (AudioCtx) {
                        this.ctx = new AudioCtx();
                    }
                }
            } catch (_err) {
                this.ctx = null;
                return null;
            }
        }

        if (!this.ctx) return null;

        if (!this.masterGain && typeof this.ctx.createGain === 'function') {
            try {
                this.masterGain = this.ctx.createGain();
                this._updateMasterGain();
                this.masterGain.connect(this.ctx.destination);
                if (typeof window !== 'undefined' && window.RingFoley) {
                    this.foley = new window.RingFoley(this.ctx, this.masterGain);
                }
            } catch (_err) {
                this.masterGain = null;
            }
        }

        if ((this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') && typeof this.ctx.resume === 'function') {
            try {
                const p = this.ctx.resume();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {});
                }
            } catch (_err) {
                // Ignore resume failures outside user gestures
            }
        }

        return this.ctx;
    }

    unlock() {
        return this.ensureContext();
    }

    playTone({
        freq = 440,
        endFreq = null,
        type = 'sine',
        duration = 0.15,
        delay = 0,
        gain = 1
    } = {}) {
        const ctx = this.ensureContext();
        if (!ctx) return false;

        try {
            const now = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const amp = ctx.createGain();
            const peak = Math.max(0.0001, this.masterVolume * gain);
            const output = this.masterGain || ctx.destination;

            osc.type = type;
            osc.frequency.setValueAtTime(Math.max(20, freq), now);
            if (typeof endFreq === 'number' && endFreq > 0) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
            }

            amp.gain.setValueAtTime(0.0001, now);
            amp.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, duration * 0.25));
            amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(amp);
            amp.connect(output);

            osc.onended = () => {
                try {
                    if (typeof osc.disconnect === 'function') osc.disconnect();
                } catch (_err) {
                    // Ignore already-disconnected nodes
                }
                try {
                    if (typeof amp.disconnect === 'function') amp.disconnect();
                } catch (_err) {
                    // Ignore already-disconnected nodes
                }
            };

            osc.start(now);
            osc.stop(now + duration + 0.02);
            return true;
        } catch (_err) {
            return false;
        }
    }

    playNoiseBurst({ duration = 0.08, delay = 0, gain = 0.6, highpass = 600 } = {}) {
        const ctx = this.ensureContext();
        if (!ctx || typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
            return false;
        }

        try {
            const sampleRate = ctx.sampleRate || 44100;
            const length = Math.max(1, Math.floor(sampleRate * duration));
            const buffer = ctx.createBuffer(1, length, sampleRate);
            const channel = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                channel[i] = (Math.random() * 2 - 1) * (1 - i / length);
            }

            const now = ctx.currentTime + delay;
            const src = ctx.createBufferSource();
            src.buffer = buffer;

            const amp = ctx.createGain();
            const peak = Math.max(0.0001, this.masterVolume * gain);
            const output = this.masterGain || ctx.destination;
            // A buffer can start just before the first scheduled envelope
            // sample. Initialize the node to the intended noise level.
            amp.gain.value = peak;
            amp.gain.setValueAtTime(peak, now);
            amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            let filter = null;
            if (typeof ctx.createBiquadFilter === 'function') {
                filter = ctx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.setValueAtTime(highpass, now);
                src.connect(filter);
                filter.connect(amp);
            } else {
                src.connect(amp);
            }

            amp.connect(output);

            src.onended = () => {
                try {
                    if (typeof src.disconnect === 'function') src.disconnect();
                } catch (_err) {
                    // Ignore already-disconnected nodes
                }
                try {
                    if (filter && typeof filter.disconnect === 'function') filter.disconnect();
                } catch (_err) {
                    // Ignore already-disconnected nodes
                }
                try {
                    if (typeof amp.disconnect === 'function') amp.disconnect();
                } catch (_err) {
                    // Ignore already-disconnected nodes
                }
            };

            src.start(now);
            src.stop(now + duration + 0.01);
            return true;
        } catch (_err) {
            return false;
        }
    }

    // Bet / UI click
    playClick() {
        return this.playTone({ freq: 720, endFreq: 480, type: 'triangle', duration: 0.055, gain: 0.55 });
    }

    // A ringside bell has several inharmonic modes. The slight beating
    // between the first two partials is audible through the backing track.
    detail(cue) {
        if (!this.muted && this.ensureContext()) {
            this.foley?.play(cue, this.masterVolume / 0.132);
        }
    }

    bell() {
        this.detail('bell');
        let played = false;
        for (const [freq, gain, duration] of [
            [764, .42, 1.46], [771, .21, 1.14], [1577, .22, .83],
            [2304, .19, .55], [3511, .12, .26], [4492, .05, .19]
        ]) {
            if (this.playTone({ freq, gain, duration })) played = true;
        }
        this.playTone({ freq: 440, endFreq: 105, type: 'triangle', gain: .7, duration: .085 });
        return played;
    }

    turnPage() {
        this.detail('page');
        this.playTone({ freq: 218, endFreq: 63, type: 'triangle', duration: .106, gain: .56 });
        this.playTone({ freq: 1200, endFreq: 335, type: 'triangle', duration: .045, delay: .029, gain: .22 });
    }

    // Coin / wager / heal confirmation
    playCoin() {
        this.detail('coin');
        const a = this.playTone({ freq: 880, endFreq: 920, type: 'sine', duration: 0.07, delay: 0, gain: 0.6 });
        const b = this.playTone({ freq: 1318.5, endFreq: 1360, type: 'triangle', duration: 0.11, delay: 0.055, gain: 0.65 });
        return a || b;
    }

    // Breed / hatch chime
    playBreed() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        let played = false;
        notes.forEach((freq, i) => {
            if (this.playTone({
                freq,
                type: i === notes.length - 1 ? 'triangle' : 'sine',
                duration: i === notes.length - 1 ? 0.28 : 0.14,
                delay: i * 0.075,
                gain: 0.75
            })) {
                played = true;
            }
        });
        return played;
    }

    // Mutation zap (triggered on CRISPR mutation roll)
    playMutation() {
        const a = this.playTone({ freq: 240, endFreq: 1280, type: 'sawtooth', duration: 0.14, delay: 0, gain: 0.55 });
        const b = this.playTone({ freq: 1480, endFreq: 380, type: 'square', duration: 0.18, delay: 0.11, gain: 0.45 });
        const c = this.playTone({ freq: 920, endFreq: 1760, type: 'triangle', duration: 0.16, delay: 0.22, gain: 0.5 });
        return a || b || c;
    }

    // Arena hit / crit impact
    playHit(isCrit = false) {
        this.detail(isCrit ? 'heavy' : 'jab');
        if (isCrit) {
            const sub = this.playTone({ freq: 145, endFreq: 39, type: 'sine', duration: .32, gain: 1.24 });
            this.playTone({ freq: 316, endFreq: 104, type: 'triangle', duration: .185, gain: .78 });
            this.playTone({ freq: 88, endFreq: 54, delay: .055, duration: .19, gain: .53 });
            const crunch = this.playTone({ freq: 1040, endFreq: 215, type: 'sawtooth', duration: .076, delay: .007, gain: .4 });
            const noise = this.playNoiseBurst({ duration: 0.092, gain: 0.61, highpass: 900 });
            return sub || crunch || noise;
        }
        // Keep the jab above the 51 Hz kick. A short, higher scrape follows
        // the initial crack, while heavies still have a sub-bass tail.
        const thud = this.playTone({ freq: 267, endFreq: 104, type: 'sine', duration: .127, gain: .97 });
        this.playTone({ freq: 1320, endFreq: 320, type: 'triangle', duration: .062, gain: .54 });
        const snap = this.playNoiseBurst({ duration: 0.055, gain: 0.59, highpass: 1630 });
        return thud || snap;
    }

    // Coach adrenaline surge
    playAdrenaline() {
        const a = this.playTone({ freq: 330, endFreq: 880, type: 'sawtooth', duration: 0.18, delay: 0, gain: 0.55 });
        const b = this.playTone({ freq: 660, endFreq: 1320, type: 'triangle', duration: 0.22, delay: 0.09, gain: 0.6 });
        return a || b;
    }

    // Victory fanfare
    playVictory() {
        const notes = [
            { freq: 523.25, delay: 0, duration: 0.14 },
            { freq: 659.25, delay: 0.11, duration: 0.14 },
            { freq: 783.99, delay: 0.22, duration: 0.16 },
            { freq: 1046.5, delay: 0.35, duration: 0.42 }
        ];
        let played = false;
        notes.forEach((n, idx) => {
            if (this.playTone({
                freq: n.freq,
                type: idx === notes.length - 1 ? 'triangle' : 'square',
                duration: n.duration,
                delay: n.delay,
                gain: idx === notes.length - 1 ? 0.75 : 0.45
            })) {
                played = true;
            }
        });
        return played;
    }

    // Defeat tone
    playDefeat() {
        const notes = [
            { freq: 349.23, delay: 0, duration: 0.18 },
            { freq: 311.13, delay: 0.16, duration: 0.18 },
            { freq: 261.63, delay: 0.32, duration: 0.2 },
            { freq: 196.0, delay: 0.48, duration: 0.38 }
        ];
        let played = false;
        notes.forEach(n => {
            if (this.playTone({
                freq: n.freq,
                endFreq: n.freq * 0.94,
                type: 'sawtooth',
                duration: n.duration,
                delay: n.delay,
                gain: 0.4
            })) {
                played = true;
            }
        });
        return played;
    }
}

if (typeof window !== 'undefined') {
    window.SoundEngine = SoundEngine;
    window.AudioEngine = new SoundEngine();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SoundEngine };
}
