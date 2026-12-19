import { COLORS, FLOWERS, FRUITS, VEHICLES } from './cards.js'
import { ANIMALS, BIRDS, PETS, WATER_ANIMALS } from './animals.js'
import { HABITS } from './habits.js'
import { BIG_LETTERS, SMALL_LETTERS } from './letters.js'
import { RHYMES } from './rhymes.js'

// Kids Zone (Kindergarten to Grade 5): flash card decks and what the teachers say.

// Kindergarten is 0, Grade 5 is 5.
export const gradeNumber = (grade) => (grade === 'K' ? 0 : Math.min(5, Math.max(0, Number(grade) || 0)))

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
// 1250 -> "one thousand two hundred fifty" (0 to 999,999).
export function numberWords(n) {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ''}`
  return `${numberWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberWords(n % 1000)}` : ''}`
}

// Number cards: 1 to 100 for every grade, then bigger numbers to read from Grade 3.
const TO_100 = Array.from({ length: 100 }, (_, i) => i + 1)
const BIGGER = { 3: [200, 350, 425, 508, 619, 740, 872, 900, 999, 1000], 4: [1000, 1250, 2400, 3075, 4618, 5900, 7321, 8060, 9999, 10000],
  5: [10000, 12500, 20340, 36075, 48200, 50505, 75000, 99999, 100000, 250000] }
const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands']
export function placeValue(n) {
  return String(n).split('').reverse().map((d, i) => [Number(d), PLACES[i]]).filter(([d]) => d).reverse()
    .map(([d, place]) => `${d} ${d === 1 ? place.replace(/s$/, '') : place}`).join(', ')
}
const after = (n) => (n === 1 ? 'One comes first when we count.' : n <= 100 ? `${cap(numberWords(n))} comes after ${numberWords(n - 1)}.` : '')
const numberCard = (n) => ({ id: `n${n}`, number: n, name: numberWords(n), fact: `${after(n)}${n > 20 ? ` It has ${placeValue(n)}.` : ''}`.trim() })

export const cap = (s) => s[0].toUpperCase() + s.slice(1)
const VOWEL = /^[aeiou]/
export const withArticle = (f) => (f.id === 'grapes' ? 'grapes' : `${VOWEL.test(f.name) ? 'an' : 'a'} ${f.name}`)

// `act`: what the teacher does when a card has no action of its own (a key in actions.js).
export const DECKS = [
  { id: 'big-letters', group: 'letters', title: 'Big letters', cardsTitle: 'Big letters A to Z', emoji: '🔠', friend: 'sora', act: 'point', ask: 'Which letter is this?', cards: BIG_LETTERS },
  { id: 'small-letters', group: 'letters', title: 'Small letters', cardsTitle: 'Small letters a to z', emoji: '🔡', friend: 'mimi', act: 'point', ask: 'Which letter is this?', cards: SMALL_LETTERS },
  { id: 'numbers', group: 'letters', title: 'Numbers', cardsTitle: 'Number cards', emoji: '🔢', friend: 'kai', act: 'count', ask: 'What number is this?' },
  { id: 'animals', group: 'animals', title: 'Animals', cardsTitle: 'Animal cards', emoji: '🦁', friend: 'riku', act: 'march', ask: 'Which animal is this?', cards: ANIMALS },
  { id: 'pets', group: 'animals', title: 'Pet animals', cardsTitle: 'Pet animal cards', emoji: '🐶', friend: 'mimi', act: 'hug', ask: 'Which pet is this?', cards: PETS },
  { id: 'water', group: 'animals', title: 'Water animals', cardsTitle: 'Water animal cards', emoji: '🐬', friend: 'kai', act: 'swim', ask: 'Which water animal is this?', cards: WATER_ANIMALS },
  { id: 'birds', group: 'animals', title: 'Birds', cardsTitle: 'Bird cards', emoji: '🦜', friend: 'hana', act: 'fly', ask: 'Which bird is this?', cards: BIRDS },
  { id: 'colors', group: 'world', title: 'Colors', cardsTitle: 'Color cards', emoji: '🎨', friend: 'mimi', act: 'show', ask: 'What color is this?', cards: COLORS },
  { id: 'fruits', group: 'world', title: 'Fruits', cardsTitle: 'Fruit cards', emoji: '🍓', friend: 'riku', act: 'show', ask: 'Which fruit is this?', cards: FRUITS },
  { id: 'vehicles', group: 'world', title: 'Vehicles', cardsTitle: 'Vehicle cards', emoji: '🚗', friend: 'kai', act: 'run', ask: 'Which vehicle is this?', cards: VEHICLES },
  { id: 'flowers', group: 'world', title: 'Flowers', cardsTitle: 'Flower cards', emoji: '🌷', friend: 'hana', act: 'grow', ask: 'Which flower is this?', cards: FLOWERS },
  { id: 'habits', group: 'habits', title: 'Good and bad habits', cardsTitle: 'Habit cards', emoji: '🪥', friend: 'sora', act: 'show', ask: 'Which habit is this?', cards: HABITS },
]
// Every card in a deck, easy ones first. Number cards depend on the grade.
export function deckCards(deckId, grade) {
  if (deckId === 'numbers') return [...TO_100, ...(BIGGER[gradeNumber(grade)] ?? [])].map(numberCard)
  return DECKS.find((d) => d.id === deckId)?.cards ?? []
}
// The cards a quiz may ask about at this grade.
export const quizCards = (deckId, grade) => deckCards(deckId, grade).filter((c) => (c.from ?? 0) <= gradeNumber(grade))

// Cards are learned ten at a time.
export const GROUP = 10
export function cardGroups(deckId, cards) {
  return Array.from({ length: Math.ceil(cards.length / GROUP) }, (_, i) => {
    const list = cards.slice(i * GROUP, (i + 1) * GROUP), first = list[0].number, last = list.at(-1).number
    const name = list[0].letter ? `${list[0].name}–${list.at(-1).name}` : deckId !== 'numbers' ? `Set ${i + 1}` : last > 100 ? 'Big numbers' : `${first}–${last}`
    return { start: i * GROUP, list, name }
  })
}
// A card's name as it is read aloud: voices say "letter A" clearly, but "a" alone as "uh".
export const nameAloud = (card) => card.said ?? (card.letter ? `letter ${card.letter.toUpperCase()}` : card.name)
export const aloud = (text) => text.replace(/\b(letter) ([a-z])\b/gi, (_, word, l) => `${word} ${l.toUpperCase()}`)
// What the teacher says when a card comes up.
export function teachLine(deckId, card) {
  if (deckId === 'colors') return `This color is ${card.name}. ${cap(card.name)}, like ${card.like}. Now you say it: ${card.name}!`
  if (deckId === 'numbers') return `This number is ${card.name}. Now you say it: ${card.name}!`
  if (card.letter) return `This is ${card.big ? 'big' : 'small'} letter ${card.name}. ${card.letter === 'x' ? `Fox ends with letter ${card.name}` : `Letter ${card.name} is for ${card.word}`}. Now you say: letter ${card.name}!`
  if (card.habit) return `This is a ${card.habit} habit. ${card.doing}. ${card.fact} Now you say: ${card.name}!`
  if (card.says) return `This is ${withArticle(card)}. It says ${card.says}! Now you say it: ${card.name}!`
  return `${card.id === 'grapes' ? 'These are' : 'This is'} ${withArticle(card)}. Now you say it: ${card.name}!`
}

// Rhymes and poems are in rhymes.js.
export const rhymesFor = (grade) => { const g = gradeNumber(grade); return RHYMES.filter((r) => r.grades[0] <= g && g <= r.grades[1]) }

export const PRAISE = ['Fantastic!', 'You did it!', 'Super star!', 'Wow, brilliant!', 'Perfect!', 'Sugoi! That means amazing!', 'Hooray for you!']
export const TRY_AGAIN = ['So close! Try one more time.', 'Good try! Listen, then say it again.', 'Nice and brave! Have another go.']
