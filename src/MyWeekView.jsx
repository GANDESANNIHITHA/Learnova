import { useState } from 'react'
import { dateKey } from './storage.js'
import { helpPrompts } from './plan/improve.js'
import {
  AREAS, BALANCED_DAY, HOBBY_IDEAS, MY_DAY_DEFAULTS, REFLECT, dayShares, goalDone, gradeProgress, helpIdeas, isSunday, myDay, prettyTime,
  sleepCheck, sleepNeed, suggestGoals, weekLabel, weekStart,
} from './plan/week.js'

// My week: good grades, good character and good habits, as small goals to practice and reflect on.
export default function MyWeekView({ data, update, setPrefs, level, classes, onAsk, chatBusy }) {
  const today = dateKey(), start = weekStart(today)
  const week = data.weeks?.[start] ?? {}
  const setWeek = (fn) => update((d) => ({ weeks: { ...(d.weeks ?? {}), [start]: fn(d.weeks?.[start] ?? {}) } }))
  const prefs = { bedtime: '21:30', wake: '06:30', hobby: '', ...data.prefs }
  return (
    <div className="my-week">
      <section className="box week-head">
        <h2>My week <span className="hint">{weekLabel(start)}</span></h2>
        <p className="small">Good grades, good character and good habits: one small goal for each, then a short look back on Sunday.</p>
        {isSunday(today) && !week.reflection?.savedAt && <p className="banner sunday">It's Sunday: take a few minutes to <a href="#reflect">look back on your week</a>.</p>}
      </section>
      <Goals week={week} setWeek={setWeek} data={data} level={level} prefs={prefs} setPrefs={setPrefs} today={today} />
      <GradeGoals data={data} update={update} classes={classes} onAsk={onAsk} chatBusy={chatBusy} />
      <BalancedDay prefs={prefs} setPrefs={setPrefs} level={level} tonightMinutes={data.tonight?.date === today ? (data.tonight.items ?? []).reduce((n, i) => n + i.minutes, 0) || null : null} />
      <Reflection week={week} setWeek={setWeek} weeks={data.weeks ?? {}} start={start} today={today} />
    </div>
  )
}

function Goals({ week, setWeek, data, level, prefs, setPrefs, today }) {
  const goals = week.goals
  const ideas = helpIdeas(level.id)
  const change = (id, patch) => setWeek((w) => ({ ...w, goals: w.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }))
  function make() {
    setWeek((w) => ({ ...w, goals: suggestGoals({ assignments: data.assignments ?? [], scores: data.scores ?? [], levelId: level.id, today, hobby: prefs.hobby, bedtime: prefs.bedtime }) }))
  }
  return (
    <section className="box" aria-label="My goals this week">
      <div className="tonight-head">
        <h2>My goals this week</h2>
        {goals && <button className="link small" onClick={() => { if (window.confirm('Replace this week\'s goals with new suggestions?')) make() }}>New suggestions</button>}
      </div>
      {!goals ? (
        <div className="stack">
          <p className="small">StudyMate suggests one goal for each part of your week, from your assignments and scores. You can change any of them.</p>
          <label className="small">A hobby I enjoy (optional)
            <input value={prefs.hobby} list="hobby-ideas" maxLength={40} onChange={(e) => setPrefs({ hobby: e.target.value })} placeholder="e.g. drawing" />
            <datalist id="hobby-ideas">{HOBBY_IDEAS.map((h) => <option key={h} value={h} />)}</datalist>
          </label>
          <button className="primary" onClick={make}>Suggest my goals</button>
        </div>
      ) : (
        <ul className="goals">
          {goals.map((g) => (
            <li key={g.id} className={goalDone(g) ? 'done' : ''}>
              <span className="goal-area"><span aria-hidden="true">{AREAS[g.area].icon}</span> {AREAS[g.area].label}</span>
              <input className="goal-text" value={g.text} maxLength={140} aria-label={`${AREAS[g.area].label} goal`} onChange={(e) => change(g.id, { text: e.target.value })} />
              <span className="goal-progress">
                <span className="goal-ticks" aria-label={`${g.progress} of ${g.target} done`}>{Array.from({ length: g.target }, (_, i) => <span key={i} className={i < g.progress ? 'on' : ''} />)}</span>
                {goalDone(g) ? <span className="tag">Done ✓</span> : <button onClick={() => change(g.id, { progress: g.progress + 1 })}>{g.target > 1 ? `Did it (${g.progress}/${g.target})` : 'Did it'}</button>}
                {g.progress > 0 && <button className="link small" onClick={() => change(g.id, { progress: g.progress - 1 })}>Undo</button>}
                {g.area === 'help' && !goalDone(g) && <button className="link small" onClick={() => change(g.id, { text: ideas[(ideas.indexOf(g.text) + 1) % ideas.length] })}>Another idea</button>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function GradeGoals({ data, update, classes, onAsk, chatBusy }) {
  const scores = data.scores ?? []
  const goals = data.gradeGoals ?? {}
  const withScores = [...new Set(scores.map((s) => s.subject?.trim()).filter(Boolean))]
  const shown = [...new Set([...Object.keys(goals), ...withScores])]
  const [adding, setAdding] = useState('')
  const setGoal = (cls, target) => update((d) => ({ gradeGoals: { ...(d.gradeGoals ?? {}), [cls]: target } }))
  return (
    <section className="box" aria-label="Grade goals">
      <h2>My grade goals</h2>
      <p className="hint small">Set a goal for a class. Your progress comes from the scores you add under Past scores in the Study planner.</p>
      {shown.length > 0 && (
        <ul className="grade-goals">
          {shown.map((cls) => {
            const target = goals[cls] ?? 85
            const p = gradeProgress(scores, cls, target)
            return (
              <li key={cls}>
                <span className="gg-name"><strong>{cls}</strong>
                  <label className="gg-target">goal <input type="number" min="50" max="100" step="5" value={target} onChange={(e) => setGoal(cls, Math.max(50, Math.min(100, Number(e.target.value) || 85)))} aria-label={`Grade goal for ${cls}`} />%</label>
                </span>
                {p.current == null ? <span className="hint small">No scores yet</span> : (
                  <span className="gg-meter" title={`${cls}: ${p.current}% now, goal ${target}%`}>
                    <span className="meter"><span className="fill" style={{ width: `${p.current}%` }} /><span className="goal-mark" style={{ left: `${target}%` }} /></span>
                    <span className="small"><strong>{p.current}%</strong> {p.status === 'met' ? '· goal reached ✓' : p.status === 'close' ? `· ${p.gap} points to go` : `· ${p.gap} points to go`}</span>
                  </span>
                )}
                {p.weak && p.status !== 'met' && (
                  <button disabled={chatBusy} onClick={() => onAsk(helpPrompts(p.weak.subject, p.weak.topic, p.weak.pct).practice)}>Practice {p.weak.topic} for 15 min</button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div className="add-class">
        <select value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="Class for a new grade goal">
          <option value="">Add a goal for a class…</option>
          {classes.filter((c) => !shown.includes(c)).map((c) => <option key={c}>{c}</option>)}
        </select>
        <button disabled={!adding} onClick={() => { setGoal(adding, 85); setAdding('') }}>Add</button>
      </div>
    </section>
  )
}

// A student weekday in 24 hours: the template, or "My day" adjusted around the student's real school hours, activities
// and deadlines. Ranked bars (one hue, largest first) with hours and share of the day printed beside each.
function BalancedDay({ prefs, setPrefs, level, tonightMinutes }) {
  const [view, setView] = useState('mine')
  const need = sleepNeed(level.id, level.grade)
  const sleep = sleepCheck(prefs.bedtime, prefs.wake, need)
  const mine = myDay(prefs, tonightMinutes)
  const rows = view === 'mine' ? mine.rows : BALANCED_DAY
  const shares = dayShares(rows)
  const max = Math.max(...rows.map(([, h]) => h), 1)
  const d = { ...MY_DAY_DEFAULTS, ...(prefs.myDay ?? {}) }
  const setDay = (patch) => setPrefs({ myDay: { ...d, ...patch } })
  const fmt = (h) => (Number.isInteger(h) ? h : h.toFixed(h * 4 % 2 ? 2 : 1).replace(/0$/, ''))
  return (
    <section className="box" aria-label="Student weekday, 24 hours">
      <div className="tonight-head">
        <h2>Student weekday: 24 hours</h2>
        <div className="plan-tabs small-tabs" role="group" aria-label="Which day to show">
          <button className={view === 'mine' ? 'on' : ''} aria-pressed={view === 'mine'} onClick={() => setView('mine')}>My day</button>
          <button className={view === 'template' ? 'on' : ''} aria-pressed={view === 'template'} onClick={() => setView('template')}>Template</button>
        </div>
      </div>
      <p className="hint small">{view === 'template'
        ? 'A 24-hour weekday template for a U.S. middle or high school student. Switch to My day to fit it around your own school hours, activities and deadlines.'
        : 'Your weekday, from your sleep and school times, tonight\'s homework plan and your activities. Free time and family is what\'s left; hobbies, helping others and reflection fit in there.'}</p>
      <table className="day-bars">
        <caption className="sr-only">{view === 'mine' ? 'My weekday' : 'Weekday template'}: hours and share of 24 hours</caption>
        <thead className="sr-only"><tr><th>Part of the day</th><th>Bar</th><th>Hours and share</th></tr></thead>
        <tbody>
          {rows.map(([name, hours], i) => (
            <tr key={name} title={`${name}: ${fmt(hours)} hours, ${shares[i]}% of the day`}>
              <th scope="row">{name}</th>
              <td className="bar-cell"><span className="bar" style={{ width: `${(hours / max) * 100}%` }} /></td>
              <td className="hours">{fmt(hours)} h · {shares[i]}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      {view === 'mine' && (
        <div className="sleep">
          <strong className="small">Fit it to my day</strong>
          <div className="fields">
            <label>Bedtime<input type="time" value={prefs.bedtime} onChange={(e) => e.target.value && setPrefs({ bedtime: e.target.value })} /></label>
            <label>Wake up<input type="time" value={prefs.wake} onChange={(e) => e.target.value && setPrefs({ wake: e.target.value })} /></label>
            <label>School starts<input type="time" value={d.schoolStart} onChange={(e) => e.target.value && setDay({ schoolStart: e.target.value })} /></label>
            <label>School ends<input type="time" value={d.schoolEnd} onChange={(e) => e.target.value && setDay({ schoolEnd: e.target.value })} /></label>
            <label>Sports or activities (hours)<input type="number" min="0" max="8" step="0.5" value={d.sports} onChange={(e) => setDay({ sports: e.target.value })} /></label>
            <label>Commute (hours)<input type="number" min="0" max="6" step="0.25" value={d.commute} onChange={(e) => setDay({ commute: e.target.value })} /></label>
            <label>Meals and getting ready (hours)<input type="number" min="0" max="6" step="0.25" value={d.meals} onChange={(e) => setDay({ meals: e.target.value })} /></label>
          </div>
          <p className="hint small">{mine.homeworkFromPlan ? `Homework and review comes from tonight's plan on the Today tab (${tonightMinutes} minutes), so it follows your deadlines.` : 'Homework and review uses 1.5 hours until you plan tonight on the Today tab.'}</p>
          {mine.over > 0 && <p className="small day-warning" role="status">⚠ Your day runs {fmt(mine.over)} hour{mine.over === 1 ? '' : 's'} past 24. Something has to give: on a late activity day, turn on "Late practice or activity today" on the Today tab so flexible work moves to tomorrow, rather than cutting sleep.</p>}
          {mine.over === 0 && mine.free < 1 && <p className="small day-warning" role="status">Less than an hour of free time today. That's OK now and then; if it's every day, think about which activity or task could move.</p>}
          {sleep && (
            <p className={`small sleep-verdict ${sleep.verdict}`}>
              {sleep.hours} hours of sleep. Doctors recommend {need.min} to {need.max} hours for {need.who}.{' '}
              {sleep.verdict === 'good' ? 'Nicely balanced.' : sleep.verdict === 'short' ? `Try going to bed about ${Math.round(sleep.short * 60)} minutes earlier (before ${prettyTime(earlier(prefs.bedtime, sleep.short))}).` : 'That\'s more than most people need: check your times.'}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
const earlier = (hhmm, hours) => { const [h, m] = hhmm.split(':').map(Number); const t = (h * 60 + m - Math.round(hours * 60) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }

function Reflection({ week, setWeek, weeks, start, today }) {
  const [draft, setDraft] = useState(() => week.reflection ?? {})
  const [saved, setSaved] = useState(false)
  const past = Object.entries(weeks).filter(([k, w]) => k < start && w.reflection?.savedAt).sort(([a], [b]) => b.localeCompare(a))
  const goalsDone = (week.goals ?? []).filter(goalDone).length
  return (
    <section className="box" id="reflect" aria-label="Weekly reflection">
      <h2>{isSunday(today) ? 'Look back on your week' : 'Weekly reflection (best on Sunday)'}</h2>
      <p className="hint small">Private: only you see this, and it stays on this device.{week.goals ? ` You finished ${goalsDone} of ${week.goals.length} goals this week.` : ''}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); setWeek((w) => ({ ...w, reflection: { ...draft, savedAt: today } })); setSaved(true) }}>
        {REFLECT.map(([id, q]) => (
          <label key={id}>{q}<textarea rows="2" value={draft[id] ?? ''} maxLength={600} onChange={(e) => { setDraft({ ...draft, [id]: e.target.value }); setSaved(false) }} /></label>
        ))}
        <div className="actions">
          <button className="primary" disabled={!REFLECT.some(([id]) => (draft[id] ?? '').trim())}>Save my reflection</button>
          {saved && <span className="small" role="status">Saved ✓</span>}
        </div>
      </form>
      {past.length > 0 && (
        <details className="past-reflections"><summary className="small">Past weeks ({past.length})</summary>
          {past.map(([k, w]) => (
            <div key={k} className="past-week small"><strong>{weekLabel(k)}</strong>
              {REFLECT.filter(([id]) => w.reflection[id]).map(([id, q]) => <p key={id}><em>{q}</em> {w.reflection[id]}</p>)}
            </div>
          ))}
        </details>
      )}
    </section>
  )
}
