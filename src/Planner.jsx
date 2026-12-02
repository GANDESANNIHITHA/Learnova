import { useState } from 'react'
import { dateKey, newSessionId } from './storage.js'
import { addDays, duration, pretty } from './plan/dates.js'
import { createPlan, earliestStart, LEADS, leadStart, MAX_DAYS, neededMinutes, recommendStart, revisePlan, studyDays, weighTopics } from './plan/engine.js'
import { getHolidays } from './plan/holidays.js'
import { getForecast } from './plan/weather.js'
import { TOPICS } from './curriculum.js'
import { ScoresPanel, TripsPanel, HolidaysPanel, DAYS } from './PlannerPanels.jsx'
import PlanView from './PlanView.jsx'

export const DEFAULT_PREFS = {
  hours: 2, startTime: '17:00', daysOff: [], country: '', city: null, holidayEffect: 'rest', longEffect: 'light',
  holidayChoice: {}, blocked: [], reminder: 15,
}
const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
const splitTopics = (text) => [...new Map(text.split(/[,\n]/).map((t) => t.trim()).filter(Boolean).map((t) => [t.toLowerCase(), t])).values()]

// Holidays and weather for a date range. A failed lookup becomes a warning; the plan is still made.
async function surroundings(prefs, from, to) {
  const warnings = []
  let holidays = [], weather = {}
  try {
    const r = await getHolidays(prefs.country, addDays(from, -5), addDays(to, 5))
    holidays = r.list
    if (r.warning) warnings.push(r.warning)
  } catch { warnings.push('Holidays could not be loaded, so they were not considered.') }
  if (prefs.city) {
    try { weather = await getForecast(prefs.city) } catch { warnings.push('The weather forecast could not be loaded, so it was not considered.') }
  }
  return { holidays, weather, warnings }
}

function StudyTime({ prefs, setPrefs }) {
  return (
    <div className="stack">
      <div className="fields">
        <label>Study hours per day
          <input required type="number" min="0.5" max="12" step="0.5" value={prefs.hours} onChange={(e) => setPrefs({ hours: e.target.value === '' ? '' : Number(e.target.value) })} />
        </label>
        <label>Usual start time
          <input required type="time" value={prefs.startTime} onChange={(e) => e.target.value && setPrefs({ startTime: e.target.value })} />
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

export default function Planner({ level, data, update, user, onLogin, onAsk }) {
  const { prefs, scores, hours } = data
  const plans = Object.values(data.plans).sort((a, b) => a.exam.localeCompare(b.exam))
  const [openId, setOpenId] = useState(() => plans[0]?.id ?? null)
  const [form, setForm] = useState({ subject: '', exam: '', topics: '', hard: '', lead: 'recommended', custom: '', calendarOnly: false })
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
    const list = TOPICS[level.id]?.[subject]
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
    const hard = splitTopics(form.hard)
    for (const h of hard) if (!names.some((n) => n.toLowerCase() === h.toLowerCase())) names.push(h)
    if (!subject || form.exam <= today) return setError('Enter a subject and an exam date after today.')
    if (!names.length) return setError('Enter at least one topic.')
    setBusy(true)
    try {
      const first = earliestStart(form.exam, today)
      const around = await surroundings(prefs, first, form.exam)
      const topics = names.map((name) => ({ name, hard: hard.some((h) => h.toLowerCase() === name.toLowerCase()) }))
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

  async function revise(plan) {
    setBusy(true); setError(''); setNote('')
    try {
      const around = await surroundings(prefs, today, plan.exam)
      const days = studyDays(today, plan.exam, { prefs: { ...prefs, hours: Number(prefs.hours) || plan.hours }, ...around, hours, calendarOnly: plan.calendarOnly })
      // Use the plan as it is now, in case a session was marked while the forecast loaded.
      update((d) => (d.plans[plan.id]
        ? { plans: { ...d.plans, [plan.id]: revisePlan({ ...d.plans[plan.id], startTime: prefs.startTime }, { days, scores: d.scores, today, nowMin: nowMinutes() }) } } : {}))
      setNote(['Plan revised.', ...around.warnings].join(' '))
    } catch (err) {
      setError(`The plan could not be revised: ${err.message}`)
    } finally { setBusy(false) }
  }

  function mark(planId, sessionId, status) {
    update((d) => ({
      plans: { ...d.plans, [planId]: { ...d.plans[planId], sessions: d.plans[planId].sessions.map((s) => (s.id === sessionId ? { ...s, status: s.status === status ? 'planned' : status, counted: !!s.counted && s.status === 'missed' } : s)) } },
    }))
  }

  function remove(plan) {
    if (!window.confirm(`Delete the ${plan.subject} plan from this device?`)) return
    update((d) => { const next = { ...d.plans }; delete next[plan.id]; return { plans: next } })
    setOpenId(plans.find((p) => p.id !== plan.id)?.id ?? null)
  }

  return (
    <div className="planner">
      {!user && <p className="banner">You're a guest, so plans and scores are lost when you leave. <button className="link" onClick={onLogin}>Log in</button> to keep them on this device.</p>}
      {plans.length > 0 && (
        <div className="plan-tabs">
          {plans.map((p) => <button key={p.id} className={p.id === openId ? 'on' : ''} aria-pressed={p.id === openId} onClick={() => { setOpenId(p.id); setNote(''); setError('') }}>{p.subject} · {pretty(p.exam)}</button>)}
          <button className={open ? '' : 'on'} aria-pressed={!open} onClick={() => { setOpenId(null); setNote(''); setError('') }}>+ New plan</button>
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {note && <p className="banner" role="status">{note}</p>}

      {open && (
        <PlanView key={open.id} plan={open} today={today} busy={busy} reminder={prefs.reminder} onReminder={(reminder) => setPrefs({ reminder })}
          onMark={(id, status) => mark(open.id, id, status)} onRevise={() => revise(open)} onDelete={() => remove(open)} onAsk={onAsk} scores={scores} />
      )}

      {!open && (
        <form className="stack" onSubmit={create}>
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
          <label>Hard topics (optional; they get more time)
            <input value={form.hard} onChange={set('hard')} placeholder="e.g. Forces" />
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
      <HolidaysPanel prefs={prefs} setPrefs={setPrefs} from={today} to={open?.exam ?? (form.exam > today ? form.exam : addDays(today, 180))} />
      <TripsPanel blocked={prefs.blocked} today={today} onChange={(fn) => update((d) => ({ prefs: { ...d.prefs, blocked: fn(d.prefs.blocked) } }))} />
      {open && <p className="hint small">After changing study time, scores, holidays, weather city or trips, press <strong>Revise plan</strong> to apply them.</p>}
    </div>
  )
}
