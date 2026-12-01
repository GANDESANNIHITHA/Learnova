import { useState } from 'react'
import { dateKey } from './storage.js'

export default function TimetableForm({ level, hours, disabled, onSubmit }) {
  const [form, setForm] = useState({ subject: '', date: '', hours: '2', hard: '' })
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // Calendar days from today up to the day before the exam.
  const planned = Object.keys(hours).filter((d) => d >= dateKey() && d < form.date).sort()

  function submit(e) {
    e.preventDefault()
    if (!form.subject.trim()) return
    const hard = form.hard.trim() ? `, hard topics: ${form.hard.trim()}` : ''
    // The word "timetable" routes the message to the Timetable Agent.
    const time = planned.length
      ? `study only on these dates, with these maximum hours: ${planned.map((d) => `${d} = ${hours[d].hours}h`).join('; ')}`
      : `${form.hours} hours per day`
    onSubmit(`timetable: ${level.label}, subject: ${form.subject.trim()}, exam date: ${form.date}, ${time}${hard}`)
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Study timetable</h2>
      <label>Subject
        <input required value={form.subject} onChange={set('subject')} list="subjects" placeholder="e.g. Math" />
      </label>
      <datalist id="subjects">{level.subjects.map((s) => <option key={s} value={s} />)}</datalist>
      <label>Exam date
        <input required type="date" min={dateKey()} value={form.date} onChange={set('date')} />
      </label>
      {planned.length ? (
        <p className="total">Using your calendar: <strong>{planned.length} day(s)</strong> before the exam.</p>
      ) : (
        <label>Study hours per day
          <input required type="number" min="0.5" max="12" step="0.5" value={form.hours} onChange={set('hours')} />
        </label>
      )}
      <label>Hard topics (optional)
        <input value={form.hard} onChange={set('hard')} placeholder="e.g. linear equations" />
      </label>
      <button className="primary" disabled={disabled}>Create timetable</button>
    </form>
  )
}
