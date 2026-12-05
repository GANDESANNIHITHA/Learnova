import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aiTools, diagnosePrompt, helpPrompts, improvementPlan, status, weakAreas } from '../src/plan/improve.js'
import { course } from '../src/curriculum.js'

const s = (subject, topic, score, date = '2026-11-01', max = 100) => ({ subject, topic, score, max, date })
const grade9 = course('high', '9').topics

test('marks are sorted into needs work, could improve and good', () => {
  assert.deepEqual([45, 59.9, 65, 69.9, 70, 79, 80, 100].map(status), ['needs work', 'needs work', 'needs work', 'needs work', 'could improve', 'could improve', 'good', 'good']) // D/F, C, B- and up
})

test('finds the weak topics, weakest first, and leaves out good ones', () => {
  const [area] = weakAreas([s('Algebra I', 'Quadratics', 40), s('Algebra I', 'Functions', 75), s('Algebra I', 'Linear equations', 90)], grade9)
  assert.equal(area.subject, 'Algebra I')
  assert.deepEqual(area.topics.map((t) => [t.name, t.pct, t.status]), [['Quadratics', 40, 'needs work'], ['Functions', 75, 'could improve']]) // F, C
})

test('recent marks count more, and the trend shows whether a topic is improving', () => {
  const [area] = weakAreas([s('Biology', 'Genetics', 30, '2026-09-01'), s('Biology', 'Genetics', 60, '2026-11-01')])
  assert.equal(area.topics[0].pct, 50) // (30×1 + 60×2) / 3
  assert.equal(area.topics[0].trend, 'up')
  const [down] = weakAreas([s('Biology', 'Cells', 70, '2026-09-01'), s('Biology', 'Cells', 50, '2026-11-01')])
  assert.equal(down.topics[0].trend, 'down')
})

test('marks out of any total, and names typed differently, are combined', () => {
  const [area] = weakAreas([s('physics ', 'forces', 9, '2026-10-01', 20), s('Physics', 'Forces ', 11, '2026-11-01', 20)])
  assert.equal(area.topics.length, 1)
  assert.equal(area.topics[0].pct, 52)
})

test('the weakest subject comes first; subjects with only good marks are left out', () => {
  const areas = weakAreas([s('Chemistry', 'Bonding', 70), s('Biology', 'Cells', 35), s('English 9', 'Poetry', 95)])
  assert.deepEqual(areas.map((a) => a.subject), ['Biology', 'Chemistry'])
})

test('a low whole-subject mark without topics lists the grade topics to check', () => {
  const [area] = weakAreas([s('Biology', '', 52)], grade9)
  assert.deepEqual([area.pct, area.status, area.topics], [52, 'needs work', []])
  assert.deepEqual(area.unchecked, grade9.Biology)
  assert.match(diagnosePrompt('Biology', 52), /52% in Biology.*5 short questions/)
  assert.deepEqual(weakAreas([s('Biology', '', 88)], grade9), [])
})

test('tutor questions name the topic, the mark and what to do', () => {
  const p = helpPrompts('Algebra I', 'Quadratics', 40)
  assert.match(p.explain, /^I scored 40% on Quadratics in Algebra I\. Explain Quadratics.*common mistakes/)
  assert.match(p.practice, /5 practice questions on Quadratics.*Don't show the answers/)
  assert.match(p.quiz, /one question at a time/)
})

test('AI tools fit the subject, and each has a safe web address', () => {
  const names = (subject) => aiTools(subject).map((t) => t.name)
  assert.ok(names('Algebra I').includes('Photomath'))
  assert.ok(names('English 11 (American Literature)').includes('Grammarly'))
  assert.ok(names('World Language II').includes('Duolingo'))
  assert.ok(!names('World Language II').includes('Grammarly'))
  assert.ok(names('Music').length >= 3)
  for (const subject of ['Math', 'Chemistry', 'US History', 'Computer Science', 'Art']) {
    for (const t of aiTools(subject)) { assert.match(t.url, /^https:\/\//); assert.ok(t.use.length > 20) }
  }
})

test('an improvement plan covers the weak topics and aims about 4 weeks ahead', () => {
  const [area] = weakAreas([s('Algebra I', 'Quadratics', 40), s('Algebra I', 'Functions', 68)], grade9)
  assert.deepEqual(improvementPlan(area, '2026-12-04'), { subject: 'Algebra I', topics: 'Quadratics, Functions', exam: '2027-01-01' })
  const [mild] = weakAreas([s('Geometry', 'Proofs', 70)])
  assert.equal(improvementPlan(mild, '2026-12-04').topics, 'Proofs')
  const [whole] = weakAreas([s('Biology', '', 52)], grade9)
  assert.equal(improvementPlan(whole, '2026-12-04').topics, grade9.Biology.join(', '))
})
