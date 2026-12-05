import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyzeSamples, delivery, deliveryFacts, deliveryLines, fillers, pace, pitchOf } from '../src/voiceAnalysis.js'
import { exercise, voiceCoachMessage } from '../src/lifeSkills.js'
import { studentContext, syllabusRules } from '../server/syllabus.mjs'

// A voice-like sound: a fundamental with two overtones, its pitch following `f0At(seconds)`.
const RATE = 48000
const voice = (sec, f0At, gain = 0.3, rate = RATE) => {
  const a = new Float32Array(Math.round(rate * sec)); let ph = 0
  for (let i = 0; i < a.length; i++) { ph += (2 * Math.PI * f0At(i / rate)) / rate; a[i] = gain * (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.2 * Math.sin(3 * ph)) }
  return a
}
const silence = (sec) => new Float32Array(Math.round(RATE * sec))
const join = (...parts) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length } return out }

test('the pitch of a voice is found, and silence has none', () => {
  for (const hz of [95, 150, 220, 330]) {
    const p = pitchOf(voice(0.064, () => hz, 0.3, 8000), 8000)
    assert.ok(Math.abs(p - hz) / hz < 0.06, `${hz} Hz heard as ${p}`)
  }
  assert.equal(pitchOf(new Float32Array(512), 8000), null)
})

test('a flat voice and a voice that rises and falls are told apart', () => {
  const flat = analyzeSamples(voice(4, () => 150), RATE)
  assert.equal(flat.variety.verdict, 'flat')
  const varied = analyzeSamples(voice(6, (s) => 160 * 2 ** ((4 * Math.sin((2 * Math.PI * s) / 1.5)) / 12)), RATE)
  assert.equal(varied.variety.verdict, 'varied')
  assert.ok(varied.variety.semitones > 2 && varied.variety.semitones < 3.5)
  assert.ok(Math.abs(varied.variety.typicalHz - 160) < 10)
})

test('speaking time, long pauses and loudness are measured', () => {
  const m = analyzeSamples(join(silence(0.5), voice(2, () => 200), silence(2), voice(2, () => 200), silence(1), voice(1, () => 200), silence(1)), RATE)
  assert.equal(m.seconds, 9.5)
  assert.ok(Math.abs(m.speakingSeconds - 8) < 0.3, String(m.speakingSeconds)) // from first to last word
  assert.equal(m.pauses, 1) // the 2 s silence; the 1 s one is a normal pause
  assert.equal(m.loudness, 'good')
  assert.equal(analyzeSamples(voice(3, () => 180, 0.012), RATE).loudness, 'quiet')
  assert.equal(analyzeSamples(voice(3, () => 180, 0.004), RATE).loudness, 'silent') // as faint as microphone hiss
  const none = analyzeSamples(silence(2), RATE)
  assert.deepEqual([none.loudness, none.speakingSeconds, none.variety], ['silent', 0, null])
})

test('filler words and pace come from what was said', () => {
  assert.deepEqual(fillers('Um, so, uh, I think, like, you know, it is basically done. Ummm okay.'), { total: 6, words: { um: 2, uh: 1, like: 1, 'you know': 1, basically: 1 } })
  assert.equal(fillers('I like science and umbrellas.').total, 0) // "like" as a real word, and "um" inside a word, don't count
  assert.deepEqual(pace('word '.repeat(150), 60), { words: 150, wpm: 150, verdict: 'good' })
  assert.equal(pace('word '.repeat(100), 60).verdict, 'slow')
  assert.equal(pace('word '.repeat(200), 60).verdict, 'fast')
  assert.equal(pace('hi', 1), null)
})

test('students and the coach get the same measurements in plain words', () => {
  const d = delivery({ seconds: 62, speakingSeconds: 58, pauses: 2, loudness: 'quiet', variety: { semitones: 1.1, verdict: 'flat', typicalHz: 120 } }, `Um ${'word '.repeat(150)} uh`)
  const lines = deliveryLines(d).join(' ')
  for (const part of ['You spoke for 58 seconds', 'words a minute', '"um" ×1', '"uh" ×1', '2 long pauses', 'flat', 'speak up']) assert.ok(lines.includes(part), part)
  const facts = deliveryFacts(d)
  assert.match(facts, /spoke for 58 seconds; pace \d+ words a minute \(good\); filler words: um ×1, uh ×1; long pauses \(1\.5 s or more\): 2; voice variety: flat \(pitch moves about 1\.1 semitones\); quite quiet/)
})

test('a spoken try is coached on the words and on the delivery, never on the voice itself', () => {
  const msg = voiceCoachMessage(exercise('one-minute-talk'), 'Today I will talk about volcanoes.', 'spoke for 40 seconds', 2, 'Rehearsing for Friday.')
  assert.match(msg, /^Rehearsing for Friday\.\n\nThis is my try number 2, and I said it out loud\.\n\nWhat I said \(from my recording\):\n"Today I will talk about volcanoes\."\n\nDelivery measured by Study Mate: spoke for 40 seconds\.$/)
  const rules = syllabusRules(studentContext('[Student level: Grade 9, High school (9-12); life skills: one-minute-talk] ' + msg))
  assert.match(rules, /\*\*Delivery:\*\* one encouraging tip about the most useful measurement/)
  assert.match(rules, /Never comment on their accent or the sound of their voice itself/)
})
