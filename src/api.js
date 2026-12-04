const CHAT_URL = import.meta.env.VITE_CHAT_URL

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

export async function sendMessage(sessionId, chatInput, { timeout = 90000 } = {}) {
  const data = await post({ action: 'sendMessage', sessionId, chatInput }, timeout)
  const item = Array.isArray(data) ? data[0] : data
  const reply = [item?.output, item?.text].find((r) => r != null && r !== '')
  if (reply !== undefined && typeof reply !== 'string') throw new Error('The tutor sent an answer that could not be read. Please try again.')
  if (!reply?.trim()) throw new Error('The tutor sent an empty answer. Please try again.')
  return reply
}
