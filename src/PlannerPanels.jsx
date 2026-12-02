import { useEffect, useState } from 'react'
import { dateKey, newSessionId } from './storage.js'
import { addDays, pretty } from './plan/dates.js'
import { holidayKey, MAX_DAYS, observes } from './plan/engine.js'
import { getHolidays, listCountries } from './plan/holidays.js'
import { findCity } from './plan/weather.js'
import { readScores } from './plan/scores.js'
import { readTrips } from './plan/calendar.js'

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function ScoresPanel({ scores, subject, onChange }) {
  const empty = { subject: subject || '', topic: '', score: '', max: '100', date: dateKey() }
  const [row, setRow] = useState(empty)
  const [message, setMessage] = useState('')
  const set = (key) => (e) => setRow({ ...row, [key]: e.target.value })
  const add = (list) => onChange((all) => [...all, ...list.map((s) => ({ ...s, id: newSessionId() }))])

  function submit(e) {
    e.preventDefault()
    const score = Number(row.score), max = Number(row.max)
    const name = (row.subject || subject || '').trim()
    if (!name || !(max > 0) || score > max) return setMessage('Enter a subject, and a score no higher than the total.')
    add([{ subject: name, topic: row.topic.trim(), score, max, date: row.date }])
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
      <p className="hint small">Topics you scored low in get more time, and recent scores count more. Use the same topic names as in your plan. Leave the topic blank for a whole-subject score, which changes how early you should start.</p>
      <form className="fields" onSubmit={submit}>
        <label>Subject<input value={row.subject} onChange={set('subject')} placeholder={subject || 'Subject'} list="subjects" /></label>
        <label>Topic (optional)<input value={row.topic} onChange={set('topic')} /></label>
        <label>Score<input required type="number" min="0" step="any" value={row.score} onChange={set('score')} /></label>
        <label>Out of<input required type="number" min="1" step="any" value={row.max} onChange={set('max')} /></label>
        <label>Date<input type="date" max={dateKey()} value={row.date} onChange={set('date')} /></label>
        <button className="end">Add score</button>
      </form>
      <label className="small">Or import a CSV file (first row: subject,topic,score,max,date)
        <input type="file" accept=".csv,text/csv,text/plain" onChange={upload} /></label>
      {message && <p className="small" role="status">{message}</p>}
      <ul className="rows">
        {[...scores].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((s) => (
          <li key={s.id}><span>{s.subject}{s.topic && ` · ${s.topic}`}: <strong>{s.score}/{s.max}</strong> ({Math.round((s.score / s.max) * 100)}%) {s.date}</span>
            <button aria-label={`Remove score ${s.subject} ${s.topic}`} onClick={() => onChange((all) => all.filter((x) => x.id !== s.id))}>Remove</button></li>
        ))}
      </ul>
    </details>
  )
}

export function HolidaysPanel({ prefs, setPrefs, from, to }) {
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
  return (
    <details className="box" onToggle={(e) => setOpened(e.currentTarget.open)}>
      <summary>Holidays, festivals, long weekends and weather</summary>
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
          <p className="hint small">Tick the days you observe. Public holidays are ticked already. Dates set by the moon can shift by a day, and regions differ, so check with your school.</p>
          <div className="ticks">
            {found.list.map((h) => (
              <label key={holidayKey(h)} className="check"><input type="checkbox" checked={observes(h, prefs.holidayChoice)}
                onChange={(e) => setPrefs({ holidayChoice: { ...prefs.holidayChoice, [holidayKey(h)]: e.target.checked } })} />{pretty(h.date)}: {h.name}</label>
            ))}
          </div>
        </>
      )}
      <form className="inline" onSubmit={search}>
        <label>City for weather (optional)<input value={city} onChange={(e) => setCity(e.target.value)} placeholder={prefs.city?.name ?? 'e.g. Hyderabad'} /></label>
        <button>Find city</button>
        {prefs.city && <button type="button" onClick={() => { setPrefs({ city: null }); setMatches(null) }}>Turn weather off</button>}
      </form>
      {prefs.city && <p className="small">Using weather for <strong>{prefs.city.name}</strong>.</p>}
      {matches && (matches.length ? (
        <div className="chips">{matches.map((m) => <button key={`${m.lat},${m.lon}`} onClick={() => { setPrefs({ city: m }); setMatches(null); setCity('') }}>{m.name}</button>)}</div>
      ) : <p className="small">No city found with that name.</p>)}
      <p className="hint small">Forecasts cover about 16 days; revise the plan later to use newer ones. Your city is sent to Open-Meteo, and your country to Nager.Date (India's list is built in).</p>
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
