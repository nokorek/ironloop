import type { Workout } from '../types'
import { fmtDate, fmtLong, fmtSet, fmtVol, workoutSets, workoutVolume, prValueText, PR_LABEL, type PRKind } from './calc'
import { getExercise } from './store'

interface PR { exercise: { name: string; id: string }; kind: PRKind; value: number }

/** Draws the workout summary as a shareable PNG (no external libs). */
export function summaryCanvas(w: Workout, prs: PR[]): HTMLCanvasElement {
  const lines = w.exercises.length
  const H = 520 + (prs.length ? 90 + Math.min(prs.length, 5) * 46 : 0) + lines * 62 + 100
  const W = 1080
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, '#0f2a22'); grad.addColorStop(0.55, '#10151c'); grad.addColorStop(1, '#1d1730')
  g.fillStyle = grad; g.fillRect(0, 0, W, H)
  const F = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  const t = (s: string, x: number, y: number, size: number, color = '#eef1f6', weight = 700, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y)
  }
  // logo: tiny infinity loop
  g.strokeStyle = '#7cf5c0'; g.lineWidth = 12; g.lineCap = 'round'
  g.beginPath(); g.moveTo(96, 92)
  g.bezierCurveTo(70, 50, 24, 50, 24, 92); g.bezierCurveTo(24, 134, 70, 134, 96, 92)
  g.bezierCurveTo(122, 50, 168, 50, 168, 92); g.bezierCurveTo(168, 134, 122, 134, 96, 92); g.stroke()
  t('IRONLOOP', 196, 106, 40, '#7cf5c0', 900)
  t(fmtDate(w.start, true), W - 60, 104, 30, '#8b95a7', 600, 'right')
  t(w.name, 60, 230, 76, '#eef1f6', 900)
  const dur = ((w.end ?? Date.now()) - w.start) / 1000
  const stats: [string, string][] = [['TIME', fmtLong(dur)], ['VOLUME', fmtVol(workoutVolume(w))], ['SETS', String(workoutSets(w))]]
  stats.forEach(([k, v], i) => {
    const x = 60 + i * 335
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.roundRect(x, 290, 310, 150, 26); g.fill()
    t(v, x + 28, 372, 56, '#eef1f6', 850); t(k, x + 28, 416, 24, '#8b95a7', 700)
  })
  let y = 520
  if (prs.length) {
    t('🏆 NEW PERSONAL RECORDS', 60, y, 30, '#ffb454', 850); y += 20
    prs.slice(0, 5).forEach((p) => { y += 46; t(`${p.exercise.name} · ${PR_LABEL[p.kind]}`, 60, y, 30, '#ffe6b0', 650); const ex = getExercise(p.exercise.id); if (ex) t(prValueText(ex, p.kind, p.value), W - 60, y, 30, '#ffb454', 800, 'right') })
    y += 70
  }
  w.exercises.forEach((we) => {
    const ex = getExercise(we.exerciseId)
    if (!ex) return
    const work = we.sets.filter((s) => s.type !== 'warmup')
    const best = [...work].sort((a, b) => (b.weight ?? 0) * (b.reps ?? 1) - (a.weight ?? 0) * (a.reps ?? 1))[0] ?? we.sets[0]
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, y + 14, W - 120, 2)
    t(`${work.length} × ${ex.name}`, 60, y + 56, 33, '#eef1f6', 700)
    t(best ? fmtSet(ex, best) : '', W - 60, y + 56, 30, '#8b95a7', 650, 'right')
    y += 62
  })
  t('Your data stays on your phone', W / 2, H - 40, 24, '#586274', 600, 'center')
  return c
}

export async function saveSummaryImage(w: Workout, prs: PR[]) {
  const c = summaryCanvas(w, prs)
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/png'))
  if (!blob) return false
  const file = new File([blob], `ironloop-${w.name.replace(/\W+/g, '-').toLowerCase()}.png`, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: w.name }); return true } catch { /* user cancelled -> fall through to download */ }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = file.name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return true
}
