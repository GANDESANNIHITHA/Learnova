// New Learnova accounts. Accounts live only in each person's browser (src/auth.js), so the app tells the server when one
// is made: the username, the school portal if any, and a random id so a retried report is counted once. Never a password.
// Each new sign-up is kept, counted on the admin screen and emailed to ADMIN_EMAILS (needs RESEND_API_KEY and MAIL_FROM).
import { ApiError, rateLimiter } from './http.mjs'

const USERNAME = /^[a-z0-9._-]{3,30}$/ // the same rule as src/auth.js
const ID = /^[\w-]{10,40}$/, SLUG = /^[a-z0-9-]{2,40}$/
const DAY = 86400000
export const MAX_EMAILS_PER_DAY = 50 // a flood of fake sign-ups is still counted, but cannot fill the inbox

export function createSignups({ store, mailer, requireAdmin, adminEmails = [], appUrl, log = console, now = () => Date.now() }) {
  const perIp = rateLimiter(5, 3600000)
  let emailDay = '', emailsToday = 0

  async function notify(signup, total) {
    const today = new Date(signup.created).toISOString().slice(0, 10)
    if (today !== emailDay) { emailDay = today; emailsToday = 0 }
    if (!adminEmails.length) return log.info(`[signups] new account: ${signup.username} (${total} in all)`)
    if (++emailsToday > MAX_EMAILS_PER_DAY) return
    const last = emailsToday === MAX_EMAILS_PER_DAY ? `\n\nThis is the ${MAX_EMAILS_PER_DAY}th sign-up email today, so no more are sent until tomorrow. New sign-ups are still counted on the admin screen.` : ''
    await mailer.send({
      to: adminEmails, subject: `New Learnova sign-up: ${signup.username}`,
      text: `Someone created a Learnova account.\n\nUsername: ${signup.username}\nSchool portal: ${signup.portal || '-'}\nTime: ${new Date(signup.created).toUTCString()}\nAccounts reported so far: ${total}\n\nSee all new users in Learnova: ${appUrl} (menu > Admin).${last}`,
    })
  }

  async function report(body, ip) {
    const id = String(body.id ?? ''), username = String(body.username ?? '').trim().toLowerCase(), portal = String(body.portal ?? '').trim().toLowerCase()
    if (!ID.test(id) || !USERNAME.test(username) || (portal && !SLUG.test(portal))) throw new ApiError(400, 'This sign-up could not be read.')
    if (await store.get(`signup:${id}`)) return { ok: true } // sent again after a lost connection: already counted
    if (!perIp(ip, now())) throw new ApiError(429, 'Too many sign-ups from this connection. Please wait an hour.')
    const signup = { id, username, portal, created: now() }
    await store.put(`signup:${id}`, signup)
    await notify(signup, (await store.list('signup:')).length)
    return { ok: true }
  }

  async function summary() {
    const list = (await store.list('signup:')).map((r) => r.value).sort((a, b) => b.created - a.created)
    const since = (ms) => list.filter((s) => s.created > now() - ms).length
    return { total: list.length, last24h: since(DAY), last7d: since(7 * DAY), last30d: since(30 * DAY), recent: list.slice(0, 100), email: mailer.configured && adminEmails.length > 0 }
  }

  const routes = {
    'POST /signups/new': async ({ body, ip }) => report(body, ip),
    'GET /admin/signups': async ({ req, ip }) => { requireAdmin(req, ip); return summary() },
  }
  return { routes, report, summary }
}
