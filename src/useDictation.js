import { useEffect, useRef, useState } from 'react'
import { micError, recordingType } from './voiceNotes.js'
import { canTranscribe, transcribeAudio } from './api.js'

const Speech = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition
const MAX_SECONDS = 300

// Speak to type. Where the browser can, words appear live as the student speaks; otherwise the recording is
// turned into text by the tutor when they stop. `onText(text)` gets the words heard so far in this go.
export default function useDictation(onText) {
  const [state, setState] = useState('idle') // idle | starting | listening | transcribing
  const [message, setMessage] = useState('')
  const job = useRef(null)
  const alive = useRef(true)
  const live = !!Speech
  const supported = live || (canTranscribe && !!(globalThis.MediaRecorder && navigator.mediaDevices?.getUserMedia))

  useEffect(() => () => { alive.current = false; stop() }, [])

  function startLive() {
    const s = new Speech()
    const j = { speech: s, final: '' }
    s.lang = navigator.language; s.continuous = true; s.interimResults = true
    s.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) j.final += `${e.results[i][0].transcript.trim()} `
        else interim += e.results[i][0].transcript
      }
      onText((j.final + interim).trim())
    }
    s.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      j.stopped = true
      if (alive.current) setMessage(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Microphone permission was refused. Allow it in the browser to speak your question.' : 'Speech to text stopped. Tap the microphone to try again.')
    }
    s.onend = () => { // browsers stop after a silence: carry on until the student taps stop
      if (job.current === j && !j.stopped) { try { s.start(); return } catch { /* already running */ } }
      if (job.current === j) { job.current = null; if (alive.current) setState('idle') }
    }
    job.current = j
    s.start()
    setState('listening')
  }

  async function startRecording() {
    setState('starting')
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return }
    // Gemini reads Ogg, MP4 and WAV recordings; browsers without live speech to text (such as Firefox) can make Ogg.
    const type = ['audio/ogg;codecs=opus', 'audio/mp4', 'audio/wav'].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? recordingType()
    const recorder = new MediaRecorder(stream, type ? { mimeType: type } : {})
    const j = { recorder, stream, chunks: [] }
    recorder.ondataavailable = (e) => { if (e.data.size) j.chunks.push(e.data) }
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop())
      clearTimeout(j.timer)
      const blob = new Blob(j.chunks, { type: recorder.mimeType || type || 'audio/webm' })
      if (!blob.size) { if (alive.current) setState('idle'); return }
      if (alive.current) setState('transcribing')
      try {
        const text = await transcribeAudio(blob)
        if (!alive.current) return
        if (text) onText(text); else setMessage('No words were heard. Try again a little closer to the microphone.')
      } catch (e) { if (alive.current) setMessage(e.message) }
      if (alive.current) setState('idle')
    }
    j.timer = setTimeout(stop, MAX_SECONDS * 1000)
    job.current = j
    recorder.start(1000)
    setState('listening')
  }

  async function start() {
    if (state !== 'idle' || !supported) return
    setMessage('')
    try { if (live) startLive(); else await startRecording() }
    catch (e) { job.current = null; if (alive.current) { setMessage(micError(e)); setState('idle') } }
  }
  function stop() {
    const j = job.current
    if (!j) return
    if (j.speech) { j.stopped = true; try { j.speech.stop() } catch { /* not running */ } }
    else if (j.recorder?.state !== 'inactive') j.recorder?.stop()
    job.current = j.speech ? job.current : null
  }
  return { state, message, supported, live, start, stop, toggle: () => (state === 'listening' ? stop() : start()) }
}
