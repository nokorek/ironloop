import { useState } from 'react'
import { PLATES, num, platesPerSide, roundTo, warmupSets } from '../lib/calc'
import { updateSettings, useStore } from '../lib/store'
import { NumInput, Sheet, Top } from '../ui/common'

const PCOL: Record<number, string> = { 25: '#ff6b6b', 20: '#6aa8ff', 15: '#ffd45c', 10: '#7cf5c0', 5: '#f0f0f0', 2.5: '#b08cff', 1.25: '#a3b1c2' }
const PH = (p: number) => 30 + p * 2.2

export function PlateCalc({ initial }: { initial?: number }) {
  const { settings } = useStore()
  const [target, setTarget] = useState<number | undefined>(initial ?? 60)
  const t = target ?? 0
  const r = platesPerSide(t, settings.bar)
  return (
    <div>
      <div className="row">
        <div className="grow">
          <label className="lbl" style={{ marginTop: 0 }}>Target weight (kg)</label>
          <NumInput className="field" value={target} onChange={setTarget} placeholder="60" />
        </div>
        <div style={{ width: 110 }}>
          <label className="lbl" style={{ marginTop: 0 }}>Bar (kg)</label>
          <NumInput className="field" value={settings.bar} onChange={(v) => v && updateSettings({ bar: v })} />
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        {[-5, -2.5, 2.5, 5].map((d) => <button key={d} className="btn small grow" onClick={() => setTarget(Math.max(0, t + d))}>{d > 0 ? '+' : ''}{d}</button>)}
      </div>
      <div className="card" style={{ marginTop: 14, background: 'var(--card2)' }}>
        {r.tooLight ? <p className="mute">Lighter than the bar ({num(settings.bar)} kg).</p> : (
          <>
            <div className="mute small">Per side</div>
            <div className="row" style={{ alignItems: 'center', margin: '10px 0', minHeight: 100 }}>
              <div style={{ width: 22, height: 14, background: '#8b95a7', borderRadius: 3 }} />
              {r.perSide.map((p, i) => <div key={i} className="plate" style={{ width: 22, height: PH(p), background: PCOL[p] ?? '#999' }}>{p}</div>)}
              <div style={{ flex: 1, height: 14, background: '#8b95a7', borderRadius: 3, minWidth: 20 }} />
            </div>
            <div style={{ fontWeight: 750, fontSize: 18 }}>{r.perSide.length ? r.perSide.join(' + ') + ' kg' : 'Just the bar'}</div>
            {r.left > 0 && <div className="small" style={{ color: 'var(--accent2)', marginTop: 6 }}>Cannot make exactly {num(t)} kg - {num(r.left)} kg short with your plates. Try {num(t - r.left)} kg.</div>}
          </>
        )}
        <div className="tiny mute" style={{ marginTop: 10 }}>Plates: {PLATES.join(', ')} kg</div>
      </div>
    </div>
  )
}

export function WarmupCalc({ initial, onAdd }: { initial?: number; onAdd?: (sets: { weight: number; reps: number }[]) => void }) {
  const { settings } = useStore()
  const [w, setW] = useState<number | undefined>(initial)
  const sets = w ? warmupSets(roundTo(w), settings.bar) : []
  return (
    <div>
      <label className="lbl" style={{ marginTop: 0 }}>First working weight (kg)</label>
      <NumInput className="field" value={w} onChange={setW} placeholder="e.g. 60" />
      <div className="card" style={{ marginTop: 12, background: 'var(--card2)' }}>
        {sets.length ? sets.map((s, i) => (
          <div key={i} className="kv"><span>Warm-up {i + 1}</span><b>{num(s.weight)} kg × {s.reps}</b></div>
        )) : <p className="mute">{w ? 'Weight is too light to need a warm-up - do a couple of easy reps.' : 'Enter your first working weight.'}</p>}
        {sets.length > 0 && <div className="tiny mute" style={{ marginTop: 8 }}>Rest only 30–60 s between warm-up sets. Keep them easy, they are not for fatigue.</div>}
      </div>
      {onAdd && sets.length > 0 && <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => onAdd(sets)}>Add these sets to my workout</button>}
    </div>
  )
}

export function ToolsSheet({ onClose, weight, tab = 'plates', onAddWarmups }: {
  onClose: () => void; weight?: number; tab?: 'plates' | 'warmup'; onAddWarmups?: (s: { weight: number; reps: number }[]) => void
}) {
  const [t, setT] = useState(tab)
  return (
    <Sheet onClose={onClose}>
      <div className="chips">
        <button className={'chip ' + (t === 'plates' ? 'on' : '')} onClick={() => setT('plates')}>Plate calculator</button>
        <button className={'chip ' + (t === 'warmup' ? 'on' : '')} onClick={() => setT('warmup')}>Warm-up calculator</button>
      </div>
      {t === 'plates' ? <PlateCalc initial={weight} /> : <WarmupCalc initial={weight} onAdd={onAddWarmups && ((s) => { onAddWarmups(s); onClose() })} />}
    </Sheet>
  )
}

export function ToolsPage() {
  const [t, setT] = useState<'plates' | 'warmup'>('plates')
  return (
    <div className="page">
      <Top title="Gym tools" backTo="/me" />
      <div className="chips">
        <button className={'chip ' + (t === 'plates' ? 'on' : '')} onClick={() => setT('plates')}>Plate calculator</button>
        <button className={'chip ' + (t === 'warmup' ? 'on' : '')} onClick={() => setT('warmup')}>Warm-up calculator</button>
      </div>
      <div className="card">{t === 'plates' ? <PlateCalc /> : <WarmupCalc />}</div>
    </div>
  )
}
