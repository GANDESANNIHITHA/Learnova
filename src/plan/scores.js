// Reads scores from a CSV with a header row: subject, topic, score, max, date (only score is required).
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
    const raw = get('score'), frac = /^([\d.]+)\s*\/\s*([\d.]+)$/.exec(raw)
    const score = Number(frac ? frac[1] : raw.replace('%', ''))
    const max = frac ? Number(frac[2]) : raw.endsWith('%') ? 100 : Number(get('max') || 100)
    const subject = get('subject') || defaultSubject
    if (raw === '' || !Number.isFinite(score) || !(max > 0) || score < 0 || score > max || !subject) { skipped++; continue }
    list.push({ subject, topic: get('topic'), score, max, date: /^\d{4}-\d\d-\d\d$/.test(get('date')) ? get('date') : '' })
  }
  return { list, skipped }
}
