// Applettek Pro by Zelle, the admin screen and school portals, through the real StudyMate server (memory storage).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApp } from '../server/app.mjs'
import { createStore } from '../server/store.mjs'
import { createPasses, defaultPlan } from '../server/payments.mjs'
import { newRequest } from '../src/pro.js'
import { chosenSlug, portalColors, tint } from '../src/portal.js'

const ADMIN = 'admin-key-for-tests-123'
const ORIGIN = 'https://studymate.test'
const png = `data:image/png;base64,${Buffer.from('fake-png').toString('base64')}`

async function withApp(work, env = {}, overrides = {}) {
  const sent = []
  const gemini = createServer((req, res) => { req.resume(); req.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: 'An answer.' }] }] })) }) })
  await new Promise((r) => gemini.listen(0, '127.0.0.1', r))
  const app = await createApp({ GEMINI_API_KEY: 'test', GEMINI_BASE_URL: `http://127.0.0.1:${gemini.address().port}`, ADMIN_KEY: ADMIN, ALLOWED_ORIGINS: ORIGIN, FREE_QUESTIONS: '1', ...env }, {
    store: await createStore(), mailer: { configured: true, send: async (m) => { sent.push(m); return { sent: true } } }, log: { info() {}, warn() {}, error() {} }, ...overrides,
  })
  const server = createServer(app)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const call = async (method, path, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { Origin: ORIGIN, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) })
    const text = await r.text()
    let data; try { data = JSON.parse(text) } catch { data = text }
    return { status: r.status, data }
  }
  const admin = (method, path, body) => call(method, path, body, { 'X-Admin-Key': ADMIN })
  try { await work({ call, admin, sent, app }) } finally { server.closeAllConnections(); server.close(); gemini.closeAllConnections(); gemini.close() }
}
const request = (fields = {}) => { const r = newRequest({ senderName: 'Ana Lee', reference: 'ZL12345678', email: 'ana@example.com', ...fields }); return { id: r.id, claim: r.claim, senderName: r.senderName, reference: r.reference, email: r.email, student: 'ana' } }

test('the payment details are always there: Applettek Pro, $15, 120 days, Zelle 847-722-4913', () => withApp(async ({ call }) => {
  const { status, data } = await call('GET', '/pay/info')
  assert.equal(status, 200)
  assert.deepEqual([data.method, data.zelleId, data.plan.name, data.plan.amount, data.plan.currency, data.plan.days, data.plan.oneTime], ['Zelle', '847-722-4913', 'Applettek Pro', 15, 'USD', 120, true])
  assert.match(data.steps[0], /\$15\.00 USD by Zelle to 847-722-4913/)
  assert.deepEqual(defaultPlan({ PRO_PRICE_USD: '20', PRO_DAYS: '90' }).features[1], '90 days of full access')
}))

test('a student sends the Zelle details and sees Pending verification; the admin is told', () => withApp(async ({ call, sent }) => {
  const req = request({ proof: png })
  const r = await call('POST', '/pay/submit', { ...req, proof: png })
  assert.equal(r.status, 200)
  assert.deepEqual([r.data.payment.status, r.data.payment.senderName, r.data.payment.reference, 'pass' in r.data.payment], ['pending', 'Ana Lee', 'ZL12345678', false])
  const s = await call('POST', '/pay/status', { id: req.id, claim: req.claim })
  assert.equal(s.data.payment.status, 'pending')
  assert.equal(sent.length, 0) // no ADMIN_EMAILS set
}, {}, {}))

test('the admins get an email about a new payment when ADMIN_EMAILS is set', () => withApp(async ({ call, sent }) => {
  await call('POST', '/pay/submit', request())
  assert.deepEqual(sent[0].to, ['boss@example.com'])
  assert.match(sent[0].subject, /Zelle payment to check: \$15\.00 from Ana Lee/)
}, { ADMIN_EMAILS: 'boss@example.com' }))

test('missing or odd details are refused with a clear message', () => withApp(async ({ call }) => {
  const bad = async (fields) => (await call('POST', '/pay/submit', { ...request(), ...fields })).data.error
  assert.match(await bad({ senderName: 'A' }), /name used for the Zelle payment/)
  assert.match(await bad({ reference: 'x' }), /Zelle reference/)
  assert.match(await bad({ email: 'not-an-email' }), /email/)
  assert.match(await bad({ proof: 'data:text/html;base64,PGI+' }), /PNG, JPG or WebP/)
  assert.match(await bad({ id: 'bad id!' }), /could not be read/)
}))

test('sending the same request again is safe, but another request with the same reference is refused', () => withApp(async ({ call }) => {
  const req = request()
  await call('POST', '/pay/submit', req)
  const again = await call('POST', '/pay/submit', req)
  assert.deepEqual([again.status, again.data.payment.status], [200, 'pending'])
  const other = await call('POST', '/pay/submit', request())
  assert.deepEqual([other.status], [409])
  assert.match(other.data.error, /already sent/)
}))

test('only the browser that sent a request can see it, and a lost request says so', () => withApp(async ({ call }) => {
  const req = request()
  await call('POST', '/pay/submit', req)
  assert.equal((await call('POST', '/pay/status', { id: req.id, claim: 'x'.repeat(43) })).status, 404)
  const lost = await call('POST', '/pay/status', { id: 'pro-unknown-request', claim: req.claim })
  assert.deepEqual([lost.status, lost.data.unknown], [404, true])
}))

test('the admin screen needs the right admin key, and stops guessing', () => withApp(async ({ call }) => {
  assert.equal((await call('GET', '/admin/payments')).status, 401)
  for (let i = 0; i < 10; i++) await call('GET', '/admin/payments', null, { 'X-Admin-Key': `wrong-key-${i}-xxxx` })
  assert.equal((await call('GET', '/admin/payments', null, { 'X-Admin-Key': ADMIN })).status, 429)
}))

test('without ADMIN_KEY the admin screen explains how to turn it on', () => withApp(async ({ call }) => {
  const r = await call('GET', '/admin/check', null, { 'X-Admin-Key': 'anything-long-enough' })
  assert.equal(r.status, 503)
  assert.match(r.data.error, /ADMIN_KEY/)
}, { ADMIN_KEY: '' }))

test('the admin approves a payment: the student gets a 120-day Pro pass and an email, and the tutor stops counting', () => withApp(async ({ call, admin, sent }) => {
  const req = request({ proof: png })
  await call('POST', '/pay/submit', { ...req, proof: png })
  const list = await admin('GET', '/admin/payments')
  assert.equal(list.data.payments.length, 1)
  assert.equal(list.data.payments[0].proof, png) // the admin can see the screenshot
  assert.ok(!('claim' in list.data.payments[0]))
  const ok = await admin('POST', '/admin/payments/decide', { id: req.id, approve: true })
  assert.equal(ok.data.payment.status, 'approved')
  const days = (ok.data.payment.planUntil - Date.now()) / 86400000
  assert.ok(days > 119.9 && days <= 120)
  assert.match(sent.at(-1).subject, /Applettek Pro is on/)
  const s = (await call('POST', '/pay/status', { id: req.id, claim: req.claim })).data.payment
  assert.equal(s.status, 'approved')
  assert.ok(s.pass)
  // FREE_QUESTIONS is 1: without the pass the second question is refused, with it there is no limit.
  const ask = (n, pro) => call('POST', '/chat', { action: 'sendMessage', sessionId: `s${n}`, chatInput: 'What is 2+2?', visitorId: 'visitor-pro-test', ...(pro ? { pro } : {}) })
  assert.equal((await ask(1)).status, 200)
  assert.equal((await ask(2)).status, 429)
  for (const n of [3, 4, 5]) assert.deepEqual([(await ask(n, s.pass)).status, (await ask(n, s.pass)).data.premium], [200, true])
  assert.equal((await ask(6, `${s.pass}x`)).status, 429) // a changed pass is not accepted
  assert.equal((await admin('POST', '/admin/payments/decide', { id: req.id, approve: false, note: 'x' })).status, 409)
}))

test('rejecting needs a reason, which the student sees', () => withApp(async ({ call, admin }) => {
  const req = request()
  await call('POST', '/pay/submit', req)
  assert.equal((await admin('POST', '/admin/payments/decide', { id: req.id, approve: false })).status, 400)
  await admin('POST', '/admin/payments/decide', { id: req.id, approve: false, note: 'No payment with this reference arrived.' })
  const s = (await call('POST', '/pay/status', { id: req.id, claim: req.claim })).data.payment
  assert.deepEqual([s.status, s.note, 'pass' in s], ['rejected', 'No payment with this reference arrived.', false])
  assert.equal((await call('POST', '/pay/submit', request({ reference: 'ZL12345678' }))).status, 200) // a rejected reference may be sent again
}))

test('the tracking-sheet CSV lists payments and is safe to open in Excel', () => withApp(async ({ call, admin }) => {
  await call('POST', '/pay/submit', request({ senderName: '=HYPERLINK("x")' }))
  const r = await admin('GET', '/admin/payments.csv')
  assert.equal(r.status, 200)
  assert.match(r.data, /"Payment ID",.*"Name on Zelle"/)
  assert.match(r.data, /"'=HYPERLINK\(""x""\)"/)
}))

test('a Pro pass is checked by its signature and ends after its days', () => {
  let t = 1_000_000
  const passes = createPasses('secret', () => t)
  const pass = passes.make({ id: 'pro-abc', planUntil: t + 1000 })
  assert.deepEqual(passes.check(pass), { id: 'pro-abc', until: t + 1000 })
  assert.equal(createPasses('other-secret', () => t).check(pass), null)
  t += 2000
  assert.equal(passes.check(pass), null)
  assert.equal(passes.check('nonsense'), null)
})

test('a browser makes payment requests the server accepts', () => {
  const r = newRequest({ senderName: 'A B' })
  assert.match(r.id, /^[\w-]{10,40}$/)
  assert.match(r.claim, /^[\w-]{20,100}$/)
  assert.notEqual(newRequest({}).claim, r.claim)
})

test('school portals: create with a logo and colours, get an edit key, and only that key (or the admin) can change it', () => withApp(async ({ call, admin }) => {
  const made = await call('POST', '/portals/create', { slug: 'green-valley', name: 'Green Valley High', tagline: 'Learn together', logo: png, primary: '#0f766e', accent: '#14b8a6' })
  assert.equal(made.status, 200)
  assert.ok(made.data.editKey.length >= 20)
  assert.deepEqual(made.data.portal, { slug: 'green-valley', name: 'Green Valley High', tagline: 'Learn together', logo: png, primary: '#0f766e', accent: '#14b8a6' })
  assert.equal((await call('GET', '/portals/get?slug=green-valley')).data.portal.name, 'Green Valley High')
  assert.equal((await call('POST', '/portals/update', { slug: 'green-valley', editKey: 'wrong', name: 'Hacked' })).status, 403)
  assert.equal((await call('POST', '/portals/update', { slug: 'green-valley', editKey: made.data.editKey, name: 'Green Valley School' })).data.portal.name, 'Green Valley School')
  assert.equal((await admin('POST', '/portals/update', { slug: 'green-valley', primary: '#111111' })).data.portal.primary, '#111111')
  assert.equal((await call('POST', '/portals/create', { slug: 'green-valley', name: 'Again' })).status, 409)
  assert.equal((await call('POST', '/portals/create', { slug: 'admin', name: 'Admin' })).status, 409)
  assert.equal((await call('POST', '/portals/create', { slug: 'x', name: 'Short' })).status, 400)
  assert.equal((await call('POST', '/portals/create', { slug: 'bad-logo', name: 'Bad', logo: 'javascript:alert(1)' })).status, 400)
  assert.equal((await call('GET', '/portals/get?slug=nowhere')).status, 404)
}))

test('the app picks the portal from its link and uses its colours', () => {
  assert.equal(chosenSlug('?portal=Green-Valley'), 'green-valley')
  assert.equal(chosenSlug('?portal=bad slug!'), null)
  assert.equal(tint('#000000', 0.5), '#808080')
  assert.deepEqual(portalColors({ primary: '#0f766e', accent: '#14b8a6' }), { '--brand': '#0f766e', '--brand-2': '#14b8a6', '--brand-soft': tint('#0f766e', 0.9) })
  assert.equal(portalColors(null)['--brand'], '#3450d8')
  assert.equal(portalColors({ primary: 'red' })['--brand'], '#3450d8')
})
