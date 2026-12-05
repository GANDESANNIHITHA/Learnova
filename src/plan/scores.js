// Reads scores from a CSV with a header row: subject, topic, score, max, date (only score is required).
// US letter grades (the usual 4.0 scale): [letter, lowest percent, percent stored for the letter alone, grade points].
export const LETTERS = [
  ['A+', 97, 98, 4.0], ['A', 93, 95, 4.0], ['A-', 90, 91, 3.7], ['B+', 87, 88, 3.3], ['B', 83, 85, 3.0], ['B-', 80, 81, 2.7],
  ['C+', 77, 78, 2.3], ['C', 73, 75, 2.0], ['C-', 70, 71, 1.7], ['D+', 67, 68, 1.3], ['D', 63, 65, 1.0], ['D-', 60, 61, 0.7], ['F', 0, 50, 0],
]
const cleanLetter = (text) => String(text ?? '').trim().toUpperCase().replace(/[−–]/g, '-')
export const letterFor = (pct) => (LETTERS.find(([, min]) => pct >= min) ?? LETTERS.at(-1))[0]
export const percentFor = (letter) => LETTERS.find(([l]) => l === cleanLetter(letter))?.[2] ?? null
export const pointsFor = (letter) => LETTERS.find(([l]) => l === cleanLetter(letter))?.[3] ?? null
export const pct = (s) => (s.score / s.max) * 100
// A score's letter: the one entered, or the one its percent falls in.
export const gradeOf = (s) => s.grade ?? letterFor(pct(s))
// The average of all scores, as a percent, a letter and an approximate unweighted GPA.
export function average(scores) {
  if (!scores.length) return null
  const p = scores.reduce((n, s) => n + pct(s), 0) / scores.length
  const gpa = scores.reduce((n, s) => n + pointsFor(gradeOf(s)), 0) / scores.length
  return { pct: Math.round(p), letter: letterFor(p), gpa: Math.round(gpa * 10) / 10 }
}

function cells(line) {
  const out = []
  let cur = '', quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') quoted = false
      else cur += c
    } else if (c === '"') quoted = true
    else if (c === ',' || c === '\t' || c === ';') { out.push(cur.trim()); cur = '' }
    else cur += c
  }
  return [...out, cur.trim()]
}
const NAMES = {
  subject: ['subject', 'course'], topic: ['topic', 'chapter', 'unit'], score: ['score', 'marks', 'mark', 'points'],
  max: ['max', 'out of', 'total', 'max score', 'max marks'], date: ['date'],
}
export function readScores(text, defaultSubject = '') {
  const rows = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim()).map(cells)
  const head = (rows.shift() ?? []).map((h) => h.toLowerCase())
  const col = Object.fromEntries(Object.entries(NAMES).map(([k, names]) => [k, head.findIndex((h) => names.includes(h))]))
  if (col.score < 0) throw new Error('The first row must name the columns, including "score". Example: subject,topic,score,max,date')
  const list = []
  let skipped = 0
  for (const r of rows) {
    const get = (k) => (col[k] >= 0 ? r[col[k]] ?? '' : '')
    const raw = get('score'), frac = /^([\d.]+)\s*\/\s*([\d.]+)$/.exec(raw), letter = percentFor(raw)
    const score = letter ?? Number(frac ? frac[1] : raw.replace('%', ''))
    const max = letter != null ? 100 : frac ? Number(frac[2]) : raw.endsWith('%') ? 100 : Number(get('max') || 100)
    const subject = get('subject') || defaultSubject
    if (raw === '' || !Number.isFinite(score) || !(max > 0) || score < 0 || score > max || !subject) { skipped++; continue }
    list.push({ subject, topic: get('topic'), score, max, ...(letter != null ? { grade: cleanLetter(raw) } : {}), date: /^\d{4}-\d\d-\d\d$/.test(get('date')) ? get('date') : '' })
  }
  return { list, skipped }
}
