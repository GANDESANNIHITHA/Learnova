import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EXERCISES, SKILLS, answered, canDo, coachMessage, exercise, finishRound, record, rehearsalDay, rehearsals, talkLength } from '../src/lifeSkills.js'
import { studentContext, syllabusRules } from '../server/syllabus.mjs'

const WED = '2026-12-09'

test('eight skills, and the three starter exercises are ready', () => {
  assert.equal(SKILLS.length, 8)
  assert.deepEqual(EXERCISES.map((e) => e.title), ['Ask a Teacher for Help', 'Give a One-Minute Talk', 'Make a Comeback Plan After a Low Grade'])
  for (const e of EXERCISES) {
    assert.ok(SKILLS.some((s) => s.id === e.skill), e.id)
    assert.ok(e.situation && e.coach && e.canDo.startsWith('I can') && e.fields.length && e.tips.length, e.id)
  }
  assert.deepEqual(EXERCISES.map((e) => e.canDo), ["I can explain where I'm stuck", 'I can open a presentation clearly', 'I can make a plan after a setback'])
})

test('a practice is sent with every field, the try number and the real situation', () => {
  const ex = exercise('comeback-plan')
  assert.equal(answered(ex, { happened: 'Got 62% on science', control: 'How I study' }), false) // a box is still empty
  const answers = { happened: 'Got 62% on the science test', control: 'How I study for tests', step: 'Ten practice questions on Monday' }
  assert.equal(answered(ex, answers), true)
  const msg = coachMessage(ex, answers, 2, 'My real test was on cells.')
  assert.match(msg, /^My real test was on cells\.\n\nThis is my try number 2\./)
  for (const f of ex.fields) assert.ok(msg.includes(f.label))
  assert.match(coachMessage(exercise('ask-teacher'), { message: 'Hi, could you explain the conclusion?' }, 1), /first try/)
})

test('the one-minute talk shows words and speaking time', () => {
  assert.deepEqual(talkLength(''), { words: 0, seconds: 0, verdict: 'short' })
  assert.equal(talkLength('word '.repeat(130)).seconds, 60)
  assert.equal(talkLength('word '.repeat(130)).verdict, 'good')
  assert.equal(talkLength('word '.repeat(200)).verdict, 'long')
})

test('"I can..." is earned after practicing and trying again', () => {
  let p = record({}, 'ask-teacher', WED)
  assert.equal(canDo(p, 'ask-teacher'), false)
  p = finishRound(record(p, 'ask-teacher', WED), 'ask-teacher')
  assert.deepEqual([p['ask-teacher'].attempts, canDo(p, 'ask-teacher')], [2, true])
  assert.equal(canDo(finishRound(record({}, 'one-minute-talk', WED), 'one-minute-talk'), 'one-minute-talk'), false) // one try isn't enough
})

test('a presentation due Friday gets a five-minute rehearsal on Wednesday', () => {
  const talk = { id: 'p1', kind: 'presentation', title: 'Volcano presentation', due: '2026-12-11', done: false }
  assert.equal(rehearsalDay(talk.due), WED)
  assert.deepEqual(rehearsals([talk], WED).map((r) => [r.id, r.minutes, r.rehearse]), [['p1:rehearse', 5, true]])
  assert.match(rehearsals([talk], WED)[0].action, /Rehearse your talk for Volcano presentation/)
  assert.equal(rehearsals([talk], '2026-12-10').length, 1) // the day before, if Wednesday was missed
  assert.equal(rehearsals([talk], '2026-12-07').length, 0) // too early
  assert.equal(rehearsals([{ ...talk, done: true }], WED).length, 0)
  assert.equal(rehearsals([{ ...talk, kind: 'essay' }], WED).length, 0)
})

test('the tutor coaches a life-skills practice instead of checking the subjects', () => {
  const ctx = studentContext("[Student level: Grade 8, Middle school (6-8); my classes: Band; life skills: ask-teacher] This is my first try. Hi Mr. Lee, I don't get it.")
  assert.equal(ctx.lifeSkill.id, 'ask-teacher')
  assert.equal(ctx.grade, '8')
  assert.ok('Band' in ctx.subjects)
  const rules = syllabusRules(ctx)
  assert.match(rules, /life-skills practice for a student in Grade 8.*"Ask a Teacher for Help"/)
  assert.match(rules, /\*\*What works:\*\*[\s\S]*\*\*One thing to try:\*\*[\s\S]*\*\*Example:\*\*/)
  assert.match(rules, /no score or grade/)
  assert.match(rules, /trusted adult[\s\S]*988/)
  assert.match(rules, /Sorry, that question is out of your syllabus/) // off-topic or unsafe writing is still refused
  assert.doesNotMatch(rules, /Stay inside the syllabus/)
})

test('an unknown exercise, or none, keeps the normal syllabus rules', () => {
  for (const tag of ['; life skills: hack-the-school', '']) {
    const ctx = studentContext(`[Student level: Grade 8, Middle school (6-8)${tag}] hi`)
    assert.equal(ctx.lifeSkill, null)
    assert.match(syllabusRules(ctx), /Stay inside the syllabus/)
  }
})
