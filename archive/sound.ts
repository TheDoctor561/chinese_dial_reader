let ctx: AudioContext | undefined

/** Two bamboo tubes knocking together; pitch rises as the story goes on. */
export function clack(step: number) {
  ctx ??= new AudioContext()
  const base = 620 * Math.pow(2, [0, 2, 4, 7, 9, 12][step % 6] / 12)
  for (const [ratio, delay, level] of [[1, 0, 0.22], [2.76, 0, 0.07], [1.5, 0.07, 0.12]]) {
    const at = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = base * ratio
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(level, at + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.28)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.3)
  }
}

export const canSpeak = 'speechSynthesis' in window

export function speak(text: string) {
  const line = new SpeechSynthesisUtterance(text)
  line.lang = 'zh-CN'
  line.rate = 0.8
  speechSynthesis.cancel()
  speechSynthesis.speak(line)
}
