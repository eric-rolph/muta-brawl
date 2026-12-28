;(() => {
// Short stereo effects from the original Signal Arcade sessions. Times are
// seconds in the decoded recording. Each cue has gain, retrigger gap and takes.
const cuts = {
  "jab": [0.187,0.055,[[0.07,0.084937],[0.224938,0.144],[0.438937,0.085958],[0.594896,0.089104]]],
  "heavy": [0.244,0.085,[[0.754,0.150896],[0.974896,0.31],[1.354896,0.31]]],
  "block": [0.181,0.09,[[1.734896,0.117104],[1.922,0.117333],[2.109333,0.103896]]],
  "miss": [0.13,0.12,[[2.283229,0.171583],[2.524812,0.191021],[2.785833,0.201125]]],
  "bell": [0.136,0.64,[[3.056958,0.833063]]],
  "page": [0.105,0.105,[[3.960021,0.151521],[4.181542,0.28],[4.531542,0.227937]]],
  "coin": [0.112,0.09,[[4.829479,0.236437],[5.135917,0.32]]],
  "recover": [0.105,0.22,[[5.525917,0.47],[6.065917,0.47],[6.605917,0.47]]]
}

class Foley {
  constructor(ctx, output) {
    this.ctx = ctx
    this.output = output
    this.active = new Set()
    this.turn = new Map()
    this.last = new Map()
    this.ready = this.load()
  }

  async load() {
    if (!this.ctx.decodeAudioData) return false
    try {
      const res = await fetch('assets/foley-53b5e51957.mp3')
      if (!res.ok) return false
      const buffer = await this.ctx.decodeAudioData(await res.arrayBuffer())
      if (buffer.numberOfChannels !== 2 || buffer.duration < 7.1139) return false
      this.buffer = buffer
      return true
    } catch {
      // Recorded detail is optional. Keep the game's original sound intact.
      return false
    }
  }

  play(id, amount = 1, pan = 0, rate = 1) {
    const ctx = this.ctx
    if (!this.buffer || ctx.state !== 'running' || this.active.size >= 6 ||
        !(amount > 0) || !Object.hasOwn(cuts, id)) return false
    const [level, gap, takes] = cuts[id]
    const now = ctx.currentTime
    if (now - this.last.get(id) < gap) return false

    // Never feed audio choices back into the game's random stream.
    const index = this.turn.get(id) || 0
    const [start, length] = takes[index]
    let src, gain, position
    const release = () => {
      this.active.delete(src)
      src?.disconnect()
      gain?.disconnect()
      position?.disconnect()
    }
    try {
      src = ctx.createBufferSource()
      src.buffer = this.buffer
      src.playbackRate.value = Math.max(0.72, Math.min(1.35, rate))
      gain = ctx.createGain()
      const amplitude = level * Math.min(amount, 1.5)
      gain.gain.value = amplitude
      if (id === 'block') {
        // A second, softer compression inside the guard contact.
        gain.gain.setValueAtTime(amplitude, now)
        gain.gain.linearRampToValueAtTime(amplitude * 0.25, now + 0.026)
        gain.gain.linearRampToValueAtTime(amplitude * 1.12, now + 0.042)
      }
      src.connect(gain)
      if (pan && ctx.createStereoPanner) {
        position = ctx.createStereoPanner()
        position.pan.value = Math.max(-1, Math.min(1, pan))
        gain.connect(position)
      }
      ;(position || gain).connect(this.output)
      src.onended = release
      this.active.add(src)
      src.start(now, start, length)
      this.turn.set(id, (index + 1) % takes.length)
      this.last.set(id, now)
      return true
    } catch {
      release()
      return false
    }
  }

  stop() {
    for (const src of this.active) {
      try { src.stop() } catch {}
      src.onended?.()
    }
    this.last.clear()
  }
}

if (typeof window !== 'undefined') window.RingFoley = Foley
})()
