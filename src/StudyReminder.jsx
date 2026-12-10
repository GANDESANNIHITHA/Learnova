import { useState } from 'react'
import { dailyIcs, googleDailyLink } from './plan/calendar.js'
import { TIME_CHOICES, clock12, duration, timeRange12 } from './plan/dates.js'
import { studyNudge } from './plan/habits.js'
import { isHalf } from './plan/engine.js'

export const DEFAULT_DAILY = { on: false, time: '18:00' }
const canNotify = () => typeof Notification !== 'undefined'

// Shown when a student opens Learnova: their streak, today's plan, and a nudge to study regularly.
// `prefs` and `setPrefs` belong to the logged-in student, so each account keeps its own reminder.
export default function StudyReminder({ data, today, prefs, setPrefs, onPlan, onStudied }) {
  const [settings, setSettings] = useState(false)
  const [message, setMessage] = useState('')
  const daily = { ...DEFAULT_DAILY, ...prefs.daily }
  if (prefs.reminderHidden === today && !settings) return null
  const nudge = studyNudge(data, today)

  async function turnOn(on) {
    setMessage('')
    if (!on) return setPrefs({ daily: { ...daily, on: false } })
    if (!canNotify()) { setPrefs({ daily: { ...daily, on: true } }); return setMessage('This browser can\'t show notifications. Add the reminder to your calendar below instead.') }
    const answer = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
    setPrefs({ daily: { ...daily, on: true } })
    setMessage(answer === 'granted' ? `Done. While Learnova is open, you'll get a reminder at ${clock12(daily.time)} on days you haven't studied yet.`
      : 'Notifications are blocked in this browser, so the reminder shows here instead. To get one even when Learnova is closed, add it to your calendar below.')
  }
  function download() {
    const url = URL.createObjectURL(new File([dailyIcs(daily.time, today)], 'learnova-daily-reminder.ics', { type: 'text/calendar' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'learnova-daily-reminder.ics' })
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className={`study-reminder ${nudge.tone}`} aria-label="Study reminder">
      <div className="reminder-head">
        <strong>{nudge.title}</strong>
        <button type="button" className="close" aria-label="Hide the study reminder for today" title="Hide for today" onClick={() => { setSettings(false); setPrefs({ reminderHidden: today }) }}>✕</button>
      </div>
      <p>{nudge.text}</p>
      {nudge.sessions.length > 0 && (
        <ul className="reminder-sessions">
          {nudge.sessions.map((s) => (
            <li key={s.id} className={isHalf(s) ? 'half' : s.status}>
              <span>{timeRange12(s.time, s.minutes)} · {duration(s.minutes)}</span> <strong>{s.kind} {s.subject}</strong>: {s.topic}
              {s.status !== 'planned' && <span className="tag">{s.status === 'done' ? 'Done' : isHalf(s) ? 'Half done' : 'Missed'}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        {nudge.tone !== 'good' && <button type="button" onClick={onStudied}>I studied today</button>}
        <button type="button" onClick={onPlan}>{nudge.sessions.length ? 'Open my plan' : 'Make a study plan'}</button>
        <button type="button" className="link" aria-expanded={settings} onClick={() => setSettings(!settings)}>{daily.on ? `Daily reminder: ${clock12(daily.time)}` : 'Set a daily reminder'}</button>
      </div>
      {settings && (
        <div className="reminder-settings">
          <label className="check"><input type="checkbox" checked={daily.on} onChange={(e) => turnOn(e.target.checked)} /> Remind me to study every day at</label>
          <select aria-label="Daily reminder time" value={daily.time} onChange={(e) => setPrefs({ daily: { ...daily, time: e.target.value }, lastReminded: '' })}>
            {!TIME_CHOICES.some(([t]) => t === daily.time) && <option value={daily.time}>{clock12(daily.time)}</option>}
            {TIME_CHOICES.map(([t, label]) => <option key={t} value={t}>{label}</option>)}
          </select>
          <p className="hint small">Browser reminders only work while Learnova is open. For a reminder even when it's closed, add it to your phone or computer calendar:</p>
          <div className="actions">
            <button type="button" onClick={download}>Download calendar reminder (.ics)</button>
            <a className="button" href={googleDailyLink(daily.time, today)} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>
          </div>
          {message && <p className="small" role="status">{message}</p>}
        </div>
      )}
    </section>
  )
}
