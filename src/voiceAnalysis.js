// How a student said it: speaking time, pauses, loudness and voice variety from the recording, and pace and filler
// words from what they said. Runs in the browser; the recording never leaves the device. Pure functions.

const RATE = 8000 // enough for speaking pitch (70-400 Hz), and quick to measure
const WINDOW = 0.05 // seconds, for loudness

// Mono samples at about 8 kHz, averaged so higher sounds don't fold into the pitch range.
export function downsample(samples, rate) {
  const step = Math.max(1, Math.round(rate / RATE))
  const out = new Float32Array(Math.floor(samples.length / step))
  for (let i = 0; i < out.length; i++) { let s = 0; for (let j = 0; j < step; j++) s += samples[i * step + j]; out[i] = s / step }
  return { samples: out, rate: rate / step }
}

const rms = (a, from, to) => { let s = 0; for (let i = from; i < to; i++) s += a[i] * a[i]; return Math.sqrt(s / Math.max(1, to - from)) }
const quantile = (list, q) => { if (!list.length) return 0; const s = [...list].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] }

// The pitch of one short frame in Hz, or null when it isn't voiced (silence, breath or noise).
export function pitchOf(frame, rate) {
  if (rms(frame, 0, frame.length) < 0.008) return null
  const minLag = Math.floor(rate / 400), maxLag = Math.min(frame.length - 32, Math.ceil(rate / 70))
  let best = 0, bestLag = -1
  for (let lag = minLag; lag <= maxLag; lag++) {
    let xy = 0, xx = 0, yy = 0
    for (let i = 0; i + lag < frame.length; i++) { const a = frame[i], b = frame[i + lag]; xy += a * b; xx += a * a; yy += b * b }
    const r = xy / Math.sqrt(xx * yy || 1)
    if (r > best) { best = r; bestLag = lag }
  }
  if (best < 0.6 || bestLag < 0) return null
  // The best match may span several periods: prefer the shortest lag that is nearly as good,
  // so a voice isn't heard an octave (or two) too low.
  for (let div = Math.floor(bestLag / minLag); div >= 2; div--) {
    const lag = Math.round(bestLag / div)
    if (lag < minLag) continue
    let xy = 0, xx = 0, yy = 0
    for (let i = 0; i + lag < frame.length; i++) { const a = frame[i], b = frame[i + lag]; xy += a * b; xx += a * a; yy += b * b }
    if (xy / Math.sqrt(xx * yy || 1) > best * 0.9) return rate / lag
  }
  return rate / bestLag
}

// Measures a recording. Returns seconds, speakingSeconds, pauses (silences of 1.5 s or more between speech),
// loudness ('quiet' | 'good'), and variety: the typical pitch movement in semitones, with a verdict.
export function analyzeSamples(raw, rawRate) {
  const { samples, rate } = downsample(raw, rawRate)
  const win = Math.round(rate * WINDOW)
  const levels = []
  for (let i = 0; i + win <= samples.length; i += win) levels.push(rms(samples, i, i + win))
  const loud = quantile(levels, 0.95)
  const gate = Math.max(0.006, loud * 0.12) // below this is microphone hiss, not speech
  const speaking = levels.map((l) => l > gate)
  const first = speaking.indexOf(true), last = speaking.lastIndexOf(true)
  let pauses = 0, run = 0
  for (let i = first; i <= last && first >= 0; i++) {
    if (speaking[i]) { if (run * WINDOW >= 1.5) pauses++; run = 0 } else run++
  }
  const speakingSeconds = first < 0 ? 0 : (last - first + 1) * WINDOW
  // Pitch every 40 ms, over 64 ms frames, only where there's speech.
  const frame = Math.round(rate * 0.064), hop = Math.round(rate * 0.04)
  const pitches = []
  for (let i = 0; i + frame <= samples.length; i += hop) {
    const w = Math.floor((i + frame / 2) / win)
    if (!speaking[w]) continue
    const p = pitchOf(samples.subarray(i, i + frame), rate)
    if (p) pitches.push(p)
  }
  let variety = null
  if (pitches.length >= 10) {
    const mid = quantile(pitches, 0.5)
    const st = pitches.map((p) => 12 * Math.log2(p / mid)).filter((s) => Math.abs(s) <= 12)
    const mean = st.reduce((a, b) => a + b, 0) / st.length
    const spread = Math.sqrt(st.reduce((a, b) => a + (b - mean) ** 2, 0) / st.length)
    variety = { semitones: Math.round(spread * 10) / 10, verdict: spread < 1.5 ? 'flat' : spread > 6 ? 'very varied' : 'varied', typicalHz: Math.round(mid) }
  }
  return {
    seconds: Math.round((raw.length / rawRate) * 10) / 10,
    speakingSeconds: Math.round(speakingSeconds * 10) / 10,
    pauses,
    loudness: first < 0 ? 'silent' : loud < 0.03 ? 'quiet' : 'good',
    variety,
  }
}

const FILLERS = /\b(u+m+|u+h+|e+r+m*|hmm+|you know|i mean|basically|kind of|sort of)\b|,\s*like,/gi
// Filler words in what was said: { total, words: { um: 2, ... } }.
export function fillers(text) {
  const words = {}
  for (const m of text.matchAll(FILLERS)) {
    const w = m[0].toLowerCase().replace(/^,\s*|,$/g, '').replace(/^u+m+$/, 'um').replace(/^u+h+$/, 'uh').replace(/^e+r+m*$/, 'er').replace(/^hmm+$/, 'hmm')
    words[w] = (words[w] ?? 0) + 1
  }
  return { total: Object.values(words).reduce((a, b) => a + b, 0), words }
}

// Words a minute while speaking, with a verdict for classroom speaking (about 110-170 is easy to follow).
export function pace(text, speakingSeconds) {
  const words = (text.trim().match(/[\p{L}\p{N}'-]+/gu) ?? []).length
  if (!words || speakingSeconds < 3) return null
  const wpm = Math.round(words / (speakingSeconds / 60))
  return { words, wpm, verdict: wpm < 110 ? 'slow' : wpm > 170 ? 'fast' : 'good' }
}

// Everything about the delivery, from the recording's measurements and the words that were said.
export function delivery(measured, text = '') {
  return { ...measured, pace: pace(text, measured.speakingSeconds), fillers: fillers(text) }
}

const VARIETY_TIP = { flat: 'your voice stays quite flat: try lifting it on key words', varied: 'your voice rises and falls naturally', 'very varied': 'your voice moves a lot: steady it a little on the main points' }
// Plain-language lines for the student, and the same facts for the coach.
export function deliveryLines(d) {
  const lines = [`You spoke for ${Math.round(d.speakingSeconds)} seconds.`]
  if (d.pace) lines.push(`Pace: about ${d.pace.wpm} words a minute (${d.pace.verdict === 'good' ? 'easy to follow' : d.pace.verdict === 'fast' ? 'a little fast: slow down and breathe' : 'a little slow: keep it moving'}).`)
  if (d.fillers.total) lines.push(`Filler words: ${Object.entries(d.fillers.words).map(([w, n]) => `"${w}" ×${n}`).join(', ')}. Try a short pause instead.`)
  else if (d.pace) lines.push('No filler words heard: nice.')
  lines.push(d.pauses ? `${d.pauses} long pause${d.pauses > 1 ? 's' : ''} (1.5 seconds or more). Short pauses are good; long ones can lose your listener.` : 'No long pauses.')
  if (d.variety) lines.push(`Voice variety: ${VARIETY_TIP[d.variety.verdict]}.`)
  if (d.loudness === 'quiet') lines.push('Quite quiet: speak up, or move closer to the microphone.')
  return lines
}

// The same measurements in one line, for the coach.
export function deliveryFacts(d) {
  const parts = [`spoke for ${Math.round(d.speakingSeconds)} seconds`]
  if (d.pace) parts.push(`pace ${d.pace.wpm} words a minute (${d.pace.verdict})`)
  parts.push(`filler words: ${d.fillers.total ? Object.entries(d.fillers.words).map(([w, n]) => `${w} ×${n}`).join(', ') : 'none'}`)
  parts.push(`long pauses (1.5 s or more): ${d.pauses}`)
  if (d.variety) parts.push(`voice variety: ${d.variety.verdict} (pitch moves about ${d.variety.semitones} semitones)`)
  if (d.loudness === 'quiet') parts.push('quite quiet')
  return parts.join('; ')
}
