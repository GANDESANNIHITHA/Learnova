import { useEffect, useRef, useState } from 'react'
import { canTranscribe, transcribeAudio } from './api.js'
import { clock, extension, micError, recordingType } from './voiceNotes.js'
import { analyzeSamples, delivery, deliveryFacts, deliveryLines } from './voiceAnalysis.js'

const Speech = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition
const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext
const MAX_SECONDS = 180

// Say it out loud: record, listen back, see how it sounded (pace, filler words, pauses, voice variety),
// then send the words and those measurements for feedback. The recording itself stays on this device.
export default function VoicePractice({ ex, busy, onSubmit }) {
  const [phase, setPhase] = useState('idle') // idle | starting | recording | measuring | done
  const [seconds, setSeconds] = useState(0)
  const [level, setLevel] = useState(0)
  const [heard, setHeard] = useState('')
  const [result, setResult] = useState(null) // { url, type, measured }
  const [words, setWords] = useState('')
  const [note, setNote] = useState('')
  const live = useRef({})
  const supported = !!(globalThis.MediaRecorder && navigator.mediaDevices?.getUserMedia)

  useEffect(() => () => { stopAll(); if (live.current.url) URL.revokeObjectURL(live.current.url) }, [])
  useEffect(() => {
    if (phase !== 'recording') return
    const t = setInterval(() => setSeconds((s) => { if (s + 1 >= MAX_SECONDS) stop(); return s + 1 }), 1000)
    return () => clearInterval(t)
  }, [phase])

  function stopAll() {
    const j = live.current
    cancelAnimationFrame(j.frame)
    try { j.speech?.stop() } catch { /* not running */ }
    j.speech = null
    j.stream?.getTracks().forEach((t) => t.stop())
    j.audio?.close?.().catch(() => {})
  }
  async function start() {
    setNote(''); setHeard(''); setResult(null); setWords(''); setSeconds(0); setPhase('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const type = recordingType()
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : {})
      const chunks = []
      const audio = new AudioCtx(), analyser = audio.createAnalyser()
      analyser.fftSize = 1024
      audio.createMediaStreamSource(stream).connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      const meter = () => { analyser.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; setLevel(Math.min(1, Math.sqrt(s / buf.length) * 6)); live.current.frame = requestAnimationFrame(meter) }
      live.current = { ...live.current, stream, recorder, audio, text: '' }
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      recorder.onstop = () => measure(new Blob(chunks, { type: recorder.mimeType || type || 'audio/webm' }), live.current.text.trim())
      recorder.start(1000)
      meter()
      if (Speech) { // words appear as the student speaks, where the browser can do it
        const s = new Speech()
        s.lang = navigator.language; s.continuous = true; s.interimResults = true
        s.onresult = (e) => {
          let interim = ''
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) live.current.text += `${e.results[i][0].transcript.trim()} `
            else interim += e.results[i][0].transcript
          }
          setHeard(live.current.text + interim)
        }
        s.onend = () => { if (live.current.speech === s && live.current.recorder?.state === 'recording') { try { s.start() } catch { /* running */ } } }
        live.current.speech = s
        try { s.start() } catch { live.current.speech = null }
      }
      setPhase('recording')
    } catch (e) { stopAll(); setNote(micError(e)); setPhase('idle') }
  }
  function stop() {
    const { recorder } = live.current
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    stopAll()
    setPhase('measuring')
  }
  // Measures the recording in the browser, and gets the words (live, or from the tutor when the browser can't).
  async function measure(blob, text) {
    if (!blob.size) { setNote('Nothing was recorded. Try again.'); setPhase('idle'); return }
    if (live.current.url) URL.revokeObjectURL(live.current.url)
    const url = URL.createObjectURL(blob)
    live.current.url = url
    let measured = null
    try {
      const ctx = new AudioCtx()
      const audio = await ctx.decodeAudioData(await blob.arrayBuffer())
      ctx.close?.().catch(() => {})
      measured = analyzeSamples(audio.getChannelData(0), audio.sampleRate)
    } catch { setNote('This recording could not be measured, but you can still listen to it and get feedback on the words.') }
    let said = text
    if (!said && canTranscribe) {
      setNote('Turning your recording into text…')
      try { said = await transcribeAudio(blob); setNote('') } catch (e) { setNote(`${e.message} You can type what you said below.`) }
    }
    setResult({ url, type: blob.type, measured })
    setWords(said)
    setPhase('done')
  }
  function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('audio/') || file.size > 15 * 1024 * 1024) { setNote('Choose an audio file up to 15 MB.'); return }
    setNote(''); setResult(null); setWords(''); setPhase('measuring')
    measure(file, '')
  }

  const d = result?.measured ? delivery(result.measured, words) : null
  return (
    <div className="voice-practice stack">
      {!supported && <p className="small">This browser can't record. You can upload a recording instead, or write your answer.</p>}
      <div className="actions">
        {(phase === 'idle' || phase === 'done') && supported && <button type="button" className="primary" onClick={start}>{phase === 'done' ? '● Record again' : '● Start recording'}</button>}
        {phase === 'starting' && <span className="small">Waiting for the microphone…</span>}
        {phase === 'recording' && <button type="button" className="primary stop" onClick={stop}>■ Stop</button>}
        {phase === 'recording' && <span className="clock recording" role="timer">{clock(seconds)}{ex.id === 'one-minute-talk' ? ' / aim for 1:00' : ''}</span>}
        {phase === 'measuring' && <span className="small" role="status">Listening to how it sounded…</span>}
        {(phase === 'idle' || phase === 'done') && <label className="upload small">or upload a recording<input type="file" accept="audio/*" onChange={upload} /></label>}
      </div>
      {phase === 'recording' && (
        <>
          <div className="level" aria-hidden="true"><span style={{ width: `${Math.round(level * 100)}%` }} /></div>
          {heard && <p className="small heard">{heard}</p>}
        </>
      )}
      {phase === 'done' && result && (
        <>
          <audio controls src={result.url} />
          {d && (
            <div className="delivery">
              <strong className="small">How it sounded</strong>
              <ul className="small">{deliveryLines(d).map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
          )}
          <label className="small">What you said (fix any words it heard wrong)
            <textarea rows="4" value={words} onChange={(e) => setWords(e.target.value)} placeholder="Type what you said, if it wasn't picked up." />
          </label>
          <div className="actions">
            <button type="button" className="primary" disabled={busy || words.trim().length < 10} onClick={() => onSubmit(words, d ? deliveryFacts(d) : 'not measured')}>{busy ? 'Getting a suggestion…' : 'Get feedback on how I said it'}</button>
            <a className="button small" href={result.url} download={`studymate-practice.${extension(result.type || 'audio/webm')}`}>Download my recording</a>
          </div>
        </>
      )}
      {note && <p className="small" role="status">{note}</p>}
      <p className="hint small">Your recording stays on this device and is gone when you leave this page; how it sounded is measured here too. Only the words and the measurements are sent for feedback.{Speech ? ' Live words come from your browser\'s speech service, which may send the audio to its maker (such as Google or Apple).' : ''} If the words can't be picked up live (or you upload a file), the recording is sent once to the tutor to turn it into text, and isn't kept.</p>
    </div>
  )
}
