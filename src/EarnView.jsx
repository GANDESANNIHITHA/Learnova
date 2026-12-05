import { useState } from 'react'
import { newSessionId } from './storage.js'
import { addMonths } from './plan/dates.js'
import {
  CATEGORIES, EARNING_SOURCES, INTEGRITY, JOBS, MIN_AGE, ageOn, ageRules, earningsCsv, goalProgress, hourWarnings, jobsFor, makeEntry, money, payRange, totals,
} from './earn.js'

// Earn: part-time jobs that fit the student's age, and a page to track what they earn. Opens at MIN_AGE.
export default function EarnView({ data, update, level, today }) {
  const earn = data.earn ?? {}
  const setEarn = (patch) => update((d) => ({ earn: { ...(d.earn ?? {}), ...patch } }))
  const age = ageOn(earn.birthDate, today)
  const rules = ageRules(age)
  const [page, setPage] = useState('jobs')
  const [editingAge, setEditingAge] = useState(false)

  const needsParent = rules.open && age < 18 && !earn.parentOk
  return (
    <div className="earn">
      <section className="box earn-intro">
        <h2>Earn with Integrity</h2>
        <p className="small">Find part-time jobs that are right for your age, see what you need to apply, and keep an honest record of what you earn.</p>
      </section>

      {age == null || editingAge
        ? <AgeForm birthDate={earn.birthDate} today={today} onSave={(birthDate) => { setEarn({ birthDate, parentOk: false }); setEditingAge(false) }}
            onCancel={earn.birthDate ? () => setEditingAge(false) : null} />
        : <section className="box earn-age">
            <p><strong>Your age: {age}</strong> · {rules.title}</p>
            <button type="button" className="link" onClick={() => setEditingAge(true)}>Change date of birth</button>
          </section>}

      {age != null && !editingAge && !rules.open && <Locked birthDate={earn.birthDate} />}
      {needsParent && !editingAge && <ParentCheck onOk={() => setEarn({ parentOk: true })} />}

      {age != null && !editingAge && rules.open && !needsParent && <>
        <div className="plan-tabs" role="tablist" aria-label="Earn pages">
          <button role="tab" aria-selected={page === 'jobs'} className={page === 'jobs' ? 'on' : ''} onClick={() => setPage('jobs')}>💼 Part-time jobs</button>
          <button role="tab" aria-selected={page === 'earnings'} className={page === 'earnings' ? 'on' : ''} onClick={() => setPage('earnings')}>💰 My earnings</button>
        </div>
        {page === 'jobs' ? <Jobs age={age} rules={rules} levelId={level.id} />
          : <Earnings earn={earn} setEarn={setEarn} age={age} today={today} />}
      </>}
    </div>
  )
}

function AgeForm({ birthDate, today, onSave, onCancel }) {
  const [value, setValue] = useState(birthDate ?? '')
  const age = ageOn(value, today)
  const bad = value && age == null
  return (
    <form className="box earn-age-form" onSubmit={(e) => { e.preventDefault(); if (age != null) onSave(value) }}>
      <h3>How old are you?</h3>
      <p className="small">Job rules depend on your age, so jobs are shown only for the age you really are. Your date of birth stays in this browser.</p>
      <label>Your date of birth
        <input type="date" required max={today} value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      {bad && <p className="form-error" role="alert">Please enter a real date of birth.</p>}
      <div className="actions">
        <button className="primary" disabled={age == null}>Save</button>
        {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}

function Locked({ birthDate }) {
  const opens = addMonths(birthDate, MIN_AGE * 12)
  return (
    <section className="box earn-locked">
      <h3>🔒 Part-time jobs open at {MIN_AGE}</h3>
      <p className="small">This page opens on <strong>{new Date(`${opens}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</strong>. Until then, here are good ways to get ready:</p>
      <ul className="small">
        <li>Keep your grades strong: they help you get your first job.</li>
        <li>Learn a skill you could teach or use, like coding, drawing or a sport.</li>
        <li>Help at home and in your community, and save part of any pocket money.</li>
      </ul>
    </section>
  )
}

function ParentCheck({ onOk }) {
  const [checked, setChecked] = useState(false)
  return (
    <section className="box earn-parent">
      <h3>Before you start</h3>
      <p className="small">Because you are under 18, talk with a parent or guardian before you look for work. Many states also ask for a work permit: your school counselor can help.</p>
      <label className="check"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} /> My parent or guardian knows I'm looking for part-time work</label>
      <div><button className="primary" disabled={!checked} onClick={onOk}>Continue</button></div>
    </section>
  )
}

function Jobs({ age, rules, levelId }) {
  const [category, setCategory] = useState('all')
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [remote, setRemote] = useState(false)
  const list = jobsFor({ age, levelId }, { category, onlyOpen, remote })
  const openCount = jobsFor({ age, levelId }).length
  return (
    <>
      <section className="box earn-rules">
        <h3>{rules.title}: what the law allows</h3>
        <p className="small">{rules.summary}</p>
        <ul className="small">{rules.limits.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="hint small">Based on US federal rules. Your state may be stricter, so check with your school counselor or your state's labor department.</p>
      </section>
      <section className="box earn-sources">
        <h3>How US students earn while they study</h3>
        <div className="earn-source-grid">
          {EARNING_SOURCES.map((s) => (
            <div key={s.stage} className={age >= s.minAge ? 'earn-source' : 'earn-source locked'}>
              <strong>{age >= s.minAge ? '✓' : '🔒'} {s.stage}</strong>
              <ul className="small">{s.ways.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>
      <div className="earn-filters">
        <label>Type of job
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All types</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Only jobs I can apply for ({openCount} of {JOBS.length})</label>
        <label className="check"><input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Online only</label>
      </div>
      {!list.length && <p className="hint">No jobs match. Try another type of job.</p>}
      <div className="job-cards">
        {list.map((j) => (
          <section key={j.id} className={`box job-card${j.check.ok ? '' : ' locked'}`}>
            <small className="skill-name">{j.category}{j.remote ? ' · online' : ''}</small>
            <h3>{j.title}</h3>
            <p className="job-pay">{payRange(j.pay)} <span className="hint">(typical, varies by place)</span></p>
            <p className="small">{j.about}</p>
            <ul className="small">{j.needs.map((n) => <li key={n}>{n}</li>)}</ul>
            <p className={`pill ${j.check.ok ? 'approved' : 'pending'}`}>
              {j.check.ok ? '✓ You can apply' : `🔒 ${j.check.reason}${j.check.opensIn ? ` (in ${j.check.opensIn} year${j.check.opensIn > 1 ? 's' : ''})` : ''}`}
            </p>
          </section>
        ))}
      </div>
      <section className="box earn-integrity">
        <h3>Earn with integrity</h3>
        <ul className="integrity-list">{INTEGRITY.map(([t, d]) => <li key={t}><strong>{t}.</strong> {d}</li>)}</ul>
      </section>
    </>
  )
}

const blank = (today) => ({ date: today, job: '', hours: '', rate: '', tips: '', note: '' })

function Earnings({ earn, setEarn, age, today }) {
  const entries = earn.entries ?? []
  const [form, setForm] = useState(() => blank(today))
  const [error, setError] = useState('')
  const t = totals(entries, today)
  const warnings = hourWarnings(entries, age, today)
  const goal = earn.goal ?? {}
  const progress = goalProgress(goal, entries)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const preview = makeEntry(form, 'preview')

  function add(e) {
    e.preventDefault()
    const entry = makeEntry(form, newSessionId())
    if (!entry) { setError('Check the date, job name, hours (up to 16) and pay.'); return }
    setEarn({ entries: [entry, ...entries] })
    setForm({ ...blank(today), job: form.job, rate: form.rate })
    setError('')
  }
  function download() {
    const url = URL.createObjectURL(new Blob([earningsCsv(entries)], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: 'my-earnings.csv' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const jobs = [...new Set([...entries.map((e) => e.job), ...JOBS.map((j) => j.title)])]

  return (
    <>
      <div className="earn-stats">
        <div className="stat"><strong>{money(t.weekAmount)}</strong><small>this week · {t.weekHours} h</small></div>
        <div className="stat"><strong>{money(t.monthAmount)}</strong><small>this month · {t.monthHours} h</small></div>
        <div className="stat"><strong>{money(t.allAmount)}</strong><small>all time · {t.allHours} h</small></div>
        <div className="stat"><strong>{money(t.perHour)}</strong><small>average per hour</small></div>
      </div>
      {warnings.map((w) => <p key={w} className="banner warn-banner" role="alert">⚠️ {w}</p>)}

      <form className="box earn-form" onSubmit={add}>
        <h3>Add what I earned</h3>
        <div className="earn-grid">
          <label>Date<input type="date" required max={today} value={form.date} onChange={set('date')} /></label>
          <label>Job or employer<input required list="earn-jobs" placeholder="e.g. Dog walking" value={form.job} onChange={set('job')} /></label>
          <label>Hours worked<input type="number" required min="0.25" max="16" step="0.25" value={form.hours} onChange={set('hours')} /></label>
          <label>Pay per hour ($)<input type="number" required min="0" max="500" step="0.01" value={form.rate} onChange={set('rate')} /></label>
          <label>Tips ($, optional)<input type="number" min="0" step="0.01" value={form.tips} onChange={set('tips')} /></label>
          <label>Note (optional)<input maxLength={120} placeholder="e.g. Saturday shift" value={form.note} onChange={set('note')} /></label>
        </div>
        <datalist id="earn-jobs">{jobs.map((j) => <option key={j} value={j} />)}</datalist>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          <button className="primary">Add earning{preview ? ` (${money(preview.amount)})` : ''}</button>
        </div>
      </form>

      <section className="box earn-goal">
        <h3>My savings goal</h3>
        <div className="earn-grid">
          <label>Saving for<input maxLength={40} placeholder="e.g. A laptop" value={goal.name ?? ''} onChange={(e) => setEarn({ goal: { ...goal, name: e.target.value } })} /></label>
          <label>Goal ($)<input type="number" min="0" step="1" value={goal.amount ?? ''} onChange={(e) => setEarn({ goal: { ...goal, amount: e.target.value } })} /></label>
          <label>Part of my earnings I save
            <select value={goal.savePercent ?? 50} onChange={(e) => setEarn({ goal: { ...goal, savePercent: Number(e.target.value) } })}>
              {[10, 20, 30, 50, 75, 100].map((p) => <option key={p} value={p}>{p}%</option>)}
            </select>
          </label>
        </div>
        {progress
          ? <>
              <progress value={progress.pct} max="100" aria-label="Savings goal progress" />
              <p className="small">{money(progress.saved)} of {money(progress.target)} saved{goal.name ? ` for ${goal.name}` : ''} ({progress.pct}%). {progress.left ? `${money(progress.left)} to go.` : 'Goal reached! 🎉'}</p>
            </>
          : <p className="hint small">Set a goal to see your progress. Saving part of every pay is a great habit.</p>}
      </section>

      <section className="box earn-log">
        <div className="earn-log-head">
          <h3>My earnings record</h3>
          {entries.length > 0 && <button type="button" onClick={download}>Download (CSV)</button>}
        </div>
        {!entries.length ? <p className="hint small">Nothing yet. Add your first shift above.</p> : (
          <div className="table-wrap">
            <table className="earn-table">
              <thead><tr><th>Date</th><th>Job</th><th>Hours</th><th>Pay/hour</th><th>Tips</th><th>Earned</th><th><span className="sr-only">Remove</span></th></tr></thead>
              <tbody>
                {[...entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(`${e.date}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                    <td>{e.job}{e.note && <small className="hint"> · {e.note}</small>}</td>
                    <td>{e.hours}</td><td>{money(e.rate)}</td><td>{e.tips ? money(e.tips) : '—'}</td><td><strong>{money(e.amount)}</strong></td>
                    <td><button type="button" className="link" aria-label={`Remove ${e.job} on ${e.date}`} onClick={() => setEarn({ entries: entries.filter((x) => x.id !== e.id) })}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint small">Your earnings record stays in this browser. Keep pay slips too: you may need them for taxes.</p>
      </section>
    </>
  )
}
