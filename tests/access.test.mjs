// Only logged-in people can use StudyMate. Renders the real app, with browser storage stood in for.
import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let vite, App, auth
const stores = { local: new Map(), session: new Map() }
const fakeStorage = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) })

before(async () => {
  globalThis.localStorage = fakeStorage(stores.local)
  globalThis.sessionStorage = fakeStorage(stores.session)
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  App = (await vite.ssrLoadModule('/src/App.jsx')).default
  auth = await vite.ssrLoadModule('/src/auth.js')
})
after(async () => { await vite?.close(); delete globalThis.localStorage; delete globalThis.sessionStorage })
beforeEach(() => { stores.local.clear(); stores.session.clear() })
const page = () => renderToStaticMarkup(createElement(App))

test('without logging in, only the sign-in screen is shown', () => {
  const html = page()
  assert.match(html, /Log in to StudyMate/)
  assert.match(html, /type="password"/)
  for (const part of ['Ask your tutor', 'What to work on tonight', 'Study planner', 'Study calendar', 'Your level', 'Past history']) assert.doesNotMatch(html, new RegExp(part))
})

test('after creating an account the app opens, and logging out closes it again', async () => {
  await auth.signUp('student1', 'password123', false)
  let html = page()
  assert.match(html, /Hi, <strong>student1<\/strong>/)
  assert.match(html, /What to work on tonight/) // the Today screen opens first
  assert.doesNotMatch(html, /Log in to StudyMate/)
  auth.logOut()
  html = page()
  assert.match(html, /Log in to StudyMate/)
  assert.doesNotMatch(html, /What to work on tonight/)
})

test('a wrong password does not open the app', async () => {
  await auth.signUp('student2', 'password123', false)
  auth.logOut()
  await assert.rejects(auth.logIn('student2', 'wrong-password', false), /Wrong username or password/)
  assert.match(page(), /Log in to StudyMate/)
})

test('a remembered or saved name for an account that does not exist is not let in', async () => {
  stores.local.set('studymate.current', 'nobody')
  stores.session.set('studymate.current', 'nobody')
  assert.match(page(), /Log in to StudyMate/)
})

test('"Remember me" keeps people logged in after the browser is closed; otherwise they log in again', async () => {
  await auth.signUp('student3', 'password123', true)
  stores.session.clear() // closing the browser clears session storage
  assert.match(page(), /Hi, <strong>student3<\/strong>/)
  auth.logOut()
  await auth.logIn('student3', 'password123', false)
  stores.session.clear()
  assert.match(page(), /Log in to StudyMate/)
})

test('after logging in, students see a reminder to study regularly', async () => {
  await auth.signUp('student4', 'password123', false)
  const html = page()
  assert.match(html, /Study reminder/)
  assert.match(html, /Study a little every day/)
  assert.match(html, /Set a daily reminder/)
})
