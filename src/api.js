import { newSessionId, read, readJson, write } from './storage.js'
import { toBase64 } from './attachments.js'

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

async function post(body, timeout) {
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
    if (!res.ok && data?.limited && data.usage?.resetAt) {
      const e = new Error(`You've used your ${data.usage.limit} free questions. More free questions at ${atTime(data.usage.resetAt)}. Premium, with unlimited questions, is coming soon.`)
      e.limited = true
      throw e
    }
    if (!res.ok) {
      // Our own tutor explains the problem; other services only give a number.
      throw new Error(data?.tutor && typeof data.error === 'string' ? data.error : statusMessage(res.status))
    }
    if (data === undefined) throw new Error('The tutor sent an answer that could not be read. Please try again.')
    return data
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The tutor took too long to answer. Please try again.')
    if (e instanceof TypeError) throw new Error('Could not reach the tutor. Check your connection.')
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

// The tutor can turn recordings into text (StudyMate's own tutor: hosted, or inside `npm run dev`).
export const canTranscribe = /^(https?:\/\/.+)?\/(api\/)?chat$/.test(CHAT_URL ?? '')
export async function transcribeAudio(blob, { timeout = 60000 } = {}) {
  const data = await post({ action: 'transcribe', audio: { type: blob.type, data: await toBase64(blob) } }, timeout)
  if (typeof data?.text !== 'string') throw new Error('Your recording could not be turned into text. Please type your question instead.')
  return data.text.trim()
}

// `attachments`: photos and files from prepareFile(), as [{ name, type, data }].
export async function sendMessage(sessionId, chatInput, { timeout = 90000, attachments = [] } = {}) {
  const token = readJson(USAGE, null)?.token
  const files = attachments.map(({ name, type, data }) => ({ name, type, data }))
  const data = await post({ action: 'sendMessage', sessionId, chatInput, visitorId: visitorId(), ...(token ? { usage: token } : {}), ...(files.length ? { attachments: files } : {}) }, timeout)
  const item = Array.isArray(data) ? data[0] : data
  const reply = [item?.output, item?.text].find((r) => r != null && r !== '')
  if (reply !== undefined && typeof reply !== 'string') throw new Error('The tutor sent an answer that could not be read. Please try again.')
  if (!reply?.trim()) throw new Error('The tutor sent an empty answer. Please try again.')
  return reply
}
