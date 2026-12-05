// US letter grades for past scores, and suggested classes for "My classes".
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LETTERS, average, gradeOf, letterFor, percentFor, pointsFor, readScores } from '../src/plan/scores.js'
import { CLASS_NAME, CLASS_SUGGESTIONS, MAX_OWN_CLASSES, suggestClasses } from '../src/curriculum.js'
import { weakAreas } from '../src/plan/improve.js'
import { studentContext, syllabusRules } from '../server/syllabus.mjs'

let vite, ScoresPanel
before(async () => {
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  ScoresPanel = (await vite.ssrLoadModule('/src/PlannerPanels.jsx')).ScoresPanel
})
after(async () => { await vite?.close() })

test('percents fall into the usual US letter-grade bands', () => {
  const cases = [[100, 'A+'], [97, 'A+'], [96, 'A'], [93, 'A'], [92, 'A-'], [90, 'A-'], [89, 'B+'], [85, 'B'], [80, 'B-'], [79, 'C+'], [75, 'C'], [70, 'C-'], [69, 'D+'], [65, 'D'], [60, 'D-'], [59.9, 'F'], [0, 'F']]
  for (const [p, l] of cases) assert.equal(letterFor(p), l, String(p))
  assert.equal(LETTERS.length, 13)
})

test('a letter grade is stored as the middle of its band, with its grade points', () => {
  assert.deepEqual(['A+', 'A', 'b+', 'C−', 'F'].map(percentFor), [98, 95, 88, 71, 50])
  assert.deepEqual(['A', 'B+', 'C', 'D-', 'F'].map(pointsFor), [4, 3.3, 2, 0.7, 0])
  assert.equal(percentFor('E'), null)
  for (const [l] of LETTERS) assert.equal(letterFor(percentFor(l)), l) // the stored percent shows the same letter
})

test('every score shows a letter, and the average shows a letter and a GPA', () => {
  assert.equal(gradeOf({ score: 18, max: 20 }), 'A-') // 90%
  assert.equal(gradeOf({ score: 88, max: 100, grade: 'B+' }), 'B+')
  assert.deepEqual(average([{ score: 88, max: 100, grade: 'B+' }, { score: 18, max: 20 }, { score: 72, max: 100 }]), { pct: 83, letter: 'B', gpa: 2.9 })
  assert.equal(average([]), null)
})

test('a CSV can use letter grades, points or percents', () => {
  const { list, skipped } = readScores('subject,topic,score\nBiology,Cells,B+\nBiology,Genetics,18/20\nMath,,72%\nArt,,E')
  assert.deepEqual(list.map((s) => [s.topic, s.score, s.max, s.grade ?? '']), [['Cells', 88, 100, 'B+'], ['Genetics', 18, 20, ''], ['', 72, 100, '']])
  assert.equal(skipped, 1) // "E" is not a US grade
})

test('low letter grades still find the weak topics to work on', () => {
  const [area] = weakAreas([{ subject: 'Biology', topic: 'Cells', ...{ score: percentFor('D'), max: 100, grade: 'D' }, date: '2026-12-01' }, { subject: 'Biology', topic: 'Genetics', score: percentFor('A'), max: 100, grade: 'A', date: '2026-12-01' }])
  assert.deepEqual(area.topics.map((t) => [t.name, letterFor(t.pct), t.status]), [['Cells', 'D', 'needs work']])
})

test('the scores panel offers letter grades and shows each score with its letter and the average', () => {
  const scores = [{ id: '1', subject: 'Biology', topic: 'Cells', score: 88, max: 100, grade: 'B+', date: '2026-12-01' }, { id: '2', subject: 'Math', topic: '', score: 14, max: 20, date: '2026-12-02' }]
  const html = renderToStaticMarkup(createElement(ScoresPanel, { scores, subject: 'Biology', onChange() {} }))
  assert.match(html, /<option value="letter" selected="">Letter grade \(A–F\)<\/option>/)
  assert.match(html, /<option value="B\+">B\+ \(87%\+\)<\/option>/)
  assert.match(html, /<option value="F">F \(below 60%\)<\/option>/)
  assert.match(html, /Biology · Cells: <strong class="grade-letter g-B">B\+<\/strong> \(88%\)/)
  assert.match(html, /Math: <strong class="grade-letter g-C">C-<\/strong> 14\/20 · \(70%\)/)
  assert.match(html, /Average: <strong class="grade-letter g-C">C\+<\/strong> \(79%\) · GPA about <strong>2\.5<\/strong> on a 4\.0 scale/) // (88 + 70) / 2; (3.3 + 1.7) / 2
})

test('My classes suggests common classes for each level, without repeats, matching what is typed', () => {
  for (const [level, list] of Object.entries(CLASS_SUGGESTIONS)) {
    assert.ok(list.length >= 8, level)
    assert.equal(new Set(list.map((c) => c.toLowerCase())).size, list.length, `${level} has a repeat`)
    for (const c of list) assert.match(c, CLASS_NAME)
  }
  assert.ok(CLASS_SUGGESTIONS.high.some((c) => c.startsWith('AP ')))
  assert.ok(!suggestClasses('high', ['ap biology']).includes('AP Biology')) // already taken (any case)
  assert.deepEqual(suggestClasses('high', [], 'calc'), ['AP Calculus AB', 'AP Calculus BC', 'Precalculus'])
  assert.deepEqual(suggestClasses('unknown'), [])
  assert.equal(MAX_OWN_CLASSES, 12)
})

test('a suggested class the student adds is inside their syllabus for the tutor', () => {
  const ctx = studentContext('[Student level: Grade 11, High school (9-12); my classes: AP Biology, AP Calculus AB] Explain how enzymes work.')
  assert.ok('AP Biology' in ctx.subjects && 'AP Calculus AB' in ctx.subjects)
  assert.match(syllabusRules(ctx), /- AP Biology: \(one of the student's own classes/)
})
