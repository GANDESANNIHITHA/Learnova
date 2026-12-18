import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addResult, countdownText, daysUntil, editNote, examTips, findNotes, makeExam, makeNote, parseQuiz, quizRequest, readiness, scoreQuiz, sortExams, splitTopics, weakTopics,
} from '../src/studyTools.js'

const TODAY = '2026-12-18'
const good = { title: 'Cells', questions: [
  { q: 'What makes energy in a cell?', choices: ['Nucleus', 'Mitochondria', 'Ribosome', 'Wall'], answer: 1, why: 'Mitochondria release energy.' },
  { q: 'Plants have a cell ___', choices: ['wall', 'tail', 'fin', 'shell'], answer: 0 },
] }

test('the quiz request starts with "Quiz:" and carries the choices', () => {
  const r = quizRequest({ subject: 'Biology', topic: 'cells', count: 10, difficulty: 'Hard' })
  assert.match(r, /^Quiz: 10 multiple-choice questions, hard difficulty, about Biology: cells\.$/)
  assert.match(quizRequest({ topic: 'x', count: 99, difficulty: 'Silly' }), /^Quiz: 5 multiple-choice questions, medium difficulty, about x/)
  const withNotes = quizRequest({ subject: 'Biology', notes: 'a'.repeat(9000) })
  assert.ok(withNotes.includes('Ask only about these notes'))
  assert.ok(withNotes.length < 4300) // notes are cut so the message stays under the tutor's 6000 characters
})

test('reads the tutor\'s quiz, with or without a code fence, and rejects broken ones', () => {
  assert.deepEqual(parseQuiz(JSON.stringify(good)).questions.length, 2)
  const fenced = parseQuiz('Here you go!\n```json\n' + JSON.stringify(good) + '\n```')
  assert.equal(fenced.title, 'Cells')
  assert.equal(fenced.questions[1].why, '')
  assert.equal(parseQuiz('Sorry, that question is out of your syllabus'), null)
  assert.equal(parseQuiz('{"questions": []}'), null)
  assert.equal(parseQuiz('{not json}'), null)
  assert.equal(parseQuiz(null), null)
  // Questions with a bad answer index, repeated or missing choices are dropped; the rest are kept.
  const mixed = { questions: [good.questions[0], { q: 'Bad', choices: ['a', 'b'], answer: 2 }, { q: 'Same', choices: ['a', 'a', 'b', 'c'], answer: 0 }, { q: '', choices: ['a', 'b'], answer: 0 }] }
  const q = parseQuiz(JSON.stringify(mixed))
  assert.equal(q.questions.length, 1)
  assert.equal(q.title, 'Practice quiz')
})

test('scores a quiz and keeps the latest results', () => {
  assert.deepEqual(scoreQuiz(good.questions, [1, 2]), { right: 1, total: 2, pct: 50 })
  assert.deepEqual(scoreQuiz(good.questions, [1, 0]), { right: 2, total: 2, pct: 100 })
  let all = []
  for (let i = 0; i < 60; i++) all = addResult(all, { n: i })
  assert.equal(all.length, 50)
  assert.equal(all[0].n, 59)
})

test('notes: made, edited and found', () => {
  assert.equal(makeNote({ title: ' ', body: '' }, 'a', TODAY), null)
  const n = makeNote({ title: '', subject: ' Biology ', body: 'Cells are small\nMore' }, 'a', TODAY)
  assert.deepEqual([n.title, n.subject, n.created], ['Cells are small', 'Biology', TODAY])
  const withSummary = { ...n, summary: 'S' }
  assert.equal(editNote(withSummary, { title: 'New' }, '2026-12-19').summary, 'S') // the summary stays while the text is the same
  const edited = editNote(withSummary, { body: 'Different' }, '2026-12-19')
  assert.deepEqual([edited.summary, edited.created, edited.updated], [undefined, TODAY, '2026-12-19'])
  const m = makeNote({ title: 'Wars', subject: 'History', body: 'Civil War' }, 'b', '2026-12-20')
  assert.deepEqual(findNotes([n, m]).map((x) => x.id), ['b', 'a'])
  assert.deepEqual(findNotes([n, m], { query: 'civil' }).map((x) => x.id), ['b'])
  assert.deepEqual(findNotes([n, m], { subject: 'Biology' }).map((x) => x.id), ['a'])
})

test('exams: made from the form, with readiness, weak topics and tips', () => {
  assert.deepEqual(splitTopics('Slope, Lines\nSlope;  Graphs '), ['Slope', 'Lines', 'Graphs'])
  assert.equal(makeExam({ subject: 'Math', date: '2026-12-17' }, 'x', TODAY), null) // in the past
  assert.equal(makeExam({ subject: '', date: '2026-12-30' }, 'x', TODAY), null)
  const e = makeExam({ subject: 'Algebra', date: '2026-12-30', topics: 'Slope, Lines, Graphs' }, 'x', TODAY)
  assert.equal(readiness(e), 0)
  e.topics[0].level = 2; e.topics[1].level = 1
  assert.equal(readiness(e), 50)
  assert.deepEqual(weakTopics(e), ['Graphs', 'Lines'])
  assert.equal(daysUntil('2026-12-30', TODAY), 12)
  assert.deepEqual([countdownText(0), countdownText(1), countdownText(5), countdownText(-1)], ['Exam is today', 'Exam is tomorrow', '5 days to go', 'Exam day has passed'])
  assert.match(examTips(e, TODAY)[0], /Graphs, Lines/)
  assert.match(examTips(e, TODAY)[1], /Study planner/)
  assert.match(examTips(e, '2026-12-29').at(-1), /sleep/)
  const past = { ...e, id: 'p', date: '2026-12-01' }, soon = { ...e, id: 's', date: '2026-12-20' }
  assert.deepEqual(sortExams([past, e, soon], TODAY).map((x) => x.id), ['s', 'x', 'p'])
})
