// The kindergarten class: 26 short lessons, one for each letter. Together they go through every card once, easy ones first.
import { DECKS, deckCards, rhymesFor } from './content.js'
import { BIG_LETTERS } from './letters.js'

export const LESSONS = BIG_LETTERS.length
// The share of a list that belongs to lesson `i`. `early` (0 to 1) moves the short lists apart, so every lesson is about as long.
const share = (list, i, early) => list.slice(...[i, i + 1].map((n) => Math.floor((n * list.length) / LESSONS + early)))

export function classLesson(i) {
  const { letter, word, emoji } = BIG_LETTERS[i]
  return { id: `lesson-${letter}`, number: i + 1, title: `${letter.toUpperCase()}${letter}`, word, emoji,
    steps: DECKS.flatMap((deck, n) => share(deckCards(deck.id, 'K'), i, n / DECKS.length).map((card) => ({ deck, card }))), rhymes: share(rhymesFor('K'), i, 0.9) }
}
export const ALL_LESSONS = Array.from({ length: LESSONS }, (_, i) => classLesson(i))
// The first lesson not finished yet; after the last one, the first again.
export const nextLesson = (kids) => Math.max(0, ALL_LESSONS.findIndex((l) => !kids?.learned?.class?.includes(l.id)))
