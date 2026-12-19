// Kids Zone quizzes and the number guessing game. Pure functions: `rnd` can be fixed in the tests.
import { DECKS, cap, gradeNumber, numberWords, quizCards, rhymesFor, withArticle } from './content.js'
import { SOUNDS } from './rhymes.js'
import { HABITS } from './habits.js'
import { saidItem } from './answers.js'

const pick = (list, rnd) => list[Math.floor(rnd() * list.length)]
const between = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1))
export function shuffle(list, rnd = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const asNumber = (n) => ({ id: `n${n}`, number: n, name: numberWords(n) })
export const label = (option) => (option.number !== undefined ? option.number.toLocaleString('en-US') : option.name)

// Three answers for the youngest, four from Grade 2.
const choices = (grade) => (gradeNumber(grade) < 2 ? 3 : 4)
export const quizLength = (grade) => (gradeNumber(grade) < 2 ? 5 : 8)

function numberOptions(n, count, rnd) {
  const near = new Set([n])
  // Wrong answers a child could really give: one or two away, or ten away for bigger numbers.
  const steps = shuffle(n > 20 ? [-10, 10, -1, 1, 2, -2] : [-1, 1, 2, -2, 3], rnd)
  for (const s of steps) if (near.size < count && n + s >= 0) near.add(n + s)
  return shuffle([...near], rnd).map(asNumber)
}

// A sum or counting question at the child's grade.
function numberQuestion(grade, count, rnd) {
  const g = gradeNumber(grade)
  const make = (text, say, n, show) => ({ text, say, show, answer: asNumber(n), options: numberOptions(n, count, rnd) })
  if (g <= 2 && rnd() < 0.4) { // hear a number from 1 to 100 and find it
    const n = between(1, 100, rnd), text = `Which number is ${numberWords(n)}?`
    return make(text, text, n, { kind: 'word', text: numberWords(n) })
  }
  if (g === 0 || (g === 1 && rnd() < 0.3)) {
    const n = between(1, g ? 15 : 10, rnd), fruit = pick(quizCards('fruits', 'K'), rnd)
    return make('How many can you count?', 'How many can you count?', n, { kind: 'count', emoji: fruit.emoji, n })
  }
  const sum = (a, sign, word, b, n) => make(`${a} ${sign} ${b} = ?`, `What is ${numberWords(a)} ${word} ${numberWords(b)}?`, n, { kind: 'sum', text: `${a} ${sign} ${b}` })
  if (g <= 2) {
    const top = g === 1 ? 10 : 40, a = between(2, top, rnd), b = between(1, g === 1 ? 9 : 20, rnd)
    return rnd() < 0.5 || b > a ? sum(a, '+', 'plus', b, a + b) : sum(a, '−', 'minus', b, a - b)
  }
  const a = between(2, g === 3 ? 10 : 12, rnd), b = between(2, g === 5 ? 15 : 10, rnd)
  return rnd() < 0.6 ? sum(a, '×', 'times', b, a * b) : sum(a * b, '÷', 'divided by', b, a)
}

function rhymeQuestion(grade, count, rnd) {
  const pairs = rhymesFor(grade).flatMap((r) => r.pairs)
  const [a, b] = shuffle(pick(pairs, rnd), rnd)
  // Wrong answers must not rhyme with the question: skip words from any pair that shares its sound.
  const sound = (w) => SOUNDS.find((s) => s.includes(w))
  const others = shuffle([...new Set(pairs.flat())].filter((w) => w !== a && w !== b && !(sound(a) ?? []).includes(w) && !saidItem([w], { name: b })), rnd) // nor sound nearly the same as the answer
  const word = (w) => ({ id: w, name: w })
  return { text: `Which word rhymes with “${a}”?`, say: `Which word rhymes with ${a}?`, show: { kind: 'word', text: a },
    answer: word(b), options: shuffle([b, ...others.slice(0, count - 1)], rnd).map(word), sayOptions: true }
}

function cardQuestion(deckId, grade, count, rnd, used) {
  const cards = quizCards(deckId, grade), deck = DECKS.find((d) => d.id === deckId)
  const fresh = cards.filter((c) => !used.has(c.id))
  const answer = pick(fresh.length ? fresh : cards, rnd)
  const others = cards.filter((c) => c.id !== answer.id && !(c.family && c.family === answer.family))
  const options = shuffle([answer, ...shuffle(others, rnd).slice(0, count - 1)], rnd)
  // From Grade 2 some questions are riddles: the picture stays hidden.
  if (answer.clue && gradeNumber(grade) >= 2 && rnd() < 0.5) return { text: answer.clue, say: `${answer.clue} What am I?`, show: { kind: 'riddle' }, answer, options }
  return { text: deck.ask, say: deck.ask, show: { kind: 'card', card: answer }, answer, options }
}

// Match a big letter with its small one, or find the letter a word starts with.
function letterQuestion(deckId, grade, count, rnd) {
  const cards = quizCards(deckId, grade), big = deckId === 'big-letters', size = big ? 'big' : 'small'
  const starts = rnd() < 0.5, answer = pick(starts ? cards.filter((c) => c.letter !== 'x') : cards, rnd)
  const options = shuffle([answer, ...shuffle(cards.filter((c) => c.family !== answer.family), rnd).slice(0, count - 1)], rnd)
  if (starts) { const text = `Which ${size} letter does “${answer.word}” start with?`; return { text, say: text, show: { kind: 'card', card: { id: answer.word, emoji: answer.emoji } }, answer, options } }
  const other = big ? answer.letter : answer.letter.toUpperCase()
  return { text: `Find the ${size} letter for “${other}”.`, say: `Which ${size} letter is the same as this one?`, show: { kind: 'letter', text: other }, answer, options, sayOptions: false }
}
const GOOD = { id: 'good', name: 'good habit', said: 'a good habit', emoji: '👍', also: ['good', 'yes', 'right', 'thumbs up'] }
const BAD = { id: 'bad', name: 'bad habit', said: 'a bad habit', emoji: '👎', also: ['bad', 'bed', 'no', 'wrong', 'not good', 'not a good habit', 'thumbs down'] }
function habitQuestion(rnd, asked) {
  const c = pick(HABITS.filter((h) => !asked.has(`${h.doing}.`)), rnd)
  return { text: `${c.doing}.`, say: `${c.doing}.`, show: { kind: 'card', card: { id: c.id, emoji: c.emoji } }, card: c, answer: c.habit === 'good' ? GOOD : BAD, options: [GOOD, BAD], sayOptions: true }
}

export const TOPICS = [
  { id: 'big-letters', title: 'Big letters', emoji: '🔠', friend: 'sora' },
  { id: 'small-letters', title: 'Small letters', emoji: '🔡', friend: 'mimi' },
  { id: 'animals', title: 'Animals', emoji: '🦁', friend: 'riku' },
  { id: 'pets', title: 'Pet animals', emoji: '🐶', friend: 'mimi' },
  { id: 'water', title: 'Water animals', emoji: '🐬', friend: 'kai' },
  { id: 'birds', title: 'Birds', emoji: '🦜', friend: 'hana' },
  { id: 'habits', title: 'Good or bad habit', emoji: '👍', friend: 'sora' },
  { id: 'colors', title: 'Colors', emoji: '🎨', friend: 'mimi' },
  { id: 'fruits', title: 'Fruits', emoji: '🍓', friend: 'riku' },
  { id: 'numbers', title: 'Numbers', emoji: '🔢', friend: 'kai' },
  { id: 'vehicles', title: 'Vehicles', emoji: '🚗', friend: 'kai' },
  { id: 'flowers', title: 'Flowers', emoji: '🌷', friend: 'hana' },
  { id: 'rhymes', title: 'Rhyming words', emoji: '🎵', friend: 'hana' },
  { id: 'mix', title: 'Mix it up', emoji: '🎲', friend: 'sora' },
]
export function makeQuiz(topic, grade, rnd = Math.random) {
  const count = choices(grade), used = new Set(), asked = new Set(), list = []
  const kinds = topic === 'mix' ? shuffle(TOPICS.map((t) => t.id).filter((id) => id !== 'mix'), rnd) : [topic]
  for (let tries = 0; list.length < quizLength(grade) && tries < 200; tries++) {
    const kind = kinds[list.length % kinds.length]
    const q = kind === 'numbers' ? numberQuestion(grade, count, rnd) : kind === 'rhymes' ? rhymeQuestion(grade, count, rnd) : kind === 'habits' ? habitQuestion(rnd, asked)
      : kind.endsWith('-letters') ? letterQuestion(kind, grade, count, rnd) : cardQuestion(kind, grade, count, rnd, used)
    const key = `${q.text}|${q.answer.id}`
    if (asked.has(key)) continue
    asked.add(key).add(q.text); used.add(q.answer.id)
    list.push({ ...q, topic: kind })
  }
  return list
}
// What the teacher says after two misses.
export function reveal(q) {
  if (q.topic === 'habits') return `That is a ${q.answer.name}. ${q.card.fact}`
  if (q.answer.letter) return `It is letter ${q.answer.name}, ${q.answer.letter === 'x' ? 'at the end of' : 'as in'} ${q.answer.word}.`
  if (q.topic === 'colors') return `It is ${q.answer.name}, like ${q.answer.like}.`
  if (q.topic === 'rhymes') return `${cap(q.answer.name)} rhymes with ${q.show.text}.`
  if (q.topic === 'numbers') return `The answer is ${q.answer.name}.`
  return `It is ${withArticle(q.answer)}.`
}

// Guess my number: the biggest number grows with the grade.
export const GUESS_MAX = [10, 20, 50, 100, 500, 1000]
export const guessMax = (grade) => GUESS_MAX[gradeNumber(grade)]
export const newSecret = (grade, rnd = Math.random) => between(1, guessMax(grade), rnd)
// { won } or where the number still hides: { low, high, hint }.
export function judgeGuess(guess, secret, low, high) {
  if (guess === secret) return { won: true, low, high, hint: '' }
  return guess < secret
    ? { won: false, low: Math.max(low, guess + 1), high, hint: `My number is bigger than ${numberWords(guess)}.` }
    : { won: false, low, high: Math.min(high, guess - 1), hint: `My number is smaller than ${numberWords(guess)}.` }
}

// Saved with the student's data as `kids`: stars, what they have said correctly, and best quiz scores.
export const addStars = (kids = {}, n) => ({ ...kids, stars: (kids.stars ?? 0) + n })
export function learn(kids = {}, group, id) {
  const known = kids.learned?.[group] ?? []
  if (known.includes(id)) return kids
  return addStars({ ...kids, learned: { ...kids.learned, [group]: [...known, id] } }, 1)
}
export function saveScore(kids = {}, topic, right, total) {
  const best = kids.best?.[topic], better = !best || right / total > best.right / best.total
  return { ...kids, best: { ...kids.best, [topic]: better ? { right, total } : best } }
}
