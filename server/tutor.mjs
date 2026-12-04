// The AI tutor: takes the same message the app has always sent and answers with Gemini.
// Used inside `npm run dev` (see vite.config.js) and by server/index.mjs. The API key never reaches the browser.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { isOutOfSyllabus, outOfSyllabusReply, refuseOutright, studentContext, syllabusRules } from './syllabus.mjs'

const PATH = '/v1beta/interactions'
const MAX_BODY = 16 * 1024, MAX_INPUT = 6000, MAX_TURNS = 8, SESSION_MS = 60 * 60 * 1000, MAX_SESSIONS = 500

function instructions(isTimetable, ctx) {
  const base = `You are StudyMate, a patient tutor for students from kindergarten to master's level. Today is ${new Date().toDateString()}.
Each message may start with the student's level in brackets: match your words and depth to it, but never repeat the bracket in your answer.
Explain step by step with a short example, then ask one quick question to check understanding. Guide students through graded work instead of only giving answers.
Use Markdown. Write maths in LaTeX between $ signs. If you are unsure, say so, and tell students to confirm syllabus details with their school.
Keep everything safe and suitable for children.`
  return isTimetable ? `${base}
This message asks for a study timetable. Reply with a Markdown table with the columns Date, Time needed, Topic and What to do.
Use only the dates given and never exceed the hours given for a date. Give hard topics more time, and finish with revision and a practice test. Do not invent dates.` : base + syllabusRules(ctx)
}
class TutorError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra } }

export function replyText(data) {
  return (data?.steps ?? []).filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim()
}

// Free plan settings from environment variables; anything missing or not a number keeps the default.
export function freePlan(env) {
  const n = (v) => (v === undefined || v === '' || !Number.isFinite(Number(v)) || Number(v) < 0 ? undefined : Number(v))
  const hours = n(env.FREE_WAIT_HOURS)
  return { freeQuestions: n(env.FREE_QUESTIONS), freeWaitMs: hours ? hours * 3600000 : undefined }
}

export function createTutor({
  apiKey = '', model = 'gemini-3.8-flash', backupModel = 'gemini-3.5-flash-lite', baseUrl = 'https://generativelanguage.googleapis.com', allowOrigin = () => false,
  perMinute = 15, perDay = 400, freeQuestions = 40, freeWaitMs = 7 * 3600000, trustProxy = false, timeoutMs = 75000, attemptMs = 15000, retryMs = 1000, busyRestMs = 5 * 60000, quotaRestMs = 30 * 60000, log = console,
} = {}) {
  const sessions = new Map(), visitors = new Map()
  let day = '', used = 0

  // Free plan: each visitor gets `freeQuestions` answers; when they are used up, more come back `freeWaitMs` after the last one.
  // The count travels in a signed token the browser keeps, so it survives this server sleeping or restarting.
  // Clearing the browser's storage starts a new count: stopping that needs real accounts.
  const usage = new Map(), DAY_MS = 24 * 3600000
  const usageKey = createHmac('sha256', 'studymate-usage').update(apiKey || 'no-key').digest()
  const sign = (text) => createHmac('sha256', usageKey).update(text).digest('base64url')
  const sameSig = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
  function readUsage(token, visitor, now) {
    let u = null
    const [text, sig] = typeof token === 'string' && token.length < 500 ? token.split('.') : []
    if (text && sig && sameSig(sig, sign(text))) {
      try {
        const t = JSON.parse(Buffer.from(text, 'base64url').toString('utf8'))
        if (t.v === visitor) u = { used: Number(t.used) || 0, since: Number(t.since) || now, resetAt: Number(t.resetAt) || 0 }
      } catch { /* an unreadable token counts as none */ }
    }
    const known = usage.get(visitor) // an older token can't undo what this server already counted
    if (known && (!u || known.used > u.used || known.resetAt > u.resetAt)) u = { ...known }
    if (!u || (u.resetAt && now >= u.resetAt) || (!u.resetAt && now - u.since > DAY_MS)) u = { used: 0, since: now, resetAt: 0 }
    return u
  }
  function saveUsage(visitor, u) {
    usage.delete(visitor); usage.set(visitor, u)
    if (usage.size > 5000) usage.delete(usage.keys().next().value)
    const text = Buffer.from(JSON.stringify({ v: visitor, ...u })).toString('base64url')
    return { token: `${text}.${sign(text)}`, used: u.used, limit: freeQuestions, resetAt: u.resetAt || null, waitHours: freeWaitMs / 3600000 }
  }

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

  // A model's private steps are only sent back to the same model; another model gets the visible answers.
  const inputFor = (turns, question, name) => [...turns.flatMap((t) => [t.question, ...(t.model === name ? t.steps : t.steps.filter((s) => s.type === 'model_output'))]), question]

  // A model that was just busy, slow or out of quota rests for a while: until then it is asked last, so it doesn't slow every answer.
  const resting = new Map()
  // When a model is overloaded the other one answers at once. With only one model, an overloaded one is tried once more.
  async function askGemini(past, question, isTimetable, ctx) {
    const now = Date.now(), all = [model, ...(backupModel && backupModel !== model ? [backupModel] : [])]
    const tired = (n) => resting.get(n) > now
    const names = all.length > 1 ? [...all.filter((n) => !tired(n)), ...all.filter(tired)] : [model, model]
    const end = now + timeoutMs
    for (let i = 0; ; i++) {
      const name = names[i], last = i === names.length - 1, again = names[i + 1] === name
      try {
        const data = await askModel(name, inputFor(past, question, name), isTimetable, ctx, Math.max(1, last ? end - Date.now() : Math.min(end - Date.now(), attemptMs)))
        resting.delete(name)
        return { data, name }
      } catch (e) {
        if (e.busy) resting.set(name, Date.now() + (e.quota ? quotaRestMs : busyRestMs))
        if (!e.busy || last || end - Date.now() < retryMs || (again && (e.quota || e.status === 504))) throw e
        if (again) await new Promise((r) => setTimeout(r, retryMs))
      }
    }
  }
  const busy = (e) => Object.assign(e, { busy: true })
  async function askModel(model, input, isTimetable, ctx, ms) {
    let res
    try {
      res = await fetch(baseUrl + PATH, {
        method: 'POST', signal: AbortSignal.timeout(ms),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20' },
        body: JSON.stringify({ model, input, store: false, system_instruction: instructions(isTimetable, ctx), generation_config: { max_output_tokens: 8192, thinking_level: 'low' } }),
      })
    } catch (e) {
      log.error(`[tutor] ${model} could not be reached: ${e.name}`)
      throw e.name === 'TimeoutError' ? busy(new TutorError(504, 'The tutor took too long to answer. Please try again.')) : new TutorError(502, 'The tutor could not reach Gemini. Check the internet connection.')
    }
    const raw = await res.json().catch(() => null)
    const data = Array.isArray(raw) ? raw[0] : raw // Gemini wraps errors in a list
    if (!res.ok) {
      const detail = String(data?.error?.message ?? '').replaceAll(apiKey, '[key]').slice(0, 300)
      log.error(`[tutor] ${model} answered ${res.status}: ${detail}`)
      if (res.status === 401 || res.status === 403 || (res.status === 400 && /api.?key/i.test(detail))) throw new TutorError(503, 'The tutor’s Gemini key was not accepted. Check GEMINI_API_KEY.')
      if (res.status === 429) throw Object.assign(busy(new TutorError(503, 'The tutor has used up its Gemini quota for now. Please try again later.')), { quota: true })
      if (res.status === 404) throw new TutorError(503, `The Gemini model "${model}" is not available. Check GEMINI_MODEL.`)
      if (res.status === 503) throw busy(new TutorError(503, 'Gemini is very busy right now. Please try again in a minute.'))
      if (res.status >= 500) throw busy(new TutorError(502, 'Gemini had a problem answering. Please try again.'))
      throw new TutorError(502, 'Gemini did not accept the question. Please try again.')
    }
    if (!data) throw busy(new TutorError(502, 'Gemini sent an answer that could not be read. Please try again.'))
    return data
  }

  async function answer(body, ip) {
    const { sessionId, chatInput } = body ?? {}
    if (typeof chatInput !== 'string' || !chatInput.trim()) throw new TutorError(400, 'The message is empty.')
    if (chatInput.length > MAX_INPUT) throw new TutorError(413, 'That message is too long. Please shorten it.')
    if (typeof sessionId !== 'string' || !/^[\w-]{1,80}$/.test(sessionId)) throw new TutorError(400, 'The chat session is not valid. Start a new chat.')
    if (!apiKey) throw new TutorError(503, 'The tutor has no Gemini key yet. Add GEMINI_API_KEY.')
    const now = Date.now()
    const visitor = typeof body.visitorId === 'string' && /^[\w-]{8,80}$/.test(body.visitorId) ? body.visitorId : `ip-${ip}`
    const free = freeQuestions > 0 && readUsage(body.usage, visitor, now)
    if (free && free.used >= freeQuestions) {
      free.resetAt ||= now + freeWaitMs
      const hours = Math.max(1, Math.ceil((free.resetAt - now) / 3600000))
      throw new TutorError(429, `You have used your ${freeQuestions} free questions. More free questions in about ${hours} hour${hours > 1 ? 's' : ''}. Premium, with unlimited questions, is coming soon.`, { limited: true, usage: saveUsage(visitor, free) })
    }
    // Questions outside the syllabus that are refused without asking Gemini: not counted, and not remembered.
    const ctx = studentContext(chatInput), isTimetable = /^\s*timetable:/i.test(chatInput)
    const refused = !isTimetable && refuseOutright(ctx)
    if (refused) return { output: outOfSyllabusReply(ctx, refused), ...(free ? { usage: saveUsage(visitor, free) } : {}) }
    limit(ip)
    const past = history(sessionId)
    const question = { type: 'user_input', content: [{ type: 'text', text: chatInput }] }
    const { data, name } = await askGemini(past, question, isTimetable, ctx)
    const text = replyText(data)
    if (!text) {
      log.error(`[tutor] Gemini gave no text (status ${data?.status})`)
      throw new TutorError(502, 'The tutor could not answer that. Try asking it another way.')
    }
    // Gemini asks for its own steps to be sent back unchanged.
    remember(sessionId, [...past, { model: name, question, steps: data.steps }])
    const output = data.status === 'incomplete' ? `${text}\n\n*(The answer was cut short. Ask me to continue.)*` : text
    if (!free) return { output }
    if (!isOutOfSyllabus(output)) free.used++ // only answered questions are counted
    if (free.used >= freeQuestions) free.resetAt = Date.now() + freeWaitMs
    return { output, usage: saveUsage(visitor, free) }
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
      // Visitors can add to x-forwarded-for themselves, so prefer the address the host's network reports.
      const forwarded = trustProxy && String(req.headers['cf-connecting-ip'] ?? req.headers['x-forwarded-for'] ?? '').split(',')[0].trim()
      send(200, await answer(await readBody(req), forwarded || req.socket.remoteAddress))
    } catch (e) {
      if (!(e instanceof TutorError)) log.error('[tutor]', e)
      send(e.status ?? 500, { tutor: true, error: e instanceof TutorError ? e.message : 'The tutor had an unexpected problem.', ...(e instanceof TutorError ? e.extra : {}) })
    }
  }
}
