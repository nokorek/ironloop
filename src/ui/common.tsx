import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Muscle } from '../types'

// ---------- router (hash based so it works on GitHub Pages) ----------
export function useRoute() {
  const [h, setH] = useState(() => location.hash.slice(1) || '/')
  useEffect(() => {
    const f = () => setH(location.hash.slice(1) || '/')
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return h.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent)
}
export const go = (path: string) => { location.hash = path }
export const back = (fallback = '/') => (history.length > 1 ? history.back() : go(fallback))

export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return n
}

// ---------- icons ----------
const P: Record<string, string> = {
  home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  cal: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
  dumb: 'M6 7v10 M18 7v10 M3 10v4 M21 10v4 M6 12h12',
  chart: 'M4 20V10 M10 20V4 M16 20v-8 M22 20H2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 4-6 8-6s8 2 8 6',
  plus: 'M12 5v14 M5 12h14', check: 'M5 13l4 4L19 7', x: 'M6 6l12 12 M18 6L6 18',
  chev: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6', down: 'M6 9l6 6 6-6',
  trash: 'M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13', more: 'M12 6h.01 M12 12h.01 M12 18h.01',
  timer: 'M12 8v5l3 2 M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M9 2h6',
  edit: 'M4 20h4L19 9l-4-4L4 16z', copy: 'M9 9h11v11H9z M5 15V4h11', dl: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
}
export const Ic = ({ n, s = 22, w = 2 }: { n: keyof typeof P | string; s?: number; w?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === 'more' ? 3.4 : w} strokeLinecap="round" strokeLinejoin="round">
    {P[n].split(' M').map((d, i) => <path key={i} d={(i ? 'M' : '') + d} />)}
  </svg>
)

// ---------- toasts ----------
interface T { id: number; text: string; kind?: 'pr' }
let push: (t: Omit<T, 'id'>) => void = () => {}
export const toast = (text: string, kind?: 'pr') => push({ text, kind })
export function Toasts() {
  const [list, setList] = useState<T[]>([])
  useEffect(() => {
    push = (t) => {
      const id = Math.random()
      setList((l) => [...l.slice(-2), { ...t, id }])
      setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.kind === 'pr' ? 4200 : 2400)
    }
  }, [])
  return <div className="toasts">{list.map((t) => <div key={t.id} className={'toast ' + (t.kind ?? '')}>{t.text}</div>)}</div>
}

// ---------- sheet / dialog ----------
export function Sheet({ title, onClose, children }: { title?: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  )
}
export function Dialog({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return <div className="scrim mid" onClick={onClose}><div className="dlg" onClick={(e) => e.stopPropagation()}>{children}</div></div>
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button className={'sw ' + (on ? 'on' : '')} role="switch" aria-checked={on} onClick={() => onChange(!on)} />
}

export function Top({ title, backTo, right }: { title: string; backTo?: string; right?: ReactNode }) {
  return (
    <div className="top">
      {backTo != null && <button className="back" aria-label="Back" onClick={() => back(backTo)}><Ic n="left" /></button>}
      <h1 className="ell">{title}</h1>
      {right}
    </div>
  )
}

/** Numeric text input that keeps what you type but reports a number. */
export function NumInput({ value, onChange, placeholder, className = 'num', max, label }: {
  value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string; className?: string; max?: number; label?: string
}) {
  const [txt, setTxt] = useState(value == null ? '' : String(+value.toFixed(3)))
  const focus = useRef(false)
  useEffect(() => { if (!focus.current) setTxt(value == null ? '' : String(+value.toFixed(3))) }, [value])
  return (
    <input
      className={className} inputMode="decimal" value={txt} placeholder={placeholder} aria-label={label}
      onFocus={(e) => { focus.current = true; e.target.select() }}
      onBlur={() => { focus.current = false; setTxt(value == null ? '' : String(+value.toFixed(3))) }}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.')
        if (!/^\d*\.?\d*$/.test(t)) return
        setTxt(t)
        if (t === '' || t === '.') return onChange(undefined)
        const n = parseFloat(t)
        onChange(max != null ? Math.min(max, n) : n)
      }}
    />
  )
}

// ---------- charts ----------
export function LineChart({ points, fmt = (v: number) => String(+v.toFixed(1)), color = 'var(--accent)' }: {
  points: { x: number; y: number }[]; fmt?: (v: number) => string; color?: string
}) {
  const [sel, setSel] = useState<number | null>(null)
  if (points.length === 0) return <div className="empty">No data yet.</div>
  const W = 320, H = 170, L = 34, R = 10, T = 12, B = 22
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y)
  const x0 = Math.min(...xs), x1 = Math.max(...xs)
  let y0 = Math.min(...ys), y1 = Math.max(...ys)
  const padY = (y1 - y0) * 0.15 || Math.abs(y1) * 0.1 || 1
  y0 -= padY; y1 += padY
  const X = (x: number) => L + (x1 === x0 ? (W - L - R) / 2 : ((x - x0) / (x1 - x0)) * (W - L - R))
  const Y = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('')
  const d = (t: number) => { const D = new Date(t); return `${D.getDate()}/${D.getMonth() + 1}` }
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let best = 0, bd = Infinity
    points.forEach((p, i) => { const dd = Math.abs(X(p.x) - px); if (dd < bd) { bd = dd; best = i } })
    setSel(best)
  }
  const cur = sel != null ? points[Math.min(sel, points.length - 1)] : points[points.length - 1]
  return (
    <div>
      <div className="tip">{fmt(cur.y)} <span className="mute small">· {new Date(cur.x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })}</span></div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} onPointerDown={pick} onPointerMove={(e) => e.buttons && pick(e)}>
        {[0, 0.5, 1].map((t) => {
          const v = y0 + (y1 - y0) * t
          return <g key={t}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="#272f3c" /><text x={L - 4} y={Y(v) + 3} textAnchor="end">{fmt(v).replace(/ .*/, '')}</text></g>
        })}
        <text x={L} y={H - 6}>{d(x0)}</text><text x={W - R} y={H - 6} textAnchor="end">{d(x1)}</text>
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.length < 60 && points.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={p === cur ? 5 : 2.8} fill={p === cur ? '#fff' : color} />)}
      </svg>
    </div>
  )
}

export function BarChart({ data, fmt = (v: number) => String(Math.round(v)), color = 'var(--accent)' }: {
  data: { label: string; value: number }[]; fmt?: (v: number) => string; color?: string
}) {
  const [sel, setSel] = useState<number | null>(null)
  const W = 320, H = 150, B = 20, T = 8
  const max = Math.max(1, ...data.map((d) => d.value))
  const bw = (W - 8) / data.length
  const cur = sel != null ? data[sel] : null
  return (
    <div>
      <div className="tip">{cur ? <>{fmt(cur.value)} <span className="mute small">· {cur.label}</span></> : <span className="mute small">Tap a bar</span>}</div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
        {data.map((d, i) => {
          const h = (d.value / max) * (H - B - T)
          return (
            <g key={i} onClick={() => setSel(i)}>
              <rect x={4 + i * bw} y={0} width={bw} height={H} fill="transparent" />
              <rect x={4 + i * bw + bw * 0.15} y={H - B - h} width={bw * 0.7} height={Math.max(h, d.value ? 2 : 0)} rx="3" fill={color} opacity={sel == null || sel === i ? 1 : 0.4} />
              {(data.length <= 8 || i % Math.ceil(data.length / 6) === 0) && <text x={4 + i * bw + bw / 2} y={H - 6} textAnchor="middle">{d.label}</text>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0)
  if (!total) return <div className="empty">No sets logged in this period.</div>
  const R = 52, C = 2 * Math.PI * R
  let off = 0
  return (
    <div className="row" style={{ alignItems: 'center' }}>
      <svg width="150" height="150" viewBox="0 0 150 150" style={{ flex: 'none' }}>
        <g transform="rotate(-90 75 75)">
          {parts.map((p) => {
            const len = (p.value / total) * C
            const el = <circle key={p.label} cx="75" cy="75" r={R} fill="none" stroke={p.color} strokeWidth="26" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />
            off += len
            return el
          })}
        </g>
        <text x="75" y="80" textAnchor="middle" fill="#eef1f6" fontSize="17" fontWeight="800">{Math.round(total)}</text>
        <text x="75" y="94" textAnchor="middle" fill="#8b95a7" fontSize="9">sets</text>
      </svg>
      <div className="grow small" style={{ display: 'grid', gap: 4 }}>
        {parts.map((p) => (
          <div key={p.label} className="row" style={{ gap: 8 }}>
            <i style={{ width: 10, height: 10, borderRadius: 3, background: p.color, flex: 'none' }} />
            <span className="grow ell">{p.label}</span><b>{Math.round((p.value / total) * 100)}%</b>
          </div>
        ))}
      </div>
    </div>
  )
}

export const PALETTE = ['#7cf5c0', '#6aa8ff', '#ffb454', '#b08cff', '#ff6b9a', '#5fd7e8', '#e6e36a', '#ff8e6b', '#8fe36a', '#c4a3ff', '#6bd1ff', '#ffa6c9', '#a3b1c2', '#d4d86a']

// ---------- body heatmap (front + back) ----------
const BODY: { m: Muscle; side: 'f' | 'b'; d: string }[] = [
  // front
  { m: 'shoulders', side: 'f', d: 'M62 52c-10 2-17 9-17 20l8 4c1-8 5-14 13-17z M118 52c10 2 17 9 17 20l-8 4c-1-8-5-14-13-17z' },
  { m: 'chest', side: 'f', d: 'M66 58c8-3 16-2 22 2v22c-8 3-17 1-24-4z M112 58c-8-3-16-2-22 2v22c8 3 17 1 24-4z' },
  { m: 'biceps', side: 'f', d: 'M43 78l9 3-1 22-9-2z M137 78l-9 3 1 22 9-2z' },
  { m: 'forearms', side: 'f', d: 'M40 106l9 2-4 32-8-3z M140 106l-9 2 4 32 8-3z' },
  { m: 'abs', side: 'f', d: 'M76 88h28v50l-14 8-14-8z' },
  { m: 'quads', side: 'f', d: 'M62 150c12-3 20 0 27 4l-3 52-18 2-8-40z M118 150c-12-3-20 0-27 4l3 52 18 2 8-40z' },
  { m: 'calves', side: 'f', d: 'M66 216l17 2-3 52-11-2z M114 216l-17 2 3 52 11-2z' },
  // back
  { m: 'traps', side: 'b', d: 'M290 42c-12 2-22 0-30 8l10 12 20 4z M290 42c12 2 22 0 30 8l-10 12-20 4z' },
  { m: 'shoulders', side: 'b', d: 'M250 54c-9 3-15 10-15 20l8 3c1-8 4-13 11-16z M330 54c9 3 15 10 15 20l-8 3c-1-8-4-13-11-16z' },
  { m: 'upperBack', side: 'b', d: 'M268 66l22 4 22-4-6 28-16 4-16-4z' },
  { m: 'lats', side: 'b', d: 'M256 82l12 16 8 26-12 4-12-22z M324 82l-12 16-8 26 12 4 12-22z' },
  { m: 'triceps', side: 'b', d: 'M233 80l9 3-1 22-9-2z M347 80l-9 3 1 22 9-2z' },
  { m: 'forearms', side: 'b', d: 'M230 108l9 2-4 30-8-3z M350 108l-9 2 4 30 8-3z' },
  { m: 'lowerBack', side: 'b', d: 'M276 124h28l-3 22h-22z' },
  { m: 'glutes', side: 'b', d: 'M262 148c10-6 20-4 28 0 8-4 18-6 28 0l-4 24-24 4-24-4z' },
  { m: 'hamstrings', side: 'b', d: 'M258 180l26 2-2 40-20 2z M322 180l-26 2 2 40 20 2z' },
  { m: 'calves', side: 'b', d: 'M262 228l18 2-3 42-12-2z M318 228l-18 2 3 42 12-2z' },
]
const OUTLINE = 'M90 12c-7 0-12 6-12 13s5 13 12 13 12-6 12-13-5-13-12-13z M62 52l-17 14-5 40-8 34 4 6 12-4 10-26 6 24-6 60 10 48 12 22 14-4 6-54 6 54 14 4 12-22 10-48-6-60 6-24 10 26 12 4 4-6-8-34-5-40-17-14-28 4z'
export function BodyMap({ values }: { values: Partial<Record<Muscle, number>> }) {
  const max = Math.max(1, ...Object.values(values).map((v) => v ?? 0))
  const col = (m: Muscle) => {
    const v = (values[m] ?? 0) / max
    if (v <= 0) return '#232b38'
    return `hsl(${160 - v * 130} ${55 + v * 35}% ${30 + v * 28}%)`
  }
  return (
    <svg className="body-svg" viewBox="0 0 380 290">
      <g fill="#1b222d"><path d={OUTLINE} /><path d={OUTLINE} transform="translate(200 0)" /><circle cx="290" cy="25" r="13" /></g>
      {BODY.map((b, i) => <path key={i} className="m" d={b.d} fill={col(b.m)} />)}
      <text x="90" y="284" textAnchor="middle" fill="#8b95a7" fontSize="10">FRONT</text>
      <text x="290" y="284" textAnchor="middle" fill="#8b95a7" fontSize="10">BACK</text>
    </svg>
  )
}

// ---------- install button (PWA) ----------
interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: BIPEvent | null = null
const subs = new Set<() => void>()
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BIPEvent; subs.forEach((f) => f()) })
  addEventListener('appinstalled', () => { deferred = null; subs.forEach((f) => f()) })
}
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function InstallButton({ className = 'chip on' }: { className?: string }) {
  const [, tick] = useState(0)
  const [help, setHelp] = useState(false)
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  if (isStandalone()) return null
  const click = async () => {
    if (deferred) { await deferred.prompt(); await deferred.userChoice; deferred = null; tick((n) => n + 1) } else setHelp(true)
  }
  return (
    <>
      <button className={className} onClick={click}><Ic n="dl" s={18} /> Install app</button>
      {help && (
        <Sheet title="Install Ironloop" onClose={() => setHelp(false)}>
          <p style={{ lineHeight: 1.6 }}>Your browser did not offer the one-tap install yet. Do it by hand:</p>
          <ol style={{ lineHeight: 1.8, paddingLeft: 20 }}>
            <li>Open this page in <b>Chrome</b> (not inside another app).</li>
            <li>Tap the <b>⋮</b> menu at the top right.</li>
            <li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>
          </ol>
          <p className="small mute">Tip: use the app for a few seconds and refresh once, then Chrome usually offers install. Samsung Internet: menu → Add page to → Home screen.</p>
          <button className="btn primary block" onClick={() => setHelp(false)}>OK</button>
        </Sheet>
      )}
    </>
  )
}
