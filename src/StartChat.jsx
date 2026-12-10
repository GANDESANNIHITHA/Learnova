import { useEffect, useRef, useState } from 'react'
import Composer from './Composer.jsx'
import Message from './Message.jsx'
import useDictation from './useDictation.js'
import { newSessionId } from './storage.js'
import { firstPrompt, startLabel } from './startChats.js'

// A text box with a 🎤 button: speak instead of typing. Spoken words are added after what is already typed.
export function MicField({ value, onChange, placeholder, ...props }) {
  const before = useRef('')
  const dictation = useDictation((heard) => onChange(before.current + heard))
  const on = dictation.state === 'listening'
  function toggle() {
    if (!on) before.current = value.trim() ? `${value.trim()} ` : ''
    dictation.toggle()
  }
  const status = dictation.state === 'starting' ? 'Waiting for the microphone…'
    : on ? 'Listening… tap 🎤 to stop.' : dictation.state === 'transcribing' ? 'Turning your speech into text…' : dictation.message
  return (
    <span className={`mic-field${on ? ' listening' : ''}`}>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={on ? 'Listening… speak now' : placeholder} {...props} />
      {dictation.supported && (
        <button type="button" className={`icon mic ${dictation.state}`} aria-pressed={on} onClick={toggle}
          disabled={dictation.state === 'starting' || dictation.state === 'transcribing'}
          aria-label={on ? 'Stop speaking' : 'Speak instead of typing'} title={on ? 'Stop' : 'Speak instead of typing'}>🎤</button>
      )}
      {status && <small className="mic-status" role="status">{status}</small>}
    </span>
  )
}

// A chat with the tutor inside a Start here card, like the Chat screen: type, speak, record voice notes,
// take a photo or add files. Each card keeps its own conversation, which also appears in chat history.
// `context()` gives what the app already knows (class, late work, minutes a day) for the first message.
export default function StartChat({ kind, tutor, context = () => ({}), title, intro, placeholder, safety }) {
  const saved = tutor.threads[kind]
  const id = saved && tutor.chats[saved] ? saved : null // a chat deleted from history starts fresh
  const messages = id ? tutor.chats[id].messages : []
  const busy = !!(id && tutor.pending[id])
  const error = id ? tutor.errors[id] : null
  const [draft, setDraft] = useState('')
  const bottom = useRef(null)
  const list = useRef(null)
  useEffect(() => { if (list.current && (messages.length || busy)) list.current.scrollTop = list.current.scrollHeight }, [messages.length, busy])

  function send(text, attachments) {
    const chatId = id ?? newSessionId()
    if (!id) tutor.setThread(kind, chatId)
    const first = messages.length === 0
    tutor.send(chatId, text, { attachments, label: startLabel(tutor.label, kind), ...(first ? { prompt: firstPrompt(kind, text, context()) } : {}) })
    setDraft('')
  }
  const unsafe = safety && messages.some((m) => m.role === 'user' && safety(m.text ?? ''))

  return (
    <div className="start-chat stack" aria-label={title}>
      <div className="start-chat-head">
        <strong>{title}</strong>
        {id && <span className="start-chat-links">
          <button type="button" className="link" onClick={() => tutor.openInChat(id)}>Open in Chat</button>
          <button type="button" className="link" disabled={busy} onClick={() => { tutor.setThread(kind, null); setDraft('') }}>Start over</button>
        </span>}
      </div>
      {messages.length === 0 && !busy && <p className="hint small">{intro}</p>}
      {(messages.length > 0 || busy) && (
        <div className="messages start-chat-messages" ref={list} aria-live="polite">
          {messages.map((m, i) => <Message key={`${id}-${i}`} {...m} />)}
          {busy && <div className="msg tutor"><div className="bubble typing">{tutor.waking[id] ? 'Waking up the tutor… this can take up to a minute.' : 'Thinking…'}</div></div>}
          <div ref={bottom} />
        </div>
      )}
      {unsafe && (
        <div className="banner safety" role="note">
          <strong>You don't have to handle this alone.</strong> If someone is hurting you or you feel unsafe, tell a trusted adult today. If you're thinking about hurting yourself, call or text <strong>988</strong> (US) any time.
        </div>
      )}
      {error && (
        <div className="error" role="alert">
          <span>{error.message}</span>
          {error.limited ? <button type="button" onClick={tutor.onPro}>Get Applettek Pro</button>
            : <button type="button" onClick={() => tutor.retry(id)}>Try again</button>}
        </div>
      )}
      <Composer draft={draft} setDraft={setDraft} busy={busy} blocked={tutor.blocked} user={tutor.user} onSend={send}
        placeholder={placeholder} label={`Message the tutor: ${title}`} />
      {tutor.blocked && <p className="note small">Free questions are used up for now. <button type="button" className="link" onClick={tutor.onPro}>Get Applettek Pro</button></p>}
    </div>
  )
}
