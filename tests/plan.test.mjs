import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../src/plan/engine.js'
import { toIcs, readTrips } from '../src/plan/calendar.js'
import { emailLink, smsLink } from '../src/plan/share.js'
import { readScores } from '../src/plan/scores.js'
import { getHolidays } from '../src/plan/holidays.js'
import { addMonths, toMinutes, weekday } from '../src/plan/dates.js'

const prefs = { hours: 2, daysOff: [], blocked: [], holidayEffect: 'rest', longEffect: 'light', holidayChoice: {} }
const level = { id: 'high', label: 'High school (9-12)' }
const topics = ['Forces', 'Energy', 'Waves'].map((name) => ({ name, hard: false }))
function make(over = {}) {
  const { start = '2027-01-04', exam = '2027-02-01', today = '2027-01-04', nowMin = 480, scores = [], ctx = {}, ...rest } = over
  const days = E.studyDays(start, exam, { prefs, ...ctx })
  return { days, plan: E.createPlan({ id: 'p', subject: 'Physics', level, exam, start, days, topics, scores, startTime: '17:00', today, nowMin, ...rest }) }
}
const minutes = (p, t) => p.sessions.filter((s) => s.topic === t).reduce((n, s) => n + s.minutes, 0)
function noOverlap(p) {
  for (const d of new Set(p.sessions.map((s) => s.date))) {
    let end = 0
    for (const s of p.sessions.filter((x) => x.date === d)) {
      assert.ok(toMinutes(s.time) >= end, d)
      end = toMinutes(s.time) + s.minutes
      assert.ok(end < 1440)
    }
  }
}

test('fills capacity exactly, no overlaps, ends in practice', () => {
  const { plan, days } = make()
  assert.equal(plan.sessions.reduce((n, s) => n + s.minutes, 0), days.reduce((n, d) => n + d.minutes, 0))
  noOverlap(plan)
  assert.equal(plan.sessions.at(-1).kind, 'practice')
  assert.ok(plan.sessions.every((s) => s.date < '2027-02-01'))
})
test('low scores get more time, high scores less', () => {
  const scores = [{ subject: 'physics', topic: 'waves', score: 35, max: 100 }, { subject: 'Physics', topic: 'Forces', score: 95, max: 100 }]
  const { plan } = make({ scores })
  assert.ok(minutes(plan, 'Waves') > minutes(plan, 'Energy') && minutes(plan, 'Energy') > minutes(plan, 'Forces'))
  const w = E.weighTopics(topics, [], 'Physics')
  assert.ok(E.neededMinutes('high', w, [{ subject: 'Physics', topic: '', score: 40, max: 100 }], 'Physics') > E.neededMinutes('high', w, [], 'Physics'))
})
test('trips, holidays, long weekends and weekly days off', async () => {
  const { list } = await getHolidays('IN', '2027-03-16', '2027-04-05')
  const p = { ...prefs, daysOff: [3], blocked: [{ from: '2027-03-30', to: '2027-03-31', label: 'Goa' }] }
  const by = Object.fromEntries(E.studyDays('2027-03-20', '2027-04-01', { prefs: p, holidays: list }).map((d) => [d.date, d]))
  assert.equal(by['2027-03-23'].minutes, 0) // Holi
  assert.equal(by['2027-03-22'].minutes, 120) // optional festival, off by default
  assert.equal(by['2027-03-27'].minutes, 60) // Good Friday long weekend
  assert.equal(by['2027-03-24'].minutes, 0) // Wednesday off
  assert.equal(by['2027-03-30'].minutes, 0)
})
test('india list matches the printed weekdays', async () => {
  const { list } = await getHolidays('IN', '2027-01-01', '2028-01-01')
  assert.equal(list.length, 49)
  const day = Object.fromEntries(list.map((h) => [h.name, weekday(h.date)]))
  assert.deepEqual([day.Holi, day.Diwali, day.Dussehra, day['Ganesh Chaturthi'], day.Onam, day['Chhath Puja']], [2, 5, 6, 6, 0, 4])
  assert.match((await getHolidays('IN', '2028-01-01', '2028-03-01')).warning, /2028/)
})
test('weather changes a day, and never exceeds calendar hours', () => {
  const weather = { '2027-01-05': { code: 63, max: 20, rain: 9, chance: 90 }, '2027-01-06': { code: 95, max: 20, rain: 9, chance: 90 } }
  assert.deepEqual(E.studyDays('2027-01-05', '2027-01-07', { prefs, weather }).map((x) => x.minutes), [150, 0]) // rain: more study; storm: none
  const c = E.studyDays('2027-01-05', '2027-01-06', { prefs, weather, calendarOnly: true, hours: { '2027-01-05': { hours: 1.25 } } })
  assert.equal(c[0].minutes, 60)
})
test('how early a plan can start', () => {
  assert.equal(E.leadStart('6m', '2027-02-01', '2027-01-04', '', ''), '2027-01-04')
  assert.equal(E.leadStart('1m', '2027-03-31', '2027-01-04', '', ''), '2027-02-28')
  assert.equal(E.earliestStart('2028-06-01', '2027-01-04'), '2027-06-02')
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
  const days = E.studyDays('2027-01-04', '2027-06-01', { prefs })
  const r = E.recommendStart('2027-01-04', days, 20 * 60)
  assert.equal(r.start, '2027-05-22')
  assert.ok(r.enough)
  assert.equal(E.recommendStart('2027-01-04', days.slice(0, 2), 1000).enough, false)
})
test('revise keeps history, catches up, and does not count a miss twice', () => {
  const { plan, days } = make()
  plan.sessions[0].status = 'done'
  const today = '2027-01-08'
  const r = E.revisePlan(plan, { days, scores: [], today, nowMin: 480 })
  noOverlap(r)
  assert.equal(r.sessions.find((s) => s.id === plan.sessions[0].id).status, 'done')
  assert.ok(r.sessions.filter((s) => s.date < today && s.id !== plan.sessions[0].id).every((s) => s.status === 'missed'))
  assert.ok(Object.values(r.notes).flat().includes('Catch-up: +30m'))
  assert.equal(new Set(r.sessions.map((s) => s.id)).size, r.sessions.length)
  assert.match(E.revisePlan(r, { days, scores: [], today, nowMin: 480 }).log[0].text, /^Nothing new missed/)
})
test('finished topics are not repeated ahead of unfinished ones', () => {
  const { plan, days } = make()
  for (const s of plan.sessions) if (s.topic === 'Forces' && s.kind === 'learn') s.status = 'done'
  const r = E.revisePlan(plan, { days, scores: [], today: '2027-01-12', nowMin: 480 })
  const ahead = r.sessions.filter((s) => s.status === 'planned' && s.kind === 'learn')
  const sum = (t) => ahead.filter((s) => s.topic === t).reduce((n, s) => n + s.minutes, 0)
  assert.ok(sum('Forces') < sum('Energy') / 2)
})
test('marking a session early today does not overlap the rest', () => {
  const { plan, days } = make()
  plan.sessions[0].status = 'done'
  noOverlap(E.revisePlan(plan, { days, scores: [], today: '2027-01-04', nowMin: 600 }))
})
test('revise near or after the exam does not crash', () => {
  const { plan, days } = make()
  for (const today of ['2027-01-31', '2027-02-01', '2027-03-01']) noOverlap(E.revisePlan(plan, { days, scores: [], today, nowMin: 1400 }))
})
test('evening and late starts fit before midnight', () => {
  const { plan } = make({ nowMin: 22 * 60 + 20 })
  assert.equal(plan.sessions.filter((s) => s.date === '2027-01-04').reduce((n, s) => n + s.minutes, 0), 60)
  noOverlap(make({ startTime: '23:00' }).plan)
})
test('more topics than time are reported, not silently dropped', () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ name: `T${i}` }))
  assert.ok(make({ exam: '2027-01-06', topics: many }).plan.leftOut.length > 0)
})
test('ics has alarms, short lines, and cancels removed sessions', () => {
  const { plan, days } = make()
  const r = E.revisePlan(plan, { days: days.slice(0, 10), scores: [], today: '2027-01-08', nowMin: 480 })
  const ics = toIcs({ ...r, subject: 'Física; "A", ओम '.repeat(6) }, 15)
  assert.ok(ics.includes('TRIGGER:-PT15M') && ics.includes('STATUS:CANCELLED') && ics.includes('BEGIN:VALARM'))
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l)
  assert.equal(readTrips(ics, '2027-01-01', '2028-01-01').events.length, 0) // own events ignored
})
test('reads trips from a calendar', () => {
  const ev = (...l) => ['BEGIN:VEVENT', ...l, 'END:VEVENT']
  const ics = ['BEGIN:VCALENDAR',
    ...ev('UID:1', 'DTSTART;VALUE=DATE:20270110', 'DTEND;VALUE=DATE:20270113', 'SUMMARY:Goa\\, with', '  family', 'BEGIN:VALARM', 'SUMMARY:x', 'END:VALARM'),
    ...ev('UID:2', 'DTSTART;TZID=Asia/Kolkata:20270115T100000', 'DTEND;TZID=Asia/Kolkata:20270115T103000', 'SUMMARY:Dentist'),
    ...ev('UID:3', 'DTSTART;VALUE=DATE:20200101', 'RRULE:FREQ=YEARLY', 'SUMMARY:Birthday'),
    ...ev('UID:4', 'DTSTART;VALUE=DATE:20270120', 'SUMMARY:Flight to Delhi'),
    ...ev('UID:5', 'DTSTART;VALUE=DATE:20270121', 'SUMMARY:Pay rent'),
    ...ev('UID:6', 'DTSTART:20270122T080000', 'DURATION:PT8H', 'SUMMARY:Workshop'), 'END:VCALENDAR'].join('\r\n')
  const r = readTrips(ics, '2027-01-01', '2028-01-01')
  assert.deepEqual(r.events.map((e) => [e.from, e.to, e.pick]), [['2027-01-10', '2027-01-12', true], ['2027-01-20', '2027-01-20', true], ['2027-01-21', '2027-01-21', false], ['2027-01-22', '2027-01-22', true]])
  assert.equal(r.events[0].label, 'Goa, with family')
  assert.deepEqual([r.short, r.repeating], [1, 1])
  assert.throws(() => readTrips('hello', '2027-01-01', '2028-01-01'))
})
test('share links stay short; csv import', () => {
  const { plan } = make()
  assert.ok(emailLink(plan, '2027-01-04', 'a@example.test').length < 1900)
  assert.ok(smsLink(plan, '2027-01-04', '+1 555').startsWith('sms:+1555?&body='))
  const r = readScores('Subject,Topic,Score,Max,Date\nPhysics,"Waves, sound",12/20,,2026-11-01\nPhysics,Energy,80%,50,\nPhysics,Bad,120,100,\n')
  assert.equal(r.list.length, 2)
  assert.equal(r.skipped, 1)
  assert.deepEqual([r.list[0].max, r.list[1].max], [20, 100])
})

test('missed days are noticed, and adjusted only once', () => {
  const { plan, days } = make()
  assert.equal(E.needsReschedule(plan, '2027-01-04'), false) // today isn't missed until it is over
  assert.equal(E.needsReschedule(plan, '2027-01-05'), true)
  const r = E.revisePlan(plan, { days, scores: [], today: '2027-01-05', nowMin: 480, auto: true })
  assert.equal(E.needsReschedule(r, '2027-01-05'), false)
  assert.equal(r.log[0].auto, true)
  const done = make().plan
  for (const s of done.sessions) if (s.date === '2027-01-04') s.status = 'done'
  assert.equal(E.needsReschedule(done, '2027-01-05'), false)
  done.sessions.find((s) => s.date === '2027-01-04').status = 'missed'
  assert.equal(E.needsReschedule(done, '2027-01-04'), true) // marked missed today
})
const catchUps = (p, from) => Object.entries(p.notes).filter(([d, n]) => d > from && n.includes('Catch-up: +30m')).map(([d]) => d)
test('catch-up time still owed survives later revisions, and ends when recovered', () => {
  const { plan, days } = make()
  const revise = (p, today) => E.revisePlan(p, { days: days.filter((d) => d.date >= today), scores: [], today, nowMin: 480 })
  let p = revise(plan, '2027-01-05') // missed 120 min
  assert.deepEqual(catchUps(p, '2027-01-05'), ['2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09'])
  p = revise(p, '2027-01-05')
  assert.equal(catchUps(p, '2027-01-05').length, 4)
  for (const today of ['2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10']) {
    p = { ...p, sessions: p.sessions.map((s) => (s.status === 'planned' && s.date < today ? { ...s, status: 'done' } : s)) }
    assert.equal(E.needsReschedule(p, today), false)
  }
  assert.equal(catchUps(revise(p, '2027-01-10'), '2027-01-10').length, 0)
})
test('marking a rescheduled day as done removes its catch-up', () => {
  const { plan, days } = make()
  let p = E.revisePlan(plan, { days, scores: [], today: '2027-01-05', nowMin: 480 })
  p = { ...p, dirty: true, sessions: p.sessions.map((s) => (s.date === '2027-01-04' ? { ...s, status: 'done', counted: false } : s)) }
  assert.equal(E.needsReschedule(p, '2027-01-05'), true)
  p = E.revisePlan(p, { days, scores: [], today: '2027-01-05', nowMin: 480 })
  assert.equal(catchUps(p, '2027-01-05').length, 0)
  assert.equal(E.needsReschedule(p, '2027-01-05'), false)
})
test('time that cannot be recovered before the exam is reported', () => {
  const { plan, days } = make({ exam: '2027-01-08' })
  assert.match(E.revisePlan(plan, { days: days.filter((d) => d.date >= '2027-01-07'), scores: [], today: '2027-01-07', nowMin: 480 }).log[0].text, /can't be made up/)
})
