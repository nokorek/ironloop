import { getState } from './store'

export function buzz(pattern: number | number[]) {
  if (getState().settings.vibrate && 'vibrate' in navigator) {
    try { navigator.vibrate(pattern) } catch { /* ignore */ }
  }
}

let ctx: AudioContext | null = null
export function beep(times = 3) {
  if (!getState().settings.sound) return
  try {
    ctx = ctx ?? new AudioContext()
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.25)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.25 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.25 + 0.18)
      o.connect(g); g.connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.25); o.stop(ctx.currentTime + i * 0.25 + 0.2)
    }
  } catch { /* ignore */ }
}
/** Browsers only allow audio after a tap - call this on any set-complete tap. */
export const unlockAudio = () => { try { ctx = ctx ?? new AudioContext(); ctx.resume() } catch { /* ignore */ } }
