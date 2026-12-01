import { useEffect, useRef, useState } from 'react'
import { LEVELS } from './curriculum.js'
import { sendMessage } from './api.js'
import { read, write, readJson, newSessionId } from './storage.js'
import Header from './Header.jsx'
import Message from './Message.jsx'
import TimetableForm from './TimetableForm.jsx'
import StudyCalendar from './StudyCalendar.jsx'
import HistoryDialog from './HistoryDialog.jsx'

// One workspace per user (guest = null). Only logged-in users' data is saved.
export default function Workspace({ user, onLogin, onLogout }) {
  const dataKey = user && `studymate.data.${user}`
  const [data, setData] = useState(() => (dataKey && readJson(dataKey, null)) || { chats: {}, hours: {} })
  const [currentId, setCurrentId] = useState(newSessionId)
  const [levelId, setLevelId] = useState(() => read('studymate.level') || 'high')
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState({})
  const [errors, setErrors] = useState({})
  const [showHistory, setShowHistory] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const deleted = useRef(new Set())
  const bottom = useRef(null)
  const level = LEVELS.find((l) => l.id === levelId) || LEVELS[2]
  const messages = data.chats[currentId]?.messages ?? []
  const busy = !!pending[currentId]
  const error = errors[currentId]

  useEffect(() => { if (dataKey) setSaveFailed(!write(dataKey, JSON.stringify(data))) }, [data, dataKey])
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }) }, [messages.length, busy, currentId])

  function addMessage(id, message) {
    if (deleted.current.has(id)) return
    setData((d) => {
      const chat = d.chats[id] ?? { id, title: message.text.slice(0, 60), messages: [] }
      return { ...d, chats: { ...d.chats, [id]: { ...chat, updated: Date.now(), messages: [...chat.messages, message] } } }
    })
  }

  async function send(text, { isRetry = false } = {}) {
    const clean = text.trim()
    const id = currentId
    if (!clean || pending[id]) return
    setErrors((e) => ({ ...e, [id]: null }))
    setPending((p) => ({ ...p, [id]: true }))
    setDraft('')
    if (!isRetry) addMessage(id, { role: 'user', text: clean })
    try {
      const outgoing = clean.startsWith('timetable:') ? clean : `[Student level: ${level.label}] ${clean}`
      addMessage(id, { role: 'tutor', text: await sendMessage(id, outgoing) })
    } catch (e) {
      setErrors((all) => ({ ...all, [id]: { message: e.message, text: clean } }))
    } finally {
      setPending((p) => ({ ...p, [id]: false }))
    }
  }

  function newChat() { setCurrentId(newSessionId()); setDraft('') }

  function deleteChat(id) {
    deleted.current.add(id)
    setData((d) => { const chats = { ...d.chats }; delete chats[id]; return { ...d, chats } })
    if (id === currentId) newChat()
  }

  function saveHours(date, entry) {
    setData((d) => { const hours = { ...d.hours }; if (entry) hours[date] = entry; else delete hours[date]; return { ...d, hours } })
  }

  function changeLevel(id) { setLevelId(id); write('studymate.level', id) }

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
          <div className="chips">
            {level.subjects.map((s) => (
              <button key={s} disabled={busy} onClick={() => send(`Show me the ${s} syllabus`)}>{s}</button>
            ))}
          </div>
        </div>
        {user ? <StudyCalendar hours={data.hours} onSave={saveHours} /> : (
          <section className="panel">
            <h2>Study calendar</h2>
            <p className="hint small">Log in to track study hours and keep your chat history.</p>
            <button onClick={onLogin}>Log in</button>
          </section>
        )}
        <TimetableForm level={level} hours={data.hours} disabled={busy} onSubmit={send} />
      </aside>
      <main>
        {saveFailed && <p className="form-error" role="alert">Your browser couldn't save data. It will be lost when you close this page.</p>}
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
              <button onClick={() => send(error.text, { isRetry: true })}>Try again</button>
            </div>
          )}
          <div ref={bottom} />
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(draft) }}>
          <textarea rows="2" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown}
            placeholder="Ask your tutor…" aria-label="Your question" />
          <button className="primary" disabled={busy || !draft.trim()}>Send</button>
        </form>
        <p className="note">AI answers can be wrong. Confirm syllabus details with your school.</p>
      </main>
      {showHistory && (
        <HistoryDialog chats={Object.values(data.chats)} currentId={currentId} onClose={() => setShowHistory(false)}
          onOpen={(id) => { setCurrentId(id); setShowHistory(false) }} onDelete={deleteChat} />
      )}
    </div>
  )
}
