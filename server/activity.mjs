// Student activity for the admin's CSV: log-ins (reported by the app) and questions to the tutor (recorded by the tutor).
// New accounts come from signups.mjs. Usernames come from the student's browser: accounts are device-only, so a
// username is what the student typed, not a checked identity. Passwords are never sent or kept.
import { ApiError, rateLimiter } from './http.mjs'
import { studentContext } from './syllabus.mjs'
import { cell } from './payments.mjs'

const USERNAME = /^[a-z0-9._-]{3,30}$/ // the same rule as src/auth.js
const ID = /^[\w-]{10,40}$/, SLUG = /^[a-z0-9-]{2,40}$/
export const MAX_QUESTION = 2000 // characters kept per question in the CSV

const clean = (v) => String(v ?? '').trim().toLowerCase()
const stamp = (ms) => new Date(ms).toISOString().replace('T', ' ').slice(0, 19)

export function createActivity({ store, requireAdmin, log = console, now = () => Date.now() }) {
  const perIp = rateLimiter(30, 3600000)
  const put = (event) => store.put(`activity:${new Date(event.at).toISOString()}:${event.id}`, event)

  async function login(body, ip) {
    const id = String(body.id ?? ''), username = clean(body.username), portal = clean(body.portal)
    if (!ID.test(id) || !USERNAME.test(username) || (portal && !SLUG.test(portal))) throw new ApiError(400, 'This log-in could not be read.')
    if (await store.get(`activity-id:${id}`)) return { ok: true } // sent again after a lost connection
    if (!perIp(ip, now())) throw new ApiError(429, 'Too many log-ins from this connection. Please wait an hour.')
    await store.put(`activity-id:${id}`, 1)
    await put({ id, type: 'login', username, portal, at: now() })
    return { ok: true }
  }

  // Called by the tutor for every chat message. `student` is the username the app sent; anything else is left blank.
  async function question({ student, chatInput }) {
    const ctx = studentContext(String(chatInput ?? ''))
    const username = USERNAME.test(clean(student)) ? clean(student) : ''
    const where = /^\s*timetable:/i.test(ctx.question) ? 'Timetable' : ctx.lifeSkill ? 'Life skills' : ctx.startChat ? 'Start here' : 'Chat'
    const id = `q-${now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    await put({ id, type: 'question', username, level: ctx.label ?? '', where, text: ctx.question.slice(0, MAX_QUESTION), at: now() })
  }
  const recordQuestion = (q) => question(q).catch((e) => log.error('[activity] could not record a question', e))

  async function rows() {
    const events = (await store.list('activity:')).map((r) => r.value)
    const signups = (await store.list('signup:')).map((r) => ({ type: 'signup', ...r.value, at: r.value.created }))
    return [...signups, ...events].sort((a, b) => a.at - b.at)
  }
  const EVENT = { signup: 'Account created', login: 'Logged in', question: 'Asked the tutor' }
  async function csv() {
    const head = ['Time (UTC)', 'Event', 'Username', 'School portal', 'Level', 'Where', 'Question']
    const body = (await rows()).map((e) => [stamp(e.at), EVENT[e.type] ?? e.type, e.username, e.portal, e.level, e.where, e.text])
    return [head, ...body].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
  }

  const routes = {
    'POST /activity/login': async ({ body, ip }) => login(body, ip),
    'GET /admin/activity.csv': async ({ req, ip }) => { requireAdmin(req, ip); return { csv: await csv(), filename: 'learnova-student-activity.csv' } },
  }
  return { routes, login, question, recordQuestion, rows, csv }
}
