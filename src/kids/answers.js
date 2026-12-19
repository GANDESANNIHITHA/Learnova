// Checks what a child said. Speech to text gives a few guesses for each go, and any of them may be right.
import { numberWords } from './content.js'

const clean = (s) => ` ${String(s ?? '').toLowerCase().replace(/[‘’']/g, '').replace(/-/g, ' ').replace(/(\d),(?=\d{3})/g, '$1').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim()} `

const SMALL = new Map(Array.from({ length: 20 }, (_, i) => [numberWords(i), i]))
const TENS = new Map([20, 30, 40, 50, 60, 70, 80, 90].map((n) => [numberWords(n), n]))
// Number words speech to text often writes another way. Used only for a short answer, as "to" and "for" are also everyday words.
const SOUNDS_LIKE = new Map(Object.entries({ won: 1, to: 2, too: 2, tree: 3, free: 3, for: 4, fore: 4, fife: 5, sicks: 6, ate: 8, tin: 10 }))

// The number a child said: "seven", "is it 7?", "twenty one", "1,250". null when there isn't one.
export function parseNumber(text) {
  const words = clean(text).trim().split(' ').filter(Boolean)
  let total = 0, part = 0, found = null, prev = ''
  const close = () => { if (prev) { found = total + part; total = 0; part = 0; prev = '' } }
  for (const w of words) {
    if (/^\d+$/.test(w)) {
      const n = Number(w)
      // "20 1" and "100 5" are one number; "7 8" are two.
      if (prev === 'big' || (prev === 'digits' && part % 10 ** w.length === 0 && part >= 10)) part += n
      else { close(); part = n }
      prev = 'digits'
    } else if (TENS.has(w)) { if (prev && prev !== 'big') close(); part += TENS.get(w); prev = 'tens' }
    else if (SMALL.has(w)) { if ((prev === 'tens' && SMALL.get(w) > 9) || prev === 'small' || (prev === 'digits')) close(); part += SMALL.get(w); prev = 'small' }
    else if (w === 'hundred') { part = (part || 1) * 100; prev = 'big' }
    else if (w === 'thousand') { total += (part || 1) * 1000; part = 0; prev = 'big' }
    else if (w === 'and' && prev === 'big') continue
    else close()
  }
  close()
  if (found === null && words.length <= 3) found = SOUNDS_LIKE.get(words.at(-1)) ?? null
  return found
}

// One letter different in a longer word is fine: children (and microphones) are still learning.
function nearly(a, b) {
  if (a === b) return true
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false
  let i = 0, j = 0, off = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++off > 1) return false
    if (a.length >= b.length) i++
    if (b.length >= a.length) j++
  }
  return off + (a.length - i) + (b.length - j) <= 1
}
function says(heard, phrase) {
  const p = clean(phrase)
  if (heard.includes(p)) return true
  return !p.trim().includes(' ') && heard.trim().split(' ').some((w) => nearly(w, p.trim()) || (p.length > 4 && w === `${p.trim()}s`))
}
// The length of the longest name of this item that was said, or 0.
const spoken = (heard, item) => Math.max(0, ...[item.name, ...(item.also ?? [])].filter((n) => says(heard, n)).map((n) => n.length))

// Did they say this item? `others`: the other possible answers, so "pineapple" is not taken as "apple".
export function saidItem(guesses, item, others = []) {
  if (item.number !== undefined) return guesses.some((g) => parseNumber(g) === item.number)
  const rivals = others.filter((o) => o.name !== item.name)
  // A habit is a whole phrase: most of its words are enough.
  if (item.habit) return guesses.some((g) => { const mine = lineScore([g], item.name); return mine >= LINE_PASS && !rivals.some((o) => lineScore([g], o.name) > mine) })
  return guesses.some((g) => {
    const heard = clean(g), mine = spoken(heard, item)
    // "a" and "I" are also little words, so as letters they only count when no other letter was said.
    return mine > 0 && !rivals.some((o) => { const other = spoken(heard, o); return other > mine || (item.little && other === mine) })
  })
}

// Sounds that speech to text rarely writes the way the rhyme does: nice to hear, never needed.
const NOISES = new Set(['baa', 'purr', 'quack', 'buzz', 'whoosh', 'buh', 'mmm', 'sss', 'tuh', 'pitter', 'patter'])
// Speech to text may write "one two" as "1 2" or "12", and "A, B, C" as "ABC": take those apart again.
function lineWords(heard, want) {
  const letters = want.filter((w) => w.length === 1).length >= 3
  return clean(heard).trim().split(' ').flatMap((w) => {
    if (/^\d{1,4}$/.test(w)) { const whole = numberWords(Number(w)); return want.includes(whole) ? [whole] : [...w].map((d) => numberWords(Number(d))) }
    return letters && w.length > 1 && 'abcdefghijklmnopqrstuvwxyz'.includes(w) ? [...w] : [w]
  })
}
// How much of a rhyme's line was said (0 to 1), in any order: singing along matters more than every little word.
export function lineScore(guesses, line) {
  const all = clean(line).trim().split(' '), want = all.filter((w) => !NOISES.has(w))
  return Math.max(0, ...guesses.map((g) => {
    const heard = lineWords(g, all)
    let hits = 0
    for (const w of want) { const i = heard.findIndex((h) => nearly(h, w)); if (i >= 0) { hits++; heard.splice(i, 1) } }
    return hits / want.length
  }))
}
export const LINE_PASS = 0.6

// A tutor answer as plain words, so it can be read aloud.
export function plainSpeech(text) {
  return String(text ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\\times/g, ' times ').replace(/\\div/g, ' divided by ').replace(/\\[a-z]+/g, ' ').replace(/[*_`#>$|{}\\]/g, '')
    .replace(/^\s*[-•]\s+/gm, '').replace(/\s+/g, ' ').trim()
}
export const sentences = (text) => text.replace(/([.!?])\s+/g, '$1\n').split('\n').filter(Boolean)
