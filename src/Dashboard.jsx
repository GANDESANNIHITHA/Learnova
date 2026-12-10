import { useState } from 'react'
import { assignmentOverview, dashboard, streakMessage } from './plan/dashboard.js'
import { KINDS, dueLabel, dueGroup, parseLine } from './plan/assignments.js'
import { dailyQuote } from './plan/motivation.js'
import { duration, toDate } from './plan/dates.js'
import { ThemeFigure } from './ThemeArt.jsx'

const day = (key, opts = { month: 'short', day: 'numeric' }) => toDate(key).toLocaleDateString('en-US', opts)

// Each student's own dashboard: their daily streak, today's challenges, badges and study stats.
// It is made the first time they log in and fills up as they study.
export default function Dashboard({ data, user, level, theme, today, onGo, update, classes = [] }) {
  const d = dashboard(data, today)
  const { stats } = d
  const firstDay = d.joined === today && stats.studyDays <= 1
  const earned = d.badges.filter((b) => b.earned).length
  const [skip, setSkip] = useState(0)
  const quote = dailyQuote(today, skip)

  return (
    <div className="dashboard">
      <section className="dash-hero">
        {theme.kind !== 'classic' && <ThemeFigure theme={theme} className="dash-figure" />}
        <div className="dash-welcome">
          <h2>{firstDay ? `Welcome to your dashboard, ${user}! 🎉` : `Welcome back, ${user}! 👋`}</h2>
          <p className="small">{level.label} · Dashboard since {day(d.joined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          <p className="dash-streak-line">{streakMessage(stats)}</p>
        </div>
        <div className={`dash-flame${stats.studiedToday ? ' lit' : ''}`} aria-label={`${stats.streak}-day streak`}>
          <span aria-hidden="true">🔥</span><strong>{stats.streak}</strong><small>day streak</small>
        </div>
      </section>

      <section className="box dash-quote" aria-label="Daily motivation">
        <h3>💡 Daily motivation</h3>
        <blockquote>
          <p>“{quote.text}”</p>
          <footer>— {quote.author}</footer>
        </blockquote>
        <button type="button" className="link" onClick={() => setSkip(skip + 1)}>Another quote</button>
      </section>

      {d.newToday.length > 0 && (
        <p className="banner dash-new" role="status">🎉 New badge{d.newToday.length > 1 ? 's' : ''} today: {d.newToday.map((b) => `${b.icon} ${b.name}`).join(', ')}!</p>
      )}

      <div className="dash-stats">
        {[['🔥', stats.streak, 'day streak'], ['🏅', stats.best, 'best streak'], ['⏱️', duration(stats.weekMinutes), 'studied this week'],
          ['💬', stats.questions, 'questions asked'], ['📚', stats.homework, 'homework done'], ['🏆', `${earned}/${d.badges.length}`, 'badges']].map(([icon, value, label]) => (
          <div key={label} className="dash-stat"><span aria-hidden="true">{icon}</span><strong>{value}</strong><small>{label}</small></div>
        ))}
      </div>

      <StudentsPanel data={data} today={today} classes={classes} update={update} onGo={onGo} />

      <div className="dash-grid">
        <section className="box dash-today" aria-label="Today's challenges">
          <h3>🎯 Today's challenges <span className="tag">{d.today.done}/{d.today.list.length}</span></h3>
          <ul>
            {d.today.list.map((c) => (
              <li key={c.id} className={c.done ? 'done' : ''}>
                <span className="dash-check" aria-hidden="true">{c.done ? '✓' : c.icon}</span>
                <span className="dash-challenge">
                  <span>{c.text}</span>
                  <span className="dash-bar" role="progressbar" aria-label={c.text} aria-valuenow={c.progress} aria-valuemin={0} aria-valuemax={c.target}><span style={{ width: `${(c.progress / c.target) * 100}%` }} /></span>
                  <small>{c.progress}/{c.target}{c.unit ? ` ${c.unit}` : ''}</small>
                </span>
              </li>
            ))}
          </ul>
          {d.today.perfect
            ? <p className="banner cheer">⭐ Perfect day! You finished all of today's challenges.</p>
            : <div className="dash-actions">
              <button type="button" onClick={() => onGo('chat')}>💬 Ask the tutor</button>
              <button type="button" onClick={() => onGo('today')}>📋 Tonight's plan</button>
              <button type="button" onClick={() => onGo('plan')}>📅 Study planner</button>
            </div>}
        </section>

        <section className="box dash-calendar" aria-label="Streak calendar">
          <h3>📆 My streak calendar</h3>
          <div className="dash-cal">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => <span key={i} className="dash-wd">{w}</span>)}
            {d.calendar.map((c) => (
              <span key={c.date} className={`dash-day${c.studied ? ' on' : ''}${c.today ? ' today' : ''}${c.future ? ' future' : ''}`}
                title={`${day(c.date, { weekday: 'short', month: 'short', day: 'numeric' })}${c.studied ? ': studied' : ''}`}>
                {c.studied ? '🔥' : c.future ? '' : toDate(c.date).getDate()}
              </span>
            ))}
          </div>
          <p className="hint small">🔥 = a day you studied: asked the tutor, logged hours or finished a plan session.</p>
        </section>
      </div>

      <section className="box dash-badges" aria-label="My badges">
        <h3>🏆 My badges <span className="tag">{earned}/{d.badges.length}</span></h3>
        {d.nextBadge && <p className="small dash-next">Next up: <strong>{d.nextBadge.icon} {d.nextBadge.name}</strong>: {d.nextBadge.how.toLowerCase()}.</p>}
        <ul>
          {d.badges.map((b) => (
            <li key={b.id} className={`${b.earned ? 'earned' : 'locked'}${b.earned === today ? ' new' : ''}`} title={b.how}>
              <span className="dash-badge-icon" aria-hidden="true">{b.earned ? b.icon : '🔒'}</span>
              <strong>{b.name}</strong>
              <small>{b.earned ? `Earned ${b.earned === today ? 'today' : day(b.earned)}` : b.how}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

// Applettek Students: plan assignments and track study progress, without leaving the dashboard.
function StudentsPanel({ data, today, classes, update, onGo }) {
  const o = assignmentOverview(data, today)
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const add = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    const a = parseLine(text, today, classes)
    if (!a.due) { setNote('Add when it is due, e.g. "science test Friday".'); return }
    update((d) => ({ assignments: [...(d.assignments ?? []), { id: `a${Date.now().toString(36)}`, created: today, done: false, ...a }] }))
    setText(''); setNote(`Added: ${a.title}, due ${dueLabel(a.due, today).toLowerCase()}.`)
  }
  const finish = (id) => update((d) => ({ assignments: d.assignments.map((x) => (x.id === id ? { ...x, done: true, doneAt: today } : x)) }))

  return (
    <section className="box dash-students" aria-label="Applettek Students">
      <h3>🎓 Applettek Students</h3>
      <p className="small dash-students-sub">Plan assignments and track study progress.</p>
      <div className="dash-students-grid">
        <div>
          <h4>📝 My assignments</h4>
          <div className="dash-chips">
            <span className={o.overdue ? 'dash-chip warn' : 'dash-chip'}><strong>{o.overdue}</strong> overdue</span>
            <span className="dash-chip"><strong>{o.dueWeek}</strong> due in 7 days</span>
            <span className="dash-chip ok"><strong>{o.doneWeek}</strong> done this week</span>
          </div>
          {o.upcoming.length
            ? <ul className="dash-assign">
              {o.upcoming.map((a) => (
                <li key={a.id} className={dueGroup(a.due, today)}>
                  {update && <input type="checkbox" aria-label={`Mark ${a.title} done`} onChange={() => finish(a.id)} />}
                  <span className="dash-assign-title">{a.title}{a.cls ? <small> · {a.cls}</small> : null}</span>
                  <span className="tag">{KINDS[a.kind] ?? 'Homework'}</span>
                  <small className="dash-due">{dueLabel(a.due, today)}</small>
                </li>
              ))}
              {o.more > 0 && <li className="small dash-more">+{o.more} more this week</li>}
            </ul>
            : <p className="hint small">Nothing due in the next 7 days. Add an assignment below.</p>}
          {update && <form className="dash-add" onSubmit={add}>
            <input value={text} onChange={(e) => { setText(e.target.value); setNote('') }} placeholder="e.g. math homework due tomorrow" aria-label="Add an assignment" maxLength={120} />
            <button type="submit" disabled={!text.trim()}>Add</button>
          </form>}
          {note && <p className="small dash-note" role="status">{note}</p>}
          <button type="button" className="link" onClick={() => onGo('today')}>All assignments and tonight's plan →</button>
        </div>
        <div>
          <h4>📈 Study progress</h4>
          {o.plans.length
            ? <ul className="dash-progress">
              {o.plans.map((p) => (
                <li key={p.id}>
                  <span className="dash-progress-head"><strong>{p.subject}</strong>{p.exam && <small>{p.over ? 'Exam passed' : `Exam ${dueLabel(p.exam, today)}`}</small>}</span>
                  <span className="dash-bar" role="progressbar" aria-label={`${p.subject} plan progress`} aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${p.pct}%` }} /></span>
                  <small>{p.pct}% done · {duration(p.done)} of {duration(p.total)}</small>
                </li>
              ))}
            </ul>
            : <p className="hint small">No study plans yet. Make one for your next test.</p>}
          <button type="button" className="link" onClick={() => onGo('plan')}>{o.plans.length ? 'Open the study planner →' : 'Make a study plan →'}</button>
        </div>
      </div>
    </section>
  )
}
