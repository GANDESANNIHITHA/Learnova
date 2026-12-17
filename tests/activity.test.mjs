// The admin's student-activity CSV: sign-ups, log-ins and questions to the tutor, newest data at every download.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApp } from '../server/app.mjs'
import { createStore } from '../server/store.mjs'
import { flushSignups, queueLogin, waitingSignups } from '../src/signupReport.js'

const ADMIN = 'admin-key-for-tests-123'
const ORIGIN = 'https://studymate.test'

async function withApp(work) {
  const gemini = createServer((req, res) => { req.resume(); req.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: 'An answer.' }] }] })) }) })
  await new Promise((r) => gemini.listen(0, '127.0.0.1', r))
  let time = Date.UTC(2026, 11, 17, 9)
  const app = await createApp({ GEMINI_API_KEY: 'test', GEMINI_BASE_URL: `http://127.0.0.1:${gemini.address().port}`, ADMIN_KEY: ADMIN, ALLOWED_ORIGINS: ORIGIN, FREE_QUESTIONS: '0', FREE_TRIAL_DAYS: '0' }, {
    store: await createStore(), mailer: { configured: false, send: async () => ({ sent: false }) }, log: { info() {}, warn() {}, error() {} }, now: () => time,
  })
  const server = createServer(app)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const call = async (method, path, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { Origin: ORIGIN, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) })
    return { status: r.status, headers: r.headers, text: await r.text() }
  }
  const csv = async () => (await call('GET', '/admin/activity.csv', null, { 'X-Admin-Key': ADMIN })).text.replace(/^﻿/, '').trim().split('\r\n')
  const ask = (student, chatInput) => call('POST', '/chat', { action: 'sendMessage', sessionId: 's1', chatInput, student })
  try { await work({ call, csv, ask, later: (ms) => { time += ms } }) } finally { server.closeAllConnections(); server.close(); gemini.closeAllConnections(); gemini.close() }
}

test('sign-ups, log-ins and tutor questions are all in the CSV, oldest first, with username and time', () => withApp(async ({ call, csv, ask, later }) => {
  await call('POST', '/signups/new', { id: 'id-ana-signup-01', username: 'ana', portal: 'green-valley' }); later(60000)
  assert.equal((await call('POST', '/activity/login', { id: 'id-ana-login-001', username: 'Ana', portal: 'green-valley' })).status, 200); later(60000)
  assert.equal((await ask('ana', '[Student level: Grade 7, Middle school (6-8)] What is a fraction?')).status, 200); later(60000)
  await ask('ana', '[Student level: Grade 7, Middle school (6-8); life skills: practice-asking] Hi Mr. Lee, I need help.')
  const rows = await csv()
  assert.equal(rows[0], '"Time (UTC)","Event","Username","School portal","Level","Where","Question"')
  assert.deepEqual(rows.slice(1), [
    '"2026-12-17 09:00:00","Account created","ana","green-valley","","",""',
    '"2026-12-17 09:01:00","Logged in","ana","green-valley","","",""',
    '"2026-12-17 09:02:00","Asked the tutor","ana","","Grade 7, Middle school (6-8)","Chat","What is a fraction?"',
    '"2026-12-17 09:03:00","Asked the tutor","ana","","Grade 7, Middle school (6-8)","Life skills","Hi Mr. Lee, I need help."',
  ])
}))

test('a log-in sent twice is listed once, and odd log-ins are refused', () => withApp(async ({ call, csv }) => {
  const login = { id: 'id-ben-login-001', username: 'ben' }
  await call('POST', '/activity/login', login)
  await call('POST', '/activity/login', login)
  assert.equal((await csv()).length, 2)
  for (const bad of [{ id: 'id-ok-0000000', username: 'A B' }, { id: 'x', username: 'ben' }, { id: 'id-ok-0000000', username: 'ben', portal: '<b>' }]) {
    assert.equal((await call('POST', '/activity/login', bad)).status, 400)
  }
}))

test('only the admin can download it; it is a CSV file named learnova-student-activity.csv', () => withApp(async ({ call }) => {
  assert.equal((await call('GET', '/admin/activity.csv')).status, 401)
  assert.equal((await call('GET', '/admin/activity.csv', null, { 'X-Admin-Key': 'wrong-key-1234567' })).status, 401)
  const r = await call('GET', '/admin/activity.csv', null, { 'X-Admin-Key': ADMIN })
  assert.equal(r.status, 200)
  assert.match(r.headers.get('content-type'), /^text\/csv/)
  assert.match(r.headers.get('content-disposition'), /filename="learnova-student-activity\.csv"/)
  const pay = await call('GET', '/admin/payments.csv', null, { 'X-Admin-Key': ADMIN })
  assert.match(pay.headers.get('content-disposition'), /filename="learnova-payments\.csv"/) // the payments CSV keeps its name
}))

test('a question that looks like a spreadsheet formula cannot run as one; one without a valid username has none', () => withApp(async ({ csv, ask }) => {
  await ask('ana', '=HYPERLINK("http://x","click")')
  await ask('NOT A NAME!', 'What is gravity?')
  const rows = await csv()
  assert.match(rows[1], /"'=HYPERLINK\(""http:\/\/x"",""click""\)"$/)
  assert.match(rows[2], /"Asked the tutor","","",.*"What is gravity\?"$/)
}))

test('the browser sends log-ins as kind "login" and keeps them until the server takes them', async () => {
  queueLogin('cara', 'green-valley')
  await flushSignups(async () => { throw new TypeError('offline') })
  assert.equal(waitingSignups(), 1)
  const got = []
  await flushSignups(async (r) => { got.push(r) })
  assert.deepEqual([got[0].kind, got[0].username, got[0].portal], ['login', 'cara', 'green-valley'])
  assert.equal(waitingSignups(), 0)
})
