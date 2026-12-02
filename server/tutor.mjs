// The AI tutor: takes the same message the app has always sent and answers with Gemini.
// Used inside `npm run dev` (see vite.config.js) and by server/index.mjs. The API key never reaches the browser.
const PATH = '/v1beta/interactions'
const MAX_BODY = 16 * 1024, MAX_INPUT = 6000, MAX_TURNS = 8, SESSION_MS = 60 * 60 * 1000, MAX_SESSIONS = 500

function instructions(isTimetable) {
  const base = `You are StudyMate, a patient tutor for students from kindergarten to master's level. Today is ${new Date().toDateString()}.
Each message may start with the student's level in brackets: match your words and depth to it.
Explain step by step with a short example, then ask one quick question to check understanding. Guide students through graded work instead of only giving answers.
Use Markdown. Write maths in LaTeX between $ signs. If you are unsure, say so, and tell students to confirm syllabus details with their school.
Keep everything safe and suitable for children. Politely decline topics unrelated to learning.`
  return isTimetable ? `${base}
This message asks for a study timetable. Reply with a Markdown table with the columns Date, Time needed, Topic and What to do.
Use only the dates given and never exceed the hours given for a date. Give hard topics more time, and finish with revision and a practice test. Do not invent dates.` : base
}
class TutorError extends Error { constructor(status, message) { super(message); this.status = status } }

export function replyText(data) {
  return (data?.steps ?? []).filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim()
}

export function createTutor({
  apiKey = '', model = 'gemini-3.8-flash', baseUrl = 'https://generativelanguage.googleapis.com', allowOrigin = () => false,
  perMinute = 15, perDay = 400, trustProxy = false, timeoutMs = 75000, log = console,
} = {}) {
  const sessions = new Map(), visitors = new Map()
  let day = '', used = 0

  function limit(ip) {
    const now = Date.now(), today = new Date().toISOString().slice(0, 10)
    if (day !== today) { day = today; used = 0; visitors.clear() }
    const recent = (visitors.get(ip) ?? []).filter((t) => now - t < 60000)
    if (recent.length >= perMinute) throw new TutorError(429, 'You are sending messages too quickly. Wait a minute and try again.')
    if (used >= perDay) throw new TutorError(429, 'The tutor has reached its limit for today. Please come back tomorrow.')
    visitors.set(ip, [...recent, now]); used++
  }
  function history(id) {
    for (const [k, s] of sessions) if (Date.now() - s.at > SESSION_MS) sessions.delete(k)
    return sessions.get(id)?.turns ?? []
  }
  function remember(id, turns) {
    sessions.delete(id)
    sessions.set(id, { at: Date.now(), turns: turns.slice(-MAX_TURNS) })
    if (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value)
  }

  async function askGemini(input, isTimetable) {
    let res
    try {
      res = await fetch(baseUrl + PATH, {
        method: 'POST', signal: AbortSignal.timeout(timeoutMs),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20' },
        body: JSON.stringify({ model, input, store: false, system_instruction: instructions(isTimetable), generation_config: { max_output_tokens: 8192, thinking_level: 'low' } }),
      })
    } catch (e) {
      log.error(`[tutor] Gemini could not be reached: ${e.name}`)
      throw e.name === 'TimeoutError' ? new TutorError(504, 'The tutor took too long to answer. Please try again.') : new TutorError(502, 'The tutor could not reach Gemini. Check the internet connection.')
    }
    const raw = await res.json().catch(() => null)
    const data = Array.isArray(raw) ? raw[0] : raw // Gemini wraps errors in a list
    if (!res.ok) {
      const detail = String(data?.error?.message ?? '').replaceAll(apiKey, '[key]').slice(0, 300)
      log.error(`[tutor] Gemini answered ${res.status}: ${detail}`)
      if (res.status === 401 || res.status === 403 || (res.status === 400 && /api.?key/i.test(detail))) throw new TutorError(503, 'The tutor’s Gemini key was not accepted. Check GEMINI_API_KEY.')
      if (res.status === 429) throw new TutorError(503, 'The tutor has used up its Gemini quota for now. Please try again later.')
      if (res.status === 404) throw new TutorError(503, `The Gemini model "${model}" is not available. Check GEMINI_MODEL.`)
      throw new TutorError(502, 'Gemini had a problem answering. Please try again.')
    }
    return data
  }

  async function answer(body, ip) {
    const { sessionId, chatInput } = body ?? {}
    if (typeof chatInput !== 'string' || !chatInput.trim()) throw new TutorError(400, 'The message is empty.')
    if (chatInput.length > MAX_INPUT) throw new TutorError(413, 'That message is too long. Please shorten it.')
    if (typeof sessionId !== 'string' || !/^[\w-]{1,80}$/.test(sessionId)) throw new TutorError(400, 'The chat session is not valid. Start a new chat.')
    if (!apiKey) throw new TutorError(503, 'The tutor has no Gemini key yet. Add GEMINI_API_KEY.')
    limit(ip)
    const past = history(sessionId)
    const question = { type: 'user_input', content: [{ type: 'text', text: chatInput }] }
    const data = await askGemini([...past.flat(), question], /^\s*timetable:/i.test(chatInput))
    const text = replyText(data)
    if (!text) {
      log.error(`[tutor] Gemini gave no text (status ${data?.status})`)
      throw new TutorError(502, 'The tutor could not answer that. Try asking it another way.')
    }
    // Gemini asks for its own steps to be sent back unchanged.
    remember(sessionId, [...past, [question, ...data.steps]])
    return { output: data.status === 'incomplete' ? `${text}\n\n*(The answer was cut short. Ask me to continue.)*` : text }
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0
      const parts = []
      req.on('data', (c) => {
        size += c.length
        if (size > MAX_BODY) { reject(new TutorError(413, 'That message is too long. Please shorten it.')); return }
        parts.push(c)
      })
      req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))) } catch { reject(new TutorError(400, 'The message could not be read.')) } })
      req.on('error', reject)
    })
  }

  return async function handle(req, res) {
    const origin = req.headers.origin
    const allowed = !origin || allowOrigin(origin)
    const send = (status, body) => {
      if (res.headersSent) return
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin',
        ...(origin && allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '600' } : {}),
      })
      res.end(body ? JSON.stringify(body) : undefined)
    }
    try {
      if (!allowed) throw new TutorError(403, 'This website is not allowed to use the tutor.')
      if (req.method === 'OPTIONS') return send(204)
      if (req.method !== 'POST') throw new TutorError(405, 'Send messages with POST.')
      if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) throw new TutorError(415, 'Send the message as JSON.')
      const forwarded = trustProxy && String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim()
      send(200, await answer(await readBody(req), forwarded || req.socket.remoteAddress))
    } catch (e) {
      if (!(e instanceof TutorError)) log.error('[tutor]', e)
      send(e.status ?? 500, { tutor: true, error: e instanceof TutorError ? e.message : 'The tutor had an unexpected problem.' })
    }
  }
}
