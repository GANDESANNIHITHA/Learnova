import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AREAS, BALANCED_DAY, HELP_IDEAS, MY_DAY_DEFAULTS, REFLECT, dayShares, myDay, goalDone, gradeProgress, helpIdeas, isSunday, lateDaySplit, prettyTime, sleepCheck,
  sleepHours, sleepNeed, suggestGoals, weakestTopic, weekLabel, weekStart,
} from '../src/plan/week.js'

const TUE = '2026-12-08'
const work = [
  { id: 'q', title: 'Science quiz', kind: 'quiz', due: '2026-12-11' },
  { id: 'p', title: 'Group project', kind: 'project', due: '2026-12-11' },
  { id: 'h', title: 'Math homework', kind: 'homework', due: '2026-12-09' },
  { id: 'x', title: 'Old test', kind: 'test', due: '2026-12-04' },
]

test('weeks run Monday to Sunday, and Sunday is reflection day', () => {
  assert.equal(weekStart(TUE), '2026-12-07')
  assert.equal(weekStart('2026-12-13'), '2026-12-07') // Sunday ends the week
  assert.equal(weekStart('2026-12-07'), '2026-12-07')
  assert.deepEqual([isSunday('2026-12-13'), isSunday(TUE)], [true, false])
  assert.equal(weekLabel('2026-12-07'), 'Dec 7 to Dec 13')
})

test('the example week: goals come from the real assignments, one for each part of the week', () => {
  const goals = suggestGoals({ assignments: work, levelId: 'middle', today: TUE, hobby: 'drawing', bedtime: '21:30' })
  assert.deepEqual(goals.map((g) => [g.area, g.text, g.target]), [
    ['learn', "Prepare for Friday's science quiz with two short practice sessions", 2],
    ['commitment', 'Finish my part of the group project by Thursday', 1],
    ['help', 'Invite a new classmate to join our lunch table', 1],
    ['hobby', 'Spend 20 minutes drawing', 2],
    ['health', 'Keep my 9:30 PM bedtime on school nights', 5],
  ])
  assert.deepEqual(Object.keys(AREAS), goals.map((g) => g.area))
  assert.ok(goals.every((g) => g.progress === 0 && !goalDone(g)))
  assert.equal(goalDone({ progress: 2, target: 2 }), true)
})

test('without work due this week, the learn goal uses the weakest topic, or a general review', () => {
  const scores = [{ subject: 'Math', topic: 'Fractions', score: 5, max: 10, date: '2026-12-01' }, { subject: 'Math', topic: 'Ratios', score: 9, max: 10, date: '2026-12-01' }]
  assert.equal(suggestGoals({ scores, levelId: 'middle', today: TUE })[0].text, 'Practice Fractions (Math) for 15 minutes, then try again')
  const plain = suggestGoals({ levelId: 'high', today: TUE })
  assert.equal(plain[0].text, 'Review one topic I find hard, for 15 minutes')
  assert.equal(plain[1].text, 'Hand in every assignment on time this week')
  assert.equal(plain[3].text, 'Spend 20 minutes on something I enjoy')
  assert.equal(weakestTopic([{ subject: 'Art', topic: 'Color', score: 9, max: 10 }]), null) // nothing under 75%
})

test('helping ideas fit the age, and are things students can do at home, at school or in the community', () => {
  for (const lvl of ['elem', 'middle', 'high']) assert.ok(HELP_IDEAS[lvl].length >= 3, lvl)
  assert.equal(helpIdeas('masters'), HELP_IDEAS.high)
  assert.match(HELP_IDEAS.high.join(' '), /check with a parent or teacher/)
})

test('the weekday template matches the Study Mate chart: 24 hours, largest part first, with its percentages', () => {
  assert.deepEqual(BALANCED_DAY, [['Sleep', 9], ['School', 7], ['Free time and family', 3], ['Homework and review', 1.5], ['Meals and getting ready', 1.5], ['Sports or physical activity', 1], ['Commute', 1]])
  assert.deepEqual(dayShares(BALANCED_DAY), [38, 29, 13, 6, 6, 4, 4])
  assert.equal(BALANCED_DAY.reduce((n, [, h]) => n + h, 0), 24)
  assert.deepEqual(BALANCED_DAY[0], ['Sleep', 9])
  assert.ok(BALANCED_DAY.every(([, h], i) => i === 0 || h <= BALANCED_DAY[i - 1][1])) // largest first
})

test('sleep: recommended hours by age, and whether a bedtime gives enough', () => {
  assert.deepEqual(sleepNeed('elem', '3'), { min: 9, max: 12, who: 'students your age (6 to 12)' })
  assert.equal(sleepNeed('middle', '6').min, 9)
  assert.deepEqual([sleepNeed('middle', '8').min, sleepNeed('high', '11').max], [8, 10])
  assert.equal(sleepHours('21:30', '06:30'), 9)
  assert.equal(sleepHours('00:15', '07:00'), 6.8)
  assert.deepEqual(sleepCheck('23:30', '06:30', sleepNeed('high', '10')), { hours: 7, verdict: 'short', short: 1 })
  assert.equal(sleepCheck('21:00', '07:00', sleepNeed('middle', '7')).verdict, 'good')
  assert.equal(sleepCheck('bad', '07:00', sleepNeed('middle', '7')), null)
  assert.deepEqual([prettyTime('21:30'), prettyTime('07:05'), prettyTime('12:00'), prettyTime('00:10')], ['9:30 PM', '7:05 AM', '12:00 PM', '12:10 AM'])
})

test('grade goals: progress from scores, how far to go, and the topic to practice', () => {
  const scores = [{ subject: 'Math', topic: 'Fractions', score: 6, max: 10, date: '2026-12-01' }, { subject: 'Math', topic: 'Ratios', score: 9, max: 10, date: '2026-12-02' }]
  assert.deepEqual(gradeProgress(scores, 'Math', 85), { current: 80, gap: 5, status: 'close', weak: { subject: 'Math', topic: 'Fractions', pct: 60 } })
  assert.equal(gradeProgress(scores, 'Math', 75).status, 'met')
  assert.equal(gradeProgress(scores, 'math ', 95).status, 'below')
  assert.deepEqual(gradeProgress(scores, 'Science', 85), { current: null, status: 'none', weak: null })
})

test('a late activity day keeps only work due by tomorrow, and moves flexible work', () => {
  const { keep, moved } = lateDaySplit(work, TUE)
  assert.deepEqual(keep.map((a) => a.id), ['h', 'x']) // due tomorrow, and overdue
  assert.deepEqual(moved.map((a) => a.id), ['q', 'p'])
})

test('the Sunday reflection asks the four questions', () => {
  assert.deepEqual(REFLECT.map(([, q]) => q), ['What did you learn?', 'Who did you help?', 'What did you enjoy?', 'What will you try next week?'])
})

test('shares always add up to exactly 100', () => {
  for (const rows of [[['a', 1], ['b', 1], ['c', 1]], [['a', 8.5], ['b', 7], ['c', 3.5], ['d', 2], ['e', 1.5], ['f', 1], ['g', 0.5]], [['a', 0], ['b', 0]]])
    assert.equal(dayShares(rows).reduce((x, y) => x + y, 0), rows.some(([, h]) => h > 0) ? 100 : 0)
  assert.deepEqual(dayShares([['a', 1], ['b', 1], ['c', 1]]), [34, 33, 33])
})

test("My day is adjusted around real school hours, activities and tonight's homework, and always adds up to 24", () => {
  const d = myDay({ bedtime: '22:00', wake: '06:30', myDay: { schoolStart: '07:45', schoolEnd: '14:45', sports: 2, commute: 1 } }, 35)
  assert.deepEqual(d.rows, [['Sleep', 8.5], ['School', 7], ['Free time and family', 3.5], ['Sports or physical activity', 2], ['Meals and getting ready', 1.5], ['Commute', 1], ['Homework and review', 0.5]])
  assert.equal(d.rows.reduce((n, [, h]) => n + h, 0), 24)
  assert.deepEqual([d.free, d.over, d.homeworkFromPlan], [3.5, 0, true])
  const plain = myDay({})
  assert.equal(plain.rows.find(([n]) => n === 'Homework and review')[1], 1.5) // no plan tonight yet
  assert.equal(plain.homeworkFromPlan, false)
  assert.deepEqual(MY_DAY_DEFAULTS, { schoolStart: '08:00', schoolEnd: '15:00', meals: 1.5, sports: 1, commute: 1 })
})

test('an overpacked day says how far past 24 hours it runs, and odd entries fall back to sensible values', () => {
  const busy = myDay({ bedtime: '23:30', wake: '06:00', myDay: { schoolStart: '08:00', schoolEnd: '16:00', sports: 4, commute: 2 } }, 180)
  assert.deepEqual([busy.over, busy.free], [1, -1])
  assert.equal(busy.rows.find(([n]) => n === 'Free time and family')[1], 0)
  const odd = myDay({ myDay: { sports: 'lots', commute: -3, meals: 50 } })
  assert.deepEqual([odd.rows.find(([n]) => n.startsWith('Sports'))[1], odd.rows.find(([n]) => n === 'Commute')[1], odd.rows.find(([n]) => n.startsWith('Meals'))[1]], [1, 1, 12])
})
