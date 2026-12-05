import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  JOBS, MIN_AGE, ageOn, ageRules, earningsCsv, eligibility, goalProgress, hourWarnings, jobsFor, makeEntry, totals,
} from '../src/earn.js'

const TODAY = '2026-12-09' // a Wednesday
const job = (id) => JOBS.find((j) => j.id === id)

test('age counts whole years and rejects bad dates', () => {
  assert.equal(ageOn('2012-12-09', TODAY), 14) // birthday today
  assert.equal(ageOn('2012-12-10', TODAY), 13) // birthday tomorrow
  assert.equal(ageOn('2008-01-01', TODAY), 18)
  assert.equal(ageOn('2010-02-31', TODAY), null)
  assert.equal(ageOn('2027-01-01', TODAY), null)
  assert.equal(ageOn('', TODAY), null)
  assert.equal(ageOn('1900-01-01', TODAY), null)
})

test('the page opens at 14, with rules by age band', () => {
  assert.equal(MIN_AGE, 14)
  assert.equal(ageRules(null).open, false)
  assert.equal(ageRules(13).open, false)
  const young = ageRules(14)
  assert.equal(young.band, '14-15'); assert.equal(young.open, true)
  assert.equal(young.dayMax, 3); assert.equal(young.weekMax, 18); assert.equal(young.nonSchoolDayMax, 8)
  assert.equal(ageRules(16).band, '16-17')
  assert.equal(ageRules(18).band, '18+')
  for (const r of [young, ageRules(16), ageRules(18)]) assert.ok(r.limits.length > 0)
})

test('eligibility follows age and level', () => {
  assert.equal(eligibility(job('babysitter'), { age: 14 }).ok, true)
  assert.deepEqual(eligibility(job('lifeguard'), { age: 14 }), { ok: false, reason: 'Opens at 15', opensIn: 1 })
  assert.equal(eligibility(job('lifeguard'), { age: 15 }).ok, true)
  assert.equal(eligibility(job('delivery'), { age: 17 }).ok, false)
  assert.equal(eligibility(job('delivery'), { age: 18 }).ok, true)
  assert.equal(eligibility(job('campus'), { age: 19, levelId: 'high' }).reason, 'For college students')
  assert.equal(eligibility(job('campus'), { age: 19, levelId: 'college' }).ok, true)
  assert.equal(eligibility(job('babysitter'), {}).ok, false)
})

test('job list shows only open jobs unless asked, and filters', () => {
  const open14 = jobsFor({ age: 14, levelId: 'high' })
  assert.ok(open14.length > 0 && open14.every((j) => j.minAge <= 14 && j.check.ok))
  assert.equal(jobsFor({ age: 14, levelId: 'high' }, { onlyOpen: false }).length, JOBS.length)
  assert.ok(jobsFor({ age: 18, levelId: 'college' }, { remote: true }).every((j) => j.remote))
  const cat = JOBS[0].category
  assert.ok(jobsFor({ age: 18, levelId: 'college' }, { category: cat }).every((j) => j.category === cat))
})

test('earning entries are checked and the amount worked out', () => {
  const e = makeEntry({ date: TODAY, job: '  Dog   walking ', hours: '2.5', rate: '12', tips: '5', note: 'Sat' }, 'a')
  assert.deepEqual(e, { id: 'a', date: TODAY, job: 'Dog walking', hours: 2.5, rate: 12, tips: 5, note: 'Sat', amount: 35 })
  assert.equal(makeEntry({ date: TODAY, job: '', hours: 1, rate: 10 }, 'x'), null)
  assert.equal(makeEntry({ date: TODAY, job: 'X', hours: 0, rate: 10 }, 'x'), null)
  assert.equal(makeEntry({ date: TODAY, job: 'X', hours: 17, rate: 10 }, 'x'), null)
  assert.equal(makeEntry({ date: TODAY, job: 'X', hours: 1, rate: -1 }, 'x'), null)
  assert.equal(makeEntry({ date: 'soon', job: 'X', hours: 1, rate: 10 }, 'x'), null)
})

const entries = [
  { id: '1', date: '2026-12-07', job: 'A', hours: 2, rate: 10, tips: 0, amount: 20 }, // Mon this week
  { id: '2', date: '2026-12-09', job: 'A', hours: 4, rate: 10, tips: 5, amount: 45 }, // Wed this week, over 3 h
  { id: '3', date: '2026-12-01', job: 'B', hours: 3, rate: 15, tips: 0, amount: 45 }, // last week, same month
  { id: '4', date: '2026-11-20', job: 'B', hours: 1, rate: 15, tips: 0, amount: 15 }, // last month
]

test('totals for the week, month and all time', () => {
  const t = totals(entries, TODAY)
  assert.equal(t.weekAmount, 65); assert.equal(t.weekHours, 6)
  assert.equal(t.monthAmount, 110); assert.equal(t.monthHours, 9)
  assert.equal(t.allAmount, 125); assert.equal(t.allHours, 10)
  assert.equal(t.perHour, 12.5)
  assert.equal(totals([], TODAY).perHour, 0)
})

test('hour warnings only for 14 and 15 year olds', () => {
  const w = hourWarnings(entries, 14, TODAY)
  assert.equal(w.length, 1)
  assert.match(w[0], /Wednesday.*4 hours.*limit is 3 hours on a school day/)
  assert.deepEqual(hourWarnings(entries, 16, TODAY), [])
  const long = [0, 1, 2, 3, 4].map((i) => ({ id: `w${i}`, date: `2026-12-${String(7 + i).padStart(2, "0")}`, job: 'A', hours: 3, rate: 10, tips: 0, amount: 30 }))
    .concat({ id: 's', date: '2026-12-12', job: 'A', hours: 8, rate: 10, tips: 0, amount: 80 })
  assert.match(hourWarnings(long, 15, TODAY)[0], /23 hours this week.*18 hours/)
})

test('savings goal progress', () => {
  assert.equal(goalProgress({}, entries), null)
  assert.deepEqual(goalProgress({ amount: 100, savePercent: 50 }, entries), { target: 100, saved: 62.5, pct: 63, left: 37.5 })
  assert.deepEqual(goalProgress({ amount: 50, savePercent: 100 }, entries), { target: 50, saved: 50, pct: 100, left: 0 })
})

test('CSV is sorted and safe to open in a spreadsheet', () => {
  const csv = earningsCsv([{ date: '2026-12-02', job: '=HYPERLINK("x")', hours: 1, rate: 10, tips: 0, amount: 10, note: 'a "b"' }, entries[3]])
  const lines = csv.split('\r\n')
  assert.equal(lines.length, 3)
  assert.match(lines[1], /^"2026-11-20"/)
  assert.ok(lines[2].includes(`"'=HYPERLINK(""x"")"`))
  assert.ok(lines[2].includes('"a ""b"""'))
})

test('more ways to earn while studying, each at the right age', async () => {
  const { EARNING_SOURCES } = await import('../src/earn.js')
  for (const [id, age] of [['referee', 14], ['caddie', 14], ['crafts', 14], ['internship', 16], ['freelance', 18]]) assert.equal(job(id).minAge, age, id)
  assert.equal(eligibility(job('internship'), { age: 15, levelId: 'high' }).ok, false)
  assert.equal(eligibility(job('freelance'), { age: 18, levelId: 'college' }).ok, true)
  assert.deepEqual(EARNING_SOURCES.map((s) => s.minAge), [14, 16, 18])
  assert.ok(EARNING_SOURCES.at(-1).ways.some((w) => /Work-Study/.test(w)))
})
