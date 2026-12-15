const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { SoundEngine } = require('../audio.js');

function createMockAudioContext(initialState = 'suspended') {
    let oscillatorCount = 0;
    let bufferSourceCount = 0;
    let resumeCount = 0;
    const oscillators = [];
    const bufferSources = [];
    const gainNodes = [];
    const filterNodes = [];

    const ctx = {
        state: initialState,
        currentTime: 0,
        sampleRate: 44100,
        destination: { _isDestination: true },
        resume() {
            resumeCount += 1;
            ctx.state = 'running';
            return Promise.resolve();
        },
        createOscillator() {
            oscillatorCount += 1;
            const node = {
                type: 'sine',
                frequency: {
                    setValueAtTime() {},
                    exponentialRampToValueAtTime() {}
                },
                connectedTo: [],
                disconnected: false,
                onended: null,
                connect(target) { this.connectedTo.push(target); },
                disconnect() { this.disconnected = true; },
                start() {},
                stop() {}
            };
            oscillators.push(node);
            return node;
        },
        createGain() {
            const node = {
                gain: {
                    value: 1,
                    setValueAtTime(val) { this.value = val; },
                    linearRampToValueAtTime() {},
                    exponentialRampToValueAtTime() {}
                },
                connectedTo: [],
                disconnected: false,
                connect(target) { this.connectedTo.push(target); },
                disconnect() { this.disconnected = true; }
            };
            gainNodes.push(node);
            return node;
        },
        createBuffer(_channels, length) {
            return {
                getChannelData: () => new Float32Array(length)
            };
        },
        createBufferSource() {
            bufferSourceCount += 1;
            const node = {
                buffer: null,
                connectedTo: [],
                disconnected: false,
                onended: null,
                connect(target) { this.connectedTo.push(target); },
                disconnect() { this.disconnected = true; },
                start() {},
                stop() {}
            };
            bufferSources.push(node);
            return node;
        },
        createBiquadFilter() {
            const node = {
                type: 'highpass',
                frequency: { setValueAtTime() {} },
                connectedTo: [],
                disconnected: false,
                connect(target) { this.connectedTo.push(target); },
                disconnect() { this.disconnected = true; }
            };
            filterNodes.push(node);
            return node;
        },
        _stats: () => ({
            oscillatorCount,
            bufferSourceCount,
            resumed: resumeCount > 0,
            resumeCount,
            oscillators,
            bufferSources,
            gainNodes,
            filterNodes
        })
    };

    return ctx;
}

describe('Audio: Procedural Web Audio SoundEngine', () => {
    it('lazily creates and resumes AudioContext only on first unmuted sound', () => {
        let factoryCalls = 0;
        let mockCtx = null;

        const engine = new SoundEngine({
            audioContextFactory: () => {
                factoryCalls += 1;
                mockCtx = createMockAudioContext();
                return mockCtx;
            }
        });

        // Not initialized on construction
        assert.equal(factoryCalls, 0);
        assert.equal(engine.ctx, null);

        // Muted calls do not initialize AudioContext
        engine.setMuted(true);
        assert.equal(engine.playBreed(), false);
        assert.equal(factoryCalls, 0);

        // Unmuting and playing lazily creates & resumes AudioContext
        engine.setMuted(false);
        assert.equal(engine.playBreed(), true);
        assert.equal(factoryCalls, 1);
        assert.equal(mockCtx._stats().resumed, true);
        assert.ok(mockCtx._stats().oscillatorCount >= 4);
    });

    it('sets the noise amplitude before scheduling a delayed envelope', () => {
        const ctx = createMockAudioContext('running');
        const engine = new SoundEngine({ masterVolume: 0.14, audioContextFactory: () => ctx });
        engine.ensureContext();
        // Scheduling a gain in the future leaves its current value unchanged.
        const makeGain = ctx.createGain;
        let initial;
        ctx.createGain = () => {
            const node = makeGain();
            node.gain.setValueAtTime = function (value, when) {
                initial = [this.value, value, when];
            };
            return node;
        };
        assert.equal(engine.playNoiseBurst({ delay: 0.1, gain: 0.5 }), true);
        assert.deepEqual(initial, [0.07, 0.07, 0.1]);
    });

    it('plays all procedural SFX cleanly and respects mute toggle', () => {
        const mockCtx = createMockAudioContext();
        const engine = new SoundEngine({
            audioContextFactory: () => mockCtx
        });

        assert.equal(engine.playClick(), true);
        assert.equal(engine.playCoin(), true);
        assert.equal(engine.bell(), true);
        engine.turnPage();
        assert.equal(engine.playMutation(), true);
        assert.equal(engine.playHit(false), true);
        assert.equal(engine.playHit(true), true);
        assert.equal(engine.playAdrenaline(), true);
        assert.equal(engine.playVictory(), true);
        assert.equal(engine.playDefeat(), true);

        const beforeMute = mockCtx._stats().oscillatorCount;
        assert.ok(beforeMute > 10);
        assert.ok(mockCtx._stats().bufferSourceCount >= 2);

        assert.equal(engine.toggleMute(), true);
        assert.equal(engine.playHit(true), false);
        assert.equal(engine.bell(), false);
        assert.equal(mockCtx._stats().oscillatorCount, beforeMute);
    });

    it('degrades silently when Web Audio API is unavailable', () => {
        const engine = new SoundEngine();
        assert.equal('noiseBuffer' in engine, false);
        assert.doesNotThrow(() => {
            assert.equal(engine.playBreed(), false);
            assert.equal(engine.playHit(true), false);
            assert.equal(engine.playVictory(), false);
        });
    });

    it('routes tones and noise through shared masterGain and mutes/unmutes immediately', () => {
        const mockCtx = createMockAudioContext('running');
        const engine = new SoundEngine({
            audioContextFactory: () => mockCtx
        });

        assert.equal(engine.playTone({ freq: 440, duration: 0.1 }), true);
        assert.equal(engine.playNoiseBurst({ duration: 0.08 }), true);

        assert.ok(engine.masterGain);
        assert.equal(engine.masterGain.gain.value, 1);
        assert.deepEqual(engine.masterGain.connectedTo, [mockCtx.destination]);

        // Both tone amp and noise amp route into masterGain (not directly to destination)
        const stats = mockCtx._stats();
        const childGains = stats.gainNodes.filter(g => g !== engine.masterGain);
        assert.equal(childGains.length, 2);
        for (const amp of childGains) {
            assert.deepEqual(amp.connectedTo, [engine.masterGain]);
        }

        // Immediate mute silences masterGain to 0; unmute restores to 1
        engine.setMuted(true);
        assert.equal(engine.masterGain.gain.value, 0);
        engine.setMuted(false);
        assert.equal(engine.masterGain.gain.value, 1);
        engine.toggleMute();
        assert.equal(engine.masterGain.gain.value, 0);
        engine.toggleMute();
        assert.equal(engine.masterGain.gain.value, 1);
    });

    it('disconnects audio nodes cleanly in onended callbacks', () => {
        const mockCtx = createMockAudioContext('running');
        const engine = new SoundEngine({
            audioContextFactory: () => mockCtx
        });

        assert.equal(engine.playTone({ freq: 520, duration: 0.1 }), true);
        assert.equal(engine.playNoiseBurst({ duration: 0.08 }), true);

        const stats = mockCtx._stats();
        const osc = stats.oscillators[0];
        const src = stats.bufferSources[0];
        const filter = stats.filterNodes[0];
        const [toneAmp, noiseAmp] = stats.gainNodes.filter(g => g !== engine.masterGain);

        assert.equal(typeof osc.onended, 'function');
        assert.equal(typeof src.onended, 'function');

        // Trigger onended for tone
        osc.onended();
        assert.equal(osc.disconnected, true);
        assert.equal(toneAmp.disconnected, true);

        // Trigger onended for noise burst (even if src.disconnect throws, filter and amp still disconnect)
        src.disconnect = () => { throw new Error('already disconnected'); };
        assert.doesNotThrow(() => src.onended());
        assert.equal(filter.disconnected, true);
        assert.equal(noiseAmp.disconnected, true);
    });

    it('resumes AudioContext when state is iOS interrupted', () => {
        const mockCtx = createMockAudioContext('interrupted');
        const engine = new SoundEngine({
            audioContextFactory: () => mockCtx
        });

        assert.equal(engine.playClick(), true);
        assert.equal(mockCtx._stats().resumeCount, 1);
        assert.equal(mockCtx.state, 'running');

        // Simulate subsequent iOS background interruption
        mockCtx.state = 'interrupted';
        assert.equal(engine.playCoin(), true);
        assert.equal(mockCtx._stats().resumeCount, 2);
        assert.equal(mockCtx.state, 'running');
    });
});
