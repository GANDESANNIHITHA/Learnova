// Applettek Pro by Zelle. The student sends the price by Zelle, then enters the sender name and the Zelle reference here
// (and can add a screenshot of the payment). It waits as "Pending verification" until an admin checks the payment in the
// bank and approves or rejects it. Approval gives the student's browser a signed Pro pass for the plan's days.
// Learnova never sees bank or card details, and needs no email service: the browser asks for its own status.
import { ApiError, hmac, rateLimiter, same } from './http.mjs'

const REFERENCE = /^[\w .#/:-]{4,60}$/
const ID = /^[\w-]{10,40}$/, CLAIM = /^[\w-]{20,100}$/
const PROOF = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/
const EMAIL = /^[^\s@<>()[\],;:"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/
export const MAX_PROOF_CHARS = 700000 // about 500 KB; the app makes screenshots smaller before sending

export function defaultPlan(env = {}) {
  const amount = Math.round((Number(env.PRO_PRICE_USD) || 15) * 100) / 100, days = Math.round(Number(env.PRO_DAYS) || 120)
  return {
    id: 'applettek-pro', name: 'Applettek Pro', tagline: 'Full platform access', amount, currency: 'USD', days, oneTime: true,
    features: ['Access to all Applettek Pro modules', `${days} days of full access`, 'Unlimited AI tutor questions, with no waiting'],
  }
}
export const money = (amount, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
const day = (ms) => new Date(ms).toISOString().slice(0, 10)
// Stops a cell starting with = + - @ being run as a formula when the sheet is opened in Excel or Google Sheets.
export const cell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` }
const clean = (v, max) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max)

// A Pro pass: "<data>.<signature>", checked without the database, so it keeps working if the server restarts.
export function createPasses(secret, now = () => Date.now()) {
  const sign = (text) => hmac(secret, `pro:${text}`)
  return {
    make: (payment) => { const text = Buffer.from(JSON.stringify({ p: payment.id, u: payment.planUntil })).toString('base64url'); return `${text}.${sign(text)}` },
    // The pass's payment id and end time while it is valid, otherwise null.
    check(pass) {
      const [text, sig] = typeof pass === 'string' && pass.length < 300 ? pass.split('.') : []
      if (!text || !sig || !same(sig, sign(text))) return null
      try { const t = JSON.parse(Buffer.from(text, 'base64url').toString('utf8')); return Number(t.u) > now() ? { id: String(t.p), until: Number(t.u) } : null } catch { return null }
    },
  }
}

export function createPayments({ store, mailer, secret, adminKey = '', adminEmails = [], zelleId, plan = defaultPlan(), appUrl, now = () => Date.now() }) {
  const passes = createPasses(secret, now)
  const perIp = rateLimiter(10, 3600000)
  const info = () => ({
    method: 'Zelle', zelleId, plan,
    steps: [
      `Open your bank's app and send ${money(plan.amount)} USD by Zelle to ${zelleId}.`,
      'Copy the confirmation (reference) number your bank shows after the payment.',
      'Enter the name the payment was sent from and that reference below. A screenshot of the payment helps us find it faster.',
      `We check the payment and turn on ${plan.name}, usually within 1 business day. This page shows when it's on.`,
    ],
  })
  const all = async () => (await store.list('payment:')).map((r) => r.value).sort((a, b) => b.created - a.created)
  const status = (p) => ({
    id: p.id, status: p.status, senderName: p.senderName, reference: p.reference, created: p.created, planName: p.planName, amount: p.amount,
    ...(p.note ? { note: p.note } : {}), ...(p.planUntil ? { planUntil: p.planUntil } : {}), ...(p.status === 'approved' ? { pass: passes.make(p) } : {}),
  })
  async function find(body) {
    const id = String(body.id ?? ''), claim = String(body.claim ?? '')
    if (!ID.test(id) || !CLAIM.test(claim)) throw new ApiError(400, 'This payment request could not be read.')
    const p = await store.get(`payment:${id}`)
    if (p && !same(p.claim, hmac(secret, claim))) throw new ApiError(404, 'Payment request not found.')
    return { id, claim, p }
  }

  async function submit(body, ip) {
    const { id, claim, p: existing } = await find(body)
    if (existing) return status(existing) // sent again (for example after a lost connection): nothing new to do
    if (!perIp(ip)) throw new ApiError(429, 'Too many payment requests from this connection. Please wait an hour and try again.')
    const senderName = clean(body.senderName, 80)
    if (senderName.length < 2) throw new ApiError(400, 'Enter the name used for the Zelle payment.')
    const reference = String(body.reference ?? '').trim()
    if (!REFERENCE.test(reference)) throw new ApiError(400, 'Enter the Zelle reference (confirmation) number from your bank: 4 to 60 letters or numbers.')
    const email = String(body.email ?? '').trim().toLowerCase()
    if (email && (email.length > 254 || !EMAIL.test(email))) throw new ApiError(400, 'Check the email address, or leave it empty.')
    const proof = body.proof ?? ''
    if (proof && (typeof proof !== 'string' || proof.length > MAX_PROOF_CHARS || !PROOF.test(proof))) throw new ApiError(400, 'The screenshot must be a PNG, JPG or WebP picture under 500 KB.')
    if ((await all()).some((x) => x.reference.toLowerCase() === reference.toLowerCase() && x.status !== 'rejected')) throw new ApiError(409, 'This Zelle reference was already sent. If you paid twice, use the second payment\'s reference.')
    const payment = {
      id, claim: hmac(secret, claim), senderName, reference, email, student: clean(body.student, 60), proof,
      plan: plan.id, planName: plan.name, amount: plan.amount, currency: plan.currency, days: plan.days, status: 'pending', created: now(),
    }
    await store.put(`payment:${id}`, payment)
    if (adminEmails.length) {
      await mailer.send({
        to: adminEmails, subject: `Zelle payment to check: ${money(plan.amount)} from ${senderName}`,
        text: `A student sent Zelle payment details for ${plan.name}. It is Pending verification.\n\nName on Zelle: ${senderName}\nZelle reference: ${reference}\nStudent: ${payment.student || '-'}\nEmail: ${email || '-'}\nScreenshot: ${proof ? 'yes' : 'no'}\nPayment ID: ${id}\n\nCheck it in the bank, then approve or reject it in Learnova: ${appUrl} (menu > Admin).`,
      })
    }
    return status(payment)
  }

  async function check(body) {
    const { p } = await find(body)
    if (!p) throw new ApiError(404, 'Payment request not found.', { unknown: true })
    return status(p)
  }

  // The admin key is sent in the X-Admin-Key header. Ten wrong keys from one connection block it for 15 minutes.
  const wrongKeys = new Map()
  function requireAdmin(req, ip) {
    if (adminKey.length < 12) throw new ApiError(503, 'The admin screen is not set up yet: add ADMIN_KEY (12 or more characters) to the server\'s settings on Render.')
    const recent = (wrongKeys.get(ip) ?? []).filter((t) => now() - t < 15 * 60000)
    if (recent.length >= 10) throw new ApiError(429, 'Too many wrong admin keys. Wait 15 minutes and try again.')
    if (!same(String(req.headers['x-admin-key'] ?? ''), adminKey)) {
      wrongKeys.set(ip, [...recent, now()])
      if (wrongKeys.size > 5000) wrongKeys.delete(wrongKeys.keys().next().value)
      throw new ApiError(401, 'That admin key is not right.')
    }
  }

  async function decide(id, approve, note = '') {
    if (!ID.test(id)) throw new ApiError(404, 'Payment not found.')
    const p = await store.get(`payment:${id}`)
    if (!p) throw new ApiError(404, 'Payment not found.')
    if (p.status !== 'pending') throw new ApiError(409, `This payment was already ${p.status}.`)
    const why = clean(note, 300)
    if (!approve && !why) throw new ApiError(400, 'Say why the payment is rejected, so the student knows what to do.')
    const done = { ...p, status: approve ? 'approved' : 'rejected', decidedAt: now(), note: why, ...(approve ? { planUntil: now() + p.days * 86400000 } : {}) }
    await store.put(`payment:${id}`, done)
    if (p.email) {
      await mailer.send(approve
        ? { to: p.email, subject: `Your ${p.planName} is on`, text: `Good news! We checked your Zelle payment (reference ${p.reference}).\n\n${p.planName} is on until ${day(done.planUntil)}.\n\nOpen Learnova on the device you paid from: ${appUrl}` }
        : { to: p.email, subject: 'About your Learnova payment', text: `We could not confirm your Zelle payment (reference ${p.reference}).\n\nReason: ${why}\n\nPlease check the details and send them again in Learnova.` })
    }
    return adminView(done)
  }

  const adminView = ({ claim, ...p }) => p
  function csv(list) {
    const head = ['Payment ID', 'Submitted', 'Student', 'Email', 'Name on Zelle', 'Plan', 'Price', 'Zelle reference', 'Screenshot', 'Status', 'Decided', 'Pro until', 'Note']
    const rows = list.map((p) => [p.id, new Date(p.created).toISOString(), p.student, p.email, p.senderName, p.planName, p.amount, p.reference, p.proof ? 'yes' : 'no', p.status,
      p.decidedAt ? new Date(p.decidedAt).toISOString() : '', p.planUntil ? day(p.planUntil) : '', p.note ?? ''])
    return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
  }

  const routes = {
    'GET /pay/info': async () => info(),
    'POST /pay/submit': async ({ body, ip }) => ({ payment: await submit(body, ip) }),
    'POST /pay/status': async ({ body }) => ({ payment: await check(body) }),
    'GET /admin/check': async ({ req, ip }) => { requireAdmin(req, ip); return { ok: true, storage: store.kind, permanent: store.permanent, email: mailer.configured } },
    'GET /admin/payments': async ({ req, ip, query }) => {
      requireAdmin(req, ip)
      const want = query.get('status'), list = (await all()).map(adminView)
      return { payments: want ? list.filter((p) => p.status === want) : list }
    },
    'POST /admin/payments/decide': async ({ req, ip, body }) => { requireAdmin(req, ip); return { payment: await decide(String(body.id ?? ''), body.approve === true, body.note) } },
    'GET /admin/payments.csv': async ({ req, ip }) => { requireAdmin(req, ip); return { csv: csv(await all()) } },
  }
  return { routes, info, submit, check, decide, csv, passes, requireAdmin }
}
