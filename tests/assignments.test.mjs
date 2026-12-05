import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catchUpPlan, directionsPrompt, dueGroup, dueLabel, dueList, findDue, matchClass, milestones, missedFromLast, nextAction,
  parseLine, parsePasted, planTonight, rubricChecklist, stuckPrompt, teacherMessage,
} from '../src/plan/assignments.js'
import { course } from '../src/curriculum.js'
import { studentContext, syllabusRules } from '../server/syllabus.mjs'

const WED = '2026-12-09' // a Wednesday
const grade7 = course('middle', '7').subjects
const withIds = (list) => list.map((a, i) => ({ ...a, id: `a${i}`, done: false, ...(['project', 'essay', 'presentation'].includes(a.kind) ? { milestones: milestones(a, WED) } : {}) }))

test('the first demo: a seventh grader with 35 minutes before soccer gets 20 / 10 / 5', () => {
  const parsed = parsePasted('math homework due tomorrow, a science test Friday, and a history project due Monday', WED, grade7)
  assert.deepEqual(parsed.map((p) => [p.cls, p.title, p.kind, p.due]), [
    ['Math', 'Math homework', 'homework', '2026-12-10'],
    ['Life Science', 'Science test', 'test', '2026-12-11'],
    ['Social Studies', 'History project', 'project', '2026-12-14'],
  ])
  const plan = planTonight(withIds(parsed), WED, 35)
  assert.deepEqual(plan.items.map((i) => [i.minutes, i.action]), [
    [20, 'Do the math homework'],
    [10, 'Practice for the science test: quiz yourself on the main topics'],
    [5, 'Outline the history project'],
  ])
  assert.equal(plan.left, 0)
  assert.deepEqual(plan.later.map((a) => a.title), ['History project']) // what to pick up tomorrow
})

test('due dates are read the way students write them', () => {
  const due = (t) => findDue(t, WED).due
  assert.deepEqual([due('due today'), due('tonight'), due('tomorrow'), due('Friday'), due('fri'), due('Monday'), due('next Monday'), due('in 3 days')],
    ['2026-12-09', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-11', '2026-12-14', '2026-12-14', '2026-12-12'])
  assert.deepEqual([due('12/15'), due('Dec 18th'), due('January 4'), due('2026-12-20'), due('Wednesday')], ['2026-12-15', '2026-12-18', '2027-01-04', '2026-12-20', '2026-12-09'])
  assert.equal(due('next Wednesday'), '2026-12-16')
  assert.equal(due('worksheet 4.2'), null) // no date: the student is asked to pick one
})

test('classes, types and how hard are picked up from what students type', () => {
  const hs = ['English 9', 'Algebra I', 'Biology', 'World History', 'World Language I', 'AP U.S. History']
  assert.equal(matchClass('APUSH notes', hs), '') // no class name or subject word: the student picks the class
  assert.equal(matchClass('ap u.s. history essay', hs), 'AP U.S. History')
  assert.equal(matchClass('algebra worksheet', hs), 'Algebra I')
  assert.equal(matchClass('spanish quiz', hs), 'World Language I')
  assert.equal(matchClass('band practice log', ['Band']), 'Band')
  const p = parseLine('- hard Biology lab report due Thursday (45 min)', WED, hs)
  assert.deepEqual([p.cls, p.kind, p.difficulty, p.minutes, p.due], ['Biology', 'project', 'hard', 45, '2026-12-10'])
  assert.equal(parseLine('Read chapter 4', WED, hs).kind, 'reading')
  assert.equal(parseLine('Spanish speech next Friday', WED, hs).kind, 'presentation')
})

test('Today / This week groups and labels', () => {
  assert.deepEqual(['2026-12-08', WED, '2026-12-10', '2026-12-15', '2026-12-17'].map((d) => dueGroup(d, WED)), ['overdue', 'today', 'tomorrow', 'week', 'later'])
  assert.equal(dueLabel('2026-12-10', WED), 'Tomorrow')
  assert.match(dueLabel('2026-12-07', WED), /overdue/)
  const list = withIds([{ title: 'b', due: '2026-12-11', difficulty: 'easy', kind: 'homework' }, { title: 'a', due: '2026-12-10', difficulty: 'medium', kind: 'homework' }, { title: 'c', due: '2026-12-30', difficulty: 'hard', kind: 'test' }])
  assert.deepEqual(dueList(list, WED, 'today').map((a) => a.title), ['a'])
  assert.deepEqual(dueList(list, WED, 'week').map((a) => a.title), ['a', 'b'])
  assert.deepEqual(dueList(list, WED, 'all').map((a) => a.title), ['a', 'b', 'c'])
})

test('big projects break into steps with one next action', () => {
  const essay = { kind: 'essay', title: 'Persuasive essay', due: '2026-12-21' }
  const steps = milestones(essay, WED)
  assert.deepEqual(steps.map((s) => s.name), ['Research', 'Outline', 'Draft', 'Review'])
  assert.equal(steps.at(-1).due, '2026-12-21')
  assert.ok(steps.every((s, i) => i === 0 || s.due >= steps[i - 1].due))
  assert.equal(nextAction({ ...essay, milestones: steps }), 'Research the persuasive essay')
  steps[0].done = true
  assert.equal(nextAction({ ...essay, milestones: steps }), 'Outline the persuasive essay')
  assert.deepEqual(milestones({ kind: 'project', title: 'Science fair project', due: '2027-01-20' }, WED).map((s) => s.name), ['Question and hypothesis', 'Experiment', 'Results', 'Display board'])
  assert.equal(nextAction({ ...essay, milestones: steps.map((s) => ({ ...s, done: true })) }), 'Final check, then hand in the persuasive essay')
})

test('tonight: urgent work goes first, homework time is capped, finished and far-off work is left out', () => {
  const list = withIds([
    { title: 'Worksheet', kind: 'homework', due: '2026-12-10', difficulty: 'medium', minutes: 10 },
    { title: 'Chem test', kind: 'test', due: '2026-12-10', difficulty: 'hard' },
    { title: 'Old report', kind: 'essay', due: '2027-02-01', difficulty: 'medium' },
  ])
  const plan = planTonight(list, WED, 60)
  assert.deepEqual(plan.items.map((i) => [i.id, i.minutes]), [['a1', 50], ['a0', 10]]) // the worksheet only needs 10 minutes
  assert.equal(planTonight([{ ...list[1], done: true }], WED, 60).items.length, 0)
  assert.equal(planTonight(list, WED, 0).items.length, 0)
  const tight = planTonight(list, WED, 5) // only room for one start: the most urgent
  assert.deepEqual(tight.items.map((i) => i.id), ['a1'])
})

test('missed work from the last plan moves to the top tonight', () => {
  const list = withIds([{ title: 'Essay outline', kind: 'homework', due: '2026-12-12', difficulty: 'medium' }, { title: 'Quiz prep', kind: 'quiz', due: '2026-12-11', difficulty: 'medium' }])
  const log = { date: '2026-12-08', items: [{ id: 'a0', minutes: 20 }, { id: 'a1', minutes: 10 }], done: ['a1'] }
  const missed = missedFromLast(log, list, WED)
  assert.deepEqual(missed.map((a) => a.id), ['a0'])
  assert.equal(missedFromLast({ ...log, date: WED }, list, WED).length, 0) // today's own plan isn't "missed"
  const plan = planTonight(list, WED, 30, { carried: ['a0'] })
  assert.equal(plan.items[0].id, 'a0')
})

test('a pasted rubric becomes a checklist, without headers, points or repeats', () => {
  const rubric = 'Criteria | Points\nClear thesis statement (10 pts)\n- Three supporting paragraphs\n2. Uses at least two sources: 5 points\n• Correct MLA citations\nClear thesis statement\nTotal'
  assert.deepEqual(rubricChecklist(rubric).map((c) => c.text), ['Clear thesis statement', 'Three supporting paragraphs', 'Uses at least two sources', 'Correct MLA citations'])
  assert.deepEqual(rubricChecklist(''), [])
})

test('after an absence: a catch-up plan, one a day, and a polite message to each teacher', () => {
  const missed = parsePasted('math worksheet 5.3\nscience lab report', WED, grade7).map((m) => ({ ...m, due: null }))
  const plan = catchUpPlan(missed, WED)
  assert.deepEqual(plan.map((p) => [p.cls, p.due, p.confirm]), [['Math', '2026-12-11', true], ['Life Science', '2026-12-12', true]])
  const msg = teacherMessage({ cls: 'Math', from: '2026-12-07', to: '2026-12-08', items: plan.filter((p) => p.cls === 'Math'), name: 'Sam' })
  assert.match(msg, /^Dear Math teacher,/)
  assert.match(msg, /absent from Monday, December 7 to Tuesday, December 8/)
  assert.match(msg, /which assignments from those days are required, and when they are due\?/)
  assert.match(msg, /- Math worksheet 5\.3/)
  assert.match(msg, /Thank you,\nSam$/)
  assert.match(teacherMessage({ cls: '', from: WED, to: WED, items: [] }), /absent on Wednesday, December 9/)
})

test('getting unstuck: the tutor gives the first step and lets the student try', () => {
  const a = { cls: 'Math', kind: 'homework', title: 'Equations worksheet' }
  assert.match(stuckPrompt(a), /only the first step.*try the next step myself.*Don't give me the full answer/)
  assert.ok(stuckPrompt(a, ' Solve 3x + 5 = 20 ').includes('"Equations worksheet". The problem is: Solve 3x + 5 = 20 Explain only the first step'))
  const d = directionsPrompt(a, 'Solve 1-10. Show work.\nRubric: work shown, correct answers')
  assert.match(d, /plain language/); assert.match(d, /checklist/); assert.match(d, /let me try it before you explain more/)
})

test("students' own classes join their syllabus, and odd names are dropped", () => {
  const ctx = studentContext("[Student level: Grade 7, Middle school (6-8); my classes: Band, AP U.S. History, Algebra I (Honors), <b>x</b>] What scales should I practice?")
  assert.equal(ctx.grade, '7')
  assert.ok(['Band', 'AP U.S. History', 'Algebra I (Honors)'].every((c) => c in ctx.subjects))
  assert.ok(!Object.keys(ctx.subjects).some((c) => c.includes('<')))
  assert.equal(ctx.question, 'What scales should I practice?')
  assert.match(syllabusRules(ctx), /- Band: \(one of the student's own classes/)
  assert.deepEqual(Object.keys(studentContext('[Student level: Grade 7, Middle school (6-8)] hi').subjects), grade7)
})
