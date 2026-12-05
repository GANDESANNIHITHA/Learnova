import { useState } from 'react'
import { dateKey } from './storage.js'
import { duration, timeRange12 } from './plan/dates.js'

export default function StudyCalendar({ hours, plans = {}, onSave }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(() => dateKey())
  const y = month.getFullYear(), m = month.getMonth()
  const blanks = month.getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const prefix = dateKey(month).slice(0, 8)
  const total = Object.entries(hours).filter(([k]) => k.startsWith(prefix)).reduce((sum, [, v]) => sum + v.hours, 0)

  const sessions = Object.values(plans).flatMap((p) => p.sessions.map((s) => ({ ...s, subject: p.subject })))
  const busyDays = new Set(sessions.map((s) => s.date))
  const todays = sessions.filter((s) => s.date === selected).sort((a, b) => a.time.localeCompare(b.time))

  function move(step) {
    const next = new Date(y, m + step, 1)
    setMonth(next); setSelected(dateKey(next))
  }

  return (
    <section className="panel">
      <h2>Study calendar</h2>
      <div className="cal-head">
        <button aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <strong>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
        <button aria-label="Next month" onClick={() => move(1)}>›</button>
      </div>
      <div className="cal">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="dow">{d}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const key = prefix + String(i + 1).padStart(2, '0')
          const entry = hours[key]
          const cls = ['day', entry && 'logged', key === selected && 'selected', key === dateKey() && 'today'].filter(Boolean).join(' ')
          return (
            <button key={key} className={cls} aria-pressed={key === selected}
              aria-label={`${key}${entry ? `, ${entry.hours} hours` : ''}${busyDays.has(key) ? ', study planned' : ''}`} onClick={() => setSelected(key)}>
              {i + 1}<small>{entry ? `${entry.hours}h` : ''}{busyDays.has(key) ? ' •' : ''}</small>
            </button>
          )
        })}
      </div>
      <p className="total">Total this month: <strong>{total} hours</strong></p>
      {todays.map((s) => <p key={s.id} className="total">• {timeRange12(s.time, s.minutes)} {s.subject}: {s.topic} ({duration(s.minutes)})</p>)}
      <DayForm key={selected} date={selected} entry={hours[selected]} onSave={onSave} />
    </section>
  )
}

function DayForm({ date, entry, onSave }) {
  const [value, setValue] = useState(entry?.hours ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); onSave(date, { hours: Number(value), note: note.trim() }) }}>
      <label>Study hours on {date}
        <input required type="number" min="0.25" max="24" step="0.25" value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      <label>Note (optional)
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Algebra practice" />
      </label>
      <button className="primary">Save hours</button>
      {entry && <button type="button" onClick={() => { onSave(date, null); setValue(''); setNote('') }}>Remove</button>}
    </form>
  )
}
