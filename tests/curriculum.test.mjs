import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, GRADES, course, gradeLabel } from '../src/curriculum.js'

const SCHOOL = ['elem', 'middle', 'high']

test('every grade from Kindergarten to Grade 12 belongs to exactly one school level', () => {
  const all = SCHOOL.flatMap((id) => LEVELS.find((l) => l.id === id).grades)
  assert.deepEqual(all, ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'])
  assert.deepEqual(Object.keys(GRADES).sort(), [...all].sort())
})

test('each grade has its own subjects, each with at least three topics, and two sample questions', () => {
  for (const [g, { subjects, starters }] of Object.entries(GRADES)) {
    assert.ok(Object.keys(subjects).length >= 5, `grade ${g} has too few subjects`)
    for (const [name, topics] of Object.entries(subjects)) {
      assert.ok(topics.length >= 3, `grade ${g} ${name} has too few topics`)
      assert.equal(new Set(topics).size, topics.length, `grade ${g} ${name} repeats a topic`)
    }
    assert.equal(starters.length, 2, `grade ${g} needs two sample questions`)
  }
})

test('the core US subjects are in every school grade', () => {
  for (const [g, { subjects }] of Object.entries(GRADES)) {
    const names = Object.keys(subjects).join(' | ')
    assert.match(names, /English|Reading/, `grade ${g} has no English or reading`)
    assert.match(names, /Math|Algebra|Geometry|Calculus/, `grade ${g} has no math`)
    assert.match(names, /Science|Biology|Chemistry|Physics/, `grade ${g} has no science`)
    assert.match(names, /Social Studies|History|Government/, `grade ${g} has no social studies`)
  }
})

test('subjects follow the usual US order through the grades', () => {
  const subjects = (g) => course(LEVELS.find((l) => l.grades?.includes(g)).id, g).subjects
  assert.ok(subjects('6').includes('Earth Science'))
  assert.ok(subjects('7').includes('Life Science'))
  assert.ok(subjects('8').includes('Physical Science'))
  assert.deepEqual(['9', '10', '11'].map((g) => subjects(g).find((s) => /Algebra|Geometry/.test(s))), ['Algebra I', 'Geometry', 'Algebra II'])
  assert.ok(subjects('12').includes('US Government'))
})

test('the tutor is told the exact grade', () => {
  assert.equal(course('elem', 'K').label, 'Kindergarten, Elementary (K-5)')
  assert.equal(course('elem', '3').label, 'Grade 3, Elementary (K-5)')
  assert.equal(course('high', '11').label, 'Grade 11, High school (9-12)')
  assert.equal(gradeLabel('K'), 'Kindergarten')
})

test('the planner gets the topics of the chosen grade', () => {
  assert.deepEqual(course('elem', '3').topics.Math, GRADES[3].subjects.Math)
  assert.notDeepEqual(course('elem', '3').topics.Math, course('elem', '4').topics.Math)
})

test('a grade from another level, a missing grade or an unknown level falls back safely', () => {
  assert.equal(course('elem', '9').grade, 'K')
  assert.equal(course('middle', null).grade, '6')
  assert.equal(course('nope', '5').id, 'high')
  assert.equal(course('nope', '5').grade, '9')
})

test("college and master's keep their subjects and have no grades", () => {
  for (const id of ['college', 'masters']) {
    const c = course(id, '5')
    assert.equal(c.grade, null)
    assert.ok(c.subjects.length >= 5 && c.starters.length === 2)
    for (const s of c.subjects) assert.ok(c.topics[s]?.length >= 3, `${id} ${s} has no topics`)
  }
})
