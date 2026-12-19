import { useEffect, useRef, useState } from 'react'
import { LEVELS, course, gradeLabel, isOutOfSyllabus } from './curriculum.js'
import { markActive, reminderDue, studyNudge } from './plan/habits.js'
import StudyReminder from './StudyReminder.jsx'
import TodayView from './TodayView.jsx'
import LifeSkillsView from './LifeSkillsView.jsx'
import MyWeekView from './MyWeekView.jsx'
import EarnView from './EarnView.jsx'
import StudyToolsView from './StudyToolsView.jsx'
import DealsView from './DealsView.jsx'
import { CLASS_NAME, MAX_OWN_CLASSES, suggestClasses } from './curriculum.js'
import { atTime, freeUsage, freeUsedUp, makePicture, sendMessage, tutorTrialStart } from './api.js'
import { startTrial, trialInfo, trialStart } from './trial.js'
import { draftAfter, outgoing, withMessage } from './chat.js'
import { read, write, readJson, newSessionId } from './storage.js'
import { keepablePicture } from './attachments.js'
import Header from './Header.jsx'
import Message from './Message.jsx'
import Composer from './Composer.jsx'
import { duePlans, revision, surroundings, undo } from './plan/reschedule.js'
import { dateKey } from './storage.js'
import Planner, { DEFAULT_PREFS } from './Planner.jsx'
import StudyCalendar from './StudyCalendar.jsx'
import HistoryDialog from './HistoryDialog.jsx'
import ProPage from './ProPage.jsx'
import AdminPage from './AdminPage.jsx'
import PortalPage from './PortalPage.jsx'
import { activePass, proActive, readPro } from './pro.js'
import { applyTheme, themeFor, themeMessage, themePref } from './themes.js'
import { ThemeFigure } from './ThemeArt.jsx'
import { ThemeBuddy, ThemePicker } from './ThemePanel.jsx'
import Dashboard from './Dashboard.jsx'
import KidsView, { KidsBanner } from './kids/KidsView.jsx'
import { logActivity, markVisit, newBadges } from './plan/dashboard.js'

// One workspace per logged-in user, saved in this browser. App shows the sign-in screen to everyone else.
export default function Workspace({ user, portal, onUsePortal, onLeavePortal, onLogout }) {
  const dataKey = `studymate.data.${user}`
  const [data, setData] = useState(() => {
    const saved = (dataKey && readJson(dataKey, null)) || {}
    return { chats: {}, hours: {}, plans: {}, scores: [], active: [], assignments: [], myClasses: [], ...saved, prefs: { ...DEFAULT_PREFS, ...saved.prefs } }
  })
  const [currentId, setCurrentId] = useState(newSessionId)
  const [levelId, setLevelId] = useState(() => read('studymate.level') || 'high')
  const [grade, setGrade] = useState(() => read('studymate.grade'))
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState({})
  const [waking, setWaking] = useState({}) // chats whose question is waiting for the sleeping tutor to wake
  const [errors, setErrors] = useState({})
  const [showHistory, setShowHistory] = useState(false)
  const [usage, setUsage] = useState(freeUsage)
  const [pro, setPro] = useState(() => readPro(user)) // Applettek Pro: the request and, once approved, the pass
  const isPro = proActive(pro)
  // One-week free trial, started by the student's click. Before it starts and after it ends (without Pro),
  // only the payment page (and the admin screen) can be opened.
  const [, setTrialStarted] = useState(null)
  const trial = trialInfo(trialStart(user, Date.now(), tutorTrialStart()), Date.now(), isPro)
  const locked = trial.locked
  function beginTrial() { setTrialStarted(startTrial(user)); setTab('dashboard') }
  const [tab, setTab] = useState('dashboard') // each student's own dashboard opens first
  const [newClass, setNewClass] = useState('')
  const [classNote, setClassNote] = useState('')
  const [focus, setFocus] = useState(null)
  const [tick, setTick] = useState(0)
  const rescheduling = useRef(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const deleted = useRef(new Set())
  const bottom = useRef(null)
  const latest = useRef(data)
  latest.current = data
  const level = course(levelId, grade)
  // The student's theme: a favourite cartoon character (K-12) or a career avatar (college and master's).
  const theme = themeFor(level.id, data.prefs)
  const [showTheme, setShowTheme] = useState(false)
  useEffect(() => applyTheme(theme), [theme.kind, theme.id])
  const messages = data.chats[currentId]?.messages ?? []
  const busy = !!pending[currentId]
  const error = errors[currentId]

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
  // The student's dashboard: made on their first login, with each day they open Learnova.
  useEffect(() => { const today = dateKey(); setData((d) => ({ ...d, joined: d.joined ?? today, visits: markVisit(d.visits, today) })) }, [tick])
  // Badges are saved with the day they were earned.
  useEffect(() => {
    const earned = newBadges(data, dateKey())
    if (Object.keys(earned).length) setData((d) => ({ ...d, badges: { ...d.badges, ...earned } }))
  }, [data])
  // Scroll to the newest message; an empty chat stays at the top so its welcome is in view.
  useEffect(() => { if (messages.length || busy) bottom.current?.scrollIntoView({ block: 'end' }) }, [messages.length, busy, currentId, tab])
  // The daily study reminder: while Learnova is open, a notification at the student's chosen time on days without study.
  useEffect(() => {
    const check = () => {
      const d = latest.current, today = dateKey(), now = new Date().toTimeString().slice(0, 5)
      if (!reminderDue(d.prefs, d, today, now)) return
      setPrefs({ lastReminded: today, reminderHidden: '' }) // the reminder also shows again on the chat screen
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try { new Notification('Time to study - Learnova', { body: studyNudge(d, today).text, tag: 'studymate-daily' }) } catch { /* some phones only allow notifications from an installed app */ }
      }
    }
    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [])

  function addMessage(id, message) {
    if (deleted.current.has(id)) return
    setData((d) => ({ ...d, chats: withMessage(d.chats, id, message) }))
  }

  // `attachments`: photos and files from the question box. Only small pictures and names are kept with the chat.
  // `id`: the chat (the Chat screen's by default; Start here has its own). `prompt`: what the tutor gets, when it
  // differs from the student's words shown in the chat. `label`: the level label, which can name a Start here chat.
  async function send(text, { isRetry = false, attachments = [], id = currentId, prompt, label = tutorLabel } = {}) {
    const clean = text.trim()
    if ((!clean && !attachments.length) || pending[id]) return
    setErrors((e) => ({ ...e, [id]: null }))
    setPending((p) => ({ ...p, [id]: true }))
    if (id === currentId) setDraft((d) => draftAfter(d, clean))
    const files = attachments.map(({ name, type, size, thumb }) => ({ name, type, size, thumb }))
    if (!isRetry) addMessage(id, { role: 'user', text: clean, ...(files.length ? { files } : {}) })
    try {
      const reply = await sendMessage(id, outgoing(prompt ?? clean, label), { attachments, pro: activePass(pro), student: user, onWait: () => setWaking((w) => ({ ...w, [id]: true })) })
      addMessage(id, { role: 'tutor', text: reply })
      setData((d) => ({ ...d, log: logActivity(d.log, dateKey(), 'questions') })) // for today's challenges
      if (!isOutOfSyllabus(reply)) studiedToday() // asking the tutor about the syllabus counts as a study day
    } catch (e) {
      setErrors((all) => ({ ...all, [id]: { message: e.message, text: clean, attachments, prompt, label, limited: !!e.limited } }))
    } finally {
      setPending((p) => ({ ...p, [id]: false }))
      setWaking((w) => ({ ...w, [id]: false }))
      setUsage(freeUsage())
    }
  }

  function newChat() { setCurrentId(newSessionId()); setDraft(''); setTab('chat') }
  function ask(text) { setTab('chat'); send(text) }
  const changePlan = (id, fn) => setData((d) => (d.plans[id] ? { ...d, plans: { ...d.plans, [id]: fn(d.plans[id]) } } : d))
  const moved = Object.values(data.plans).filter((p) => p.unseen)
  const update = (change) => setData((d) => ({ ...d, ...change(d) }))
  const setPrefs = (patch) => setData((d) => ({ ...d, prefs: { ...d.prefs, ...patch } }))
  // The student's own classes ("Algebra I Honors", "Band") sit beside their grade's subjects, and the tutor accepts them.
  const myClasses = data.myClasses ?? []
  const classes = [...new Set([...level.subjects, ...myClasses])]
  const tutorLabel = myClasses.length ? `${level.label}; my classes: ${myClasses.join(', ')}` : level.label
  const [moreClasses, setMoreClasses] = useState(false)
  const [classAdded, setClassAdded] = useState('')
  const justAdded = classAdded
  const levelName = level.grade ? gradeLabel(level.grade) : level.label
  function addClass(e) {
    e.preventDefault()
    addClassName(newClass)
  }
  function addClassName(text) {
    const name = text.trim().replace(/\s+/g, ' ')
    if (!CLASS_NAME.test(name)) return setClassNote('Use 2-40 letters, numbers and simple punctuation, like "AP U.S. History" or "Spanish II".')
    if (classes.some((c) => c.toLowerCase() === name.toLowerCase())) return setClassNote(`${name} is already in your list.`)
    if (myClasses.length >= MAX_OWN_CLASSES) return setClassNote(`You can add up to ${MAX_OWN_CLASSES} of your own classes.`)
    setData((d) => ({ ...d, myClasses: [...(d.myClasses ?? []), name] }))
    setNewClass(''); setClassNote(''); setClassAdded(name)
  }
  const studiedToday = () => setData((d) => ({ ...d, active: markActive(d.active, dateKey()) }))
  // Life skills: the tutor coaches one practice exercise; its feedback stays on the Life skills screen, not in the chat.
  const [skillFocus, setSkillFocus] = useState(null)
  const practice = (id, context = '') => { setSkillFocus({ id, context, at: Date.now() }); setTab('skills') }
  async function coach(sessionId, ex, text) {
    try {
      const reply = await sendMessage(sessionId, outgoing(text, `${tutorLabel}; life skills: ${ex.id}`), { pro: activePass(pro), student: user })
      if (!isOutOfSyllabus(reply)) studiedToday()
      return reply
    } finally { setUsage(freeUsage()) }
  }
  // Study tools: a quiz or a note summary is one tutor answer in a chat of its own, not shown on the Chat screen.
  async function askTutor(text) {
    try {
      const reply = await sendMessage(newSessionId(), outgoing(text, tutorLabel), { pro: activePass(pro), student: user })
      if (!isOutOfSyllabus(reply)) studiedToday()
      return reply
    } finally { setUsage(freeUsage()) }
  }
  const drawPicture = (prompt, style, onWait) => makePicture(prompt, { style, level: tutorLabel, pro: activePass(pro), onWait })
  // "Make a picture" in the chat's ＋ menu: the picture and its short explanation are a tutor message in the chat.
  // A smaller copy is saved with the chat; the full-size one is kept while the page is open, for downloading.
  const [fullPictures, setFullPictures] = useState({})
  async function sendPicture(text, style, { isRetry = false, id = currentId } = {}) {
    const clean = text.trim()
    if (clean.length < 3 || pending[id]) return
    setErrors((e) => ({ ...e, [id]: null }))
    setPending((p) => ({ ...p, [id]: true }))
    if (id === currentId) setDraft((d) => draftAfter(d, clean))
    if (!isRetry) addMessage(id, { role: 'user', text: `🎨 ${clean}` })
    try {
      const p = await drawPicture(clean, style, () => setWaking((w) => ({ ...w, [id]: true })))
      const image = await keepablePicture(p.src)
      setFullPictures((f) => ({ ...f, [image]: p.src }))
      addMessage(id, { role: 'tutor', text: p.explanation, image, imagePrompt: clean })
      studiedToday()
    } catch (e) {
      setErrors((all) => ({ ...all, [id]: { message: e.message, text: clean, picture: style } }))
    } finally {
      setPending((p) => ({ ...p, [id]: false }))
      setWaking((w) => ({ ...w, [id]: false }))
    }
  }
  // The tutor for the chats inside Start here (Today screen): each of its three cards keeps its own conversation.
  const startTutor = {
    chats: data.chats, pending, waking, errors, user,
    blocked: freeUsedUp(usage) && !isPro,
    threads: data.startChats ?? {},
    setThread: (kind, id) => setData((d) => ({ ...d, startChats: { ...d.startChats, [kind]: id } })),
    send: (id, text, opts) => send(text, { ...opts, id }),
    retry: (id) => { const e = errors[id]; if (e) send(e.text, { isRetry: true, id, attachments: e.attachments, prompt: e.prompt, label: e.label }) },
    openInChat: (id) => { setCurrentId(id); setTab('chat') },
    onPro: () => setTab('pro'),
    label: tutorLabel,
  }
  const addAssignment = (a) => setData((d) => ({ ...d, assignments: [...(d.assignments ?? []), { id: newSessionId(), created: dateKey(), done: false, ...a }] }))

  function deleteChat(id) {
    deleted.current.add(id)
    setData((d) => { const chats = { ...d.chats }; delete chats[id]; return { ...d, chats } })
    if (id === currentId) newChat()
  }

  function saveHours(date, entry) {
    setData((d) => { const hours = { ...d.hours }; if (entry) hours[date] = entry; else delete hours[date]; return { ...d, hours } })
  }

  // A new level starts at its first grade.
  function changeLevel(id) { const g = course(id).grade ?? ''; setLevelId(id); setGrade(g); write('studymate.level', id); write('studymate.grade', g); if (id !== 'elem' && tab === 'kids') setTab('dashboard') }
  function changeGrade(g) { setGrade(g); write('studymate.grade', g) }

  return (
    <div className={locked ? 'app locked' : 'app'}>
      <Header user={user} portal={portal} pro={isPro} onNewChat={newChat} onLogout={onLogout} onHistory={() => setShowHistory(true)}
        onPro={() => setTab('pro')} onAdmin={() => setTab('admin')} onPortal={() => setTab('portal')} onLeavePortal={onLeavePortal} onTheme={() => setShowTheme(true)} />
      {!locked && <aside>
        <ThemeBuddy theme={theme} onChange={() => setShowTheme(true)} />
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
          <div className="chips level-subjects">
            {level.subjects.map((s) => (
              <button key={s} disabled={busy} onClick={() => ask(`Show me the ${s} syllabus`)}>{s}</button>
            ))}
            {myClasses.map((c) => (
              <span key={c} className={`chip own${c === justAdded ? ' new' : ''}`} title="A class you added"><button disabled={busy} onClick={() => ask(`Help me get started in my ${c} class: what is it usually about at my level?`)}>{c}</button>
                <button className="remove" aria-label={`Remove ${c} from my subjects`} onClick={() => { setData((d) => ({ ...d, myClasses: d.myClasses.filter((x) => x !== c) })); setClassAdded('') }}>✕</button></span>
            ))}
          </div>
          <div className="my-classes">
            <strong className="small">Add a class to my subjects</strong>
            <form className="add-class" onSubmit={addClass}>
              <input value={newClass} onChange={(e) => setNewClass(e.target.value)} placeholder="Add my own class, e.g. Algebra I Honors" aria-label="Add my own class" maxLength={40} />
              <button disabled={!newClass.trim()}>Add</button>
            </form>
            {classNote && <p className="small form-error" role="status">{classNote}</p>}
            {classAdded && !classNote && <p className="small class-added" role="status">✓ {classAdded} was added to your {levelName} subjects above.</p>}
            {(() => {
              const ideas = suggestClasses(level.id, classes, newClass)
              const shown = moreClasses || newClass.trim() ? ideas : ideas.slice(0, 6)
              if (!ideas.length || myClasses.length >= MAX_OWN_CLASSES) return null
              return (
                <div className="class-ideas">
                  <span className="hint small">{newClass.trim() ? 'Matching classes:' : 'Taking something else? Tap to add:'}</span>
                  <div className="chips">
                    {shown.map((c) => <button key={c} type="button" className="idea" onClick={() => addClassName(c)}>+ {c}</button>)}
                    {!newClass.trim() && ideas.length > 6 && <button type="button" className="link" onClick={() => setMoreClasses(!moreClasses)}>{moreClasses ? 'Fewer' : `More (${ideas.length - 6})`}</button>}
                  </div>
                </div>
              )
            })()}
            <p className="hint small">Classes you add appear with your {levelName} subjects (in green), and the tutor helps with them at your level.</p>
          </div>
        </div>
        <StudyCalendar hours={data.hours} plans={data.plans} onSave={saveHours} />
        <section className="panel">
          <h2>Study planner</h2>
          <p className="hint small">Plans that fit your scores, holidays, weather and trips, with reminders.</p>
          <button className="primary" onClick={() => setTab('plan')}>Open planner</button>
        </section>
        <datalist id="subjects">{classes.map((s) => <option key={s} value={s} />)}</datalist>
      </aside>}
      <main>
        {!locked && <div className="tabs">
          <button className={tab === 'dashboard' ? 'on' : ''} aria-pressed={tab === 'dashboard'} onClick={() => setTab('dashboard')}>Dashboard</button>
          {level.id === 'elem' && <button className={tab === 'kids' ? 'on' : ''} aria-pressed={tab === 'kids'} onClick={() => setTab('kids')}>Kids Zone</button>}
          <button className={tab === 'today' ? 'on' : ''} aria-pressed={tab === 'today'} onClick={() => setTab('today')}>Today</button>
          <button className={tab === 'chat' ? 'on' : ''} aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>Chat</button>
          <button className={tab === 'plan' ? 'on' : ''} aria-pressed={tab === 'plan'} onClick={() => setTab('plan')}>Study planner</button>
          <button className={tab === 'skills' ? 'on' : ''} aria-pressed={tab === 'skills'} onClick={() => setTab('skills')}>Life skills</button>
          <button className={tab === 'week' ? 'on' : ''} aria-pressed={tab === 'week'} onClick={() => setTab('week')}>My week</button>
          <button className={tab === 'earn' ? 'on' : ''} aria-pressed={tab === 'earn'} onClick={() => setTab('earn')}>Earn</button>
          <button className={tab === 'tools' ? 'on' : ''} aria-pressed={tab === 'tools'} onClick={() => setTab('tools')}>Study tools</button>
          <button className={tab === 'deals' ? 'on' : ''} aria-pressed={tab === 'deals'} onClick={() => setTab('deals')}>Deals</button>
        </div>}
        {locked && tab !== 'admin' && <ProPage user={user} onChange={setPro} trial={trial} onStartTrial={beginTrial} />}
        {tab === 'admin' && <AdminPage />}
        {!locked && <>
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
        {tab === 'pro' && <ProPage user={user} onChange={setPro} trial={trial} />}
        {tab === 'portal' && <PortalPage onUse={async (slug) => { await onUsePortal(slug).catch(() => {}); setTab('today') }} />}
        {tab === 'week' && <MyWeekView data={data} update={update} setPrefs={setPrefs} level={level} classes={classes} onAsk={ask} chatBusy={busy} />}
        {tab === 'earn' && <EarnView data={data} update={update} level={level} today={dateKey()} />}
        {tab === 'tools' && <StudyToolsView data={data} update={update} today={dateKey()} level={level} askTutor={askTutor} onAsk={ask} drawPicture={drawPicture}
          blocked={freeUsedUp(usage) && !isPro} onPro={() => setTab('pro')} onPlanner={() => setTab('plan')} />}
        {tab === 'deals' && <DealsView data={data} update={update} level={level} today={dateKey()} />}
        {tab === 'skills' && <LifeSkillsView progress={data.lifeSkills} setProgress={(fn) => setData((d) => ({ ...d, lifeSkills: fn(d.lifeSkills ?? {}) }))} focus={skillFocus} coach={coach} onSchedule={addAssignment} level={level} />}
        {tab === 'plan' && <Planner key={focus?.at ?? 'plans'} focus={focus?.id} level={level} data={data} update={update} onAsk={ask} chatBusy={busy} />}
        {tab === 'kids' && level.id === 'elem' && <KidsView key={level.grade} level={level} kids={data.kids} setKids={(fn) => setData((d) => ({ ...d, kids: fn(d.kids ?? {}) }))}
          askTutor={askTutor} blocked={freeUsedUp(usage) && !isPro} onPro={() => setTab('pro')} onStudied={studiedToday} />}
        {tab === 'dashboard' && <div className="dash-scroll">
          {level.id === 'elem' && <KidsBanner onOpen={() => setTab('kids')} />}
          <StudyReminder data={data} today={dateKey()} prefs={data.prefs} setPrefs={setPrefs} onPlan={() => setTab('plan')} onStudied={studiedToday} />
          <Dashboard data={data} user={user} level={level} theme={theme} today={dateKey()} onGo={setTab} update={update} classes={classes} />
        </div>}
        {tab === 'today' && <>
        <StudyReminder data={data} today={dateKey()} prefs={data.prefs} setPrefs={setPrefs} onPlan={() => setTab('plan')} onStudied={studiedToday} />
        <TodayView data={data} update={update} setPrefs={setPrefs} level={level} classes={classes} onAsk={ask} onDraft={(t) => { setTab('chat'); setDraft(t) }} onPractice={practice} onOpenWeek={() => setTab('week')} chatBusy={busy} user={user} onStudied={studiedToday} tutor={startTutor} />
        </>}
        {tab === 'chat' && <>
        <div className="chat-area">
        <ThemeFigure theme={theme} className="chat-buddy" />
        <div className="messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="welcome">
              <h2>What do you want to learn?</h2>
              {theme.kind !== 'classic' && <p className="theme-hello">{theme.kind === 'kid' ? `${theme.emoji} ${theme.name}: ${themeMessage(theme)}` : `🎯 ${theme.name}: “${themeMessage(theme)}”`}</p>}
              <p>Ask a question, pick a subject, or create a timetable.</p>
              {level.starters.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
            </div>
          )}
          {messages.map((m, i) => <Message key={`${currentId}-${i}`} {...m} full={m.image ? fullPictures[m.image] : undefined} />)}
          {busy && <div className="msg tutor"><div className="bubble typing">{waking[currentId] ? 'Waking up the tutor… It sleeps when nobody has used it for a while, so this can take up to a minute.' : messages.at(-1)?.text?.startsWith('🎨 ') ? '🎨 Making your picture…' : 'Thinking…'}</div></div>}
          {error && (
            <div className="error" role="alert">
              <span>{error.message}</span>
              {error.limited ? <button onClick={() => setTab('pro')}>Get Applettek Pro</button>
                : error.picture ? <button onClick={() => sendPicture(error.text, error.picture, { isRetry: true })}>Try again</button>
                : <button onClick={() => send(error.text, { isRetry: true, attachments: error.attachments, prompt: error.prompt, label: error.label })}>Try again</button>}
            </div>
          )}
          <div ref={bottom} />
        </div>
        </div>
        <Composer draft={draft} setDraft={setDraft} busy={busy} blocked={freeUsedUp(usage) && !isPro} user={user}
          onSend={(text, attachments) => send(text, { attachments })} onPicture={(text, style) => sendPicture(text, style)} />
        <p className="note usage">
          {isPro ? <><strong>★ Applettek Pro:</strong> unlimited tutor questions until {new Date(pro.until).toLocaleDateString()}. </>
            : trial.active ? <><strong>Free trial:</strong> {trial.daysLeft} day{trial.daysLeft > 1 ? 's' : ''} left. {freeUsedUp(usage) ? <>Free questions used up: more at {atTime(usage.resetAt)}. </> : usage ? <>{usage.used} of {usage.limit} tutor questions used. </> : null}</>
            : freeUsedUp(usage) ? <><strong>Free questions used up.</strong> More at {atTime(usage.resetAt)}. </>
              : usage ? <>Free plan: {usage.used} of {usage.limit} tutor questions used. </> : <>Free plan. </>}
          {!isPro && <button type="button" className="link" onClick={() => setTab('pro')}>Get Applettek Pro</button>}
        </p>
        <p className="note">AI answers can be wrong. Confirm syllabus details with your school.</p>
        </>}
        </>}
      </main>
      {showTheme && <ThemePicker levelId={level.id} theme={theme} onClose={() => setShowTheme(false)}
        onPick={(id) => { setPrefs({ [themePref(level.id)]: id }); setShowTheme(false) }} />}
      {showHistory && (
        <HistoryDialog chats={Object.values(data.chats)} currentId={currentId} onClose={() => setShowHistory(false)}
          onOpen={(id) => { setCurrentId(id); setTab('chat'); setShowHistory(false) }} onDelete={deleteChat} />
      )}
    </div>
  )
}
