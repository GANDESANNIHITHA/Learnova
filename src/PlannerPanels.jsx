import { useEffect, useState } from 'react'
import { dateKey, newSessionId } from './storage.js'
import { addDays, duration, pretty } from './plan/dates.js'
import { holidayKey, MAX_DAYS, observes } from './plan/engine.js'
import { getHolidays, listCountries } from './plan/holidays.js'
import { findCity } from './plan/weather.js'
import { LETTERS, average, gradeOf, pct, percentFor, readScores } from './plan/scores.js'
import { readTrips } from './plan/calendar.js'

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function ScoresPanel({ scores, subject, onChange }) {
  const empty = { subject: subject || '', topic: '', score: '', max: '100', grade: 'B', how: 'letter', date: dateKey() }
  const [row, setRow] = useState(empty)
  const [message, setMessage] = useState('')
  const set = (key) => (e) => setRow({ ...row, [key]: e.target.value })
  const add = (list) => onChange((all) => [...all, ...list.map((s) => ({ ...s, id: newSessionId() }))])

  function submit(e) {
    e.preventDefault()
    const name = (row.subject || subject || '').trim()
    if (!name) return setMessage('Enter a subject.')
    // A letter grade is kept as the middle of its band (B+ = 88%), so plans can still weigh it.
    const entry = row.how === 'letter' ? { score: percentFor(row.grade), max: 100, grade: row.grade }
      : row.how === 'percent' ? { score: Number(row.score), max: 100 } : { score: Number(row.score), max: Number(row.max) }
    if (row.how !== 'letter' && (row.score === '' || !(entry.max > 0) || entry.score < 0 || entry.score > entry.max)) return setMessage(row.how === 'percent' ? 'Enter a percent from 0 to 100.' : 'Enter a score no higher than the total.')
    add([{ subject: name, topic: row.topic.trim(), ...entry, date: row.date }])
    setRow({ ...row, topic: '', score: '' }); setMessage('')
  }
  async function upload(e) {
    const input = e.target, file = input.files[0]
    if (!file) return
    try {
      const { list, skipped } = readScores(await file.text(), subject)
      add(list)
      setMessage(`Added ${list.length} score(s)${skipped ? `; skipped ${skipped} row(s) that could not be read` : ''}.`)
    } catch (err) { setMessage(err.message) }
    input.value = ''
  }
  return (
    <details className="box">
      <summary>Past scores ({scores.length})</summary>
      <p className="hint small">Enter grades the US way: a letter grade (A+ to F), points (like 18 out of 20) or a percent. Topics with low grades get more time, and recent grades count more. Use the same topic names as in your plan, or leave the topic blank for a whole-subject grade.</p>
      {scores.length > 0 && (() => { const a = average(scores); return <p className="grade-summary small">Average: <strong className={`grade-letter g-${a.letter[0]}`}>{a.letter}</strong> ({a.pct}%) · GPA about <strong>{a.gpa.toFixed(1)}</strong> on a 4.0 scale</p> })()}
      <form className="fields" onSubmit={submit}>
        <label>Subject<input value={row.subject} onChange={set('subject')} placeholder={subject || 'Subject'} list="subjects" /></label>
        <label>Topic (optional)<input value={row.topic} onChange={set('topic')} /></label>
        <label>Graded as
          <select value={row.how} onChange={set('how')}>
            <option value="letter">Letter grade (A–F)</option><option value="points">Points (e.g. 18 out of 20)</option><option value="percent">Percent</option>
          </select>
        </label>
        {row.how === 'letter' && (
          <label>Grade
            <select value={row.grade} onChange={set('grade')}>{LETTERS.map(([l, min]) => <option key={l} value={l}>{l}{l === 'F' ? ' (below 60%)' : ` (${min}%+)`}</option>)}</select>
          </label>
        )}
        {row.how === 'points' && <>
          <label>Score<input required type="number" min="0" step="any" value={row.score} onChange={set('score')} /></label>
          <label>Out of<input required type="number" min="1" step="any" value={row.max} onChange={set('max')} /></label>
        </>}
        {row.how === 'percent' && <label>Percent<input required type="number" min="0" max="100" step="any" value={row.score} onChange={set('score')} /></label>}
        <label>Date<input type="date" max={dateKey()} value={row.date} onChange={set('date')} /></label>
        <button className="end">Add score</button>
      </form>
      <label className="small">Or import a CSV file (first row: subject,topic,score,max,date; a score can be a letter like B+)
        <input type="file" accept=".csv,text/csv,text/plain" onChange={upload} /></label>
      {message && <p className="small" role="status">{message}</p>}
      <ul className="rows">
        {[...scores].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((s) => (
          <li key={s.id}><span>{s.subject}{s.topic && ` · ${s.topic}`}: <strong className={`grade-letter g-${gradeOf(s)[0]}`}>{gradeOf(s)}</strong> {s.grade ? '' : `${s.score}/${s.max} · `}({Math.round(pct(s))}%) {s.date}</span>
            <button aria-label={`Remove score ${s.subject} ${s.topic}`} onClick={() => onChange((all) => all.filter((x) => x.id !== s.id))}>Remove</button></li>
        ))}
      </ul>
    </details>
  )
}

export function HolidaysPanel({ prefs, setPrefs, from, to, plan }) {
  const [countries, setCountries] = useState([{ code: 'IN', name: 'India' }])
  const [found, setFound] = useState({ list: [], warning: '' })
  const [city, setCity] = useState('')
  const [matches, setMatches] = useState(null)
  const [message, setMessage] = useState('')
  const [opened, setOpened] = useState(false)

  useEffect(() => { // nothing is fetched until the panel is opened
    if (!opened) return
    listCountries().then(setCountries).catch(() => setMessage('The country list could not be loaded. India still works.'))
  }, [opened])
  useEffect(() => {
    if (!opened) return
    let current = true
    getHolidays(prefs.country, from, to).then((r) => current && setFound(r))
      .catch(() => current && setFound({ list: [], warning: 'Holidays could not be loaded. Check your connection.' }))
    return () => { current = false }
  }, [opened, prefs.country, from, to])

  async function search(e) {
    e.preventDefault()
    if (!city.trim()) return
    setMessage('')
    try { setMatches(await findCity(city.trim())) } catch { setMessage('The city search is not available right now.') }
  }
  const effect = (key, label) => (
    <label>{label}
      <select value={prefs[key]} onChange={(e) => setPrefs({ [key]: e.target.value })}>
        <option value="rest">No study</option><option value="light">Half the usual time</option><option value="normal">Study as usual</option>
      </select>
    </label>
  )
  // Days in the open plan that are changed by holidays, long weekends, weather, trips or days off, with the study left.
  const changed = plan ? Object.entries(plan.notes ?? {}).filter(([d]) => d >= from && d < plan.exam).sort(([a], [b]) => a.localeCompare(b)) : []
  const studyOn = (d) => plan.sessions.filter((x) => x.date === d && x.status !== 'missed').reduce((n, x) => n + x.minutes, 0)
  return (
    <details className="box holidays-panel" onToggle={(e) => setOpened(e.currentTarget.open)}>
      <summary>Holidays, long weekends and weather</summary>
      <section className="panel-part">
        <h4>📅 Holidays and long weekends</h4>
        <div className="fields">
          <label>Country
            <select value={prefs.country} onChange={(e) => setPrefs({ country: e.target.value })}>
              <option value="">Don't consider holidays</option>
              {prefs.country && !countries.some((c) => c.code === prefs.country) && <option value={prefs.country}>{prefs.country}</option>}
              {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </label>
          {effect('holidayEffect', 'On holidays and festivals')}
          {effect('longEffect', 'On long weekends')}
        </div>
        {found.warning && <p className="small">{found.warning}</p>}
        {prefs.country && found.list.length > 0 && (
          <>
            <p className="hint small">Tick the days you observe. Public holidays are ticked already. Regions and schools differ, so check with your school.</p>
            <div className="ticks">
              {found.list.map((h) => (
                <label key={holidayKey(h)} className="check"><input type="checkbox" checked={observes(h, prefs.holidayChoice)}
                  onChange={(e) => setPrefs({ holidayChoice: { ...prefs.holidayChoice, [holidayKey(h)]: e.target.checked } })} />{pretty(h.date)}: {h.name}</label>
              ))}
            </div>
          </>
        )}
      </section>
      <section className="panel-part">
        <h4>🌦️ Weather (optional)</h4>
        <p className="small">Type your city to use its weather forecast for the next 16 days. Storm days get no study, and the time is made up on the next days; rainy days get a little more study (a good day to stay in); very hot or very cold days get lighter study. Caught in a storm today? Use "Storm: I can't study" on your plan.</p>
        <form className="inline" onSubmit={search}>
          <label>Your city<input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Dallas" /></label>
          <button>Find city</button>
        </form>
        {matches && (matches.length ? (
          <div className="stack">
            <span className="small">Choose your city:</span>
            <div className="chips">{matches.map((m) => <button key={`${m.lat},${m.lon}`} onClick={() => { setPrefs({ city: m }); setMatches(null); setCity('') }}>{m.name}</button>)}</div>
          </div>
        ) : <p className="small">No city found with that name. Try the city name only, like "Dallas".</p>)}
        {prefs.city ? (
          <p className="weather-on small">✅ Weather is on for <strong>{prefs.city.name}</strong>. <button type="button" className="link" onClick={() => { setPrefs({ city: null }); setMatches(null) }}>Turn weather off</button></p>
        ) : <p className="hint small">Weather is off.</p>}
      </section>
      <section className="panel-part">
        <h4>📋 What this changes in your plan</h4>
        {!plan ? <p className="hint small">Create a plan to see which days change.</p>
          : changed.length ? (
            <div className="table-wrap">
              <table className="plan-table changes-table">
                <thead><tr><th scope="col">Date</th><th scope="col">Why</th><th scope="col">Study that day</th></tr></thead>
                <tbody>
                  {changed.map(([d, notes]) => (
                    <tr key={d}><th scope="row">{pretty(d)}</th><td>{notes.map((n) => <span key={n} className="tag">{n}</span>)}</td><td>{studyOn(d) ? duration(studyOn(d)) : 'No study'}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="hint small">Nothing changes your plan yet: no holidays, long weekends, weather, trips or days off fall on your study days.</p>}
        {plan && <p className="hint small">After changing the country, the days you observe or your city, press <strong>Revise plan</strong> to update the plan.</p>}
      </section>
      <p className="hint small">Your city is sent to Open-Meteo for the forecast, and your country to Nager.Date for its holidays.</p>
      {message && <p className="small" role="status">{message}</p>}
    </details>
  )
}

export function TripsPanel({ blocked, today, onChange }) {
  const [row, setRow] = useState({ label: '', from: '', to: '' })
  const [found, setFound] = useState(null)
  const [message, setMessage] = useState('')
  const add = (list) => onChange((all) => [...all.filter((b) => !list.some((n) => n.id === b.id)), ...list])

  function submit(e) {
    e.preventDefault()
    const to = row.to || row.from
    if (to < row.from) return setMessage('The last day must be on or after the first day.')
    add([{ id: newSessionId(), from: row.from, to, label: row.label.trim() || 'Day off' }])
    setRow({ label: '', from: '', to: '' }); setMessage('')
  }
  async function upload(e) {
    const input = e.target, file = input.files[0]
    if (!file) return
    setFound(null)
    try {
      const r = readTrips(await file.text(), today, addDays(today, MAX_DAYS))
      setFound(r)
      setMessage(r.events.length ? '' : 'No trips or full-day events were found in that calendar.')
    } catch (err) { setMessage(err.message) }
    input.value = ''
  }
  const toggle = (id) => setFound({ ...found, events: found.events.map((e) => (e.id === id ? { ...e, pick: !e.pick } : e)) })
  const upcoming = blocked.filter((b) => b.to >= today).sort((a, b) => a.from.localeCompare(b.from))
  return (
    <details className="box">
      <summary>Trips and days off ({upcoming.length})</summary>
      <p className="hint small">No study is planned on these days. The calendar file is read in your browser and is not uploaded.</p>
      <label className="small">Import from my calendar (.ics file)
        <input type="file" accept=".ics,text/calendar" onChange={upload} /></label>
      <p className="hint small">Google Calendar: Settings → Import &amp; export → Export, then unzip and choose the .ics file. Outlook and Apple Calendar can export .ics too.</p>
      {found?.events.length > 0 && (
        <div className="stack">
          <strong className="small">Tick the days you can't study:</strong>
          <div className="ticks">
            {found.events.map((ev) => (
              <label key={ev.id} className="check"><input type="checkbox" checked={ev.pick} onChange={() => toggle(ev.id)} />
                {pretty(ev.from)}{ev.to !== ev.from && ` to ${pretty(ev.to)}`}: {ev.label}</label>
            ))}
          </div>
          {(found.repeating > 0 || found.short > 0) && <p className="hint small">Not listed: {found.repeating} repeating and {found.short} short event(s).</p>}
          <button className="primary" onClick={() => { add(found.events.filter((x) => x.pick).map(({ id, from, to, label }) => ({ id, from, to, label }))); setFound(null); setMessage('Days off added.') }}>Add ticked days</button>
        </div>
      )}
      <form className="fields" onSubmit={submit}>
        <label>What<input value={row.label} onChange={(e) => setRow({ ...row, label: e.target.value })} placeholder="e.g. Goa trip" /></label>
        <label>First day<input required type="date" min={today} value={row.from} onChange={(e) => setRow({ ...row, from: e.target.value })} /></label>
        <label>Last day<input type="date" min={row.from || today} value={row.to} onChange={(e) => setRow({ ...row, to: e.target.value })} /></label>
        <button className="end">Add days off</button>
      </form>
      {message && <p className="small" role="status">{message}</p>}
      <ul className="rows">
        {upcoming.map((b) => (
          <li key={b.id}><span>{pretty(b.from)}{b.to !== b.from && ` to ${pretty(b.to)}`}: {b.label}</span>
            <button aria-label={`Remove ${b.label}`} onClick={() => onChange((all) => all.filter((x) => x.id !== b.id))}>Remove</button></li>
        ))}
      </ul>
    </details>
  )
}
