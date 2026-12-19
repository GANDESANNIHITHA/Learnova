import { useEffect, useRef, useState } from 'react'
import { canTranscribe, transcribeAudio } from '../api.js'
import { read, write } from '../storage.js'
import { micError, transcribableType } from '../voiceNotes.js'
import { pickVoice } from './pickVoice.js'

const synth = globalThis.speechSynthesis
const Speech = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition
const MUTED = 'studymate.kids.muted', GROWN = 'studymate.kids.grownVoice'

// The teacher's voice. speak() resolves to true when the words were spoken to the end.
export function useVoice() {
  const [talking, setTalking] = useState(false)
  const [muted, setMuted] = useState(() => read(MUTED) === '1')
  const [child, setChild] = useState(() => read(GROWN) !== '1') // speak like a child
  const job = useRef(null)
  useEffect(() => { synth?.getVoices(); return stop }, []) // asking once makes the browser load its voices

  function stop() { job.current?.finish(false); synth?.cancel() }
  function speak(text, { pitch = 1.15, rate = 0.9 } = {}) {
    stop()
    if (!synth || muted || !text) return Promise.resolve(false)
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}/gu, ''))
      const { voice, lift } = pickVoice(synth.getVoices() ?? [], child)
      if (voice) u.voice = voice
      u.lang = voice?.lang ?? 'en-US'; u.pitch = Math.min(2, pitch + lift); u.rate = rate
      const j = { u, finish(done) { if (job.current !== j) return; clearTimeout(j.start); clearTimeout(j.limit); job.current = null; setTalking(false); resolve(done) } }
      u.onend = () => j.finish(true)
      u.onerror = () => j.finish(false)
      job.current = j
      setTalking(true)
      j.start = setTimeout(() => synth.speak(u), 60) // Chrome can drop words spoken right after a cancel
      j.limit = setTimeout(() => { synth.cancel(); j.finish(true) }, 5000 + text.length * 140) // some browsers never say they finished
    })
  }
  function toggleMuted() { stop(); setMuted(!muted); write(MUTED, muted ? '' : '1') }
  function toggleChild() { stop(); setChild(!child); write(GROWN, child ? '1' : '') }
  return { supported: !!synth, talking, muted, toggleMuted, child, toggleChild, speak, stop }
}

// Some browsers have live speech to text that doesn't work (no speech service); after one failure the recorder is used.
let liveBroken = false
const canRecord = canTranscribe && !!(globalThis.MediaRecorder && globalThis.navigator?.mediaDevices?.getUserMedia)

// Listens to one short answer. listen() resolves to { guesses: [...] }, { error }, or null if it was cancelled.
export function useEar() {
  const [state, setState] = useState('idle') // idle | starting | listening | thinking
  const job = useRef(null)
  useEffect(() => cancel, [])

  function cancel() { const j = job.current; job.current = null; if (j) { j.end?.(); j.resolve(null); setState('idle') } }
  // Finished speaking: use what was heard so far.
  function finish() { job.current?.done?.() }

  function listen({ seconds = 6 } = {}) {
    cancel()
    return new Promise((resolve) => {
      const j = { resolve }
      job.current = j
      setState('starting')
      const settle = (result) => { if (job.current !== j) return; job.current = null; setState('idle'); resolve(result) }
      if (Speech && !liveBroken) live(j, seconds, settle)
      else if (canRecord) record(j, seconds, settle)
      else settle({ error: 'This browser cannot listen. You can tap the answer instead!' })
    })
  }

  function live(j, seconds, settle) {
    const s = new Speech(), guesses = []
    let problem = '', asked = false
    s.lang = 'en-US'; s.maxAlternatives = 5; s.interimResults = false
    // Live speech to text that never starts although the microphone is allowed: use the recorder instead.
    // Until it is allowed there is no hurry, as a grown-up may need time to say yes.
    let timer = setTimeout(async () => {
      const mic = await navigator.permissions?.query({ name: 'microphone' }).catch(() => null)
      if (job.current !== j || heard || mic?.state !== 'granted' || !canRecord) return
      liveBroken = true; s.onend = null
      try { s.abort() } catch { /* not running */ }
      record(j, seconds, settle)
    }, 4000)
    let heard = false // the microphone is on
    j.done = () => {
      asked = true
      clearTimeout(timer)
      try { s.stop() } catch { /* not running */ }
      timer = setTimeout(() => settle({ guesses }), 2500) // in case the browser never says it finished
    }
    j.end = () => { clearTimeout(timer); try { s.abort() } catch { /* not running */ } }
    s.onaudiostart = () => { if (job.current !== j) return; heard = true; clearTimeout(timer); setState('listening'); timer = setTimeout(() => j.done(), (seconds + 2) * 1000) }
    s.onresult = (e) => { for (const r of Array.from(e.results)) for (const a of Array.from(r)) guesses.push(a.transcript) }
    s.onerror = (e) => { problem = e.error }
    s.onend = () => {
      clearTimeout(timer)
      if (job.current !== j) return
      if (problem === 'network' || problem === 'service-not-allowed' || problem === 'language-not-supported') {
        liveBroken = true
        if (canRecord) return record(j, seconds, settle)
        return settle({ error: 'This browser cannot listen. You can tap the answer instead!' })
      }
      if (problem === 'not-allowed') return settle({ error: 'The microphone is off. Ask a grown-up to allow it in the browser, or tap the answer.' })
      if (problem === 'audio-capture') return settle({ error: 'I cannot find a microphone. You can tap the answer instead!' })
      if (!problem && !guesses.length && !asked && canRecord) liveBroken = true // it gave up without a reason: record next time
      settle({ guesses })
    }
    try { s.start() } catch { settle({ error: 'The microphone is busy. Try again in a moment.' }) }
  }

  async function record(j, seconds, settle) {
    setState('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const release = () => stream.getTracks().forEach((t) => t.stop())
      if (job.current !== j) return release()
      const type = transcribableType(), chunks = []
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : {})
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      const timer = setTimeout(() => j.done(), seconds * 1000)
      j.done = () => { clearTimeout(timer); if (recorder.state !== 'inactive') recorder.stop() }
      j.end = j.done
      recorder.onstop = async () => {
        release()
        if (job.current !== j) return
        setState('thinking')
        try { const text = await transcribeAudio(new Blob(chunks, { type: recorder.mimeType || type || 'audio/webm' })); settle({ guesses: text ? [text] : [] }) }
        catch { settle({ error: 'I could not hear that. Try again, or tap the answer.' }) }
      }
      recorder.start()
      setState('listening')
    } catch (e) { settle({ error: `${micError(e)} You can tap the answer instead!` }) }
  }
  return { state, supported: !!Speech || canRecord, listen, finish, cancel }
}

// Records the child's own voice, to play back. The sound stays in this page and is never sent or saved.
export const canKeepVoice = !!(globalThis.MediaRecorder && globalThis.navigator?.mediaDevices?.getUserMedia)
// Resolves to { stop } once the microphone is on; stop() resolves to the address of the sound, or null if it is empty.
export async function recordVoice() {
  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const recorder = new MediaRecorder(stream), chunks = []
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    const ended = new Promise((resolve) => { recorder.onstop = resolve })
    recorder.start()
    return { async stop() {
      if (recorder.state !== 'inactive') recorder.stop()
      await ended
      stream.getTracks().forEach((t) => t.stop())
      return chunks.length ? URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })) : null
    } }
  } catch (e) { stream?.getTracks().forEach((t) => t.stop()); throw new Error(micError(e)) }
}

// A short happy tune, made in the browser.
let audio = null
export function chime(big = false) {
  try {
    audio ??= new (globalThis.AudioContext ?? globalThis.webkitAudioContext)()
    audio.resume?.()
    const notes = big ? [523, 659, 784, 1047, 1319, 1568] : [659, 784, 1047]
    notes.forEach((hz, i) => {
      const at = audio.currentTime + i * 0.09, o = audio.createOscillator(), g = audio.createGain()
      o.type = 'triangle'; o.frequency.value = hz
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.14, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.45)
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.5)
    })
  } catch { /* no sound on this device */ }
}
