import { newSessionId, read, readJson, write } from './storage.js'
import { svgToJpeg, toBase64 } from './attachments.js'

const CHAT_URL = import.meta.env.VITE_CHAT_URL
const USAGE = 'studymate.usage', VISITOR = 'studymate.visitor'

// One id per browser, so the tutor can count this visitor's free questions.
function visitorId() {
  let id = read(VISITOR)
  if (!id) { id = newSessionId(); write(VISITOR, id) }
  return id
}
// The free plan's count as the tutor last reported it: { used, limit, resetAt, waitHours }, or null before the first answer.
export function freeUsage() {
  const u = readJson(USAGE, null)
  if (!u?.limit) return null
  return u.resetAt && Date.now() >= u.resetAt ? { ...u, used: 0, resetAt: null } : u
}
// When this browser's free trial started, as the tutor last reported it (ms), or null.
export const tutorTrialStart = () => Number(readJson(USAGE, null)?.trialStart) || null
export const freeUsedUp = (u) => !!u && u.used >= u.limit && u.resetAt > Date.now()
export function atTime(ms) {
  const d = new Date(ms), sameDay = d.toDateString() === new Date().toDateString()
  return `${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}${sameDay ? '' : ` on ${d.toLocaleDateString([], { weekday: 'long' })}`}`
}

function statusMessage(status) {
  if (status >= 500) return `The AI tutor is not available right now (error ${status}). The study planner and voice recorder still work.`
  if (status === 404) return 'The AI tutor is not switched on (error 404).'
  if (status === 429) return 'Too many questions at once (error 429). Wait a minute and try again.'
  return `The tutor service returned an error (${status}).`
}

// The free Render tutor sleeps after about 15 quiet minutes and takes up to a minute to wake. While it wakes (or during
// a short hiccup), the browser gets no readable answer, so the question is sent again a few times, about a minute in all.
export const WAKE_DELAYS = [3000, 5000, 8000, 12000, 15000, 15000]
export const UNREACHABLE = 'The tutor is waking up or can\'t be reached right now. Wait a moment, then press Try again. If it keeps happening, check your internet connection.'
const pause = (ms) => new Promise((done) => setTimeout(done, ms))
const unreachable = () => Object.assign(new Error(UNREACHABLE), { unreachable: true })

// `onWait(attempt)` is called each time the tutor couldn't be reached and the question will be sent again.
async function post(body, timeout, { onWait, wakeDelays = WAKE_DELAYS } = {}) {
  for (let attempt = 0; ; attempt++) {
    try { return await postOnce(body, timeout) } catch (e) {
      if (!e.unreachable || attempt >= wakeDelays.length) throw e
      onWait?.(attempt + 1)
      wakeTutor()
      await pause(wakeDelays[attempt])
    }
  }
}

async function postOnce(body, timeout) {
  if (!CHAT_URL) throw new Error('VITE_CHAT_URL is not set. Add it to your .env file.')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    // Read everything first, so a slow or dropped answer isn't mistaken for a damaged one.
    const text = await res.text()
    let data
    try { data = JSON.parse(text) } catch { data = undefined }
    if (typeof data?.usage?.token === 'string') write(USAGE, JSON.stringify(data.usage))
    if (!res.ok && data?.trialEnded) throw Object.assign(new Error(typeof data.error === 'string' ? data.error : 'Your free trial has ended. Get Applettek Pro to keep using the tutor.'), { trialEnded: true, limited: true })
    if (!res.ok && data?.limited && data.usage?.resetAt) {
      const e = new Error(`You've used your ${data.usage.limit} free questions. More free questions at ${atTime(data.usage.resetAt)}. Applettek Pro gives unlimited questions.`)
      e.limited = true
      throw e
    }
    // A gateway page instead of the tutor's own answer: the server is starting up or restarting.
    if (!res.ok && data === undefined && [502, 503, 504].includes(res.status)) throw unreachable()
    if (!res.ok) {
      // Our own tutor explains the problem; other services only give a number.
      throw new Error(data?.tutor && typeof data.error === 'string' ? data.error : statusMessage(res.status))
    }
    if (data === undefined) throw new Error('The tutor sent an answer that could not be read. Please try again.')
    return data
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The tutor took too long to answer. Please try again.')
    if (e instanceof TypeError) throw unreachable() // no answer the browser could read: asleep, waking, or offline
    throw e
  } finally {
    clearTimeout(timer)
  }
}

// The free Render tutor sleeps when nobody uses it. Waking it when the page opens means it is ready by the first question.
export function wakeTutor() {
  if (!/^https?:\/\/.+\/chat$/.test(CHAT_URL ?? '')) return false
  fetch(CHAT_URL.replace(/\/chat$/, '/health'), { mode: 'no-cors', cache: 'no-store' }).catch(() => {})
  return true
}

// The tutor can turn recordings into text (Learnova's own tutor: hosted, or inside `npm run dev`).
export const canTranscribe = /^(https?:\/\/.+)?\/(api\/)?chat$/.test(CHAT_URL ?? '')
export async function transcribeAudio(blob, { timeout = 60000, onWait } = {}) {
  const data = await post({ action: 'transcribe', audio: { type: blob.type, data: await toBase64(blob) } }, timeout, { onWait })
  if (typeof data?.text !== 'string') throw new Error('Your recording could not be turned into text. Please type your question instead.')
  return data.text.trim()
}

// Study tools › Pictures: one study picture from the tutor's image model. `style`: diagram, illustration, cartoon or realistic.
// Returns { src (a data: URL), explanation (short, simple words; may be ''), used, limit }: pictures made today and the daily limit.
export async function makePicture(prompt, { style = 'illustration', level = '', pro = null, timeout = 90000, onWait } = {}) {
  const token = readJson(USAGE, null)?.token
  const data = await post({ action: 'picture', prompt, style, level, visitorId: visitorId(), ...(token ? { usage: token } : {}), ...(pro ? { pro } : {}) }, timeout, { onWait })
  const img = data?.image
  if (typeof img?.data !== 'string' || !/^image\/(png|jpeg|webp|svg\+xml)$/.test(img.type)) throw new Error('The picture could not be shown. Please try again.')
  let src = `data:${img.type};base64,${img.data}`
  // A drawn picture (from a Gemini key on the free tier) becomes a JPEG here.
  if (img.type === 'image/svg+xml') src = await svgToJpeg(src).catch(() => { throw new Error('Learnova couldn’t show that drawing. Please try again.') })
  return { src, explanation: typeof data.explanation === 'string' ? data.explanation.trim() : '', used: Number(data.pictures?.used) || 0, limit: Number(data.pictures?.limit) || 0 }
}

// `attachments`: photos and files from prepareFile(), as [{ name, type, data }].
// `onWait(attempt)`: the tutor is waking up and the question will be sent again (to tell the student).
// `pro`: the student's Applettek Pro pass (see pro.js); with it the tutor doesn't count free questions.
// `student`: the Learnova username, so the question is listed under it in the admin's student-activity CSV.
export async function sendMessage(sessionId, chatInput, { timeout = 90000, attachments = [], pro = null, student = '', onWait, wakeDelays } = {}) {
  const token = readJson(USAGE, null)?.token
  const files = attachments.map(({ name, type, data }) => ({ name, type, data }))
  const data = await post({ action: 'sendMessage', sessionId, chatInput, visitorId: visitorId(), ...(student ? { student } : {}), ...(token ? { usage: token } : {}), ...(files.length ? { attachments: files } : {}), ...(pro ? { pro } : {}) }, timeout, { onWait, wakeDelays })
  const item = Array.isArray(data) ? data[0] : data
  const reply = [item?.output, item?.text].find((r) => r != null && r !== '')
  if (reply !== undefined && typeof reply !== 'string') throw new Error('The tutor sent an answer that could not be read. Please try again.')
  if (!reply?.trim()) throw new Error('The tutor sent an empty answer. Please try again.')
  return reply
}
