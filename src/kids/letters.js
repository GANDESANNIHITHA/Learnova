// The alphabet, as big and small letter cards: [letter, word, picture, another word, other ways speech to text may write the letter].
const ROWS = [
  ['a', 'apple', '🍎', 'ant', 'hey eh ay'], ['b', 'ball', '⚽', 'bus', 'be bee'], ['c', 'cat', '🐱', 'car', 'see sea si'], ['d', 'dog', '🐶', 'duck', 'dee di'],
  ['e', 'elephant', '🐘', 'egg', 'ee'], ['f', 'fish', '🐟', 'frog', 'ef eff'], ['g', 'goat', '🐐', 'grapes', 'gee ji jee'], ['h', 'hat', '🎩', 'house', 'aitch age each'],
  ['i', 'ice cream', '🍦', 'island', 'eye ai'], ['j', 'juice', '🧃', 'jam', 'jay je'], ['k', 'kite', '🪁', 'key', 'kay okay ok'], ['l', 'lion', '🦁', 'leaf', 'el ell'],
  ['m', 'monkey', '🐵', 'moon', 'em am'], ['n', 'nose', '👃', 'nest', 'en an'], ['o', 'octopus', '🐙', 'orange', 'oh owe'], ['p', 'parrot', '🦜', 'pig', 'pee pea'],
  ['q', 'queen', '👸', 'quilt', 'queue cue'], ['r', 'rabbit', '🐰', 'ring', 'are our ar'], ['s', 'sun', '☀️', 'star', 'ess es as'], ['t', 'tiger', '🐯', 'train', 'tea tee'],
  ['u', 'umbrella', '☂️', 'up', 'you yu'], ['v', 'van', '🚐', 'violin', 'vee we'], ['w', 'watermelon', '🍉', 'wheel', 'double-you double-u'], ['x', 'fox', '🦊', 'box', 'ex axe'],
  ['y', 'yo-yo', '🪀', 'yellow', 'why'], ['z', 'zebra', '🦓', 'zoo', 'zee zed'],
]
// Letters that can make the same sound are never offered together ("Which letter does cat start with?").
const SAME_SOUND = { c: 'k', k: 'k', q: 'k', g: 'j', j: 'j', e: 'e', x: 'e' }

const card = (big) => ([letter, word, emoji, word2, also]) => {
  const name = big ? letter.toUpperCase() : letter
  return { id: name, letter, big, name, word, emoji, family: SAME_SOUND[letter] ?? letter, also: [word, ...also.split(' ').map((w) => w.replace('-', ' '))],
    little: letter === 'a' || letter === 'i', // "a" and "I" are also little words in a sentence
    fact: `${letter === 'x' ? `Letter X comes at the end of ${word} and ${word2}.` : `Letter ${letter.toUpperCase()} starts the words ${word} and ${word2}.`} Big letter ${letter.toUpperCase()} and small letter ${letter} are the same letter.` }
}
export const BIG_LETTERS = ROWS.map(card(true))
export const SMALL_LETTERS = ROWS.map(card(false))
