import test from 'node:test'
import assert from 'node:assert/strict'
import { NO_OFFICIAL_PRACTICE, RESOURCES, TESTS, TEST_GROUPS, formFor, resourcesFor, namesOtherTests, testRules, testsFor, testsNamed, upcomingDates } from '../src/testPrep.js'
import { outOfSyllabusReply, refuseOutright, studentContext, syllabusRules } from '../server/syllabus.mjs'
import { quizRequest } from '../src/studyTools.js'

const names = (levelId, grade) => testsFor(levelId, grade).map((t) => t.id)

test('every test is complete and links only to https sites', () => {
  const ids = new Set()
  for (const t of TESTS) {
    assert.ok(!ids.has(t.id), `duplicate ${t.id}`); ids.add(t.id)
    assert.ok(TEST_GROUPS.some((g) => g.id === t.group), t.id)
    assert.ok(t.grades?.length || t.levels?.length, `${t.id} is for nobody`)
    assert.ok(Array.isArray(t.match) && t.match.length, t.id)
    for (const url of Object.values(t.links ?? {})) assert.match(url, /^https:\/\//, t.id)
    if (t.status === 'retired') assert.ok(t.retired && t.instead, t.id)
    else {
      assert.ok(t.who && t.format && t.time && t.scoring && t.when, t.id)
      assert.ok(t.sections.length && t.sections.every((s) => s.name && s.topics?.length), t.id)
      assert.ok(t.links.official, `${t.id} has no official link`)
    }
    for (const [d, deadline] of t.dates ?? []) {
      assert.match(d, /^\d{4}-\d{2}-\d{2}$/)
      if (deadline) assert.ok(deadline < d, `${t.id} deadline after the test`)
    }
  }
})

test('each grade sees only the tests for it', () => {
  assert.deepEqual(names('elem', 'K'), [])
  assert.deepEqual(names('elem', '3'), ['isee', 'ssat'])
  assert.deepEqual(names('middle', '6'), ['isee', 'ssat'])
  assert.deepEqual(names('middle', '8'), ['isee', 'ssat', 'hspt', 'coop', 'shsat'])
  assert.ok(names('high', '9').includes('sat') && names('high', '9').includes('shsat') && !names('high', '9').includes('hspt'))
  assert.deepEqual(names('high', '12'), ['sat', 'act', 'clt', 'accuplacer', 'sat-subject', 'elpt'])
  // Graduate and career tests: college and master's only
  for (const grade of ['6', '8', '10', '12']) for (const id of ['gre', 'gmat', 'lsat', 'mcat', 'dat', 'cbest', 'wtma', 'mat', 'pcat', 'vcat']) assert.ok(!testsFor(grade < '9' ? 'middle' : 'high', grade).some((t) => t.id === id), `${id} for grade ${grade}`)
  assert.ok(names('masters').includes('gre') && names('masters').includes('mcat') && !names('masters').includes('sat'))
  assert.ok(names('college').includes('accuplacer') && !names('masters').includes('accuplacer'))
})

test('the student is told which version of a test they would take', () => {
  const isee = TESTS.find((t) => t.id === 'isee'), ssat = TESTS.find((t) => t.id === 'ssat'), clt = TESTS.find((t) => t.id === 'clt')
  assert.match(formFor(isee, '6'), /^Middle Level \(for entry to grades 7 and 8\)$/)
  assert.match(formFor(isee, '8'), /^Upper Level/)
  assert.match(formFor(ssat, '7'), /^Middle Level/)
  assert.match(formFor(ssat, '4'), /^Elementary Level/)
  assert.match(formFor(clt, '10'), /^CLT10/)
  assert.equal(formFor(TESTS.find((t) => t.id === 'sat'), '11'), null)
})

test('only test dates still ahead are shown, and passed deadlines are dropped', () => {
  const sat = TESTS.find((t) => t.id === 'sat')
  assert.deepEqual(upcomingDates(sat, '2027-04-20'), [{ date: '2027-05-01', deadline: null }, { date: '2027-06-05', deadline: '2027-05-21' }])
  assert.deepEqual(upcomingDates(sat, '2027-07-01'), [])
})

test('test names are found without catching ordinary words', () => {
  const ids = (text) => testsNamed(text).map((t) => t.id)
  assert.deepEqual(ids('How do I prepare for the MCAT?'), ['mcat'])
  assert.deepEqual(ids('tips for the lsat'), ['lsat'])
  assert.deepEqual(ids('SSAT or ISEE?'), ['isee', 'ssat'])
  assert.deepEqual(ids('The cat sat on the mat by the chicken coop'), [])
  assert.deepEqual(ids('What did the Stamp Act do? We act it out in class'), [])
  assert.deepEqual(ids('help with my science subject test'), [])
  assert.deepEqual(ids('Is the SAT Subject Test still offered?'), ['sat-subject'])
})

test('the tutor refuses, without asking the AI, tests that are not for the student', () => {
  const ask = (label, q) => studentContext(`[Student level: ${label}] ${q}`)
  const grade6 = ask('Grade 6, Middle school (6-8)', 'Help me study for the MCAT biology section')
  assert.equal(refuseOutright(grade6), 'test')
  assert.match(outOfSyllabusReply(grade6, 'test'), /^Sorry, that question is out of your syllabus.*Test prep shows the tests that are/)
  assert.equal(refuseOutright(ask('Grade 6, Middle school (6-8)', 'What is on the SSAT verbal section?')), null)
  assert.equal(refuseOutright(ask('Grade 6, Middle school (6-8)', 'Is the SSAT harder than the SAT?')), null) // one of them is theirs
  assert.equal(refuseOutright(ask('Grade 11, High school (9-12)', 'SAT math practice please')), null)
  assert.equal(refuseOutright(ask('Grade 11, High school (9-12)', 'How do I get ready for the LSAT?')), 'test')
  assert.equal(refuseOutright(ask("Master's", 'GRE quant tips')), null)
  assert.equal(refuseOutright(ask("Master's", 'ISEE practice for me')), 'test')
  assert.equal(refuseOutright(studentContext('What is on the MCAT?')), null) // no level: left to the AI's rules
})

test("the tutor's rules list the student's tests, and only theirs", () => {
  const rules = syllabusRules(studentContext('[Student level: Grade 8, Middle school (6-8)] How do I study for the HSPT?'))
  assert.match(rules, /for these tests only: ISEE \(Upper Level\), SSAT \(Upper Level\), HSPT, COOP, SHSAT\./)
  assert.match(rules, /confirm them on the test's official website/)
  assert.doesNotMatch(rules, /\bMCAT\b|\bGRE\b/)
  assert.match(testRules('high', '12'), /SAT Subject Tests \[no longer given\]/)
  assert.match(testRules('elem', 'K'), /not in this student's syllabus yet/)
  assert.equal(testRules(null, null), '')
})

test('namesOtherTests needs a level and a named test', () => {
  assert.equal(namesOtherTests('MCAT', null, null), false)
  assert.equal(namesOtherTests('fractions', 'middle', '6'), false)
  assert.equal(namesOtherTests('MCAT', 'middle', '6'), true)
})

test('a Test prep quiz asks for questions in the style of the real test', () => {
  assert.match(quizRequest({ subject: 'SAT', topic: 'Math: Algebra', test: 'SAT' }), /^Quiz: 5 multiple-choice questions in the style of the real SAT, medium difficulty, about SAT: Math: Algebra\.$/)
  assert.doesNotMatch(quizRequest({ subject: 'Biology' }), /style/)
})

test('every test has study materials, all https, with a known cost and real versions', () => {
  for (const t of TESTS) {
    const list = RESOURCES[t.id]
    assert.ok(list?.length, `${t.id} has no study materials`)
    const forms = new Set((t.forms ?? []).map((f) => f.name))
    for (const r of list) {
      assert.ok(r.label && /^https:\/\//.test(r.url), `${t.id}: ${r.label}`)
      assert.ok(['free', 'account', 'paid'].includes(r.cost), `${t.id}: ${r.label}`)
      for (const f of r.forms ?? []) assert.ok(forms.has(f), `${t.id}: unknown version ${f}`)
    }
  }
  assert.deepEqual(Object.keys(RESOURCES).filter((id) => !TESTS.some((t) => t.id === id)), [])
  for (const id of Object.keys(NO_OFFICIAL_PRACTICE)) assert.ok(RESOURCES[id].every((r) => r.skills), id)
})

test("students get the study materials for their own version of the test", () => {
  const isee = TESTS.find((t) => t.id === 'isee'), ssat = TESTS.find((t) => t.id === 'ssat')
  const labels = (t, g) => resourcesFor(t, g).map((r) => r.label).join(' | ')
  assert.match(labels(isee, '6'), /Middle Level guide/)
  assert.doesNotMatch(labels(isee, '6'), /Lower Level guide|Upper Level guide/)
  assert.match(labels(isee, '9'), /Upper Level guide/)
  assert.match(labels(ssat, '3'), /Elementary study guide for Grade 3/)
  assert.doesNotMatch(labels(ssat, '8'), /Elementary/)
  // official materials come before skill practice
  const sat = resourcesFor(TESTS.find((t) => t.id === 'sat'), '11')
  assert.ok(sat.findIndex((r) => r.skills) > sat.findIndex((r) => !r.skills))
})
