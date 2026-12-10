// The first release's three situations: I'm behind, I don't understand this, I need help.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catchUpSchedule, estimate, gapPrompt, teacherMessage } from '../src/plan/assignments.js'
import { TIPS, TOPICS, WHO, helpMessage, needsSafety, suggestedWho } from '../src/helpMessage.js'
import { studentContext, syllabusRules } from '../server/syllabus.mjs'
import { START_CHATS, firstPrompt, startLabel } from '../src/startChats.js'
import { outgoing } from '../src/chat.js'

const WED = '2026-12-09'
const work = [
  { id: 'essay', title: 'Essay draft', cls: 'English', kind: 'essay', due: '2026-12-10' },
  { id: 'lab', title: 'Science lab report', cls: 'Science', kind: 'project', due: null },
  { id: 'late', title: 'Math worksheet 5.3', cls: 'Math', kind: 'homework', due: '2026-12-07' },
  { id: 'read', title: 'Reading chapter 7', cls: 'English', kind: 'reading', due: '2026-12-15' },
  { id: 'done', title: 'Old quiz', cls: 'Math', kind: 'quiz', due: '2026-12-01', done: true },
]

test("I'm behind: late work first, then the nearest deadline, fitted into the minutes each day", () => {
  const { days, items } = catchUpSchedule(work, WED, 45)
  assert.deepEqual(items.map((i) => i.id), ['late', 'essay', 'lab', 'read']) // finished work is left out
  assert.ok(days.every((d) => d.items.reduce((n, i) => n + i.minutes, 0) <= 45))
  assert.deepEqual(days[0].items.map((i) => [i.id, i.minutes, i.part]), [['late', 30, 'all'], ['essay', 15, 'start']])
  assert.deepEqual(days[1].items.map((i) => [i.id, i.minutes, i.part]), [['essay', 45, 'finish']])
  const by = Object.fromEntries(items.map((i) => [i.id, i]))
  assert.deepEqual([by.late.late, by.late.finish], [true, WED]) // ask if it can still be turned in
  assert.equal(by.essay.tight, false) // finished by its due date
  assert.equal(by.lab.due, null) // check the date with the teacher
  assert.equal(estimate({ kind: 'reading' }), 20)
  assert.equal(estimate({ kind: 'test', minutes: '15' }), 15)
})

test("I'm behind: work that can't be finished in time is flagged, and too much work is shown as not fitting", () => {
  const tight = catchUpSchedule([{ id: 'p', title: 'Project', kind: 'project', due: WED, minutes: 90 }], WED, 30)
  assert.equal(tight.items[0].tight, true)
  assert.equal(tight.items[0].finish, '2026-12-11')
  const lots = catchUpSchedule(Array.from({ length: 30 }, (_, i) => ({ id: `w${i}`, title: `W${i}`, kind: 'essay', due: '2026-12-20' })), WED, 30)
  assert.equal(lots.days.length, 14)
  assert.ok(lots.items.some((i) => !i.finish))
})

test("I'm behind: the teacher message asks what's required, when it's due, and about late work", () => {
  const msg = teacherMessage({ cls: 'Math', from: '2026-12-07', to: '2026-12-08', items: [{ title: 'Worksheet 5.3' }], name: 'Ana' })
  assert.match(msg, /which assignments from those days are required, and when they are due\? If any are already late, can I still turn them in\?/)
})

test("I don't understand this: find the missing step first, which may be an earlier skill, then a hint and practice", () => {
  const p = gapPrompt('  solving 3/4 x = 6  ', 'Algebra I')
  assert.match(p, /^I don't understand this in Algebra I: solving 3\/4 x = 6\n/)
  assert.match(p, /find the step I'm missing.*one quick question at a time/s)
  assert.match(p, /earlier skill \(for example fractions before algebra\)/)
  assert.match(p, /a hint, and one practice problem.*Check my answer/s)
  const rules = syllabusRules(studentContext('[Student level: Grade 9, High school (9-12)] ' + p))
  assert.match(rules, /Earlier-grade skills the student needs to catch up on.*are part of their syllabus too/s)
})

test('I need help: a clear message in the student\'s own words, to the right person', () => {
  const msg = helpMessage({ who: 'counselor', topic: 'absence', details: '  I missed two days and I have four assignments to make up ', name: 'Sam' })
  assert.equal(msg, "Hi [counselor's name],\n\nI wanted to let you know about something that's making school hard for me. I missed two days and I have four assignments to make up.\n\nCould you tell me which assignments are most important to make up, and whether I can still turn in the late ones?\n\nThank you,\nSam")
  assert.match(helpMessage({ who: 'teacher', topic: 'gap', details: 'Fractions confuse me!', cls: 'Math' }), /^Dear \[teacher's name\],\n\nI wanted to let you know about something that's making school hard for me in Math\. Fractions confuse me!\n/)
  assert.match(helpMessage({ who: 'family', topic: 'resources', details: 'Our internet keeps cutting out' }), /^Hi \[name\],\n\nCan I talk to you about something\? Our internet keeps cutting out\.[\s\S]*laptop or hotspot[\s\S]*Love,\n\[your name\]$/)
})

test('every problem from the list has who to ask, an example and a request; every adult has tips', () => {
  assert.equal(Object.keys(TOPICS).length, 11)
  for (const [k, t] of Object.entries(TOPICS)) {
    assert.ok(t.label && t.example && t.ask.endsWith('?'), k)
    assert.ok(t.who.every((w) => WHO[w]), k)
  }
  for (const w of Object.keys(WHO)) assert.ok(TIPS[w]?.length, w)
  assert.equal(suggestedWho('future')[0], 'counselor')
  assert.equal(suggestedWho('nonsense')[0], 'teacher')
})

test('bullying and safety words bring up safety help', () => {
  assert.equal(needsSafety('bullying'), true)
  assert.equal(needsSafety('gap', 'people keep bullying me in the group chat'), true)
  assert.equal(needsSafety('other', "I'm scared to go to school"), true)
  assert.equal(needsSafety('gap', 'I hate fractions'), false)
})

test('practicing how to tell an adult is coached; danger or self-harm is not', () => {
  const rules = syllabusRules(studentContext("[Student level: Grade 7, Middle school (6-8); life skills: practice-asking] I'm going to talk to my school counselor about this: people are making fun of me."))
  assert.match(rules, /practicing how to tell an adult about a problem \(such as bullying.*coach them warmly as usual/s)
  assert.match(rules, /in danger, being hurt, or thinking about hurting themselves, don't coach[\s\S]*988/)
})

test('Start here chats: each card talks with the tutor, and the server coaches instead of refusing', () => {
  const label = 'Grade 9, High school (9-12); my classes: Band'
  assert.equal(startLabel(label, 'behind'), `${label}; start here: behind`)
  assert.equal(startLabel(label, 'understand'), label) // a subject question: the normal syllabus rules
  assert.deepEqual(Object.keys(START_CHATS), ['behind', 'help'])

  // The first message carries what the app already knows; the student's own words are what the chat shows.
  assert.equal(firstPrompt('behind', 'I missed three days.', { late: [{ title: 'Lab report', cls: 'Biology', due: '2026-12-07' }], minutes: 45 }),
    "I'm behind on my schoolwork. I missed three days.\nMy late work: Biology: Lab report (was due 2026-12-07).\nI can study about 45 minutes a day.")
  assert.equal(firstPrompt('understand', 'fractions', { cls: 'Algebra I' }), gapPrompt('fractions', 'Algebra I'))
  assert.match(firstPrompt('understand', '', {}), /see the photo or file/) // only a photo was sent
  assert.equal(firstPrompt('help', "I'm scared to ask my teacher.", { topic: 'Something at school' }), "I need help (something at school). I'm scared to ask my teacher.")

  for (const kind of ['behind', 'help']) {
    const ctx = studentContext(outgoing('I have so much to do', startLabel(label, kind)))
    assert.equal(ctx.startChat.id, kind)
    assert.ok(ctx.subjects.Band, 'own classes still read')
    const rules = syllabusRules(ctx)
    assert.match(rules, new RegExp(`"${START_CHATS[kind].title}" on the student's Today screen`))
    assert.match(rules, /back-and-forth chat/)
    assert.match(rules, /988/)
    assert.doesNotMatch(rules, /personal advice/) // not refused as "personal advice"
  }
  const plain = studentContext(outgoing('What is a fraction?', label))
  assert.equal(plain.startChat, null)
  assert.match(syllabusRules(plain), /Stay inside the syllabus/)
})
