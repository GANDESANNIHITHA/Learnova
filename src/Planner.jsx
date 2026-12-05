import { useState } from 'react'
import { dateKey, newSessionId } from './storage.js'
import { TIME_CHOICES, addDays, clock12, duration, pretty } from './plan/dates.js'
import { createPlan, earliestStart, LEADS, leadStart, MAX_DAYS, neededMinutes, recommendStart, studyDays, weighTopics } from './plan/engine.js'
import { addStormDays, nowMinutes, removeStormDays, revision, stormOn, surroundings, undo } from './plan/reschedule.js'
import { ScoresPanel, TripsPanel, HolidaysPanel, DAYS } from './PlannerPanels.jsx'
import PlanView from './PlanView.jsx'
import ImprovePanel from './ImprovePanel.jsx'
import { improvementPlan } from './plan/improve.js'

export const DEFAULT_PREFS = {
  hours: 2, startTime: '17:00', daysOff: [], country: '', city: null, holidayEffect: 'rest', longEffect: 'light',
  holidayChoice: {}, blocked: [], reminder: 15,
  autoReschedule: true,
}
const splitTopics = (text) => [...new Map(text.split(/[,\n]/).map((t) => t.trim()).filter(Boolean).map((t) => [t.toLowerCase(), t])).values()]

function StudyTime({ prefs, setPrefs }) {
  return (
    <div className="stack">
      <div className="fields">
        <label>Study hours per day
          <input required type="number" min="0.5" max="12" step="0.5" value={prefs.hours} onChange={(e) => setPrefs({ hours: e.target.value === '' ? '' : Number(e.target.value) })} />
        </label>
        <label>Usual start time
          <select value={prefs.startTime} onChange={(e) => setPrefs({ startTime: e.target.value })}>
            {!TIME_CHOICES.some(([t]) => t === prefs.startTime) && <option value={prefs.startTime}>{clock12(prefs.startTime)}</option>}
            {TIME_CHOICES.map(([t, label]) => <option key={t} value={t}>{label}</option>)}
          </select>
        </label>
      </div>
      <fieldset><legend>Weekly days off</legend>
        {DAYS.map((d, i) => (
          <label key={d} className="check"><input type="checkbox" checked={prefs.daysOff.includes(i)}
            onChange={(e) => setPrefs({ daysOff: e.target.checked ? [...prefs.daysOff, i] : prefs.daysOff.filter((x) => x !== i) })} />{d}</label>
        ))}
      </fieldset>
    </div>
  )
}

export default function Planner({ level, data, update, onAsk, focus, chatBusy }) {
  const { prefs, scores, hours } = data
  const plans = Object.values(data.plans).sort((a, b) => a.exam.localeCompare(b.exam))
  const [openId, setOpenId] = useState(() => (data.plans[focus] ? focus : plans[0]?.id ?? null))
  const [form, setForm] = useState({ subject: '', exam: '', topics: '', lead: 'recommended', custom: '', calendarOnly: false })
  const [suggested, setSuggested] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const today = dateKey()
  const open = data.plans[openId]
  const setPrefs = (patch) => update((d) => ({ prefs: { ...d.prefs, ...patch } }))
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const planned = Object.keys(hours).filter((d) => d >= today && d < form.exam).length

  function changeSubject(e) {
    const subject = e.target.value
    const list = level.topics?.[subject]
    // Fill in usual topics, but never replace ones the student typed.
    const topics = !form.topics.trim() || form.topics === suggested ? (list ? list.join(', ') : '') : form.topics
    if (list) setSuggested(topics)
    setForm({ ...form, subject, topics })
  }

  async function create(e) {
    e.preventDefault()
    setError(''); setNote('')
    const subject = form.subject.trim()
    const names = splitTopics(form.topics)
    if (!subject || form.exam <= today) return setError('Enter a subject and an exam date after today.')
    if (!names.length) return setError('Enter at least one topic.')
    setBusy(true)
    try {
      const first = earliestStart(form.exam, today)
      const around = await surroundings(prefs, first, form.exam)
      const topics = names.map((name) => ({ name, hard: false })) // weak topics get more time from Past scores
      const calendarOnly = form.calendarOnly && planned > 0
      const days = studyDays(first, form.exam, { prefs, ...around, hours, calendarOnly })
      const need = neededMinutes(level.id, weighTopics(topics, scores, subject), scores, subject)
      const advice = recommendStart(today, days, need)
      const start = leadStart(form.lead, form.exam, today, form.custom, advice.start)
      if (start >= form.exam) return setError('The start date must be before the exam.')
      const plan = createPlan({
        id: newSessionId(), subject, level, exam: form.exam, start, days, topics, scores,
        startTime: prefs.startTime, today, nowMin: nowMinutes(), calendarOnly, hours: prefs.hours,
      })
      if (!plan.sessions.length) return setError('There is no free study time between the start date and the exam. Change the start, hours, days off or trips.')
      const got = plan.sessions.reduce((n, s) => n + s.minutes, 0)
      update((d) => ({ plans: { ...d.plans, [plan.id]: plan } }))
      setOpenId(plan.id)
      setNote([
        `Your plan starts ${pretty(start)}. About ${duration(need)} of study is suggested for these topics; this plan has ${duration(got)}.`,
        advice.enough ? `To fit the suggested time, start by ${pretty(advice.start)}.`
          : `Even starting today, you are about ${duration(advice.short)} short of the suggested time. Consider more hours per day.`,
        ...around.warnings,
      ].join(' '))
    } catch (err) {
      setError(`The plan could not be made: ${err.message}`)
    } finally { setBusy(false) }
  }

  // Fills in the new-plan form from low marks; the student checks the test date and presses Create plan.
  function planToImprove(area) {
    const preset = improvementPlan(area, today)
    setOpenId(null); setError(''); setSuggested('')
    setForm({ ...form, ...preset, lead: 'now', custom: '' })
    setNote(`Improvement plan for ${area.subject}: the weak topics are filled in, and your low scores give them more time. Set the exam date to your next ${area.subject} test, then press Create plan.`)
    setTimeout(() => document.getElementById('new-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  async function revise(plan) {
    setBusy(true); setError(''); setNote('')
    try {
      const around = await surroundings(prefs, today, plan.exam)
      const change = revision(around, today)
      update((d) => change(d, plan.id))
      setNote(['Plan revised.', ...around.warnings].join(' '))
    } catch (err) {
      setError(`The plan could not be revised: ${err.message}`)
    } finally { setBusy(false) }
  }

  // A storm stops the student studying: no study for those days, the rest of the timetable is rebuilt, and the lost
  // time comes back as 30-minute catch-up sessions on the next days. `count` 0 undoes it.
  async function storm(plan, count) {
    setBusy(true); setError(''); setNote('')
    try {
      const lost = plan.sessions.filter((s) => s.status === 'planned' && s.date >= today && s.date <= addDays(today, Math.max(1, count) - 1)).reduce((n, s) => n + s.minutes, 0)
      const around = await surroundings(prefs, today, plan.exam)
      const change = revision(around, today)
      update((d) => {
        const blocked = count ? addStormDays(d.prefs.blocked, today, count, newSessionId) : removeStormDays(d.prefs.blocked, today)
        const prefs = { ...d.prefs, blocked }
        return { prefs, ...change({ ...d, prefs }, plan.id) }
      })
      const days = count === 1 ? 'today' : count === 2 ? 'today and tomorrow' : `the next ${count} days`
      setNote(count
        ? [`⛈️ Replanned around the storm: no study ${days}.`, lost ? `The ${duration(lost)} you would have studied comes back as 30-minute catch-up sessions on the next days.` : '', 'Your new timetable is below.', ...around.warnings].filter(Boolean).join(' ')
        : ['Storm day removed, and your timetable is back to normal.', ...around.warnings].join(' '))
    } catch (err) {
      setError(`The plan could not be replanned: ${err.message}`)
    } finally { setBusy(false) }
  }

  function mark(planId, sessionId, status) {
    update((d) => {
      const plan = d.plans[planId]
      const old = plan.sessions.find((s) => s.id === sessionId)
      const sessions = plan.sessions.map((s) => (s.id === sessionId ? { ...s, status: s.status === status ? 'planned' : status, counted: !!s.counted && s.status === 'missed' } : s))
      // The plan was already adjusted for this session, so it needs adjusting again.
      return { plans: { ...d.plans, [planId]: { ...plan, sessions, dirty: !!plan.dirty || !!old.counted } } }
    })
  }

  function remove(plan) {
    if (!window.confirm(`Delete the ${plan.subject} plan from this device?`)) return
    update((d) => { const next = { ...d.plans }; delete next[plan.id]; return { plans: next } })
    setOpenId(plans.find((p) => p.id !== plan.id)?.id ?? null)
  }

  return (
    <div className="planner">
      {plans.length > 0 && (
        <div className="plan-tabs">
          {plans.map((p) => <button key={p.id} className={p.id === openId ? 'on' : ''} aria-pressed={p.id === openId} onClick={() => { setOpenId(p.id); setNote(''); setError('') }}>{p.subject} · {pretty(p.exam)}</button>)}
          <button className={open ? '' : 'on'} aria-pressed={!open} onClick={() => { setOpenId(null); setNote(''); setError('') }}>+ New plan</button>
        </div>
      )}
      <ImprovePanel scores={scores} level={level} onAsk={onAsk} chatBusy={chatBusy} onPlan={planToImprove} />
      {error && <p className="form-error" role="alert">{error}</p>}
      {note && <p className="banner" role="status">{note}</p>}

      {open && (
        <PlanView key={open.id} plan={open} auto={prefs.autoReschedule} onAuto={(autoReschedule) => setPrefs({ autoReschedule })} onUndo={() => update((d) => ({ plans: { ...d.plans, [open.id]: undo(d.plans[open.id], today) } }))} today={today} busy={busy} reminder={prefs.reminder} onReminder={(reminder) => setPrefs({ reminder })}
          onMark={(id, status) => mark(open.id, id, status)} onRevise={() => revise(open)} onStorm={(count) => storm(open, count)} stormToday={stormOn(prefs.blocked, today)} onDelete={() => remove(open)} onAsk={onAsk} chatBusy={chatBusy} scores={scores} />
      )}

      {!open && (
        <form id="new-plan" className="stack" onSubmit={create}>
          <h2>New study plan</h2>
          <div className="fields">
            <label>Subject
              <input required value={form.subject} onChange={changeSubject} list="subjects" placeholder="e.g. Physics" />
            </label>
            <label>Exam date
              <input required type="date" min={addDays(today, 1)} value={form.exam} onChange={set('exam')} />
            </label>
            <label>When should the plan start?
              <select value={form.lead} onChange={set('lead')}>{LEADS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            </label>
            {form.lead === 'custom' && (
              <label>Start date
                <input required type="date" min={form.exam ? earliestStart(form.exam, today) : today} max={form.exam ? addDays(form.exam, -1) : undefined} value={form.custom} onChange={set('custom')} />
              </label>
            )}
          </div>
          <StudyTime prefs={prefs} setPrefs={setPrefs} />
          <p className="hint small">A plan can start up to {MAX_DAYS} days (12 months) before the exam, but not before today. If your choice is earlier than that, it starts as early as it can.</p>
          <label>Topics, separated by commas
            <textarea required rows="2" value={form.topics} onChange={set('topics')} placeholder="e.g. Motion, Forces, Energy" />
          </label>
          {planned > 0 && (
            <label className="check"><input type="checkbox" checked={form.calendarOnly} onChange={(e) => setForm({ ...form, calendarOnly: e.target.checked })} />
              Only use the {planned} day(s) and hours I marked in the study calendar</label>
          )}
          <button className="primary" disabled={busy}>{busy ? 'Checking holidays and weather…' : 'Create plan'}</button>
        </form>
      )}

      {open && <details className="box"><summary>Study time and days off</summary><StudyTime prefs={prefs} setPrefs={setPrefs} /></details>}
      <ScoresPanel scores={scores} subject={open?.subject ?? form.subject}
        onChange={(fn) => update((d) => ({ scores: fn(d.scores) }))} />
      <HolidaysPanel prefs={prefs} setPrefs={setPrefs} plan={open} from={today} to={open?.exam ?? (form.exam > today ? form.exam : addDays(today, 180))} />
      <TripsPanel blocked={prefs.blocked} today={today} onChange={(fn) => update((d) => ({ prefs: { ...d.prefs, blocked: fn(d.prefs.blocked) } }))} />
      {open && <p className="hint small">After changing study time, scores, holidays, weather city or trips, press <strong>Revise plan</strong> to apply them.</p>}
    </div>
  )
}
