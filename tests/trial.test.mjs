// The one-week free trial in the app (src/trial.js): started by the student's click.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
let trial
before(async () => {
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
  trial = await import('../src/trial.js')
})
const DAY = 86400000, NOW = Date.parse('2026-12-06T10:00:00')

test('the trial is not started until the student clicks, and the app stays on the payment page', () => {
  assert.equal(trial.trialStart('amy', NOW), null)
  const t = trial.trialInfo(null, NOW)
  assert.deepEqual([t.started, t.active, t.ended, t.locked, t.daysLeft], [false, false, false, true, 7])
  assert.equal(trial.trialInfo(null, NOW, true).locked, false) // Pro opens the app without a trial
  const words = trial.trialText(t)
  assert.equal(words.title, 'Try Learnova free for 7 days')
  assert.match(words.detail, /Click the button to start your free trial: full access to everything for 7 days, with no payment/)
})

test('clicking starts 7 days from that moment, and clicking again does not move it', () => {
  const clicked = NOW + 2 * DAY // they waited two days before clicking
  assert.equal(trial.startTrial('amy', clicked), clicked)
  assert.equal(trial.startTrial('amy', clicked + DAY), clicked)
  assert.equal(trial.trialStart('amy', clicked + 3 * DAY), clicked)
  assert.equal(trial.trialInfo(clicked, clicked).endsAt, clicked + 7 * DAY)
  assert.equal(trial.trialStart('ben', NOW), null) // each account starts its own
})

test("the tutor's earlier start wins, so a new account on the same browser doesn't get a new trial", () => {
  assert.equal(trial.trialStart('cat', NOW, NOW - 6 * DAY), NOW - 6 * DAY)
  assert.equal(trial.trialStart('cat', NOW, NOW + DAY), NOW - 6 * DAY) // a later one is ignored
  assert.equal(trial.startTrial('cat', NOW), NOW - 6 * DAY) // clicking doesn't restart it
  store.set('studymate.trial.dan', String(NOW + 99 * DAY)) // a start in the future is not believed
  assert.equal(trial.trialStart('dan', NOW), null)
})

test('one week of trial, then payment is needed unless Pro is on', () => {
  assert.equal(trial.TRIAL_DAYS, 7)
  const day1 = trial.trialInfo(NOW, NOW)
  assert.deepEqual([day1.started, day1.active, day1.locked, day1.daysLeft, day1.endsAt], [true, true, false, 7, NOW + 7 * DAY])
  assert.equal(trial.trialInfo(NOW, NOW + 6.5 * DAY).daysLeft, 1)
  const over = trial.trialInfo(NOW, NOW + 7 * DAY)
  assert.deepEqual([over.active, over.ended, over.locked, over.daysLeft], [false, true, true, 0])
  assert.equal(trial.trialInfo(NOW, NOW + 30 * DAY, true).locked, false) // Pro keeps it open
})

test('the payment page words during and after the trial', () => {
  const active = trial.trialText(trial.trialInfo(NOW, NOW + 2 * DAY))
  assert.equal(active.title, 'Free trial active · 5 days left')
  assert.match(active.detail, /7-day free trial ends on Sunday, December 13\. After that, Applettek Pro is needed/)
  assert.equal(trial.trialText(trial.trialInfo(NOW, NOW + 6.5 * DAY)).title, 'Free trial active · 1 day left')
  const ended = trial.trialText(trial.trialInfo(NOW, NOW + 8 * DAY))
  assert.equal(ended.title, 'Your free trial has ended')
  assert.match(ended.detail, /ended on Sunday, December 13\. Pay for Applettek Pro below/)
  assert.equal(trial.trialText(trial.trialInfo(NOW, NOW + 8 * DAY, true)).title, 'Applettek Pro is on')
})
