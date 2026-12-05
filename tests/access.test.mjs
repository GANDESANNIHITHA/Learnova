// Only logged-in people can use Learnova. Renders the real app, with browser storage stood in for.
import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let vite, App, auth, trial
const stores = { local: new Map(), session: new Map() }
const fakeStorage = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) })

before(async () => {
  globalThis.localStorage = fakeStorage(stores.local)
  globalThis.sessionStorage = fakeStorage(stores.session)
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  App = (await vite.ssrLoadModule('/src/App.jsx')).default
  auth = await vite.ssrLoadModule('/src/auth.js')
  trial = await vite.ssrLoadModule('/src/trial.js')
})
after(async () => { await vite?.close(); delete globalThis.localStorage; delete globalThis.sessionStorage })
beforeEach(() => { stores.local.clear(); stores.session.clear() })
const page = () => renderToStaticMarkup(createElement(App))

test('without logging in, only the sign-in screen is shown', () => {
  const html = page()
  assert.match(html, /Log in to Learnova/)
  assert.match(html, /type="password"/)
  assert.match(html, /<svg class="study-buddy " viewBox="0 0 440 320" role="img" aria-label="A student studying at a desk/) // the focused-student illustration
  for (const c of ["Doctor", "Engineer", "Coder", "Artist", "Scientist"]) assert.match(html, new RegExp("Future " + c))
  assert.match(html, /Focus today. Build your dream career tomorrow./)
  assert.match(html, /class="card-logo"[^>]*\/><p class="card-brand"><strong>Applettek AI Students<\/strong><small>Learn\. Grow\. Earn with Integrity\.<\/small>/) // below the logo
  for (const part of ['Ask your tutor', 'What to work on tonight', 'Study planner', 'Study calendar', 'Your level', 'Past history']) assert.doesNotMatch(html, new RegExp(part))
})

test('after creating an account the app opens, and logging out closes it again', async () => {
  await auth.signUp('student1', 'password123', false); trial.startTrial('student1')
  let html = page()
  assert.match(html, /Hi, <strong>student1<\/strong>/)
  assert.match(html, /Welcome to your dashboard, student1! 🎉/) // each student's own dashboard opens first
  assert.match(html, /My streak calendar/)
  assert.match(html, /Daily motivation<\/h3><blockquote><p>“[^”]+”<\/p><footer>— [^<]+<\/footer>/) // a quote with its author
  assert.match(html, /aria-pressed="false">Earn<\/button>/) // the Earn tab for part-time jobs
  assert.doesNotMatch(html, /Log in to Learnova/)
  auth.logOut()
  html = page()
  assert.match(html, /Log in to Learnova/)
  assert.doesNotMatch(html, /What to work on tonight/)
})

test('a wrong password does not open the app', async () => {
  await auth.signUp('student2', 'password123', false)
  auth.logOut()
  await assert.rejects(auth.logIn('student2', 'wrong-password', false), /Wrong username or password/)
  assert.match(page(), /Log in to Learnova/)
})

test('a remembered or saved name for an account that does not exist is not let in', async () => {
  stores.local.set('studymate.current', 'nobody')
  stores.session.set('studymate.current', 'nobody')
  assert.match(page(), /Log in to Learnova/)
})

test('"Remember me" keeps people logged in after the browser is closed; otherwise they log in again', async () => {
  await auth.signUp('student3', 'password123', true); trial.startTrial('student3')
  stores.session.clear() // closing the browser clears session storage
  assert.match(page(), /Hi, <strong>student3<\/strong>/)
  auth.logOut()
  await auth.logIn('student3', 'password123', false)
  stores.session.clear()
  assert.match(page(), /Log in to Learnova/)
})

test('after logging in, students see a reminder to study regularly', async () => {
  await auth.signUp('student4', 'password123', false); trial.startTrial('student4')
  const html = page()
  assert.match(html, /Study reminder/)
  assert.match(html, /Study a little every day/)
  assert.match(html, /Set a daily reminder/)
})

test('a class the student adds appears with their grade\'s subjects, at every grade from K to 12', async () => {
  await auth.signUp('student5', 'password123', false); trial.startTrial('student5')
  stores.local.set('studymate.data.student5', JSON.stringify({ myClasses: ['AP Biology', 'Band'] }))
  for (const [level, grade, label, core] of [['elem', 'K', 'Kindergarten', 'Math'], ['elem', '3', 'Grade 3', 'Science'], ['middle', '7', 'Grade 7', 'Life Science'], ['high', '11', 'Grade 11', 'Physics']]) {
    stores.local.set('studymate.level', level); stores.local.set('studymate.grade', grade)
    const html = page()
    const subjects = html.match(/<div class="chips level-subjects">([\s\S]*?)<\/div>/)?.[1] ?? ''
    assert.ok(subjects.includes(`>${core}</button>`), `${label}: core subject`)
    for (const c of ['AP Biology', 'Band']) assert.ok(subjects.includes(`>${c}</button>`), `${label}: ${c} is in the level's subjects`)
    assert.match(html, /Add a class to my subjects/)
    assert.match(html, new RegExp(`Classes you add appear with your ${label} subjects`))
  }
})

test('a new student starts the 7-day trial with a click; during it everything is open; after it, only the payment page', async () => {
  await auth.signUp('student6', 'password123', false)
  let html = page()
  assert.match(html, /Try Learnova free for 7 days/)
  assert.match(html, /<button type="button" class="primary pro-trial-start">Start my 7-day free trial<\/button>/)
  assert.match(html, /\$15/)
  for (const part of ['Welcome to your dashboard', '>Chat</button>', 'Your level']) assert.doesNotMatch(html, new RegExp(part)) // locked until they click
  trial.startTrial('student6') // what the button does
  html = page()
  assert.match(html, /Welcome to your dashboard, student6!/)
  assert.match(html, /aria-pressed="false">Chat<\/button>/)
  stores.local.set('studymate.trial.student6', String(Date.now() - 8 * 86400000)) // the trial started 8 days ago
  html = page()
  assert.match(html, /Your free trial has ended/)
  assert.match(html, /Pay for Applettek Pro below to keep using Learnova/)
  assert.match(html, /\$15/)
  assert.match(html, /One-time payment · Approximately 4 months of access \(120 days\)/)
  assert.match(html, /Pay using Zelle/)
  for (const part of ['Welcome to your dashboard', '>Chat</button>', '>Earn</button>', 'Your level', 'Daily motivation']) assert.doesNotMatch(html, new RegExp(part))
  assert.match(html, /Log out|Hi, <strong>student6<\/strong>/) // they can still log out
})
