// New-user reports: counted once, shown to the admin, emailed to ADMIN_EMAILS, and queued in the browser until sent.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApp } from '../server/app.mjs'
import { createStore } from '../server/store.mjs'
import { MAX_EMAILS_PER_DAY } from '../server/signups.mjs'
import { flushSignups, queueSignup, waitingSignups } from '../src/signupReport.js'

const ADMIN = 'admin-key-for-tests-123'
const ORIGIN = 'https://studymate.test'
const DAY = 86400000

async function withApp(work, env = {}) {
  const sent = [], logged = []
  let time = Date.UTC(2026, 11, 9, 1)
  const app = await createApp({ GEMINI_API_KEY: 'test', ADMIN_KEY: ADMIN, ALLOWED_ORIGINS: ORIGIN, ...env }, {
    store: await createStore(), mailer: { configured: true, send: async (m) => { sent.push(m); return { sent: true } } },
    log: { info: (m) => logged.push(m), warn() {}, error() {} }, now: () => time,
  })
  const server = createServer(app)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const call = async (method, path, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { Origin: ORIGIN, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) })
    return { status: r.status, data: await r.json() }
  }
  const admin = (path) => call('GET', path, null, { 'X-Admin-Key': ADMIN })
  const signUp = (username, extra = {}) => call('POST', '/signups/new', { id: `id-${username.replace(/\W/g, '-')}-0000`, username, ...extra })
  try { await work({ call, admin, signUp, sent, logged, later: (ms) => { time += ms } }) } finally { server.closeAllConnections(); server.close() }
}

test('a new account is emailed to the admins with its username and school, never a password', () => withApp(async ({ signUp, sent }) => {
  const r = await signUp('ana.lee', { portal: 'green-valley', password: 'secret-pass' })
  assert.deepEqual([r.status, r.data], [200, { ok: true }])
  assert.equal(sent.length, 1)
  assert.deepEqual(sent[0].to, ['boss@example.com', 'me@example.com'])
  assert.equal(sent[0].subject, 'New Learnova sign-up: ana.lee')
  assert.match(sent[0].text, /Username: ana\.lee\nSchool portal: green-valley\n/)
  assert.match(sent[0].text, /Accounts reported so far: 1/)
  assert.doesNotMatch(sent[0].text, /secret-pass/)
}, { ADMIN_EMAILS: 'boss@example.com, me@example.com' }))

test('a report sent twice (after a lost connection) is counted and emailed once', () => withApp(async ({ signUp, admin, sent }) => {
  await signUp('ana')
  await signUp('ana')
  assert.equal(sent.length, 1)
  assert.equal((await admin('/admin/signups')).data.total, 1)
}, { ADMIN_EMAILS: 'boss@example.com' }))

test('the admin sees new users for the last day, week, month and all time', () => withApp(async ({ signUp, admin, call, later }) => {
  await signUp('old-user'); later(20 * DAY)
  await signUp('week-user'); later(3 * DAY)
  await signUp('new-user')
  const { status, data } = await admin('/admin/signups')
  assert.equal(status, 200)
  assert.deepEqual([data.total, data.last24h, data.last7d, data.last30d], [3, 1, 2, 3])
  assert.deepEqual(data.recent.map((s) => s.username), ['new-user', 'week-user', 'old-user'])
  assert.equal(data.email, false) // no ADMIN_EMAILS
  assert.equal((await call('GET', '/admin/signups')).status, 401) // no admin key
  assert.equal((await call('GET', '/admin/signups', null, { 'X-Admin-Key': 'wrong-key-123456' })).status, 401)
}))

test('without ADMIN_EMAILS nothing is emailed; the server log says who signed up', () => withApp(async ({ signUp, sent, logged }) => {
  await signUp('ana')
  assert.equal(sent.length, 0)
  assert.ok(logged.includes('[signups] new account: ana (1 in all)'))
}))

test('odd reports are refused, and one connection cannot flood the count', () => withApp(async ({ call, signUp }) => {
  for (const bad of [{ id: 'id-ok-000000', username: 'A B' }, { id: 'x', username: 'ana' }, { id: 'id-ok-000000', username: 'ana', portal: '<b>' }]) {
    assert.equal((await call('POST', '/signups/new', bad)).status, 400)
  }
  for (let i = 0; i < 5; i++) assert.equal((await signUp(`user${i}`)).status, 200)
  assert.equal((await signUp('user5')).status, 429)
}))

test(`at most ${MAX_EMAILS_PER_DAY} sign-up emails a day; the rest are still counted, and emails start again the next day`, () => withApp(async ({ signUp, admin, sent, later }) => {
  for (let i = 0; i < MAX_EMAILS_PER_DAY + 3; i++) {
    if (i > 0 && i % 5 === 0) later(3600001) // the test is one connection, which may report 5 an hour
    assert.equal((await signUp(`user${i}`)).status, 200)
  }
  // 53 sign-ups between 01:00 and 11:00 of the same day
  assert.equal(sent.length, MAX_EMAILS_PER_DAY)
  assert.match(sent.at(-1).text, /no more are sent until tomorrow/)
  assert.equal((await admin('/admin/signups')).data.total, MAX_EMAILS_PER_DAY + 3)
  later(DAY)
  await signUp('tomorrow')
  assert.equal(sent.length, MAX_EMAILS_PER_DAY + 1)
}, { ADMIN_EMAILS: 'boss@example.com' }))

test('the browser keeps a report until the server takes it, and drops one it can never read', async () => {
  queueSignup('ana', 'green-valley')
  queueSignup('ben')
  const offline = async () => { throw new TypeError('fetch failed') }
  await flushSignups(offline)
  assert.equal(waitingSignups(), 2)

  const got = []
  await flushSignups(async (r) => { got.push(r); if (r.username === 'ben') throw Object.assign(new Error('bad'), { status: 400 }) })
  assert.deepEqual(got.map((r) => [r.username, r.portal]), [['ana', 'green-valley'], ['ben', undefined]])
  assert.match(got[0].id, /^[\w-]{10,40}$/)
  assert.equal(waitingSignups(), 0)

  queueSignup('cara')
  await flushSignups(async () => { throw Object.assign(new Error('slow down'), { status: 429 }) })
  assert.equal(waitingSignups(), 1) // busy: tried again next time
})
