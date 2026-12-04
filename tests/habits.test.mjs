import { test } from 'node:test'
import assert from 'node:assert/strict'
import { daysSince, markActive, reminderDue, streak, studyDates, studyNudge, todaysSessions } from '../src/plan/habits.js'
import { dailyIcs, googleDailyLink } from '../src/plan/calendar.js'

const today = '2026-12-10'
const session = (date, status, time = '17:00') => ({ id: `${date}-${time}`, date, time, minutes: 60, topic: 'Forces', kind: 'learn', status })
const data = (over = {}) => ({ hours: {}, plans: {}, active: [], prefs: {}, ...over })

test('study days come from logged hours, finished plan sessions and questions to the tutor', () => {
  const d = data({ hours: { '2026-12-01': { hours: 2 }, '2026-12-02': { hours: 0 } }, plans: { p: { subject: 'Physics', sessions: [session('2026-12-03', 'done'), session('2026-12-04', 'half'), session('2026-12-05', 'missed'), session('2026-12-06', 'planned')] } }, active: ['2026-12-07'] })
  assert.deepEqual([...studyDates(d)].sort(), ['2026-12-01', '2026-12-03', '2026-12-04', '2026-12-07'])
})

test('the streak counts days in a row, from today or from yesterday', () => {
  const dates = new Set(['2026-12-07', '2026-12-08', '2026-12-09'])
  assert.equal(streak(dates, today), 3) // today has no study yet, so the streak still stands
  assert.equal(streak(new Set([...dates, today]), today), 4)
  assert.equal(streak(new Set(['2026-12-05']), today), 0)
  assert.equal(daysSince(new Set(['2026-12-05', '2026-12-06']), today), 4)
  assert.equal(daysSince(new Set(), today), null)
})

test('the reminder praises study, protects a streak, and warns after missed days', () => {
  assert.equal(studyNudge(data(), today).title, 'Study a little every day')
  const good = studyNudge(data({ active: ['2026-12-08', '2026-12-09', today] }), today)
  assert.deepEqual([good.tone, good.title], ['good', '🔥 3-day study streak!'])
  const keep = studyNudge(data({ active: ['2026-12-08', '2026-12-09'] }), today)
  assert.deepEqual([keep.tone, keep.title], ['remind', 'Keep your 2-day streak going'])
  const warn = studyNudge(data({ active: ['2026-12-05'] }), today)
  assert.deepEqual([warn.tone, warn.title], ['warn', "You haven't studied for 5 days"])
  assert.match(warn.text, /Regular study/)
})

test("today's plan sessions are listed in time order and counted in the reminder", () => {
  const d = data({ plans: { p: { subject: 'Physics', sessions: [session(today, 'planned', '18:40'), session(today, 'done', '17:00'), session('2026-12-11', 'planned')] } } })
  assert.deepEqual(todaysSessions(d.plans, today).map((s) => [s.time, s.kind, s.subject, s.status]), [['17:00', 'Study', 'Physics', 'done'], ['18:40', 'Study', 'Physics', 'planned']])
  const n = studyNudge(d, today)
  assert.deepEqual([n.tone, n.sessions.length], ['good', 2]) // a finished session counts as studying today
  assert.match(n.text, /Today's plan: 1 session\./)
})

test('study days are kept for about four months, without repeats', () => {
  assert.deepEqual(markActive(['2026-08-01', '2026-12-01'], today), ['2026-12-01', today])
  assert.deepEqual(markActive([today], today), [today])
})

test('the daily reminder goes off once, after its time, only on days without study', () => {
  const prefs = { daily: { on: true, time: '18:00' } }
  assert.equal(reminderDue(prefs, data(), today, '17:59'), false)
  assert.equal(reminderDue(prefs, data(), today, '18:00'), true)
  assert.equal(reminderDue({ ...prefs, lastReminded: today }, data(), today, '19:00'), false)
  assert.equal(reminderDue(prefs, data({ active: [today] }), today, '19:00'), false)
  assert.equal(reminderDue({ daily: { on: false, time: '18:00' } }, data(), today, '19:00'), false)
})

test('the daily calendar reminder repeats every day and rings at the chosen time', () => {
  const ics = dailyIcs('18:30', today, new Date('2026-12-10T05:00:00Z'))
  for (const line of ['BEGIN:VCALENDAR', 'DTSTART:20261210T183000', 'DTEND:20261210T185000', 'RRULE:FREQ=DAILY', 'TRIGGER:PT0M', 'SUMMARY:Study time (StudyMate)', 'END:VCALENDAR'])
    assert.ok(ics.includes(line), line)
  assert.ok(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75))
  assert.match(dailyIcs('23:50', today), /DTEND:20261210T235900/) // never runs past midnight
  const link = new URL(googleDailyLink('18:30', today))
  assert.deepEqual([link.hostname, link.searchParams.get('recur'), link.searchParams.get('dates')], ['calendar.google.com', 'RRULE:FREQ=DAILY', '20261210T183000/20261210T185000'])
})
