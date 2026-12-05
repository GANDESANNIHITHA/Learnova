import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CARDS, EXERCISES, SKILLS, answered, canDo, coachMessage, exercise, record, rehearsalDay, rehearsals, talkLength, voiceCoachMessage } from '../src/lifeSkills.js'
import { studentContext, syllabusRules } from '../server/syllabus.mjs'

const WED = '2026-12-09'

test('eight skills, and the three starter exercises are ready', () => {
  assert.equal(SKILLS.length, 8)
  assert.deepEqual(CARDS.map((e) => e.title), ['Ask a Teacher for Help', 'Give a One-Minute Talk', 'Make a Comeback Plan After a Low Grade'])
  assert.deepEqual(EXERCISES.filter((e) => e.hidden).map((e) => e.id), ['practice-asking']) // Start here's rehearsal of talking to an adult
  for (const e of EXERCISES) {
    assert.ok(SKILLS.some((s) => s.id === e.skill), e.id)
    assert.ok(e.situation && e.coach && e.canDo.startsWith('I can') && e.tips.length, e.id)
    assert.equal(e.fields.length, 1, `${e.id} has one box`)
    assert.ok(e.summary.length >= 3 && e.maxWords > 0, e.id)
  }
  assert.deepEqual(CARDS.map((e) => e.canDo), ["I can get help when I'm stuck", 'I can open a presentation clearly', 'I can make a plan after a setback'])
})

test('a practice is one box, sent with the real situation, asking for one summary', () => {
  const ex = exercise('comeback-plan')
  assert.equal(answered(ex, { story: 'Got 62%' }), false) // too short
  const answers = { story: 'I got 62% on the science test. I only reread my notes the night before.' }
  assert.equal(answered(ex, answers), true)
  const msg = coachMessage(ex, answers, 'My real test was on cells.')
  assert.match(msg, /^My real test was on cells\.\n\nPlease give me my summary\.\n\nWhat happened, and what do you think went wrong\?:\nI got 62%/)
})

test('the one-minute talk shows words and speaking time', () => {
  assert.deepEqual(talkLength(''), { words: 0, seconds: 0, verdict: 'short' })
  assert.equal(talkLength('word '.repeat(130)).seconds, 60)
  assert.equal(talkLength('word '.repeat(130)).verdict, 'good')
  assert.equal(talkLength('word '.repeat(200)).verdict, 'long')
})

test('"I can..." is earned with the first practice and its summary, and practices are counted', () => {
  let p = record({}, 'ask-teacher', WED)
  assert.deepEqual([p['ask-teacher'].attempts, canDo(p, 'ask-teacher'), canDo(p, 'one-minute-talk')], [1, true, false])
  p = record(p, 'ask-teacher', '2026-12-10')
  assert.deepEqual([p['ask-teacher'].attempts, p['ask-teacher'].last], [2, '2026-12-10'])
  assert.equal(canDo({ 'comeback-plan': { attempts: 2, rounds: 1, canDo: true } }, 'comeback-plan'), true) // progress saved before this change still counts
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
  const ctx = studentContext("[Student level: Grade 8, Middle school (6-8); my classes: Band; life skills: practice-asking] Please give me my summary. Hi Mr. Lee, I don't get it.")
  assert.equal(ctx.lifeSkill.id, 'practice-asking')
  assert.equal(ctx.grade, '8')
  assert.ok('Band' in ctx.subjects)
  const rules = syllabusRules(ctx)
  assert.match(rules, /life-skills practice for a student in Grade 8.*"Practice Asking for Help"/)
  assert.match(rules, /ONE complete summary/)
  assert.match(rules, /Do not ask them to try again, do not ask questions back/)
  assert.match(rules, /\*\*What works:\*\* \*\*Make it better:\*\* \*\*Your message, ready to send:\*\*/)
  assert.match(rules, /under 230 words/)
  assert.doesNotMatch(rules, /Try again with that change/)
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

test('each exercise asks for its own complete summary', () => {
  const rulesFor = (id) => syllabusRules(studentContext(`[Student level: Grade 9, High school (9-12); life skills: ${id}] Please give me my summary. My answer.`))
  assert.match(rulesFor('one-minute-talk'), /\*\*What works:\*\* \*\*Make it better:\*\* \*\*Your improved talk:\*\*[\s\S]*clarity[\s\S]*organization[\s\S]*length[\s\S]*under 320 words/)
  assert.match(rulesFor('comeback-plan'), /\*\*First:\*\* \*\*What you can control:\*\* \*\*Your comeback plan:\*\* \*\*Remember:\*\*[\s\S]*three numbered steps[\s\S]*each with a when/)
  assert.match(rulesFor('practice-asking'), /whole message again, improved[\s\S]*quote block/)
})

test('Ask a Teacher for Help answers the question like an assistant, in one message, inside the syllabus', () => {
  const ex = exercise('ask-teacher')
  assert.equal(ex.mode, 'answer')
  assert.equal(coachMessage(ex, { message: '  How do I find the slope from two points?  ' }), 'How do I find the slope from two points?') // just the question
  assert.equal(coachMessage(ex, { message: 'What should I do first?' }, 'I\'m stuck on my Math homework: "Slope worksheet".'), 'I\'m stuck on my Math homework: "Slope worksheet".\n\nWhat should I do first?')
  assert.equal(voiceCoachMessage(ex, ' What is a ratio? ', 'spoke for 3 seconds'), 'What is a ratio?') // spoken questions are answered the same way
  const rules = syllabusRules(studentContext('[Student level: Grade 8, Middle school (6-8); life skills: ask-teacher] How do I find the slope from two points?'))
  assert.match(rules, /study assistant: answer it fully in ONE complete message, like a good chatbot answer/)
  assert.match(rules, /Do not ask questions back, do not split the help over more messages, and do not just tell them to ask their teacher/)
  assert.match(rules, /\*\*Answer:\*\* \*\*Key ideas:\*\* \*\*Example:\*\* \*\*Quick check:\*\*[\s\S]*3 to 5 short bullet points[\s\S]*answer in brackets/)
  assert.match(rules, /Stay inside the syllabus\. This student is in Grade 8/) // the normal syllabus rules still apply
  assert.match(rules, /Sorry, that question is out of your syllabus/)
  assert.doesNotMatch(rules, /\*\*Delivery:\*\*/)
})
