let ctx: AudioContext | undefined
let noise: AudioBuffer | undefined
let muted = false

export const setMuted = (value: boolean) => (muted = value)

type Voice = { f: number; gain: number; decay: number; delay?: number; tone?: boolean; pan?: number }

function play(voices: Voice[]) {
  if (muted) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate / 10, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  for (const { f, gain, decay, delay = 0, tone, pan = 0 } of voices) {
    const at = ctx.currentTime + delay
    const level = ctx.createGain()
    const panner = ctx.createStereoPanner()
    panner.pan.value = Math.max(-0.7, Math.min(0.7, pan))
    level.gain.setValueAtTime(gain, at)
    level.gain.exponentialRampToValueAtTime(0.0001, at + decay)
    level.connect(panner).connect(ctx.destination)
    if (tone) {
      const osc = ctx.createOscillator()
      osc.frequency.value = f
      osc.connect(level)
      osc.start(at)
      osc.stop(at + decay)
    } else {
      const source = ctx.createBufferSource()
      const filter = ctx.createBiquadFilter()
      source.buffer = noise
      filter.type = 'bandpass'
      filter.frequency.value = f
      filter.Q.value = 3
      source.connect(filter).connect(level)
      source.start(at, 0, decay)
    }
  }
}

export const sounds = {
  open: () =>
    play([
      { f: 1500, gain: 0.25, decay: 0.02 },
      { f: 130, gain: 0.16, decay: 0.12, tone: true },
    ]),
  /** Crossing onto a tile; rarer rings sound higher and lighter. */
  tick: (ring: number, pan: number) => play([{ f: 2000 + ring * 900, gain: 0.32 - ring * 0.05, decay: 0.014, pan }]),
  /** Back over the character itself. */
  home: () => play([{ f: 1100, gain: 0.2, decay: 0.016 }]),
  choose: (pan: number) =>
    play([
      { f: 2200, gain: 0.35, decay: 0.016, pan },
      { f: 3200, gain: 0.25, decay: 0.016, delay: 0.03, pan },
      { f: 392, gain: 0.07, decay: 0.45, delay: 0.03, tone: true, pan },
    ]),
  close: () => play([{ f: 900, gain: 0.18, decay: 0.02 }]),
}
