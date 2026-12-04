import { useEffect, useRef, useState } from 'react'
import { dateKey, newSessionId } from './storage.js'
import { clock, extension, loadNotes, micError, recordingType, removeNote, saveNote } from './voiceNotes.js'
import { canTranscribe, transcribeAudio } from './api.js'

const MAX_SECONDS = 600
const Speech = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition

// Records voice notes. Where the browser can, it also turns speech into text for the question box.
export default function VoiceRecorder({ user, onText, onClose }) {
  const [notes, setNotes] = useState([])
  const [state, setState] = useState('idle') // idle | starting | recording | paused
  const [seconds, setSeconds] = useState(0)
  const [toText, setToText] = useState(!!Speech) // speech to text is on unless the student turns it off
  const [heard, setHeard] = useState('')
  const [message, setMessage] = useState('')
  const live = useRef({}) // recorder, stream, speech, chunks, text, interim, seconds
  const alive = useRef(true)
  const supported = !!(globalThis.MediaRecorder && navigator.mediaDevices?.getUserMedia)

  useEffect(() => {
    alive.current = true
    if (user) loadNotes(user).then((l) => alive.current && setNotes(l)).catch(() => alive.current && setMessage('Saved voice notes could not be opened in this browser.'))
    return () => { alive.current = false; finish() } // closing the panel or tab stops the microphone and keeps the note
  }, [user])
  useEffect(() => {
    if (state !== 'recording') return
    const t = setInterval(() => {
      live.current.seconds += 1
      setSeconds(live.current.seconds)
      if (live.current.seconds >= MAX_SECONDS) finish()
    }, 1000)
    return () => clearInterval(t)
  }, [state])

  function startSpeech() {
    const s = new Speech()
    s.lang = navigator.language; s.continuous = true; s.interimResults = true
    s.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) live.current.text += `${e.results[i][0].transcript.trim()} `
        else interim += e.results[i][0].transcript
      }
      live.current.interim = interim
      if (alive.current) setHeard(live.current.text + interim)
    }
    s.onerror = (e) => {
      if (['no-speech', 'aborted'].includes(e.error)) return
      live.current.speech = null
      if (alive.current) setMessage('Speech to text stopped, but your voice is still being recorded.')
    }
    s.onend = () => { // browsers stop after a silence; carry on while recording
      if (live.current.speech === s && live.current.recorder?.state === 'recording') { try { s.start() } catch { /* already running */ } }
    }
    live.current.speech = s
    try { s.start() } catch { live.current.speech = null }
  }
  function stopSpeech() {
    const s = live.current.speech
    live.current.speech = null
    try { s?.stop() } catch { /* not running */ }
  }

  async function start() {
    if (state !== 'idle') return
    setMessage(''); setHeard(''); setSeconds(0); setState('starting')
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return }
      const type = recordingType()
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : {})
      const job = { recorder, stream, chunks: [], text: '', interim: '', seconds: 0, speech: null }
      live.current = job
      recorder.ondataavailable = (e) => { if (e.data.size) job.chunks.push(e.data) }
      recorder.onstop = () => store(job)
      stream.getAudioTracks()[0].onended = () => finish() // microphone unplugged
      recorder.start(1000)
      setState('recording')
      if (toText && Speech) startSpeech()
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop())
      if (alive.current) { setMessage(micError(e)); setState('idle') }
    }
  }
  function pause() {
    live.current.recorder.pause(); stopSpeech(); setState('paused')
  }
  function resume() {
    live.current.recorder.resume(); setState('recording')
    if (toText && Speech) startSpeech()
  }
  function finish() {
    const { recorder, stream } = live.current
    stopSpeech()
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    stream?.getTracks().forEach((t) => t.stop())
    if (alive.current) setState('idle')
  }
  async function store(job) {
    const type = job.recorder.mimeType || 'audio/webm'
    const blob = new Blob(job.chunks, { type })
    if (!blob.size) { if (alive.current) setMessage('Nothing was recorded.'); return }
    const note = { id: newSessionId(), user, created: Date.now(), seconds: job.seconds, type, blob, text: (job.text + job.interim).trim() }
    if (alive.current) setNotes((l) => [note, ...l])
    // Without speech to text in the browser, the tutor turns the recording into text.
    if (!note.text && !Speech && canTranscribe) {
      if (alive.current) setMessage('Turning your recording into text…')
      try { note.text = await transcribeAudio(blob) } catch (e) { if (alive.current) setMessage(e.message) }
      if (alive.current) setNotes((l) => l.map((n) => (n.id === note.id ? { ...note } : n)))
    }
    // What was said goes straight into the question box, ready to send or edit.
    if (note.text && alive.current) { onText(note.text); setMessage('Your words were added to the question box. Check them, then press Send.') }
    if (!user) return
    try { await saveNote(note) } catch { if (alive.current) setMessage('This note could not be saved. Download it before you close the page.') }
  }
  async function remove(note) {
    if (!window.confirm('Delete this voice note?')) return
    try { if (user) await removeNote(note.id); setNotes((l) => l.filter((n) => n.id !== note.id)) }
    catch { setMessage('This note could not be deleted.') }
  }

  const active = state === 'recording' || state === 'paused'
  return (
    <section className="voice" aria-label="Voice recorder">
      <div className="voice-head">
        <strong>Voice recorder</strong>
        <button type="button" aria-label="Close voice recorder" onClick={onClose}>✕</button>
      </div>
      {!supported ? <p className="small">This browser can't record audio. Try a recent Chrome, Edge, Firefox or Safari.</p> : (
        <>
          <div className="actions">
            {!active && <button type="button" className="primary" disabled={state === 'starting'} onClick={start}>{state === 'starting' ? 'Waiting for microphone…' : '● Record'}</button>}
            {state === 'recording' && <button type="button" onClick={pause}>Pause</button>}
            {state === 'paused' && <button type="button" onClick={resume}>Resume</button>}
            {active && <button type="button" className="primary" onClick={finish}>■ Stop and save</button>}
            {active && <span className={`clock ${state}`} role="timer">{state === 'paused' ? 'Paused ' : 'Recording '}{clock(seconds)} / {clock(MAX_SECONDS)}</span>}
          </div>
          {Speech ? (
            <label className="check small"><input type="checkbox" checked={toText} disabled={state !== 'idle'} onChange={(e) => setToText(e.target.checked)} />
              Also turn my speech into text (your browser may send the audio to its maker, such as Google or Apple)</label>
          ) : <p className="hint small">{canTranscribe ? 'When you stop, the tutor turns your recording into text for the question box.' : "Speech to text isn't available in this browser, but recording works."}</p>}
          {active && heard && <p className="small heard">{heard}</p>}
        </>
      )}
      {message && <p className="small" role="status">{message}</p>}
      {!user && notes.length > 0 && <p className="hint small">You're a guest, so these notes are lost when you close this panel or the page. Log in to keep them on this device.</p>}
      <ul className="voice-list">{notes.map((n) => <Note key={n.id} note={n} onText={onText} onRemove={() => remove(n)} />)}</ul>
    </section>
  )
}

function Note({ note, onText, onRemove }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const u = URL.createObjectURL(note.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [note.blob])
  const when = new Date(note.created)
  const name = `voice-note-${dateKey(when)}-${when.toTimeString().slice(0, 5).replace(":", "-")}.${extension(note.type)}`
  return (
    <li>
      <span className="small">{new Date(note.created).toLocaleString()} · {clock(note.seconds)}</span>
      {url && <audio controls preload="metadata" src={url} />}
      {note.text && <p className="small heard">{note.text}</p>}
      <span className="actions">
        {note.text && <button type="button" onClick={() => onText(note.text)}>Use as question</button>}
        {url && <a className="button" href={url} download={name}>Download</a>}
        <button type="button" onClick={onRemove}>Delete</button>
      </span>
    </li>
  )
}
