// The student dashboard: daily streak, today's challenges, badges and stats.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BADGES, assignmentOverview, bestStreak, dailyChallenges, dashboard, logActivity, markVisit, minutesOn, newBadges, streakCalendar, streakMessage } from '../src/plan/dashboard.js'
import { themeFor } from '../src/themes.js'

let vite, Dashboard
before(async () => {
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  Dashboard = (await vite.ssrLoadModule('/src/Dashboard.jsx')).default
})
after(async () => { await vite?.close() })
const TODAY = '2026-12-05' // a Saturday
const level = { id: 'elem', grade: '4', label: 'Grade 4, Elementary (K-5)' }
const render = (data, user = 'maya') => renderToStaticMarkup(createElement(Dashboard, { data, user, level, theme: themeFor('elem'), today: TODAY, onGo() {} }))

// Four days in a row up to today: a tutor day, two logged-hours days and today's perfect day.
const busy = {
  joined: '2026-11-20', visits: ['2026-11-20', TODAY],
  active: ['2026-12-02', TODAY], hours: { '2026-12-03': { hours: 1 }, '2026-12-04': { hours: 0.5 }, [TODAY]: { hours: 0.25 } },
  log: { [TODAY]: { questions: 3 } },
  plans: { p1: { subject: 'Math', sessions: [{ id: 's1', date: TODAY, minutes: 30, status: 'done' }, { id: 's2', date: '2026-12-01', minutes: 40, status: 'half' }] } },
  assignments: [{ id: 'a', done: true, doneAt: '2026-12-04' }],
  chats: { c: { messages: [{ role: 'user', text: 'hi' }, { role: 'tutor', text: 'hello' }] } },
}

test('activity is counted per day and visits are remembered, keeping about four months', () => {
  let log = logActivity({}, TODAY, 'questions'); log = logActivity(log, TODAY, 'questions')
  assert.deepEqual(log, { [TODAY]: { questions: 2 } })
  assert.deepEqual(Object.keys(logActivity({ '2026-01-01': { questions: 5 } }, TODAY, 'questions')), [TODAY])
  assert.deepEqual(markVisit(['2026-12-04'], TODAY), ['2026-12-04', TODAY])
  assert.deepEqual(markVisit([TODAY], TODAY), [TODAY])
  assert.equal(minutesOn(busy, TODAY), 15 + 30)
  assert.equal(minutesOn(busy, '2026-12-01'), 20) // half of a 40-minute session
})

test('three daily challenges; all three make a Perfect day', () => {
  const t = dailyChallenges(busy, TODAY)
  assert.deepEqual(t.list.map((c) => [c.id, c.progress, c.done]), [['ask', 3, true], ['study', 20, true], ['task', 1, true]])
  assert.equal(t.perfect, true)
  const quiet = dailyChallenges({ log: { [TODAY]: { questions: 1 } } }, TODAY)
  assert.deepEqual([quiet.done, quiet.perfect, quiet.list[0].progress], [0, false, 1])
})

test('the streak, best streak and streak calendar', () => {
  const d = dashboard(busy, TODAY)
  assert.deepEqual([d.stats.streak, d.stats.best, d.stats.studiedToday], [5, 5, true]) // Dec 1 (half session) to Dec 5
  assert.equal(bestStreak(new Set(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10'])), 3)
  const cal = streakCalendar(new Set([TODAY, '2026-12-04']), TODAY)
  assert.equal(cal.length, 35)
  assert.equal(cal[0].date, '2026-11-01') // a Sunday, five weeks back
  assert.deepEqual(cal.at(-1), { date: TODAY, studied: true, today: true, future: false })
  assert.match(streakMessage({ streak: 5, best: 5, studiedToday: true }), /5 days in a row: your best streak ever/)
  assert.match(streakMessage({ streak: 3, best: 5, studiedToday: false }), /Study today to keep your 3-day streak alive/)
  assert.match(streakMessage({ streak: 0, best: 0 }), /start your first streak/)
})

test('badges are earned from real progress and saved with the day they were earned', () => {
  const d = dashboard(busy, TODAY)
  const earned = d.badges.filter((b) => b.earned).map((b) => b.id)
  assert.deepEqual(earned, ['first-day', 'streak-3', 'perfect-day', 'planner'])
  assert.equal(d.badges.length, BADGES.length)
  assert.equal(d.nextBadge.id, 'streak-7')
  assert.deepEqual(newBadges(busy, TODAY), { 'first-day': TODAY, 'streak-3': TODAY, 'perfect-day': TODAY, planner: TODAY })
  // Once saved, a badge keeps its day and is not new again.
  const saved = { ...busy, badges: { 'first-day': '2026-11-20', 'streak-3': TODAY, 'perfect-day': TODAY, planner: TODAY } }
  assert.deepEqual(newBadges(saved, TODAY), {})
  assert.deepEqual(dashboard(saved, TODAY).newToday.map((b) => b.id), ['streak-3', 'perfect-day', 'planner'])
  assert.equal(dashboard(saved, TODAY).stats.questions, 3) // the daily count, more than the one in saved chats
})

test('each student sees their own dashboard: welcome, streak, challenges, calendar and badges', () => {
  const html = render(busy)
  assert.match(html, /Welcome back, maya! 👋/)
  assert.match(html, /Dashboard since November 20, 2026/)
  assert.match(html, /aria-label="5-day streak"/)
  assert.match(html, /⭐ Perfect day! You finished all of today&#x27;s challenges\./)
  assert.match(html, /My streak calendar/)
  assert.match(html, /<strong>4\/13<\/strong><small>badges<\/small>/)
  assert.match(html, /🎉 New badges today: 🌱 First step, 🔥 On fire, ⭐ Perfect day, 📅 Planner!/)
  assert.match(html, /Next up: <strong>⚡ Week warrior<\/strong>/)
  const fresh = render({ joined: TODAY, visits: [TODAY] }, 'leo')
  assert.match(fresh, /Welcome to your dashboard, leo! 🎉/)
  assert.match(fresh, /Study today to start your first streak!/)
  assert.match(fresh, /💬 Ask the tutor/)
})

test('Applettek Students: assignments due soon and progress for each study plan', () => {
  const data = {
    assignments: [
      { id: 'late', title: 'Reading log', kind: 'reading', due: '2026-12-03', done: false },
      { id: 'tmr', title: 'Math homework', cls: 'Math', kind: 'homework', due: '2026-12-06', done: false },
      { id: 'test', title: 'Science test', kind: 'test', due: '2026-12-10', done: false },
      { id: 'far', title: 'History project', kind: 'project', due: '2026-12-30', done: false },
      { id: 'done', title: 'Spelling', kind: 'homework', due: '2026-12-04', done: true, doneAt: '2026-12-04' },
      { id: 'old', title: 'Old essay', kind: 'essay', due: '2026-11-01', done: true, doneAt: '2026-11-01' },
    ],
    plans: {
      bio: { id: 'bio', subject: 'Biology', exam: '2026-12-20', sessions: [{ date: '2026-12-01', minutes: 60, status: 'done' }, { date: '2026-12-02', minutes: 60, status: 'partial' }, { date: '2026-12-08', minutes: 120, status: 'planned' }] },
      art: { id: 'art', subject: 'Art', exam: '2026-12-01', sessions: [{ date: '2026-11-28', minutes: 30, status: 'done' }] },
      empty: { id: 'empty', subject: 'Music', exam: '2026-12-25', sessions: [] },
    },
  }
  const o = assignmentOverview(data, TODAY)
  assert.deepEqual(o.upcoming.map((a) => a.id), ['late', 'tmr', 'test']) // soonest first, only the next 7 days
  assert.deepEqual([o.overdue, o.dueWeek, o.doneWeek, o.more], [1, 3, 1, 0])
  assert.deepEqual(o.plans.map((p) => [p.subject, p.pct, p.over]), [['Biology', 38, false], ['Art', 100, true]]) // upcoming exams first
  assert.equal(assignmentOverview({}, TODAY).upcoming.length, 0)

  const html = render(data)
  assert.match(html, /🎓 Applettek Students/)
  assert.match(html, /Plan assignments and track study progress\./)
  assert.match(html, /Math homework<small> · Math<\/small>/)
  assert.match(html, /aria-label="Biology plan progress" aria-valuenow="38"/)
  assert.match(html, /38% done · 1h 30m of 4h/)
  assert.match(render({ joined: TODAY }), /No study plans yet/)
})

test('a session marked Half in the planner (saved as "partial") counts for streaks, study time and tasks', async () => {
  const { studyDates } = await import('../src/plan/habits.js')
  const { tasksOn } = await import('../src/plan/dashboard.js')
  const data = { plans: { p: { subject: 'Math', sessions: [{ id: 's', date: TODAY, minutes: 40, status: 'partial' }] } } }
  assert.equal(minutesOn(data, TODAY), 20)
  assert.equal(tasksOn(data, TODAY), 1)
  assert.ok(studyDates(data).has(TODAY))
  assert.equal(dashboard(data, TODAY).stats.streak, 1)
})
