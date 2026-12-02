const CHAT_URL = import.meta.env.VITE_CHAT_URL

async function post(body) {
  if (!CHAT_URL) throw new Error('VITE_CHAT_URL is not set. Add it to your .env file.')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 90000)
  try {
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok) {
      // Our own tutor explains the problem; other services only give a number.
      const data = await res.json().catch(() => null)
      if (data?.tutor && data.error) throw new Error(data.error)
      if (res.status >= 500) throw new Error(`The AI tutor is not available right now (error ${res.status}). The study planner and voice recorder still work.`)
      throw new Error(`The tutor service returned an error (${res.status}).`)
    }
    try { return await res.json() } catch { throw new Error('The tutor sent an answer that could not be read. Please try again.') }
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The tutor took too long to answer. Please try again.')
    if (e instanceof TypeError) throw new Error('Could not reach the tutor. Check your connection.')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

export async function sendMessage(sessionId, chatInput) {
  const data = await post({ action: 'sendMessage', sessionId, chatInput })
  const item = Array.isArray(data) ? data[0] : data
  const reply = item?.output ?? item?.text
  if (!reply) throw new Error('The tutor sent an empty answer. Please try again.')
  return reply
}
