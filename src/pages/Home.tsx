import { useState } from 'react'
import { uid, type Routine } from '../types'
import { deleteFolder, saveFolder, saveRoutine, startWorkout, updateSettings, useStore } from '../lib/store'
import { emptyWorkout } from '../lib/build'
import { coachSummary } from '../lib/io'
import { dayStreak, isDeloadWeek, startOfWeek, weekNumber, weeklyStreak } from '../lib/calc'
import { ABS_ID, PROGRAM_LOOP } from '../data/program'
import { Ic, InstallButton, Sheet, Toggle, go, toast, useNow } from '../ui/common'
import { routineSummary, startRoutine } from './Routines'

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch {
    const ta = document.createElement('textarea')
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
    document.body.appendChild(ta); ta.select()
    const ok = document.execCommand('copy'); ta.remove(); return ok
  }
}

const LOOP_LABELS = ['Upper A', 'Lower A', 'Upper B', 'Lower B']

export function HomePage() {
  const st = useStore()
  const now = useNow(30000)
  const { settings: s } = st
  const pos = s.programPos % PROGRAM_LOOP.length
  const next = st.routines.find((r) => r.id === PROGRAM_LOOP[pos])
  const done = st.workouts.filter((w) => w.end)
  const wkStart = startOfWeek(now)
  const thisWeek = done.filter((w) => w.start >= wkStart)
  const absIds = ['hanging-knee', 'w-crunch', 'plank', 'woodchop']
  const absCount = thisWeek.filter((w) => w.exercises.filter((e) => absIds.includes(e.exerciseId)).length >= 2).length
  const deload = isDeloadWeek(s.programStart, now)
  const [abs, setAbs] = useState<boolean | null>(null)
  const [dl, setDl] = useState<boolean | null>(null)
  const useDl = dl ?? deload
  const [daySheet, setDaySheet] = useState(false)
  const [folderSheet, setFolderSheet] = useState<{ id?: string; name: string } | null>(null)
  const [menu, setMenu] = useState<Routine | null>(null)

  const groups = [
    ...st.folders.map((f) => ({ f, list: st.routines.filter((r) => r.folderId === f.id) })),
    { f: null, list: st.routines.filter((r) => !r.folderId || !st.folders.some((f) => f.id === r.folderId)) },
  ]
  const goal = s.weeklyGoal

  return (
    <div className="page">
      <div className="top"><h1>Ironloop</h1><InstallButton /><span className="pill acc">Week {weekNumber(s.programStart, now)}</span></div>

      {st.active && (
        <button className="card" style={{ width: '100%', textAlign: 'left', borderLeft: '4px solid var(--accent)', marginBottom: 12 }} onClick={() => go('/workout')}>
          <b>Workout in progress</b><div className="mute small">{st.active.name} · tap to resume</div>
        </button>
      )}

      <div className="hero">
        <div className="mute small" style={{ fontWeight: 700, letterSpacing: '.06em' }}>UL INFINITY · NEXT UP</div>
        <div className="big">{next?.name ?? 'Program missing'}</div>
        <div className="loop">{LOOP_LABELS.map((l, i) => <span key={l} className={i === pos ? 'now' : ''}>{l}</span>)}</div>
        {next && <div className="small mute" style={{ marginBottom: 12 }}>{routineSummary(next)}</div>}
        {next && (
          <>
            <div className="row" style={{ marginBottom: 6 }}>
              <div className="grow small">Add abs today <span className="mute">({absCount}/2 this week)</span></div>
              <Toggle on={abs ?? false} onChange={setAbs} />
            </div>
            {deload && (
              <div className="row" style={{ marginBottom: 6 }}>
                <div className="grow small">Deload: half the sets</div>
                <Toggle on={useDl} onChange={setDl} />
              </div>
            )}
            <button className="btn primary block" style={{ marginTop: 6, minHeight: 56, fontSize: 18 }} onClick={() => startRoutine(next, { abs: !!abs && next.id !== ABS_ID, deload: useDl })}>
              Start {next.name}
            </button>
          </>
        )}
        <button className="btn block ghost" style={{ marginTop: 8 }} onClick={() => setDaySheet(true)}>Not this day? Pick another</button>
        {deload && <div className="banner">🧘 <b>Deload week.</b> Every 4th week we halve the sets so your body can recover and come back stronger. Keep reps easy and stay away from failure.</div>}
        {absCount < 2 && !deload && <div className="banner ok">Abs: {absCount}/2 sessions this week. Switch on "Add abs today" on any 2 sessions.</div>}
      </div>

      <div className="h2">This week</div>
      <div className="stats3">
        <div className="stat"><b>{thisWeek.length}/{goal}</b><span>Workouts</span></div>
        <div className="stat"><b>{weeklyStreak(done, goal, now)}</b><span>Week streak 🔥</span></div>
        <div className="stat"><b>{dayStreak(done, now)}</b><span>Day streak</span></div>
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn grow" onClick={() => { if (st.active) return go('/workout'); startWorkout(emptyWorkout()); go('/workout') }}><Ic n="plus" s={18} /> Empty workout</button>
        <button className="btn grow" onClick={async () => { toast((await copyText(coachSummary())) ? 'Copied! Paste it into Claude 🤖' : 'Could not copy - try Me › Copy for AI coach') }}><Ic n="copy" s={18} /> Copy for AI coach</button>
      </div>

      <div className="h2"><span>Routines</span>
        <span className="row" style={{ gap: 6 }}>
          <button className="chip" onClick={() => setFolderSheet({ name: '' })}>+ Folder</button>
          <button className="chip on" onClick={() => go('/routine/new')}>+ Routine</button>
        </span>
      </div>
      {groups.map(({ f, list }) => (list.length || f) && (
        <div key={f?.id ?? 'root'} style={{ marginBottom: 12 }}>
          {f && (
            <div className="row" style={{ margin: '6px 4px' }}>
              <b className="grow">📁 {f.name}</b>
              <button className="chip" onClick={() => setFolderSheet({ id: f.id, name: f.name })}>Edit</button>
            </div>
          )}
          <div className="list">
            {list.map((r) => (
              <div key={r.id} className="item">
                <button className="grow" style={{ textAlign: 'left', minWidth: 0 }} onClick={() => go('/routine/' + r.id)}>
                  <div style={{ fontWeight: 700 }} className="ell">{r.name}</div>
                  <div className="sub ell">{routineSummary(r) || 'Empty'}</div>
                </button>
                <button className="btn small primary" onClick={() => startRoutine(r)}>Start</button>
                <button className="ex-menu" onClick={() => setMenu(r)} aria-label="Routine menu"><Ic n="more" /></button>
              </div>
            ))}
            {!list.length && <div className="item mute small">No routines in this folder yet.</div>}
          </div>
        </div>
      ))}

      {daySheet && (
        <Sheet title="Which day is next?" onClose={() => setDaySheet(false)}>
          {LOOP_LABELS.map((l, i) => (
            <button key={l} className="opt" onClick={() => { updateSettings({ programPos: i }); setDaySheet(false) }}>{l}{i === pos && <span className="pill acc">next</span>}</button>
          ))}
        </Sheet>
      )}
      {folderSheet && (
        <Sheet title={folderSheet.id ? 'Edit folder' : 'New folder'} onClose={() => setFolderSheet(null)}>
          <input className="field" autoFocus placeholder="Folder name" value={folderSheet.name} onChange={(e) => setFolderSheet({ ...folderSheet, name: e.target.value })} />
          <div className="gap" />
          <button className="btn primary block" onClick={() => { if (folderSheet.name.trim()) { saveFolder({ id: folderSheet.id ?? uid(), name: folderSheet.name.trim() }); setFolderSheet(null) } }}>Save</button>
          {folderSheet.id && <button className="btn danger block" style={{ marginTop: 8 }} onClick={() => { if (confirm('Delete this folder? The routines inside are kept.')) { deleteFolder(folderSheet.id!); setFolderSheet(null) } }}>Delete folder</button>}
        </Sheet>
      )}
      {menu && (
        <Sheet title={menu.name} onClose={() => setMenu(null)}>
          <button className="opt" onClick={() => { go('/routine/' + menu.id); setMenu(null) }}>Edit routine</button>
          <button className="opt" onClick={() => { saveRoutine({ ...menu, id: uid(), name: menu.name + ' (copy)', exercises: menu.exercises.map((e) => ({ ...e, id: uid() })) }); setMenu(null); toast('Duplicated') }}>Duplicate</button>
          {st.folders.length > 0 && <div className="small mute" style={{ margin: '8px 12px 2px' }}>Move to folder</div>}
          <div className="chips" style={{ padding: '0 8px' }}>
            {st.folders.map((f) => <button key={f.id} className={'chip ' + (menu.folderId === f.id ? 'on' : '')} onClick={() => { saveRoutine({ ...menu, folderId: f.id }); setMenu(null) }}>{f.name}</button>)}
            <button className="chip" onClick={() => { saveRoutine({ ...menu, folderId: undefined }); setMenu(null) }}>No folder</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
