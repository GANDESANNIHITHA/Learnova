// My week: the student's own hobbies, 12-hour times, encouraging reflections and the achievements column.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MAX_HOBBIES, achievements, cleanHobby, encouragement, hobbiesOf, suggestGoals, weekStart } from '../src/plan/week.js'
import { DAY_TIMES } from '../src/plan/dates.js'
import { dateKey } from '../src/storage.js'
import { CARDS, canDo } from '../src/lifeSkills.js'

let vite, MyWeekView
before(async () => {
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  MyWeekView = (await vite.ssrLoadModule('/src/MyWeekView.jsx')).default
})
after(async () => { await vite?.close() })
const level = { id: 'middle', grade: '7', label: 'Grade 7, Middle school (6-8)' }
const render = (data) => renderToStaticMarkup(createElement(MyWeekView, { data: { prefs: {}, scores: [], assignments: [], ...data }, update() {}, setPrefs() {}, level, classes: ['Math'], onAsk() {}, chatBusy: false }))

test('students write their own hobbies, and older single hobbies still count', () => {
  assert.equal(cleanHobby('  playing   piano '), 'playing piano')
  assert.equal(cleanHobby("Mom's garden"), "Mom's garden")
  assert.equal(cleanHobby('x'), null)
  assert.equal(cleanHobby('<script>'), null)
  assert.deepEqual(hobbiesOf({ hobby: 'chess' }), ['chess'])
  assert.deepEqual(hobbiesOf({ hobbies: ['baking', 'chess'], hobby: 'old' }), ['baking', 'chess'])
  assert.equal(MAX_HOBBIES, 8)
  const goals = suggestGoals({ levelId: 'middle', today: '2026-12-07', hobby: 'baking' })
  assert.equal(goals.find((g) => g.area === 'hobby').text, 'Spend 20 minutes baking')
})

test('bedtime and school times use the 12-hour clock, including after midnight', () => {
  assert.equal(DAY_TIMES.length, 48)
  assert.deepEqual([DAY_TIMES[0], DAY_TIMES[1], DAY_TIMES[16], DAY_TIMES[43]], [['00:00', '12:00 AM'], ['00:30', '12:30 AM'], ['08:00', '8:00 AM'], ['21:30', '9:30 PM']])
  const html = render({ prefs: { bedtime: '21:30', wake: '06:30', myDay: { schoolStart: '08:00', schoolEnd: '15:00' } } })
  assert.match(html, /<select aria-label="Bedtime">[\s\S]*?<option value="21:30" selected="">9:30 PM<\/option>/)
  assert.match(html, /<select aria-label="School ends">[\s\S]*?<option value="15:00" selected="">3:00 PM<\/option>/)
  assert.doesNotMatch(html, /type="time"/)
})

test('a saved reflection gets a warm, specific message', () => {
  const r = { learned: 'How photosynthesis works. It was cool.', helped: 'my little brother with reading', enjoyed: 'soccer practice', next: 'start my essay early' }
  const m = encouragement(r, 5, 5)
  assert.match(m, /^🌟 Amazing week: you finished all 5 of your goals!/)
  assert.match(m, /You learned "How photosynthesis works": that's real progress\./)
  assert.match(m, /Helping \(my little brother with reading\) shows what a kind person you are\./)
  assert.match(m, /Next week you'll try "start my essay early"\. You've got this! 💪$/)
  assert.match(encouragement({}, 3, 5), /Great work: you finished 3 of your 5 goals/)
  assert.match(encouragement({}, 1, 5), /Nice start: you finished 1 goal\. Every step counts\./)
  assert.match(encouragement({}, 0, 0), /^🌱 .*fresh start\. You've got this! 💪$/)
  assert.ok(encouragement({ learned: 'x'.repeat(200) }).includes('…'))
})

test('weekly reflections and other wins appear in My achievements, newest first', () => {
  const done = (n, of) => Array.from({ length: of }, (_, i) => ({ id: String(i), area: 'learn', text: 'g', target: 1, progress: i < n ? 1 : 0 }))
  const data = {
    weeks: {
      '2026-11-23': { goals: done(2, 5), reflection: { learned: 'fractions', savedAt: '2026-11-29' } },
      '2026-11-30': { goals: done(5, 5), reflection: { helped: 'my friend Sam', savedAt: '2026-12-06' } },
      '2026-12-07': { goals: done(1, 5) }, // no reflection yet
    },
    lifeSkills: { 'ask-teacher': { attempts: 1, canDo: true } },
    gradeGoals: { Math: 80 }, scores: [{ subject: 'Math', topic: '', score: 90, max: 100, date: '2026-12-01' }],
  }
  const a = achievements(data, canDo, CARDS.map((c) => c.id))
  assert.deepEqual(a.weeks.map((w) => [w.start, w.goalsDone, w.goalsTotal]), [['2026-11-30', 5, 5], ['2026-11-23', 2, 5]])
  assert.deepEqual(a.totals, { reflections: 2, goalsDone: 8, skills: 1, gradeGoalsMet: 1 })
  assert.match(a.weeks[0].message, /Amazing week/)
  const html = render(data)
  assert.match(html, /<aside class="box achievements" aria-label="My achievements"><h2>🏆 My achievements<\/h2>/)
  assert.match(html, /<strong>2<\/strong><small>reflections<\/small>/)
  assert.match(html, /Helping \(my friend Sam\) shows what a kind person you are/)
  assert.ok(html.indexOf('my friend Sam') < html.indexOf('fractions')) // newest first
  assert.doesNotMatch(html, /Past weeks/) // past reflections now live in My achievements
})

test('before any reflection, My achievements says what will appear there', () => {
  const html = render({ weeks: { [weekStart(dateKey())]: {} } })
  assert.match(html, /Save your weekly reflection and it appears here, with a note to keep you going\./)
  assert.match(html, /🎨 My hobbies/)
  assert.match(html, /Write a hobby in your own words/)
})
