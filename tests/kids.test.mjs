import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { COLORS, FLOWERS, FRUITS, VEHICLES } from '../src/kids/cards.js'
import { ACTIONS, REST, armPath, poseAt } from '../src/kids/actions.js'
import { GROUPS, RHYMES, SOUNDS } from '../src/kids/rhymes.js'
import { ANIMALS, BIRDS, PETS, WATER_ANIMALS } from '../src/kids/animals.js'
import { HABITS } from '../src/kids/habits.js'
import { ALL_LESSONS, LESSONS, nextLesson } from '../src/kids/lessons.js'
import { BIG_LETTERS, SMALL_LETTERS } from '../src/kids/letters.js'
import { DECKS, aloud, cardGroups, deckCards, numberWords, placeValue, quizCards, rhymesFor, teachLine } from '../src/kids/content.js'
import { LINE_PASS, lineScore, parseNumber, plainSpeech, saidItem, sentences } from '../src/kids/answers.js'
import { TOPICS, guessMax, judgeGuess, learn, makeQuiz, newSecret, quizLength, saveScore } from '../src/kids/quiz.js'
import { pickVoice } from '../src/kids/pickVoice.js'

const GRADES = ['K', '1', '2', '3', '4', '5']
const drawings = ['Drawings', 'AnimalDrawings'].map((f) => readFileSync(new URL(`../src/kids/${f}.jsx`, import.meta.url), 'utf8')).join('\n')
const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const fruit = (id) => FRUITS.find((f) => f.id === id)
const color = (id) => COLORS.find((c) => c.id === id)

test('numbers are written as words', () => {
  assert.equal(numberWords(7), 'seven')
  assert.equal(numberWords(21), 'twenty-one')
  assert.equal(numberWords(508), 'five hundred eight')
  assert.equal(numberWords(250000), 'two hundred fifty thousand')
  assert.equal(placeValue(1250), '1 thousand, 2 hundreds, 5 tens')
})

test('a spoken number is understood as words or digits', () => {
  for (const [said, n] of [['seven', 7], ['Is it 7?', 7], ['twenty one', 21], ['twenty-one', 21], ['1,250', 1250], ['one hundred and five', 105],
    ['twelve thousand five hundred', 12500], ['12 thousand 5 hundred', 12500], ['zero', 0], ['for', 4], ['ate', 8], ['number to', 2]]) assert.equal(parseNumber(said), n, said)
  for (const said of ['', 'banana', 'constructor', 'I want to go to the park']) assert.equal(parseNumber(said), null, said)
})

test('every number from 0 to 1,000 and each number card can be said and is understood', () => {
  for (let n = 0; n <= 1000; n++) assert.equal(parseNumber(numberWords(n)), n)
  for (const g of GRADES) for (const c of deckCards('numbers', g)) { assert.ok(saidItem([c.name], c)); assert.ok(saidItem([c.number.toLocaleString('en-US')], c)) }
})

test('each picture, letter and habit is accepted when said, and no other card takes its place', () => {
  for (const deck of [COLORS, FRUITS, VEHICLES, FLOWERS, ANIMALS, PETS, WATER_ANIMALS, BIRDS, BIG_LETTERS, SMALL_LETTERS, HABITS]) for (const said of deck) for (const card of deck) {
    assert.equal(saidItem([`it is ${said.name}`], card, deck), said.id === card.id, `${said.name} for ${card.name}`)
  }
})

test('close sounds, plurals and later guesses count; look-alikes do not', () => {
  assert.ok(saidItem(['read'], color('red'), COLORS))
  assert.ok(saidItem(['grey'], color('gray'), COLORS))
  assert.ok(saidItem(['ban Anna', 'Bananas!'], fruit('banana'), FRUITS))
  assert.ok(saidItem(['pine apple'], fruit('pineapple'), FRUITS))
  assert.ok(!saidItem(['pine apple'], fruit('apple'), FRUITS))
  assert.ok(!saidItem(['lemon'], fruit('watermelon'), FRUITS))
  assert.ok(!saidItem([''], fruit('apple'), FRUITS))
  assert.ok(!saidItem([], color('red'), COLORS))
})

test('a rhyme line passes when most of it was said', () => {
  const line = 'Apple, apple, round and red,'
  assert.equal(lineScore(['apple apple round and red'], line), 1)
  assert.ok(lineScore(['apple round and red'], line) >= LINE_PASS)
  assert.ok(lineScore(['apple'], line) < LINE_PASS)
  assert.equal(lineScore([], line), 0)
})

test('every grade has rhymes, and the rhyming words are in the rhyme', () => {
  for (const g of GRADES) assert.ok(rhymesFor(g).length >= 3, g)
  for (const r of RHYMES) for (const w of r.pairs.flat()) assert.match(r.lines.map((l) => l.text).join(' ').toLowerCase(), new RegExp(`\\b${w}\\b`), `${w} in ${r.title}`)
})

test('each rhyme is complete: a known group and teacher, an action and picture for every line, and words that really rhyme', () => {
  assert.equal(new Set(RHYMES.map((r) => r.id)).size, RHYMES.length)
  const sizes = Object.fromEntries(GROUPS.map((g) => [g.id, RHYMES.filter((r) => r.group === g.id).length]))
  assert.deepEqual(sizes, { letters: 5, animals: 5, counting: 5, nature: 5, habits: 5, action: 5, poems: 10 })
  const friends = new Set(['hana', 'mimi', 'riku', 'kai', 'sora'])
  for (const r of RHYMES) {
    assert.ok(friends.has(r.friend) && r.emoji, r.id)
    for (const l of r.lines) { assert.ok(ACTIONS[l.act], `${r.id}: ${l.act}`); assert.ok(l.pic && l.spoken, `${r.id}: ${l.text}`) }
    for (const [a, b] of r.pairs) assert.ok(SOUNDS.some((s) => s.includes(a) && s.includes(b)), `${a} and ${b}`)
  }
})

test('every action has something to ask the child and always gives a drawable pose', () => {
  for (const [id, a] of Object.entries(ACTIONS)) {
    assert.ok(a.cue && a.ms > 0 && a.frames.length > 1, id)
    for (const f of a.frames) for (const k of Object.keys(f)) assert.ok(k in REST, `${id}: ${k}`)
    for (let t = -10; t < a.ms * a.frames.length * 2; t += 37) {
      const p = poseAt(a, t)
      for (const v of Object.values(p).flat()) assert.ok(Number.isFinite(v), `${id} at ${t}`)
      assert.ok(!/NaN|undefined/.test(armPath(-1, p.l) + armPath(1, p.r)), id)
    }
  }
})

test('every rhyme line passes when said, also as speech to text may write it', () => {
  for (const r of RHYMES) for (const l of r.lines) { assert.equal(lineScore([l.text], l.text), 1, l.text); assert.equal(lineScore([''], l.text), 0, l.text); assert.ok(lineScore(['I like pizza'], l.text) < LINE_PASS, l.text) }
  for (const [heard, line] of [['ABC come along', 'A, B, C, come along,'], ['hijklm', 'H, I, J, K, L, M,'], ['1 2 touch your shoe', 'One, two, touch your shoe,'], ['12 touch your shoe', 'One, two, touch your shoe,'],
    ['9 10 count again', 'Nine, ten, count again!'], ['bah bah little sheep', 'Baa, baa, little sheep,'], ['per per softly say', 'Purr, purr, softly say,'], ['B says but like a bouncing ball', 'B says buh, like a bouncing ball,']]) assert.ok(lineScore([heard], line) >= LINE_PASS, heard)
})

test('the child voice uses a real child’s voice when there is one, and a higher voice otherwise', () => {
  const v = (name, lang = 'en-US') => ({ name, lang }), ana = v('Microsoft Ana Online (Natural) - English (United States)'), aria = v('Microsoft Aria Online (Natural) - English (United States)'), google = v('Google US English')
  assert.deepEqual(pickVoice([v('Hans', 'de-DE'), aria, ana], true), { voice: ana, lift: 0 })
  assert.equal(pickVoice([ana, aria], false).voice, aria)
  const young = pickVoice([v('Microsoft David'), google], true)
  assert.equal(young.voice, google); assert.ok(young.lift > 0)
  assert.equal(pickVoice([v('Microsoft David'), google], false).lift, 0)
  assert.equal(pickVoice([], true).voice, null)
})

test('every grade has the numbers 1 to 100 and every picture card; quizzes start with the easy ones', () => {
  for (const g of GRADES) {
    assert.deepEqual(deckCards('numbers', g).slice(0, 100).map((c) => c.number), Array.from({ length: 100 }, (_, i) => i + 1))
    assert.equal(deckCards('numbers', g).length, Number(g) >= 3 ? 110 : 100)
    for (const d of DECKS) {
      const cards = deckCards(d.id, g), groups = cardGroups(d.id, cards)
      assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, `${d.id} ${g}`)
      assert.deepEqual(groups.flatMap((x) => x.list), cards)
      assert.ok(groups.every((x) => cards[x.start] === x.list[0]))
    }
  }
  assert.deepEqual(cardGroups('numbers', deckCards('numbers', '5')).map((x) => x.name).slice(-3), ['81–90', '91–100', 'Big numbers'])
  for (const id of ['colors', 'fruits', 'vehicles', 'flowers', 'animals', 'pets', 'water', 'birds']) assert.ok(quizCards(id, '5').length > quizCards(id, 'K').length)
})

test('every picture card has an emoji or a drawing, a fact and, for quizzes, a riddle', () => {
  for (const c of [...FRUITS, ...VEHICLES, ...FLOWERS, ...ANIMALS, ...PETS, ...WATER_ANIMALS, ...BIRDS]) { assert.ok(c.emoji || new RegExp(`^  '?${c.id}'?: \\(\\) =>`, 'm').test(drawings), c.id); assert.ok(c.fact && c.clue, c.id); assert.ok(!c.clue.toLowerCase().split(/\W+/).includes(c.id), `${c.id} is given away`) }
  for (const c of COLORS) assert.match(c.hex, /^#[0-9a-f]{6}$/)
})

test('the teacher names each card', () => {
  assert.equal(teachLine('fruits', fruit('apple')), 'This is an apple. Now you say it: apple!')
  assert.equal(teachLine('fruits', fruit('grapes')), 'These are grapes. Now you say it: grapes!')
})

test('quizzes have one right answer among different choices, with no repeated question', () => {
  for (const g of GRADES) for (const { id } of TOPICS) for (let seed = 1; seed <= 40; seed++) {
    const quiz = makeQuiz(id, g, random(seed * 977))
    assert.equal(quiz.length, quizLength(g), `${id} ${g}`)
    assert.equal(new Set(quiz.map((q) => `${q.text}|${q.answer.id}`)).size, quiz.length)
    for (const q of quiz) {
      const ids = q.options.map((o) => o.id)
      assert.equal(new Set(ids).size, q.topic === 'habits' ? 2 : g === 'K' || g === '1' ? 3 : 4, `${id} ${g}: ${q.text} ${ids}`)
      assert.equal(ids.filter((x) => x === q.answer.id).length, 1)
      for (const o of q.options) if (o.id !== q.answer.id && o.family) assert.notEqual(o.family, q.answer.family, `${o.name} looks like ${q.answer.name}`)
      assert.ok(saidItem([q.answer.name], q.answer, q.options))
      for (const o of q.options) if (o.id !== q.answer.id) assert.ok(!saidItem([o.name], q.answer, q.options), `${o.name} for ${q.answer.name}`)
      if (q.topic === 'rhymes') for (const o of q.options) if (o.id !== q.answer.id) assert.ok(!SOUNDS.some((s) => s.includes(o.id) && s.includes(q.show.text)), `${o.id} also rhymes with ${q.show.text}`)
      if (q.show.kind === 'sum') {
        const [a, sign, b] = q.show.text.split(' ')
        assert.equal(q.answer.number, { '+': +a + +b, '−': a - b, '×': a * b, '÷': a / b }[sign], q.show.text)
      }
      if (q.show.kind === 'count') assert.equal(q.answer.number, q.show.n)
    }
  }
})

test('letters are heard by name, by word and the way speech to text writes them', () => {
  assert.equal(BIG_LETTERS.map((c) => c.name).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  assert.equal(SMALL_LETTERS.map((c) => c.name).join(''), 'abcdefghijklmnopqrstuvwxyz')
  for (const [heard, l] of [['letter b', 'b'], ['bee', 'b'], ['B is for ball', 'b'], ['sea', 'c'], ['double you', 'w'], ['Why?', 'y'], ['letter A', 'a'], ['apple', 'a'], ['eye', 'i'], ['letter zed', 'z'], ['this is a B', 'b']])
    for (const c of BIG_LETTERS) assert.equal(saidItem([heard], c, BIG_LETTERS), c.letter === l, `${heard} on ${c.name}`)
  assert.equal(aloud('This is small letter a. Letter a is for apple.'), 'This is small letter A. Letter A is for apple.')
})

test('habits are sorted into good and bad, and answers in a child’s words count', () => {
  for (const kind of ['good', 'bad']) assert.ok(HABITS.filter((h) => h.habit === kind).length >= 10)
  for (const h of HABITS) assert.ok(h.fact && h.doing && h.emoji && ACTIONS[h.act], h.id)
  const hands = HABITS.find((h) => h.id === 'hands')
  assert.ok(saidItem(['wash hands'], hands, HABITS)); assert.ok(!saidItem(['brush your teeth'], hands, HABITS))
  for (const q of makeQuiz('habits', '5', random(7))) {
    assert.equal(q.answer.id, q.card.habit)
    for (const [said, kind] of [['bad', 'bad'], ['that is good', 'good'], ['not good', 'bad'], ['yes', 'good']]) assert.equal(saidItem([said], q.answer, q.options), q.answer.id === kind, said)
  }
})

test('the 26 class lessons go through every card once and remember where the child stopped', () => {
  assert.equal(LESSONS, 26)
  for (const d of DECKS) assert.deepEqual(ALL_LESSONS.flatMap((l) => l.steps.filter((s) => s.deck.id === d.id).map((s) => s.card.id)), deckCards(d.id, 'K').map((c) => c.id), d.id)
  assert.deepEqual(ALL_LESSONS.flatMap((l) => l.rhymes), rhymesFor('K'))
  for (const l of ALL_LESSONS) { assert.ok(l.steps.length >= 10 && l.steps.length <= 18, `${l.id} ${l.steps.length}`); for (const s of l.steps) assert.ok(ACTIONS[s.card.act ?? s.deck.act], s.card.id) }
  assert.equal(nextLesson(undefined), 0)
  assert.equal(nextLesson({ learned: { class: ['lesson-a', 'lesson-b'] } }), 2)
  assert.equal(nextLesson({ learned: { class: ALL_LESSONS.map((l) => l.id) } }), 0)
})

test('the guessing game stays in range and its hints close in on the number', () => {
  for (const g of GRADES) for (let seed = 1; seed < 50; seed++) { const n = newSecret(g, random(seed * 31)); assert.ok(n >= 1 && n <= guessMax(g)) }
  assert.deepEqual(judgeGuess(4, 7, 1, 10), { won: false, low: 5, high: 10, hint: 'My number is bigger than four.' })
  assert.deepEqual(judgeGuess(9, 7, 5, 10), { won: false, low: 5, high: 8, hint: 'My number is smaller than nine.' })
  assert.ok(judgeGuess(7, 7, 5, 8).won)
  assert.equal(judgeGuess(2, 7, 5, 8).low, 5) // a guess outside the range never widens it
})

test('a star is earned once for each new thing, and the best score is kept', () => {
  let k = learn(undefined, 'colors', 'red')
  k = learn(k, 'colors', 'red')
  k = learn(k, 'fruits', 'apple')
  assert.equal(k.stars, 2)
  k = saveScore(saveScore(k, 'colors', 4, 5), 'colors', 2, 5)
  assert.deepEqual(k.best.colors, { right: 4, total: 5 })
})

test('a tutor answer is turned into plain sentences to read aloud', () => {
  assert.equal(plainSpeech('## Seeds\n- **Fruits** have seeds.\n- $2 \\times 3$ is six!'), 'Seeds Fruits have seeds. 2 times 3 is six!')
  assert.deepEqual(sentences('Hi there! It is 3.5 miles. Bye'), ['Hi there!', 'It is 3.5 miles.', 'Bye'])
  assert.deepEqual(sentences(''), [])
})
