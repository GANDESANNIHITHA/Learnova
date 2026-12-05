// The study timetable: a table in a box, 12-hour times, and a clear list of what holidays and weather change.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as E from '../src/plan/engine.js'
import { TIME_CHOICES, clock12, timeRange12 } from '../src/plan/dates.js'
import { planText } from '../src/plan/share.js'
import { weatherEffect } from '../src/plan/weather.js'

const prefs = { hours: 2, daysOff: [], blocked: [], holidayEffect: 'rest', longEffect: 'light', holidayChoice: {} }
const level = { id: 'high', label: 'Grade 9, High school (9-12)' }
const topics = ['Forces', 'Energy'].map((name) => ({ name, hard: false }))
function makePlan(ctx = {}) {
  const days = E.studyDays('2027-01-04', '2027-01-20', { prefs, ...ctx })
  return E.createPlan({ id: 'p', subject: 'Physics', level, exam: '2027-01-20', start: '2027-01-04', days, topics, scores: [], startTime: '17:00', today: '2027-01-04', nowMin: 480 })
}

let vite, PlanView, HolidaysPanel
before(async () => {
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  PlanView = (await vite.ssrLoadModule('/src/PlanView.jsx')).default
  HolidaysPanel = (await vite.ssrLoadModule('/src/PlannerPanels.jsx')).HolidaysPanel
})
after(async () => { await vite?.close() })
const view = (plan) => renderToStaticMarkup(createElement(PlanView, { plan, today: '2027-01-04', busy: false, reminder: 15, onReminder() {}, onMark() {}, onRevise() {}, onDelete() {}, onAsk() {}, scores: [], auto: false, onAuto() {}, onUndo() {}, chatBusy: false }))

test('times are shown on the 12-hour clock', () => {
  assert.deepEqual(['00:00', '09:05', '12:00', '12:30', '17:00', '23:30'].map(clock12), ['12:00 AM', '9:05 AM', '12:00 PM', '12:30 PM', '5:00 PM', '11:30 PM'])
  assert.equal(timeRange12('17:00', 90), '5:00 – 6:30 PM')
  assert.equal(timeRange12('11:30', 60), '11:30 AM – 12:30 PM')
  assert.equal(timeRange12('23:30', 60), '11:30 – 11:59 PM') // never past midnight
  assert.deepEqual([TIME_CHOICES[0], TIME_CHOICES.at(-1), TIME_CHOICES.find(([t]) => t === '17:00')], [['05:00', '5:00 AM'], ['23:30', '11:30 PM'], ['17:00', '5:00 PM']])
})

test('the plan is a table in a box, with 12-hour times and no 24-hour times', () => {
  const html = view(makePlan())
  assert.match(html, /class="box plan-box"/)
  assert.match(html, /<table class="plan-table">/)
  for (const col of ['Date', 'Time', 'Study', 'Topic', 'Notes', 'Status']) assert.match(html, new RegExp(`<th scope="col">${col}</th>`))
  assert.match(html, /5:00 – 6:30 PM/)
  assert.doesNotMatch(html, /\b17:00\b/)
  assert.doesNotMatch(html, /[Hh]ard topics?/)
})

test('a day changed by a holiday shows the reason beside it, and the shared plan uses 12-hour times', () => {
  const plan = makePlan({ holidays: [{ date: '2027-01-06', name: 'School Holiday', isPublic: true }] })
  assert.match(view(plan), /No study<\/td><td rowspan="1" class="plan-notes"><span class="tag">School Holiday<\/span>/)
  assert.match(planText(plan, '2027-01-04'), /5:00 – 6:30 PM/)
  assert.doesNotMatch(planText(plan, '2027-01-04'), /\b17:00\b/)
})

test('the holidays panel explains weather clearly and lists exactly what changes in the plan', () => {
  const plan = makePlan({ holidays: [{ date: '2027-01-18', name: 'Martin Luther King Jr. Day', isPublic: true }] })
  const html = renderToStaticMarkup(createElement(HolidaysPanel, { prefs: { ...prefs, country: 'US', city: { name: 'Dallas, Texas, United States' } }, setPrefs() {}, plan, from: '2027-01-04', to: '2027-01-20' }))
  for (const part of ['Holidays and long weekends', 'Weather (optional)', 'Your city', 'Weather is on for <strong>Dallas, Texas, United States</strong>', 'What this changes in your plan']) assert.ok(html.includes(part), part)
  assert.match(html, /Storm days get no study, and the time is made up on the next days; rainy days get a little more study[\s\S]*very hot or very cold days get lighter study/)
  assert.match(html, /<th scope="row">[^<]*18[^<]*<\/th><td><span class="tag">Martin Luther King Jr\. Day<\/span><span class="tag">Long weekend<\/span><\/td><td>No study<\/td>/)
  assert.match(html, /<th scope="row">[^<]*16[^<]*<\/th><td><span class="tag">Long weekend<\/span><\/td><td>1h<\/td>/) // half the usual time on the long weekend
  const none = renderToStaticMarkup(createElement(HolidaysPanel, { prefs, setPrefs() {}, plan: null, from: '2027-01-04', to: '2027-01-20' }))
  assert.match(none, /Create a plan to see which days change/)
})

test('temperatures are in °F for US students, with °C beside them', () => {
  assert.match(weatherEffect({ code: 1, max: 40, rain: 0 }, false).text, /Very hot \(104°F \/ 40°C\)/)
  assert.match(weatherEffect({ code: 1, max: -12, rain: 0 }, false).text, /Very cold \(10°F \/ -12°C\)/)
})

/* ---- storms ---- */
import { STORM_CATCH_UP } from '../src/plan/engine.js'
import { STORM_LABEL, addStormDays, removeStormDays, revision, stormOn } from '../src/plan/reschedule.js'
const total = (days) => days.reduce((n, d) => n + d.minutes, 0)

test('a storm in the forecast gets no study, and its time is made up on the next normal days', () => {
  const plain = E.studyDays('2027-01-04', '2027-01-14', { prefs })
  const stormy = E.studyDays('2027-01-04', '2027-01-14', { prefs, weather: { '2027-01-06': { code: 95, max: 20, rain: 30, chance: 90 } } })
  assert.equal(total(stormy), total(plain)) // no study time is lost
  const day = (d) => stormy.find((x) => x.date === d)
  assert.deepEqual([day('2027-01-06').minutes, day('2027-01-06').notes], [0, ['Storm forecast: no study, the time moves to other days']])
  assert.deepEqual(['2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'].map((d) => [day(d).minutes, day(d).notes.includes(STORM_CATCH_UP)]), [[150, true], [150, true], [150, true], [150, true]])
  assert.equal(day('2027-01-11').minutes, 120) // all made up
  for (const code of [65, 75, 82, 86, 96, 99]) assert.equal(E.studyDays('2027-01-06', '2027-01-07', { prefs, weather: { '2027-01-06': { code, max: 5, rain: 30 } } })[0].minutes, 0, String(code))
  assert.equal(E.studyDays('2027-01-06', '2027-01-07', { prefs, weather: { '2027-01-06': { code: 3, max: 20, rain: 0 } } })[0].minutes, 120) // cloudy is fine
})

test('"Storm: I can\'t study" blocks today (or more days), and can be undone', () => {
  let id = 0
  const make = () => `storm-${++id}`
  const trip = { id: 't', from: '2027-01-20', to: '2027-01-22', label: 'Trip' }
  let blocked = addStormDays([trip], '2027-01-04', 2, make)
  assert.deepEqual(blocked.at(-1), { id: 'storm-1', from: '2027-01-04', to: '2027-01-05', label: STORM_LABEL, kind: 'storm' })
  assert.deepEqual([stormOn(blocked, '2027-01-04'), stormOn(blocked, '2027-01-05'), stormOn(blocked, '2027-01-06')], [true, true, false])
  blocked = addStormDays(blocked, '2027-01-04', 1, make) // a new report replaces today's
  assert.equal(blocked.filter((b) => b.kind === 'storm').length, 1)
  assert.deepEqual(removeStormDays(blocked, '2027-01-04'), [trip]) // trips are kept
})

test('replanning around a reported storm rebuilds the timetable: no study today, the time comes back on the next days', () => {
  const plan = makePlan()
  const today = '2027-01-04'
  const before = plan.sessions.filter((s) => s.date === today).reduce((n, s) => n + s.minutes, 0)
  const data = { plans: { p: plan }, scores: [], hours: {}, prefs: { ...prefs, startTime: '17:00', blocked: addStormDays([], today, 1, () => 's1') } }
  const next = revision({ holidays: [], weather: {} }, today)(data, 'p').plans.p
  assert.equal(before, 120)
  assert.equal(next.sessions.filter((s) => s.date === today && s.status === 'planned').length, 0)
  assert.deepEqual(next.notes[today], [STORM_LABEL])
  assert.ok(next.notes['2027-01-05'].includes(STORM_CATCH_UP))
  const sum = (p) => p.sessions.filter((s) => s.status === 'planned').reduce((n, s) => n + s.minutes, 0)
  assert.equal(sum(next), sum(plan)) // the same study time, moved to later days
  const html = view(next)
  assert.match(html, /No study<\/td><td rowspan="1" class="plan-notes"><span class="tag">⛈️ Storm: can&#x27;t study<\/span>/)
  assert.match(html, /Storm catch-up: \+30m/)
})
