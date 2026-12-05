import { useState } from 'react'
import { duration, pretty, timeRange12 } from './plan/dates.js'
import { progress, topicScore, unmarked } from './plan/engine.js'
import { googleLink, KINDS, toIcs } from './plan/calendar.js'
import { emailLink, planText, smsLink } from './plan/share.js'

const MARKS = [['done', 'Done'], ['partial', 'Half'], ['missed', 'Missed']]
const AI_DAYS = 45 // keeps the message to the tutor a sensible length

export default function PlanView({ plan, today, busy, reminder, onReminder, onMark, onRevise, onStorm, stormToday, onDelete, onAsk, scores, auto, onAuto, onUndo, chatBusy }) {
  const [stormDays, setStormDays] = useState(1)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [showAll, setShowAll] = useState(false)
  const p = progress(plan)
  const overdue = unmarked(plan, today).length
  const [showPast, setShowPast] = useState(() => overdue > 0 || (!!plan.log[0]?.auto && plan.log[0].date === today))
  const paused = auto && plan.holdUntil === today
  const over = today >= plan.exam
  const ahead = plan.sessions.filter((s) => s.date >= today)
  const past = plan.sessions.filter((s) => s.date < today)
  const dates = [...new Set([...ahead.map((s) => s.date), ...Object.keys(plan.notes).filter((d) => d >= today && d >= plan.start && d < plan.exam)])].sort()
  const shown = showAll ? dates : dates.slice(0, 14)
  const fileName = `studymate-${plan.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
  const file = () => new File([toIcs(plan, reminder)], fileName, { type: 'text/calendar' })

  function download() {
    const url = URL.createObjectURL(file())
    const a = document.createElement('a')
    a.href = url; a.download = fileName; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    setMessage('Calendar file downloaded. Open it on your phone or computer, or import it in your calendar app.')
  }
  async function shareAll() {
    const text = planText(plan, today)
    try {
      const f = file()
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ title: `${plan.subject} study plan`, text, files: [f] })
      else if (navigator.share) await navigator.share({ title: `${plan.subject} study plan`, text })
      else { await navigator.clipboard.writeText(text); setMessage('The full plan was copied. Paste it anywhere.') }
    } catch (e) { if (e.name !== 'AbortError') setMessage('Sharing is not available here. Use email, SMS or the calendar file.') }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(planText(plan, today)); setMessage('The full plan was copied.') }
    catch { setMessage('Copying is blocked by your browser.') }
  }
  function ask() {
    const perDay = new Map()
    for (const s of ahead.filter((x) => x.status === 'planned')) perDay.set(s.date, (perDay.get(s.date) ?? 0) + s.minutes)
    const days = [...perDay].slice(0, AI_DAYS).map(([d, m]) => `${d} = ${m / 60}h`).join('; ')
    const weak = plan.topics.filter((t) => t.hard || (topicScore(scores, plan.subject, t.name) ?? 100) < 60).map((t) => t.name)
    // The word "timetable" routes the message to the Timetable Agent.
    onAsk(`timetable: ${plan.levelLabel}, subject: ${plan.subject}, exam date: ${plan.exam}, topics: ${plan.topics.map((t) => t.name).join('; ')}, study only on these dates, with these maximum hours: ${days}${weak.length ? `, weak topics: ${weak.join(', ')}` : ''}`)
  }
  // The plan as a table: one row per study session, with the day's holidays, weather or trips beside it.
  const table = (days, list, caption) => (
    <div className="table-wrap plan-table-wrap">
      <table className="plan-table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Time</th><th scope="col">Study</th><th scope="col">Topic</th><th scope="col">Notes</th><th scope="col">Status</th></tr></thead>
        <tbody>
          {days.map((d) => {
            const rows = list.filter((s) => s.date === d)
            const notes = plan.notes[d] ?? []
            const day = <th scope="row" rowSpan={Math.max(1, rows.length)} className="plan-date">{pretty(d)}{d === today && <span className="today-pill">Today</span>}</th>
            const noteCell = <td rowSpan={Math.max(1, rows.length)} className="plan-notes">{notes.length ? notes.map((n) => <span key={n} className="tag">{n}</span>) : <span className="hint">—</span>}</td>
            if (!rows.length) return <tr key={d} className="no-study">{day}<td colSpan={3} className="hint">No study</td>{noteCell}<td /></tr>
            return rows.map((s, i) => (
              <tr key={s.id} className={`plan-row ${s.status}`}>
                {i === 0 && day}
                <td className="plan-time">{timeRange12(s.time, s.minutes)}<small>{duration(s.minutes)}</small></td>
                <td><em>{KINDS[s.kind]}</em></td>
                <td>{s.topic}</td>
                {i === 0 && noteCell}
                <td className="plan-marks">
                  {s.date <= today && MARKS.map(([v, t]) => <button key={v} className={s.status === v ? 'on' : ''} aria-pressed={s.status === v} onClick={() => onMark(s.id, v)}>{t}</button>)}
                  {s.status === 'planned' && s.date > today && <a href={googleLink(plan, s)} target="_blank" rel="noreferrer">Add to Google</a>}
                </td>
              </tr>
            ))
          })}
        </tbody>
      </table>
    </div>
  )

  return (
    <section className="stack">
      <div>
        <h2>{plan.subject} plan</h2>
        <p className="hint small">{plan.levelLabel} · {pretty(plan.start)} to {pretty(plan.exam)} (exam) · {duration(p.total)} in total</p>
      </div>
      <progress max="100" value={p.pct} aria-label="Plan progress" />
      <p className="small">{p.pct}% done ({duration(p.done)} of {duration(p.total)})</p>
      {over && <p className="banner">The exam date has passed. Add your result under Past scores so your next plan can use it.</p>}
      {!over && overdue > 0 && <p className="banner">{overdue} earlier session(s) aren't marked. Mark them under "Earlier sessions", or {auto && !paused ? 'they will be rescheduled automatically' : 'revise to count them as missed'}.</p>}
      {plan.leftOut.length > 0 && <p className="form-error">Not enough time for: {plan.leftOut.join(', ')}. Add hours or days, then revise or make a new plan.</p>}
      <div className="actions">
        <button className="primary" disabled={busy || over} onClick={onRevise}>{busy ? 'Revising…' : 'Revise plan'}</button>
        <button disabled={over || chatBusy} onClick={ask}>{chatBusy ? 'The tutor is answering…' : 'Ask the AI tutor for details'}</button>
        {plan.previous && !over && <button onClick={onUndo}>Undo automatic reschedule</button>}
        <button onClick={onDelete}>Delete plan</button>
      </div>
      <label className="check small"><input type="checkbox" checked={auto} onChange={(e) => onAuto(e.target.checked)} />
        Reschedule automatically when I miss a day (applies to all my plans)</label>
      {paused && <p className="small">You undid a reschedule, so this plan is left alone until tomorrow. You can still press Revise plan.</p>}
      {auto && <p className="hint small">A day counts as missed if its sessions aren't marked Done by midnight. If you did study, mark it Done under "Earlier sessions" and the plan adjusts again. This runs when StudyMate is open.</p>}
      {!over && onStorm && (
        <div className={`storm-box${stormToday ? ' on' : ''}`}>
          <div>
            <strong>⛈️ Storm or power cut?</strong>
            <p className="small">{stormToday ? 'Today is marked as a storm day: your timetable has been replanned around it, and the lost time is made up on the next days.'
              : 'If a storm stops you studying, StudyMate replans the rest of your timetable and makes up the lost time on the next days.'}</p>
          </div>
          {stormToday ? <button disabled={busy} onClick={() => onStorm(0)}>Undo storm day</button> : (
            <div className="inline">
              <select aria-label="How long the storm stops you studying" value={stormDays} onChange={(e) => setStormDays(Number(e.target.value))}>
                <option value={1}>Today</option><option value={2}>Today and tomorrow</option><option value={3}>Next 3 days</option>
              </select>
              <button className="primary" disabled={busy} onClick={() => onStorm(stormDays)}>{busy ? 'Replanning…' : 'Storm: I can\'t study, replan'}</button>
            </div>
          )}
        </div>
      )}
      {plan.log.length > 0 && <p className="small"><strong>{plan.log[0].auto ? 'Rescheduled automatically' : 'Last revision'} ({pretty(plan.log[0].date)}):</strong> {plan.log[0].text}.</p>}

      {!over && (
        <details className="box">
          <summary>Reminders, email and SMS</summary>
          <div className="inline">
            <label>Remind me
              <select value={reminder} onChange={(e) => onReminder(Number(e.target.value))}>
                {[[5, '5 minutes before'], [15, '15 minutes before'], [30, '30 minutes before'], [60, '1 hour before'], [1440, '1 day before']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
            <button className="primary" onClick={download}>Download calendar file</button>
          </div>
          <p className="hint small">Works with Google, Apple and Outlook calendars. After revising, import the file again. Some apps (Google Calendar, for one) use their own default reminder time for imported events and may keep old sessions, so importing into a separate "StudyMate" calendar makes it easy to replace.</p>
          <div className="fields">
            <label>Email (optional)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /></label>
            <a className="button end" href={emailLink(plan, today, email)}>Email the plan</a>
            <label>Phone (optional)<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
            <a className="button end" href={smsLink(plan, today, phone)}>Text the next 5 sessions</a>
          </div>
          <div className="actions"><button onClick={shareAll}>Share full plan</button><button onClick={copy}>Copy full plan</button></div>
          <p className="hint small">Email and SMS open your own app with the plan filled in; you press Send. Long plans are shortened there, so use Share or Copy for all of it.</p>
        </details>
      )}
      {message && <p className="small" role="status">{message}</p>}

      {past.length > 0 && (
        <details className="box" open={showPast} onToggle={(e) => setShowPast(e.currentTarget.open)}>
          <summary>Earlier sessions ({past.length})</summary>
          {table([...new Set(past.map((s) => s.date))].reverse(), past, 'Earlier study sessions')}
        </details>
      )}
      {shown.length > 0 && (
        <section className="box plan-box">
          <h3 className="plan-box-title">📅 Study timetable{!showAll && dates.length > 14 ? ' (next 14 days)' : ''}</h3>
          {table(shown, ahead, `${plan.subject} study timetable`)}
          {dates.length > 14 && <button onClick={() => setShowAll(!showAll)}>{showAll ? 'Show the next 14 days only' : `Show all ${dates.length} days`}</button>}
        </section>
      )}
    </section>
  )
}
