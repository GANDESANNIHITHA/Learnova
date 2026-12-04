import { useEffect, useRef, useState } from 'react'
import { LEVELS, course, gradeLabel } from './curriculum.js'
import { atTime, freeUsage, freeUsedUp, sendMessage, wakeTutor } from './api.js'
import { draftAfter, outgoing, withMessage } from './chat.js'
import { read, write, readJson, newSessionId } from './storage.js'
import Header from './Header.jsx'
import Message from './Message.jsx'
import VoiceRecorder from './VoiceRecorder.jsx'
import { duePlans, revision, surroundings, undo } from './plan/reschedule.js'
import { dateKey } from './storage.js'
import Planner, { DEFAULT_PREFS } from './Planner.jsx'
import StudyCalendar from './StudyCalendar.jsx'
import HistoryDialog from './HistoryDialog.jsx'
import PlansDialog from './PlansDialog.jsx'

// One workspace per user (guest = null). Only logged-in users' data is saved.
export default function Workspace({ user, onLogin, onLogout }) {
  const dataKey = user && `studymate.data.${user}`
  const [data, setData] = useState(() => {
    const saved = (dataKey && readJson(dataKey, null)) || {}
    return { chats: {}, hours: {}, plans: {}, scores: [], ...saved, prefs: { ...DEFAULT_PREFS, ...saved.prefs } }
  })
  const [currentId, setCurrentId] = useState(newSessionId)
  const [levelId, setLevelId] = useState(() => read('studymate.level') || 'high')
  const [grade, setGrade] = useState(() => read('studymate.grade'))
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState({})
  const [errors, setErrors] = useState({})
  const [showHistory, setShowHistory] = useState(false)
  const [showPlans, setShowPlans] = useState(false)
  const [usage, setUsage] = useState(freeUsage)
  const [tab, setTab] = useState('chat')
  const [focus, setFocus] = useState(null)
  const [voice, setVoice] = useState(false)
  const [tick, setTick] = useState(0)
  const rescheduling = useRef(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const deleted = useRef(new Set())
  const bottom = useRef(null)
  const level = course(levelId, grade)
  const messages = data.chats[currentId]?.messages ?? []
  const busy = !!pending[currentId]
  const error = errors[currentId]

  useEffect(() => { wakeTutor() }, [])
  // Free questions come back on their own at the reset time.
  useEffect(() => {
    if (!freeUsedUp(usage)) return
    const timer = setTimeout(() => setUsage(freeUsage()), Math.min(usage.resetAt - Date.now() + 1000, 2 ** 31 - 1))
    return () => clearTimeout(timer)
  }, [usage])
  useEffect(() => { if (dataKey) setSaveFailed(!write(dataKey, JSON.stringify(data))) }, [data, dataKey])
  // Check for missed days when the app opens, when it is looked at again, and every few minutes (e.g. past midnight).
  useEffect(() => {
    const again = () => { if (!document.hidden) setTick((t) => t + 1) }
    const timer = setInterval(again, 300000)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('online', again)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again); window.removeEventListener('online', again) }
  }, [])
  useEffect(() => {
    if (!duePlans(data).length) return
    // A short wait, so marking several sessions causes one reschedule.
    const timer = setTimeout(async () => {
      if (rescheduling.current) return
      rescheduling.current = true
      try {
        const today = dateKey()
        const until = duePlans(data, today).map((p) => p.exam).sort().at(-1)
        if (!until) return
        const around = await surroundings(data.prefs, today, until)
        if (around.holidaysFailed) return // better late than planned on a holiday; tried again later
        const change = revision(around, today, { auto: true })
        setData((d) => duePlans(d, today).reduce((all, p) => ({ ...all, ...change(all, p.id) }), d))
      } finally { rescheduling.current = false }
    }, 4000)
    return () => clearTimeout(timer)
  }, [data.plans, data.prefs.autoReschedule, tick])
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }) }, [messages.length, busy, currentId, tab])

  function addMessage(id, message) {
    if (deleted.current.has(id)) return
    setData((d) => ({ ...d, chats: withMessage(d.chats, id, message) }))
  }

  async function send(text, { isRetry = false } = {}) {
    const clean = text.trim()
    const id = currentId
    if (!clean || pending[id]) return
    setErrors((e) => ({ ...e, [id]: null }))
    setPending((p) => ({ ...p, [id]: true }))
    setDraft((d) => draftAfter(d, clean))
    if (!isRetry) addMessage(id, { role: 'user', text: clean })
    try {
      addMessage(id, { role: 'tutor', text: await sendMessage(id, outgoing(clean, level.label)) })
    } catch (e) {
      setErrors((all) => ({ ...all, [id]: { message: e.message, text: clean, limited: !!e.limited } }))
    } finally {
      setPending((p) => ({ ...p, [id]: false }))
      setUsage(freeUsage())
    }
  }

  function newChat() { setCurrentId(newSessionId()); setDraft(''); setTab('chat') }
  function ask(text) { setTab('chat'); send(text) }
  const changePlan = (id, fn) => setData((d) => (d.plans[id] ? { ...d, plans: { ...d.plans, [id]: fn(d.plans[id]) } } : d))
  const moved = Object.values(data.plans).filter((p) => p.unseen)
  const update = (change) => setData((d) => ({ ...d, ...change(d) }))

  function deleteChat(id) {
    deleted.current.add(id)
    setData((d) => { const chats = { ...d.chats }; delete chats[id]; return { ...d, chats } })
    if (id === currentId) newChat()
  }

  function saveHours(date, entry) {
    setData((d) => { const hours = { ...d.hours }; if (entry) hours[date] = entry; else delete hours[date]; return { ...d, hours } })
  }

  // A new level starts at its first grade.
  function changeLevel(id) { const g = course(id).grade ?? ''; setLevelId(id); setGrade(g); write('studymate.level', id); write('studymate.grade', g) }
  function changeGrade(g) { setGrade(g); write('studymate.grade', g) }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft) }
  }

  return (
    <div className="app">
      <Header user={user} onNewChat={newChat} onLogin={onLogin} onLogout={onLogout}
        onHistory={() => (user ? setShowHistory(true) : onLogin())} />
      <aside>
        <div className="panel">
          <label>Your level
            <select value={level.id} onChange={(e) => changeLevel(e.target.value)}>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </label>
          {level.grades && (
            <label>Grade
              <select value={level.grade} onChange={(e) => changeGrade(e.target.value)}>
                {level.grades.map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}
              </select>
            </label>
          )}
          <p className="hint small">{level.grades ? `${gradeLabel(level.grade)} subjects (US curriculum). Tap one to see its syllabus.` : 'Tap a subject to see its syllabus.'}</p>
          <div className="chips">
            {level.subjects.map((s) => (
              <button key={s} disabled={busy} onClick={() => ask(`Show me the ${s} syllabus`)}>{s}</button>
            ))}
          </div>
        </div>
        {user ? <StudyCalendar hours={data.hours} plans={data.plans} onSave={saveHours} /> : (
          <section className="panel">
            <h2>Study calendar</h2>
            <p className="hint small">Log in to track study hours and keep your chat history.</p>
            <button onClick={onLogin}>Log in</button>
          </section>
        )}
        <section className="panel">
          <h2>Study planner</h2>
          <p className="hint small">Plans that fit your scores, holidays, weather and trips, with reminders.</p>
          <button className="primary" onClick={() => setTab('plan')}>Open planner</button>
        </section>
        <datalist id="subjects">{level.subjects.map((s) => <option key={s} value={s} />)}</datalist>
      </aside>
      <main>
        <div className="tabs">
          <button className={tab === 'chat' ? 'on' : ''} aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>Chat</button>
          <button className={tab === 'plan' ? 'on' : ''} aria-pressed={tab === 'plan'} onClick={() => setTab('plan')}>Study planner</button>
        </div>
        {saveFailed && <p className="form-error" role="alert">Your browser couldn't save data. It will be lost when you close this page.</p>}
        {moved.map((p) => (
          <div key={p.id} className="banner moved" role="status">
            <span><strong>{p.subject} plan rescheduled.</strong> {p.log[0]?.text}. If you use calendar reminders, import the calendar file again.</span>
            <span className="actions">
              <button onClick={() => { setFocus({ id: p.id, at: Date.now() }); setTab('plan'); changePlan(p.id, (x) => ({ ...x, unseen: false })) }}>View plan</button>
              <button onClick={() => changePlan(p.id, (x) => undo(x, dateKey()))}>Undo</button>
              <button aria-label={`Dismiss: ${p.subject} plan rescheduled`} onClick={() => changePlan(p.id, (x) => ({ ...x, unseen: false }))}>✕</button>
            </span>
          </div>
        ))}
        {tab === 'plan' && <Planner key={focus?.at ?? 'plans'} focus={focus?.id} level={level} data={data} update={update} user={user} onLogin={onLogin} onAsk={ask} chatBusy={busy} />}
        {tab === 'chat' && <>
        <div className="messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="welcome">
              <h2>What do you want to learn?</h2>
              <p>Ask a question, pick a subject, or create a timetable.</p>
              {level.starters.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
            </div>
          )}
          {messages.map((m, i) => <Message key={`${currentId}-${i}`} {...m} />)}
          {busy && <div className="msg tutor"><div className="bubble typing">Thinking…</div></div>}
          {error && (
            <div className="error" role="alert">
              <span>{error.message}</span>
              {error.limited ? <button onClick={() => setShowPlans(true)}>See plans</button>
                : <button onClick={() => send(error.text, { isRetry: true })}>Try again</button>}
            </div>
          )}
          <div ref={bottom} />
        </div>
        {voice && <VoiceRecorder user={user} onClose={() => setVoice(false)} onText={(t) => setDraft((d) => (d.trim() ? `${d.trim()} ${t}` : t))} />}
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(draft) }}>
          <textarea rows="2" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown}
            placeholder="Ask your tutor…" aria-label="Your question" />
          <button type="button" className={voice ? 'mic on' : 'mic'} aria-label="Voice recorder" aria-expanded={voice} title="Voice recorder" onClick={() => setVoice(!voice)}>🎤</button>
          <button className="primary" disabled={busy || !draft.trim() || freeUsedUp(usage)}>Send</button>
        </form>
        <p className="note usage">
          {freeUsedUp(usage) ? <><strong>Free questions used up.</strong> More at {atTime(usage.resetAt)}. </>
            : usage ? <>Free plan: {usage.used} of {usage.limit} tutor questions used. </> : <>Free plan. </>}
          <button type="button" className="link" onClick={() => setShowPlans(true)}>Upgrade</button>
        </p>
        <p className="note">AI answers can be wrong. Confirm syllabus details with your school.</p>
        </>}
      </main>
      {showPlans && <PlansDialog usage={usage} onClose={() => setShowPlans(false)} />}
      {showHistory && (
        <HistoryDialog chats={Object.values(data.chats)} currentId={currentId} onClose={() => setShowHistory(false)}
          onOpen={(id) => { setCurrentId(id); setTab('chat'); setShowHistory(false) }} onDelete={deleteChat} />
      )}
    </div>
  )
}
