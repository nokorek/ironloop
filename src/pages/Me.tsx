import { useRef, useState } from 'react'
import { uid } from '../types'
import { addBody, addImported, deleteBody, importBackup, restoreProgram, updateSettings, useStore, wipeAll } from '../lib/store'
import { backupJSON, bodyCSV, coachSummary, download, importHevy, workoutsCSV } from '../lib/io'
import { dayKey, fmtDate, num, startOfWeek, weekNumber } from '../lib/calc'
import { Ic, LineChart, NumInput, Toggle, Top, go, toast } from '../ui/common'
import { copyText } from './Home'

const Row = ({ icon, title, sub, onClick, right }: { icon?: string; title: string; sub?: string; onClick?: () => void; right?: React.ReactNode }) => (
  <button className="item" onClick={onClick} disabled={!onClick}>
    {icon && <span style={{ fontSize: 22, width: 28, textAlign: 'center' }}>{icon}</span>}
    <div className="grow"><div style={{ fontWeight: 650 }}>{title}</div>{sub && <div className="sub">{sub}</div>}</div>
    {right ?? (onClick && <span className="chev"><Ic n="chev" /></span>)}
  </button>
)

export function MePage() {
  const st = useStore()
  const { settings: s } = st
  const hevyRef = useRef<HTMLInputElement>(null)
  const jsonRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState('')

  const onHevy = async (f?: File) => {
    if (!f) return
    setBusy('Importing…')
    try {
      const r = importHevy(await f.text(), { workouts: st.workouts, custom: st.custom })
      if (r.error) toast(r.error)
      else { await addImported(r.workouts, r.custom); toast(`Imported ${r.workouts.length} workouts (${r.sets} sets)${r.skipped ? `, ${r.skipped} skipped (already there)` : ''}${r.custom.length ? `, ${r.custom.length} new exercises` : ''}`) }
    } catch (e) { toast('Import failed: ' + (e as Error).message) }
    setBusy(''); if (hevyRef.current) hevyRef.current.value = ''
  }
  const onJson = async (f?: File) => {
    if (!f) return
    try {
      const d = JSON.parse(await f.text())
      if (d.app !== 'ironloop') throw new Error('not an Ironloop backup')
      await importBackup(d); toast('Backup restored')
    } catch (e) { toast('Could not read backup: ' + (e as Error).message) }
    if (jsonRef.current) jsonRef.current.value = ''
  }
  const stamp = dayKey(Date.now())

  return (
    <div className="page">
      <Top title="Me" />
      <div className="list">
        <Row icon="⚖️" title="Body weight & measurements" sub="Graphs and history" onClick={() => go('/body')} />
        <Row icon="🧮" title="Gym tools" sub="Plate calculator · warm-up calculator" onClick={() => go('/tools')} />
        <Row icon="🤖" title="Copy for AI coach" sub="Last 7 days as text - paste into Claude" onClick={async () => toast((await copyText(coachSummary())) ? 'Copied! Paste it into Claude 🤖' : 'Copy failed')} />
      </div>

      <div className="h2">Training</div>
      <div className="list">
        <Row title="Workouts per week goal" right={<div className="row" style={{ gap: 6 }}><button className="btn small" onClick={() => updateSettings({ weeklyGoal: Math.max(1, s.weeklyGoal - 1) })}>−</button><b>{s.weeklyGoal}</b><button className="btn small" onClick={() => updateSettings({ weeklyGoal: Math.min(7, s.weeklyGoal + 1) })}>+</button></div>} />
        <Row title="Default rest" sub="For new exercises" right={<div className="row" style={{ gap: 6 }}><button className="btn small" onClick={() => updateSettings({ defaultRest: Math.max(15, s.defaultRest - 15) })}>−</button><b>{s.defaultRest}s</b><button className="btn small" onClick={() => updateSettings({ defaultRest: s.defaultRest + 15 })}>+</button></div>} />
        <Row title="Vibrate when rest ends" right={<Toggle on={s.vibrate} onChange={(v) => updateSettings({ vibrate: v })} />} />
        <Row title="Beep when rest ends" right={<Toggle on={s.sound} onChange={(v) => updateSettings({ sound: v })} />} />
        <Row title="Failure warning" sub="Friendly reminder to stop 1–2 reps short" right={<Toggle on={s.failureWarning} onChange={(v) => updateSettings({ failureWarning: v })} />} />
        <Row title="Deload cycle" sub={`Now in week ${weekNumber(s.programStart)} · every 4th week is a deload`} right={<button className="chip" onClick={() => { updateSettings({ programStart: startOfWeek(Date.now()) }); toast('This week is now week 1') }}>Restart at week 1</button>} />
        <Row title="Restore UL Infinity program" sub="Brings back any deleted program routines" onClick={async () => { await restoreProgram(); toast('Program restored') }} />
      </div>

      <div className="h2">Import & export</div>
      <div className="list">
        <Row icon="📥" title="Import Hevy workouts (CSV)" sub={busy || 'Hevy › Profile › Settings › Export & Import Data › Export Workouts'} onClick={() => hevyRef.current?.click()} />
        <Row icon="📤" title="Export workouts as CSV" sub="Opens in Excel / Sheets, re-importable" onClick={() => download(`ironloop-workouts-${stamp}.csv`, workoutsCSV(st.workouts), 'text/csv')} />
        <Row icon="📦" title="Export everything as JSON" sub="Full backup: workouts, routines, body, settings" onClick={() => download(`ironloop-backup-${stamp}.json`, backupJSON(), 'application/json')} />
        <Row icon="⚖️" title="Export body measurements (CSV)" onClick={() => download(`ironloop-body-${stamp}.csv`, bodyCSV([...st.body]), 'text/csv')} />
        <Row icon="♻️" title="Restore from JSON backup" onClick={() => jsonRef.current?.click()} />
      </div>
      <input ref={hevyRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => onHevy(e.target.files?.[0])} />
      <input ref={jsonRef} type="file" accept=".json,application/json" hidden onChange={(e) => onJson(e.target.files?.[0])} />

      <div className="h2">About</div>
      <div className="card small mute" style={{ lineHeight: 1.6 }}>
        <b style={{ color: 'var(--text)' }}>Ironloop</b> is free and works offline. Everything is saved only on this phone (in the browser's IndexedDB) - no account, no server.
        Export a JSON backup now and then, because clearing browser data or uninstalling deletes it.
        <br />{st.workouts.filter((w) => w.end).length} workouts · {st.custom.length} custom exercises
      </div>
      <button className="btn danger block" style={{ marginTop: 16 }} onClick={async () => { if (confirm('Delete ALL workouts, routines, exercises and body data from this device? This cannot be undone.') && confirm('Really sure? Export a backup first if you are not.')) { await wipeAll(); toast('Everything deleted') } }}>Delete all my data</button>
    </div>
  )
}

const KINDS: { id: string; label: string; unit: string }[] = [
  { id: 'weight', label: 'Body weight', unit: 'kg' }, { id: 'bodyfat', label: 'Body fat', unit: '%' },
  { id: 'height', label: 'Height', unit: 'cm' }, { id: 'neck', label: 'Neck', unit: 'cm' },
  { id: 'shoulders', label: 'Shoulders', unit: 'cm' }, { id: 'chest', label: 'Chest', unit: 'cm' },
  { id: 'waist', label: 'Waist', unit: 'cm' }, { id: 'hips', label: 'Hips', unit: 'cm' },
  { id: 'armL', label: 'Left arm', unit: 'cm' }, { id: 'armR', label: 'Right arm', unit: 'cm' },
  { id: 'thigh', label: 'Thigh', unit: 'cm' }, { id: 'calf', label: 'Calf', unit: 'cm' },
]

export function BodyPage() {
  const { body } = useStore()
  const [kind, setKind] = useState('weight')
  const [val, setVal] = useState<number | undefined>()
  const [date, setDate] = useState(dayKey(Date.now()))
  const k = KINDS.find((x) => x.id === kind)!
  const list = body.filter((b) => b.kind === kind).sort((a, b) => a.date - b.date)
  const first = list[0], last = list[list.length - 1]
  const add = () => {
    if (val == null || val <= 0) return toast('Enter a value')
    addBody({ id: uid(), date: new Date(date + 'T12:00').getTime(), kind, value: val })
    setVal(undefined); toast('Saved')
  }
  return (
    <div className="page">
      <Top title="Body" backTo="/me" />
      <div className="chips">{KINDS.map((x) => <button key={x.id} className={'chip ' + (kind === x.id ? 'on' : '')} onClick={() => setKind(x.id)}>{x.label}</button>)}</div>
      <div className="card"><LineChart points={list.map((b) => ({ x: b.date, y: b.value }))} fmt={(v) => `${num(v, 1)} ${k.unit}`} color="var(--blue)" /></div>
      {first && last && list.length > 1 && <div className="small mute center" style={{ marginTop: 8 }}>Change since {fmtDate(first.date)}: <b style={{ color: 'var(--text)' }}>{last.value - first.value >= 0 ? '+' : ''}{num(last.value - first.value, 1)} {k.unit}</b></div>}
      <div className="h2">Add {k.label.toLowerCase()}</div>
      <div className="card">
        <div className="row">
          <NumInput className="field grow" value={val} onChange={setVal} placeholder={k.unit} label={k.label} />
          <input className="field" type="date" style={{ width: 150 }} value={date} max={dayKey(Date.now())} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button className="btn primary block" style={{ marginTop: 10 }} onClick={add}>Save {k.label.toLowerCase()}</button>
      </div>
      {list.length > 0 && (
        <>
          <div className="h2">History</div>
          <div className="list">{[...list].reverse().slice(0, 30).map((b) => (
            <div key={b.id} className="item"><span className="grow">{fmtDate(b.date, true)}</span><b>{num(b.value, 1)} {k.unit}</b><button className="ex-menu" onClick={() => deleteBody(b.id)} aria-label="Delete"><Ic n="trash" s={18} /></button></div>
          ))}</div>
        </>
      )}
    </div>
  )
}
