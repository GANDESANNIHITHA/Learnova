// The AI tutor: takes the same message the app has always sent and answers with Gemini.
// Used inside `npm run dev` (see vite.config.js) and by server/index.mjs. The API key never reaches the browser.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { isOutOfSyllabus, outOfSyllabusReply, refuseOutright, studentContext, syllabusRules } from './syllabus.mjs'

const PATH = '/v1beta/interactions'
const MAX_BODY = 16 * 1024 * 1024, MAX_INPUT = 6000, MAX_TURNS = 8, SESSION_MS = 60 * 60 * 1000, MAX_SESSIONS = 500
// Photos and files a question may carry. Gemini takes about 20 MB per request in all.
const MAX_FILES = 4, MAX_FILE_BYTES = 7 * 1024 * 1024, MAX_ALL_FILES = 12 * 1024 * 1024, MAX_TEXT_FILE = 60000
const FILE_KINDS = {
  'image/png': 'image', 'image/jpeg': 'image', 'image/webp': 'image', 'image/heic': 'image', 'image/heif': 'image',
  'application/pdf': 'document', 'text/plain': 'text', 'text/markdown': 'text', 'text/csv': 'text',
}
const AUDIO_TYPES = new Set(['audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/aac', 'audio/flac', 'audio/mp4', 'audio/webm'])
const TRANSCRIBE = 'Write down exactly what is said in the recording, in the language spoken, as plain text. Reply with only those words, with no notes or labels. If no speech can be heard, reply with nothing.'

function instructions(isTimetable, ctx) {
  const base = `You are Learnova, a patient tutor for students from kindergarten to master's level. Today is ${new Date().toDateString()}.
Each message may start with the student's level in brackets: match your words and depth to it, but never repeat the bracket in your answer.
Explain step by step with a short example, then ask one quick question to check understanding. Guide students through graded work instead of only giving answers.
Use Markdown. Write maths in LaTeX between $ signs. If you are unsure, say so, and tell students to confirm syllabus details with their school.
Keep everything safe and suitable for children.
Students may attach photos or files, such as homework, worksheets, diagrams or notes. Read them carefully and help with what they show; the syllabus rules below apply to them too.`
  return isTimetable ? `${base}
This message asks for a study timetable. Reply with a Markdown table with the columns Date, Time needed, Topic and What to do.
Use only the dates given and never exceed the hours given for a date. Give hard topics more time, and finish with revision and a practice test. Do not invent dates.` : base + syllabusRules(ctx) + (isQuiz(ctx) ? QUIZ_RULES : '')
}

// Study tools › Quiz (src/quiz.js): a question starting "Quiz:" asks for a practice quiz the app shows as buttons.
export const isQuiz = (ctx) => /^quiz:/i.test(ctx?.question ?? '')
const QUIZ_RULES = `
This message asks for a practice quiz. If it is inside the syllabus, ignore the usual answer style: do not explain, do not ask a question back, and do not use Markdown headings or code fences.
Reply with only one JSON object, exactly in this shape:
{"title": "short quiz title", "questions": [{"q": "question", "choices": ["A", "B", "C", "D"], "answer": 0, "why": "one or two sentences explaining the right answer"}]}
"answer" is the index (0-3) of the one correct choice. Give exactly four different choices per question and vary where the right answer is. Write maths in LaTeX between $ signs (escape backslashes for JSON).
Make the questions fit the student's level, the subject, topic, number of questions and difficulty asked for. If notes are given, ask only about what the notes cover.
If the request is out of syllabus, reply with the exact out-of-syllabus sentence instead of JSON.`

// Study tools › Pictures: what may never be drawn, checked before Gemini is asked (Gemini has its own filters too).
const PICTURE_OFF = /\b(nude|nudity|naked|nsfw|sexy|sexual|porn\w*|lingerie|bikini|gore|gory|blood(y)?|corpses?|dead bod(y|ies)|kill(ing)?|murder\w*|suicide|self[- ]harm|torture|guns?|rifles?|pistols?|weapons?|bombs?|explosions?|terroris\w*|drugs?|cocaine|weed|marijuana|vap(e|ing)|cigarettes?|alcohol|beer|wine|nazi\w*|swastikas?|hate)\b/i
export const PICTURE_STYLES = {
  diagram: 'a clear, labelled educational diagram on a plain white background, like a good textbook figure',
  illustration: 'a friendly, colourful educational illustration',
  cartoon: 'a fun, child-friendly cartoon',
  realistic: 'a realistic educational picture, like a photo in a science book',
}
export function picturePrompt(prompt, style, level) {
  return `Make ${PICTURE_STYLES[style] ?? PICTURE_STYLES.illustration} for a student${level ? ` in ${level}` : ''} to help them study: ${prompt}
It must be safe and suitable for children: no violence, weapons, blood, scary or adult content, and no real, famous or named people. If there are labels or words, spell them correctly in English.`
}
// The short explanation shown under each picture.
export function pictureExplainer(level) {
  return `You are Learnova, a friendly tutor. A student${level ? ` in ${level}` : ''} just made a study picture. Write a short, brief explanation of the topic it shows, in simple words they understand.
Use 2 to 4 short sentences (under 70 words): what the picture shows, then the one key idea to remember. No headings, no lists, no questions back. Write maths in LaTeX between $ signs.
Keep it safe and suitable for children. If the topic is not suitable for school, reply with nothing.`
}
// Drawing a picture as SVG with the text model (when the image model can't be used, e.g. on Gemini's free tier).
export const DRAW_RULES = `You are Learnova's illustrator. You draw study pictures for students as SVG code.
Reply with only one complete SVG image and nothing else: no Markdown, no code fences, no words before or after it.
Start with <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"> and use a light background.
Fill the space with a clear, accurate drawing made of shapes, paths, colours and gradients. Put a short title at the top. Add labels where they help, with lines pointing to the parts: font-family="Arial, sans-serif", at least 26px, dark text, never overlapping, spelled correctly in English.
Match the style asked for: a diagram is clean and labelled like a textbook figure; an illustration is colourful and friendly; a cartoon is fun, with simple cute characters; realistic uses natural colours, shading and detail.
Keep the code compact (under about 15,000 characters): whole-number coordinates, short paths, no hidden or repeated decoration.
Never use <script>, <foreignObject>, <image>, links, event attributes, external files or fonts, or animation.
Keep it safe and suitable for children. If the request is not suitable for school, reply with only the word NO.`

// The SVG from a drawing reply, made safe to show and save, or null if there is no usable picture.
export function cleanSvg(text) {
  const m = /<svg\b[\s\S]*<\/svg>/i.exec(String(text ?? ''))
  if (!m || m[0].length > 300000) return null
  let svg = m[0]
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|foreignObject|iframe|object|embed|audio|video|image)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(script|foreignObject|iframe|object|embed|audio|video|image|a|animate|animateTransform|animateMotion|set)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(xlink:)?href\s*=\s*("[^#"][^"]*"|'[^#'][^']*')/gi, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, 'none')
  if (!/^<svg\b[^>]*\sxmlns=/i.test(svg)) svg = svg.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"')
  if (!/^<svg\b[^>]*\swidth=/i.test(svg)) svg = svg.replace(/^<svg\b/i, '<svg width="1024" height="1024"')
  return /<(path|rect|circle|ellipse|polygon|polyline|line|text)\b/i.test(svg) ? svg : null
}

class TutorError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra } }

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/
const bytesOf = (b64) => Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0)
const mimeOf = (type) => String(type ?? '').toLowerCase().split(';')[0].trim()

// Turns the photos and files sent with a question into Gemini content, or explains clearly why one can't be used.
export function attachmentContent(list) {
  if (list == null) return []
  if (!Array.isArray(list)) throw new TutorError(400, 'The attached files could not be read.')
  if (list.length > MAX_FILES) throw new TutorError(413, `You can attach up to ${MAX_FILES} photos or files to one question.`)
  let total = 0
  return list.map((f) => {
    const name = typeof f?.name === 'string' && f.name.trim() ? f.name.replace(/[\r\n"]/g, ' ').trim().slice(0, 120) : 'file'
    const type = mimeOf(f?.type), kind = FILE_KINDS[type]
    if (!kind) throw new TutorError(415, `"${name}" can't be read by the tutor. Send photos (JPG, PNG, WebP or HEIC), PDFs or text files.`)
    if (typeof f.data !== 'string' || !BASE64.test(f.data)) throw new TutorError(400, `"${name}" could not be read. Try attaching it again.`)
    const size = bytesOf(f.data)
    total += size
    if (size > MAX_FILE_BYTES || total > MAX_ALL_FILES) throw new TutorError(413, `"${name}" is too big. Each file can be up to 7 MB, and 12 MB in all.`)
    if (kind !== 'text') return { type: kind, data: f.data, mime_type: type }
    const text = Buffer.from(f.data, 'base64').toString('utf8')
    return { type: 'text', text: `File "${name}":\n${text.length > MAX_TEXT_FILE ? `${text.slice(0, MAX_TEXT_FILE)}\n(The rest of this file was cut off.)` : text}` }
  })
}

export function replyText(data) {
  return (data?.steps ?? []).filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim()
}

// Free plan settings from environment variables; anything missing or not a number keeps the default.
export function freePlan(env) {
  const n = (v) => (v === undefined || v === '' || !Number.isFinite(Number(v)) || Number(v) < 0 ? undefined : Number(v))
  const hours = n(env.FREE_WAIT_HOURS), trialDays = n(env.FREE_TRIAL_DAYS)
  return { freeQuestions: n(env.FREE_QUESTIONS), freeWaitMs: hours ? hours * 3600000 : undefined, trialMs: trialDays === undefined ? undefined : trialDays * 86400000 }
}

export function createTutor({
  apiKey = '', model = 'gemini-3.8-flash', backupModel = 'gemini-3.5-flash-lite', baseUrl = 'https://generativelanguage.googleapis.com', allowOrigin = () => false,
  imageModel = 'gemini-3.1-flash-lite-image', pictureEngine = 'auto', imagesPerDay = 5, imagesPerDayPro = 20, imagesDayMax = 150,
  perMinute = 15, perDay = 400, freeQuestions = 40, freeWaitMs = 7 * 3600000, trialMs = 7 * 86400000, trustProxy = false, timeoutMs = 75000, attemptMs = 15000, retryMs = 1000, busyRestMs = 5 * 60000, quotaRestMs = 30 * 60000, accountOf = async () => null, onQuestion = () => {}, log = console,
} = {}) {
  const sessions = new Map(), visitors = new Map()
  let day = '', used = 0

  // Free plan: each visitor gets `freeQuestions` answers; when they are used up, more come back `freeWaitMs` after the last one.
  // The count travels in a signed token the browser keeps, so it survives this server sleeping or restarting.
  // Clearing the browser's storage starts a new count: stopping that needs real accounts.
  // Free trial: `trialMs` from the visitor's first question (0 = no trial). After it, only Applettek Pro can ask.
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
        if (t.v === visitor) u = { used: Number(t.used) || 0, since: Number(t.since) || now, resetAt: Number(t.resetAt) || 0, trial: Math.min(Number(t.trial) || now, now) }
      } catch { /* an unreadable token counts as none */ }
    }
    const known = usage.get(visitor) // an older token can't undo what this server already counted
    const trial = Math.min(u?.trial ?? now, known?.trial ?? now) // the earliest start this server or the token knows
    if (known && (!u || known.used > u.used || known.resetAt > u.resetAt)) u = { ...known }
    if (!u || (u.resetAt && now >= u.resetAt) || (!u.resetAt && now - u.since > DAY_MS)) u = { used: 0, since: now, resetAt: 0 }
    return { ...u, trial }
  }
  function saveUsage(visitor, u) {
    usage.delete(visitor); usage.set(visitor, u)
    if (usage.size > 5000) usage.delete(usage.keys().next().value)
    const text = Buffer.from(JSON.stringify({ v: visitor, ...u })).toString('base64url')
    return { token: `${text}.${sign(text)}`, used: u.used, limit: freeQuestions, resetAt: u.resetAt || null, waitHours: freeWaitMs / 3600000, ...(trialMs ? { trialStart: u.trial, trialEndsAt: u.trial + trialMs } : {}) }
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
  // Photos and files are kept only for the latest two questions, so long chats don't fill the server's memory.
  const lighten = (t) => ({ ...t, question: { ...t.question, content: t.question.content.map((c) => (c.type === 'image' || c.type === 'document' ? { type: 'text', text: '(An earlier photo or file was here.)' } : c)) } })
  function remember(id, turns) {
    const kept = turns.slice(-MAX_TURNS)
    sessions.delete(id)
    sessions.set(id, { at: Date.now(), turns: kept.map((t, i) => (i < kept.length - 2 ? lighten(t) : t)) })
    if (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value)
  }

  // A model's private steps are only sent back to the same model; another model gets the visible answers.
  const inputFor = (turns, question, name) => [...turns.flatMap((t) => [t.question, ...(t.model === name ? t.steps : t.steps.filter((s) => s.type === 'model_output'))]), question]

  // A model that was just busy, slow or out of quota rests for a while: until then it is asked last, so it doesn't slow every answer.
  const resting = new Map()
  // When a model is overloaded the other one answers at once. With only one model, an overloaded one is tried once more.
  // Options: `attempt`, the longest wait for a model before the other one is asked (the last one gets the time left);
  // `config`, generation settings in place of the usual ones; `backupFirst`, ask the backup model first (it is faster).
  async function askGemini(past, question, system, { attempt = attemptMs, config = null, backupFirst = false } = {}) {
    const two = backupModel && backupModel !== model
    const now = Date.now(), all = two ? (backupFirst ? [backupModel, model] : [model, backupModel]) : [model]
    const tired = (n) => resting.get(n) > now
    const names = all.length > 1 ? [...all.filter((n) => !tired(n)), ...all.filter(tired)] : [model, model]
    const end = now + timeoutMs
    for (let i = 0; ; i++) {
      const name = names[i], last = i === names.length - 1, again = names[i + 1] === name
      try {
        const data = await askModel(name, inputFor(past, question, name), system, Math.max(1, last ? end - Date.now() : Math.min(end - Date.now(), attempt)),
          ...(config ? [{ system_instruction: system, generation_config: config }] : []))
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
  // `shape`: the request settings; the default asks for a text answer. `setting`: the variable that names this model.
  async function askModel(model, input, system, ms, shape = { system_instruction: system, generation_config: { max_output_tokens: 8192, thinking_level: 'low' } }, setting = 'GEMINI_MODEL') {
    let res
    try {
      res = await fetch(baseUrl + PATH, {
        method: 'POST', signal: AbortSignal.timeout(ms),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20' },
        body: JSON.stringify({ model, input, store: false, ...shape }),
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
      if (res.status === 404) throw new TutorError(503, `The Gemini model "${model}" is not available. Check ${setting}.`)
      if (res.status === 503) throw busy(new TutorError(503, 'Gemini is very busy right now. Please try again in a minute.'))
      if (res.status >= 500) throw busy(new TutorError(502, 'Gemini had a problem answering. Please try again.'))
      throw new TutorError(502, 'Gemini did not accept the question. Please try again.')
    }
    if (!data) throw busy(new TutorError(502, 'Gemini sent an answer that could not be read. Please try again.'))
    return data
  }

  // Speech to text for browsers that can't do it themselves. It is not counted as a free question.
  async function transcribe(body, ip) {
    const audio = body.audio, type = mimeOf(audio?.type)
    if (!AUDIO_TYPES.has(type) || typeof audio.data !== 'string' || !BASE64.test(audio.data)) throw new TutorError(415, 'That recording could not be turned into text.')
    if (bytesOf(audio.data) > MAX_FILE_BYTES) throw new TutorError(413, 'That recording is too long to turn into text. Keep it under about 5 minutes.')
    if (!apiKey) throw new TutorError(503, 'The tutor has no Gemini key yet. Add GEMINI_API_KEY.')
    limit(ip)
    const question = { type: 'user_input', content: [{ type: 'text', text: 'Transcribe this recording.' }, { type: 'audio', data: audio.data, mime_type: type === 'audio/x-wav' ? 'audio/wav' : type }] }
    const { data } = await askGemini([], question, TRANSCRIBE)
    return { text: replyText(data) }
  }

  // Study tools › Pictures. With billing on the Gemini key, the image model paints the picture. A key on Gemini's free
  // tier can't use image models, so the text model draws it instead, as a vector picture (SVG): labelled diagrams and
  // simple illustrations, at no cost. `pictureEngine`: 'auto' (paint, else draw), 'paint' (image model only) or 'draw'.
  // After the image model refuses for quota, it is skipped for an hour, so pictures don't wait for a refusal each time.
  // Each student gets `imagesPerDay` pictures a day (`imagesPerDayPro` with Applettek Pro), and the whole server at most
  // `imagesDayMax`. Counts are kept in memory, so they start again if the server restarts; the daily total still caps the cost.
  const pictures = new Map()
  let pictureDay = '', picturesMade = 0, paintOffUntil = 0
  async function paint(prompt, style, level) {
    if (pictureEngine === 'draw' || Date.now() < paintOffUntil) return null
    let data
    try {
      data = await askModel(imageModel, [{ type: 'text', text: picturePrompt(prompt, style, level) }], null, timeoutMs,
        { response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: '1:1', image_size: '1K' } }, 'GEMINI_IMAGE_MODEL')
    } catch (e) {
      if (!e.quota) throw e
      if (pictureEngine === 'paint') throw new TutorError(503, 'Picture making isn’t available right now. Please try again later.')
      paintOffUntil = Date.now() + 3600000 // most likely a free-tier key: draw instead
      return null
    }
    const image = (data?.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? [])
      .findLast((c) => c.type === 'image' && typeof c.data === 'string' && BASE64.test(c.data))
    if (!image) {
      log.error(`[tutor] ${imageModel} made no picture (status ${data?.status})`)
      throw new TutorError(422, 'Gemini couldn’t make that picture. Try describing it another way.')
    }
    return { type: /^image\/(png|jpeg|webp)$/.test(image.mime_type) ? image.mime_type : 'image/jpeg', data: image.data }
  }
  async function draw(prompt, style, level) {
    const question = { type: 'user_input', content: [{ type: 'text', text: picturePrompt(prompt, style, level) }] }
    // The faster backup model draws first: drawings are long answers.
    const { data } = await askGemini([], question, DRAW_RULES, { attempt: 40000, config: { max_output_tokens: 32768, thinking_level: 'low' }, backupFirst: true })
    const svg = cleanSvg(replyText(data))
    if (!svg) {
      log.error(`[tutor] the drawing was not a picture (status ${data?.status})`)
      throw new TutorError(422, 'Learnova couldn’t draw that picture. Try describing it another way.')
    }
    return { type: 'image/svg+xml', data: Buffer.from(svg, 'utf8').toString('base64') }
  }
  async function picture(body, ip, account) {
    const prompt = typeof body?.prompt === 'string' ? body.prompt.replace(/\s+/g, ' ').trim() : ''
    const style = Object.hasOwn(PICTURE_STYLES, body?.style) ? body.style : 'illustration'
    const level = typeof body?.level === 'string' ? body.level.replace(/[\r\n[\]]/g, ' ').trim().slice(0, 120) : ''
    if (prompt.length < 3) throw new TutorError(400, 'Describe the picture you want, like "the water cycle with labels".')
    if (prompt.length > 400) throw new TutorError(413, 'Keep the description under 400 characters.')
    const ctx = studentContext(level ? `[Student level: ${level}] ${prompt}` : prompt)
    if (PICTURE_OFF.test(prompt) || refuseOutright(ctx)) throw new TutorError(422, 'Learnova can’t make that picture. Pictures are for study topics and must be safe for school.', { refused: true })
    if (!apiKey) throw new TutorError(503, 'The tutor has no Gemini key yet. Add GEMINI_API_KEY.')
    const now = Date.now(), today = new Date(now).toISOString().slice(0, 10)
    if (pictureDay !== today) { pictureDay = today; picturesMade = 0; pictures.clear() }
    const visitor = account ? `user-${account.email}` : typeof body.visitorId === 'string' && /^[\w-]{8,80}$/.test(body.visitorId) ? body.visitorId : `ip-${ip}`
    if (!account?.premium && trialMs > 0) {
      const u = readUsage(body.usage, visitor, now)
      if (now >= u.trial + trialMs) throw new TutorError(402, 'Your free trial has ended. Get Applettek Pro to keep making pictures.', { trialEnded: true })
    }
    const allowed = account?.premium ? imagesPerDayPro : imagesPerDay, made = pictures.get(visitor) ?? 0
    if (made >= allowed) throw new TutorError(429, `You have made your ${allowed} pictures for today. You can make more tomorrow.`, { pictures: { used: made, limit: allowed } })
    if (picturesMade >= imagesDayMax) throw new TutorError(429, 'Learnova has made all the pictures it can today. Please try again tomorrow.')
    limit(ip)
    // The explanation comes from the text model at the same time; a picture without one is still shown.
    const explaining = askGemini([], { type: 'user_input', content: [{ type: 'text', text: `The student asked for ${style === 'diagram' ? 'a diagram' : 'a picture'} of: ${prompt}` }] }, pictureExplainer(level))
      .then(({ data: d }) => replyText(d)).catch(() => '')
    const image = (await paint(prompt, style, level)) ?? (await draw(prompt, style, level))
    pictures.set(visitor, made + 1); picturesMade++
    const explanation = (await explaining).slice(0, 1500)
    return { image, explanation, pictures: { used: made + 1, limit: allowed } }
  }

  // `account`: { email, premium } for an Applettek Pro student (see app.mjs), or null. Pro has no free-question limit.
  async function answer(body, ip, account = null) {
    if (body?.action === 'transcribe') return transcribe(body, ip)
    if (body?.action === 'picture') return picture(body, ip, account)
    const { sessionId, chatInput } = body ?? {}
    if (typeof chatInput !== 'string' || !chatInput.trim()) throw new TutorError(400, 'The message is empty.')
    if (chatInput.length > MAX_INPUT) throw new TutorError(413, 'That message is too long. Please shorten it.')
    if (typeof sessionId !== 'string' || !/^[\w-]{1,80}$/.test(sessionId)) throw new TutorError(400, 'The chat session is not valid. Start a new chat.')
    const files = attachmentContent(body.attachments)
    // For the admin's student-activity CSV. Never waits for it or fails the answer because of it.
    try { Promise.resolve(onQuestion({ student: body.student, chatInput })).catch(() => {}) } catch { /* not recorded */ }
    if (!apiKey) throw new TutorError(503, 'The tutor has no Gemini key yet. Add GEMINI_API_KEY.')
    const now = Date.now()
    // Signed-in students are counted by account, so clearing the browser doesn't reset their free questions.
    const visitor = account ? `user-${account.email}` : typeof body.visitorId === 'string' && /^[\w-]{8,80}$/.test(body.visitorId) ? body.visitorId : `ip-${ip}`
    const free = !account?.premium && (freeQuestions > 0 || trialMs > 0) && readUsage(body.usage, visitor, now)
    if (free && trialMs > 0 && now >= free.trial + trialMs) {
      const days = Math.round(trialMs / 86400000)
      throw new TutorError(402, `Your ${days}-day free trial has ended. Get Applettek Pro to keep using the tutor.`, { trialEnded: true, usage: saveUsage(visitor, free) })
    }
    if (free && freeQuestions > 0 && free.used >= freeQuestions) {
      free.resetAt ||= now + freeWaitMs
      const hours = Math.max(1, Math.ceil((free.resetAt - now) / 3600000))
      throw new TutorError(429, `You have used your ${freeQuestions} free questions. More free questions in about ${hours} hour${hours > 1 ? 's' : ''}. Applettek Pro gives unlimited questions.`, { limited: true, usage: saveUsage(visitor, free) })
    }
    // Questions outside the syllabus that are refused without asking Gemini: not counted, and not remembered.
    const ctx = studentContext(chatInput), isTimetable = /^\s*timetable:/i.test(chatInput)
    const refused = !isTimetable && refuseOutright(ctx)
    if (refused) return { output: outOfSyllabusReply(ctx, refused), ...(free ? { usage: saveUsage(visitor, free) } : {}) }
    limit(ip)
    const past = history(sessionId)
    const asked = files.length && !ctx.question
      ? `${chatInput}\n(The student sent ${files.length > 1 ? 'these files' : 'this file'} without typing a question. Help with what ${files.length > 1 ? 'they show' : 'it shows'}, if it is in their syllabus.)`
      : chatInput
    const question = { type: 'user_input', content: [{ type: 'text', text: asked }, ...files] }
    const { data, name } = await askGemini(past, question, instructions(isTimetable, ctx))
    const text = replyText(data)
    if (!text) {
      log.error(`[tutor] Gemini gave no text (status ${data?.status})`)
      throw new TutorError(502, 'The tutor could not answer that. Try asking it another way.')
    }
    // Gemini asks for its own steps to be sent back unchanged.
    remember(sessionId, [...past, { model: name, question, steps: data.steps }])
    const output = data.status === 'incomplete' ? `${text}\n\n*(The answer was cut short. Ask me to continue.)*` : text
    if (!free) return { output, ...(account?.premium ? { premium: true } : {}) }
    if (!isOutOfSyllabus(output)) free.used++ // only answered questions are counted
    if (freeQuestions > 0 && free.used >= freeQuestions) free.resetAt = Date.now() + freeWaitMs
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
        ...(origin && allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type, authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '600' } : {}),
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
      const body = await readBody(req)
      send(200, await answer(body, forwarded || req.socket.remoteAddress, await accountOf(req, body)))
    } catch (e) {
      if (!(e instanceof TutorError)) log.error('[tutor]', e)
      send(e.status ?? 500, { tutor: true, error: e instanceof TutorError ? e.message : 'The tutor had an unexpected problem.', ...(e instanceof TutorError ? e.extra : {}) })
    }
  }
}
