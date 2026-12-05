import { useEffect, useState } from 'react'
import { dateKey, newSessionId } from './storage.js'
import {
  DIFFICULTY, GROUPS, KINDS, catchUpPlan, directionsPrompt, dueGroup, dueLabel, dueList, dueText, isBig, milestones, missedFromLast,
  nextAction, parsePasted, planTonight, rubricChecklist, stuckPrompt, teacherMessage, testPrompt,
} from './plan/assignments.js'
import { rehearsals } from './lifeSkills.js'

// Today: what's due, what to work on first tonight, and how to get unstuck.
// "I'm stuck": the student types the problem (or switches to Chat to add a photo), and the tutor explains only the first step.
function StuckBox({ a, onAsk, onDraft, onPractice, chatBusy, onClose }) {
  const [problem, setProblem] = useState('')
  return (
    <form className="stuck-box stack" onSubmit={(e) => { e.preventDefault(); onAsk(stuckPrompt(a, problem)); onClose() }}>
      <label className="small">What are you stuck on? Type the question or step
        <textarea rows="2" autoFocus value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="e.g. Solve 3x + 5 = 20" />
      </label>
      <div className="actions">
        <button className="primary" disabled={!problem.trim() || chatBusy}>Show me the first step</button>
        <button type="button" onClick={() => { onDraft(stuckPrompt(a)); onClose() }}>Use a photo instead</button>
        <button type="button" onClick={() => { onPractice('ask-teacher', `I'm stuck on my ${a.cls ? `${a.cls} ` : ''}${KINDS[a.kind].toLowerCase()}: "${a.title}".`); onClose() }}>Practice asking my teacher</button>
        <button type="button" className="link" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function TodayView({ data, update, setPrefs, level, classes, onAsk, onDraft, onPractice, chatBusy, user, onStudied }) {
  const [stuck, setStuck] = useState(null)
  const today = dateKey()
  const assignments = data.assignments ?? []
  const minutes = data.prefs.tonightMinutes ?? 35
  const log = data.tonight
  const last = log?.date === today ? log.previous : log // the plan from the last day StudyMate was open
  const missed = missedFromLast(last, assignments, today)
  const rehearse = rehearsals(assignments, today).slice(0, Math.floor(minutes / 10)) // 5 minutes each, when there's time for more than that
  const plan = planTonight(assignments, today, minutes - rehearse.length * 5, { carried: missed.map((a) => a.id) })
  const doneTonight = new Set(log?.date === today ? log.done ?? [] : [])
  const items = plan.items.map((i) => ({ ...i, a: assignments.find((a) => a.id === i.id) }))
  const planKey = JSON.stringify(plan.items.map(({ id, minutes: m }) => [id, m]))

  // Keep tonight's plan, so tomorrow can show what was missed.
  useEffect(() => {
    update((d) => {
      const t = d.tonight, saved = plan.items.map(({ id, minutes: m }) => ({ id, minutes: m }))
      if (t?.date === today && JSON.stringify(t.items) === JSON.stringify(saved)) return {}
      if (!t && !saved.length) return {}
      return { tonight: { date: today, items: saved, done: t?.date === today ? t.done ?? [] : [], previous: t?.date === today ? t.previous ?? null : t ?? null } }
    })
  }, [planKey, today])

  const change = (id, fn) => update((d) => ({ assignments: (d.assignments ?? []).map((a) => (a.id === id ? fn(a) : a)) }))
  const markTonight = (id) => update((d) => ({ tonight: { ...d.tonight, done: [...new Set([...(d.tonight?.done ?? []), id])] } }))
  function add(list) {
    const fresh = list.map((a) => {
      const item = { id: newSessionId(), created: today, done: false, ...a, cls: a.cls.trim(), title: a.title.trim() }
      return isBig(item) ? { ...item, milestones: milestones(item, today) } : item
    })
    update((d) => ({ assignments: [...(d.assignments ?? []), ...fresh] }))
  }
  function finishStep(item) {
    const a = item.a
    if (isBig(a)) {
      const i = (a.milestones ?? []).findIndex((m) => !m.done)
      change(a.id, (x) => ({ ...x, milestones: x.milestones.map((m, j) => (j === i ? { ...m, done: true } : m)) })) // handing it in is the student's own tick
    } else if (a.kind !== 'test' && a.kind !== 'quiz') change(a.id, (x) => ({ ...x, done: true, doneAt: today }))
    markTonight(a.id)
    onStudied()
  }

  return (
    <div className="today">
      {level.id === 'elem' && <p className="banner">Plan this together with a parent or teacher: short steps work best.</p>}
      {missed.length > 0 && (
        <div className="banner moved" role="status">
          <span><strong>Not finished from your last plan:</strong> {missed.map((a) => `${a.title} (due ${dueText(a.due, today)})`).join(', ')}. {missed.length > 1 ? 'They are' : 'It is'} at the top of tonight's plan.</span>
          <span className="actions"><button onClick={() => update((d) => ({ tonight: { ...d.tonight, previous: null } }))}>Got it</button></span>
        </div>
      )}

      <section className="box tonight" aria-label="Tonight's plan">
        <div className="tonight-head">
          <h2>What to work on tonight</h2>
          <label className="minutes">I have
            <input type="number" min="5" max="300" step="5" value={minutes} onChange={(e) => setPrefs({ tonightMinutes: Math.max(0, Math.min(300, Number(e.target.value) || 0)) })} />
            minutes
          </label>
        </div>
        {!assignments.some((a) => !a.done) ? <p className="hint small">Add what's due below, and StudyMate makes a plan for the time you have.</p>
          : !items.length ? <p className="hint small">Nothing due in the next two weeks needs time tonight. Enjoy the break, or add more below.</p> : (
            <ol className="plan-list">
              {rehearse.map((r) => (
                <li key={r.id} className={doneTonight.has(r.id) ? 'done rehearsal' : 'rehearsal'}>
                  <span className="slot">5 min</span>
                  <span className="what"><strong>{r.action}</strong><small>Life skills · Give a One-Minute Talk · presentation due {dueText(r.due, today)}</small></span>
                  <span className="actions">
                    {doneTonight.has(r.id) ? <span className="tag">Done ✓</span> : <button onClick={() => { markTonight(r.id); onStudied() }}>Rehearsed</button>}
                    <button onClick={() => onPractice('one-minute-talk', `I'm rehearsing for my presentation "${assignments.find((a) => a.id === r.assignmentId)?.title}", due ${dueText(r.due, today)}.`)}>Practice now</button>
                  </span>
                </li>
              ))}
              {items.map((it) => {
                const done = doneTonight.has(it.id) || it.a.done
                const test = it.a.kind === 'test' || it.a.kind === 'quiz'
                return (
                  <li key={it.id} className={done ? 'done' : ''}>
                    <span className="slot">{it.minutes} min</span>
                    <span className="what">
                      <strong>{it.action}</strong>
                      <small>{it.a.cls || 'No class'} · {KINDS[it.a.kind]} · due {dueText(it.a.due, today)}{missed.some((m) => m.id === it.id) ? ' · missed last time' : ''}</small>
                    </span>
                    <span className="actions">
                      {!done && <button onClick={() => finishStep(it)}>{isBig(it.a) ? 'Step done' : test ? 'Practiced' : 'Finished'}</button>}
                      {done && <span className="tag">Done ✓</span>}
                      {test ? <button disabled={chatBusy} onClick={() => onAsk(testPrompt(it.a))}>Quiz me</button>
                        : <button disabled={chatBusy} aria-expanded={stuck === it.id} onClick={() => setStuck(stuck === it.id ? null : it.id)}>I'm stuck</button>}
                    </span>
                    {stuck === it.id && <StuckBox a={it.a} onAsk={onAsk} onDraft={onDraft} onPractice={onPractice} chatBusy={chatBusy} onClose={() => setStuck(null)} />}
                  </li>
                )
              })}
            </ol>
          )}
        {items.length > 0 && plan.left > 0 && <p className="hint small">That leaves {plan.left} minutes free: take a break, or read ahead.</p>}
        {plan.later.length > 0 && items.length > 0 && <p className="small pick-up"><strong>Pick up tomorrow:</strong> {plan.later.map((a) => (isBig(a) ? nextAction(a) : a.title)).join('; ')}.</p>}
      </section>

      <AddAssignments today={today} classes={classes} onAdd={add} />
      <DueList assignments={assignments} today={today} change={change} onAsk={onAsk} onDraft={onDraft} onPractice={onPractice} chatBusy={chatBusy}
        onRemove={(id) => update((d) => ({ assignments: (d.assignments ?? []).filter((a) => a.id !== id) }))} onDone={onStudied} />
      <AbsenceHelper today={today} classes={classes} user={user} onAdd={add} />
    </div>
  )
}

function ClassInput({ value, onChange, classes, id }) {
  return (
    <>
      <input value={value} onChange={(e) => onChange(e.target.value)} list={id} placeholder="e.g. Math" aria-label="Class" />
      <datalist id={id}>{classes.map((c) => <option key={c} value={c} />)}</datalist>
    </>
  )
}
const blank = (today) => ({ cls: '', title: '', kind: 'homework', due: today, difficulty: 'medium', minutes: '' })

function AddAssignments({ today, classes, onAdd }) {
  const [mode, setMode] = useState('paste')
  const [text, setText] = useState('')
  const [rows, setRows] = useState(null)
  const [one, setOne] = useState(blank(today))
  const [note, setNote] = useState('')
  const setRow = (i, patch) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const ready = rows?.length && rows.every((r) => r.title.trim() && r.due)

  function read(e) {
    e.preventDefault()
    const found = parsePasted(text, today, classes)
    setNote(found.length ? '' : 'No assignments were found. Try one per line, like "math homework due tomorrow".')
    setRows(found.length ? found.map((r) => ({ ...r, due: r.due ?? '' })) : null)
  }
  function save(list) {
    onAdd(list.map((r) => ({ ...r, minutes: Number(r.minutes) || null })))
    setNote(`Added ${list.length} assignment${list.length > 1 ? 's' : ''}. Tonight's plan is updated.`)
  }
  return (
    <section className="box add-work" aria-label="Add assignments">
      <div className="tonight-head">
        <h2>What's due?</h2>
        <div className="plan-tabs small-tabs">
          <button className={mode === 'paste' ? 'on' : ''} aria-pressed={mode === 'paste'} onClick={() => setMode('paste')}>Paste a list</button>
          <button className={mode === 'one' ? 'on' : ''} aria-pressed={mode === 'one'} onClick={() => setMode('one')}>Add one</button>
        </div>
      </div>
      {mode === 'paste' && !rows && (
        <form className="stack" onSubmit={read}>
          <label>Paste or type what's due, from your school portal, emails or handouts
            <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder={'math homework due tomorrow\na science test Friday\na history project due Monday'} />
          </label>
          <button className="primary" disabled={!text.trim()}>Read my list</button>
        </form>
      )}
      {mode === 'paste' && rows && (
        <div className="stack">
          <p className="small">Check each one, especially the due dates, then add them.</p>
          <div className="confirm-rows">
            {rows.map((r, i) => (
              <div key={i} className={`confirm-row${r.due ? '' : ' needs-date'}`}>
                <ClassInput value={r.cls} onChange={(v) => setRow(i, { cls: v })} classes={classes} id={`cls-${i}`} />
                <input value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} aria-label="What" />
                <select value={r.kind} onChange={(e) => setRow(i, { kind: e.target.value })} aria-label="Type">{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <input type="date" value={r.due} min={todayMinus(today)} onChange={(e) => setRow(i, { due: e.target.value })} aria-label="Due date" title={r.due ? 'Due date' : 'Pick the due date'} />
                <select value={r.difficulty} onChange={(e) => setRow(i, { difficulty: e.target.value })} aria-label="How hard">{Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <button aria-label={`Remove ${r.title}`} onClick={() => setRows((x) => x.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
          </div>
          {!ready && rows.length > 0 && <p className="form-error small">Pick a due date for each one.</p>}
          <div className="actions">
            <button className="primary" disabled={!ready} onClick={() => { save(rows); setRows(null); setText('') }}>Add {rows.length} assignment{rows.length === 1 ? '' : 's'}</button>
            <button onClick={() => setRows(null)}>Back</button>
          </div>
        </div>
      )}
      {mode === 'one' && (
        <form className="fields" onSubmit={(e) => { e.preventDefault(); if (!one.title.trim() || !one.due) return; save([one]); setOne(blank(today)) }}>
          <label>Class<ClassInput value={one.cls} onChange={(v) => setOne({ ...one, cls: v })} classes={classes} id="cls-one" /></label>
          <label>What<input required value={one.title} onChange={(e) => setOne({ ...one, title: e.target.value })} placeholder="e.g. Worksheet 4.2" /></label>
          <label>Type<select value={one.kind} onChange={(e) => setOne({ ...one, kind: e.target.value })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Due<input required type="date" min={todayMinus(today)} value={one.due} onChange={(e) => setOne({ ...one, due: e.target.value })} /></label>
          <label>How hard<select value={one.difficulty} onChange={(e) => setOne({ ...one, difficulty: e.target.value })}>{Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Minutes it takes (optional)<input type="number" min="5" max="600" step="5" value={one.minutes} onChange={(e) => setOne({ ...one, minutes: e.target.value })} /></label>
          <button className="primary end">Add</button>
        </form>
      )}
      {note && <p className="small" role="status">{note}</p>}
    </section>
  )
}
const todayMinus = (today) => `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`

function DueList({ assignments, today, change, onAsk, onDraft, onPractice, chatBusy, onRemove, onDone }) {
  const [view, setView] = useState('week')
  const list = dueList(assignments, today, view)
  const finished = assignments.filter((a) => a.done).length
  let group = ''
  return (
    <section className="box due-list" aria-label="Assignments">
      <div className="tonight-head">
        <h2>{view === 'today' ? 'Today' : view === 'week' ? 'This week' : 'Everything due'}</h2>
        <div className="plan-tabs small-tabs">
          {[['today', 'Today'], ['week', 'This week'], ['all', 'All']].map(([v, t]) => <button key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}
        </div>
      </div>
      {!list.length && <p className="hint small">{assignments.length ? 'Nothing due here.' : 'Nothing added yet.'}{finished ? ` ${finished} finished.` : ''}</p>}
      <ul className="rows assignments">
        {list.map((a) => {
          const g = dueGroup(a.due, today), head = g !== group ? (group = g, GROUPS[g]) : null
          return [head && <li key={`h-${g}`} className={`group-head ${g}`}>{head}</li>,
            <Assignment key={a.id} a={a} today={today} change={change} onAsk={onAsk} onDraft={onDraft} onPractice={onPractice} chatBusy={chatBusy} onRemove={() => onRemove(a.id)} onDone={onDone} />]
        })}
      </ul>
      {finished > 0 && list.length > 0 && <p className="hint small">{finished} finished.</p>}
    </section>
  )
}

function Assignment({ a, today, change, onAsk, onDraft, onPractice, chatBusy, onRemove, onDone }) {
  const [open, setOpen] = useState(false)
  const [stuck, setStuck] = useState(false)
  const [directions, setDirections] = useState(a.directions ?? '')
  const steps = a.milestones ?? [], checklist = a.checklist ?? []
  const toggle = (key, i) => change(a.id, (x) => ({ ...x, [key]: x[key].map((m, j) => (j === i ? { ...m, done: !m.done } : m)) }))
  return (
    <li className={`assignment-row ${a.difficulty}`}>
      <div className="row-main">
        <label className="check"><input type="checkbox" checked={!!a.done} aria-label={`Finished: ${a.title}`}
          onChange={(e) => { change(a.id, (x) => ({ ...x, done: e.target.checked, doneAt: e.target.checked ? today : undefined })); if (e.target.checked) onDone() }} /></label>
        <button className="row-title link" aria-expanded={open} onClick={() => setOpen(!open)}>
          <strong>{a.title}</strong>
          <small>{a.cls || 'No class'} · {KINDS[a.kind]} · {DIFFICULTY[a.difficulty]}{a.confirm ? ' · confirm the date with your teacher' : ''}</small>
        </button>
        <span className={`due ${dueGroup(a.due, today)}`}>{dueLabel(a.due, today)}</span>
      </div>
      {isBig(a) && <p className="next-action small">Next: <strong>{nextAction(a)}</strong></p>}
      {open && (
        <div className="row-more stack">
          {steps.length > 0 && (
            <div><strong className="small">Steps</strong>
              <ul className="steps">{steps.map((m, i) => <li key={m.name}><label className="check small"><input type="checkbox" checked={m.done} onChange={() => toggle('milestones', i)} />{m.name} <span className="hint">by {dueText(m.due, today)}</span></label></li>)}</ul>
            </div>
          )}
          <label className="small">Directions or rubric (paste them here)
            <textarea rows="3" value={directions} onChange={(e) => setDirections(e.target.value)} onBlur={() => change(a.id, (x) => ({ ...x, directions }))} placeholder="Paste the instructions or rubric from your teacher" />
          </label>
          <div className="actions">
            <button disabled={!directions.trim() || chatBusy} onClick={() => { change(a.id, (x) => ({ ...x, directions })); onAsk(directionsPrompt(a, directions)) }}>Explain in plain words</button>
            <button disabled={!directions.trim()} onClick={() => change(a.id, (x) => ({ ...x, directions, checklist: rubricChecklist(directions) }))}>Turn into a checklist</button>
            <button disabled={chatBusy} aria-expanded={stuck} onClick={() => setStuck(!stuck)}>I'm stuck</button>
            {(a.kind === 'test' || a.kind === 'quiz') && <button disabled={chatBusy} onClick={() => onAsk(testPrompt(a))}>Quiz me</button>}
            <button className="link danger" onClick={() => { if (window.confirm(`Remove "${a.title}"?`)) onRemove() }}>Remove</button>
          </div>
          {stuck && <StuckBox a={a} onAsk={onAsk} onDraft={onDraft} onPractice={onPractice} chatBusy={chatBusy} onClose={() => setStuck(false)} />}
          {checklist.length > 0 && (
            <div><strong className="small">Checklist ({checklist.filter((c) => c.done).length}/{checklist.length})</strong>
              <ul className="steps">{checklist.map((c, i) => <li key={i}><label className="check small"><input type="checkbox" checked={c.done} onChange={() => toggle('checklist', i)} />{c.text}</label></li>)}</ul>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function AbsenceHelper({ today, classes, user, onAdd }) {
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState('')
  function make(e) {
    e.preventDefault()
    const missed = parsePasted(text, today, classes).map((m) => ({ ...m, due: null }))
    const plan = catchUpPlan(missed, today)
    const byClass = [...new Set(plan.map((p) => p.cls))]
    setResult({ plan, messages: (byClass.length ? byClass : ['']).map((cls) => ({ cls, text: teacherMessage({ cls, from, to, items: plan.filter((p) => p.cls === cls), name: user }) })) })
  }
  async function copy(m) {
    try { await navigator.clipboard.writeText(m.text); setCopied(m.cls) } catch { setCopied('') }
  }
  return (
    <details className="box absence">
      <summary>I was absent: help me catch up</summary>
      <form className="stack" onSubmit={make}>
        <div className="fields">
          <label>Absent from<input type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>To<input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <label>What did you miss? One per line (leave blank if you don't know yet)
          <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder={'math worksheet 5.3\nscience lab report\nEnglish reading chapter 7'} />
        </label>
        <button className="primary">Make my catch-up plan</button>
      </form>
      {result && (
        <div className="stack">
          {result.plan.length > 0 && (
            <>
              <strong className="small">Catch-up plan: one a day, so it doesn't pile up</strong>
              <ul className="steps small">{result.plan.map((p, i) => <li key={i}>{dueLabel(p.due, today)}: {p.cls ? `${p.cls}: ` : ''}{p.title}</li>)}</ul>
              <div className="actions"><button className="primary" onClick={() => { onAdd(result.plan); setResult({ ...result, plan: [], added: true }) }}>Add to my assignments</button></div>
            </>
          )}
          {result.added && <p className="small" role="status">Added. The dates are placeholders until your teachers confirm them.</p>}
          <strong className="small">Message to send your teacher{result.messages.length > 1 ? 's' : ''}</strong>
          {result.messages.map((m) => (
            <div key={m.cls} className="teacher-message">
              <textarea rows="9" readOnly value={m.text} aria-label={`Message to ${m.cls || 'your'} teacher`} />
              <div className="actions"><button onClick={() => copy(m)}>{copied === m.cls ? 'Copied ✓' : 'Copy message'}</button></div>
            </div>
          ))}
          <p className="hint small">Check the message, add your teacher's name, then send it by email or your school portal.</p>
        </div>
      )}
    </details>
  )
}
