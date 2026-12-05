// Assignments: what's due, what to work on first tonight, and how big projects break into steps.
// Pure functions: no network, no storage. Dates are 'YYYY-MM-DD' in the student's own time zone.
import { addDays, daysBetween, toDate, weekday } from './dates.js'

export const KINDS = { homework: 'Homework', test: 'Test', quiz: 'Quiz', project: 'Project', essay: 'Essay', presentation: 'Presentation', reading: 'Reading', other: 'Other' }
export const DIFFICULTY = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
const BIG = new Set(['project', 'essay', 'presentation'])
export const isBig = (a) => BIG.has(a.kind)

/* ---- reading what students type or paste ---- */
const KIND_WORDS = [
  ['project', /\b(projects?|science fair|lab report|poster)\b/i],
  ['essay', /\b(essays?|papers?|reports?|book report|research paper)\b/i],
  ['presentation', /\b(presentations?|speech|slides|slideshow)\b/i],
  ['test', /\b(tests?|exams?|midterms?|finals?)\b/i],
  ['quiz', /\b(quiz|quizzes)\b/i],
  ['reading', /\b(read|reading|chapters?)\b/i],
  ['homework', /\b(homework|hw|worksheets?|problems?|exercises?|assignment|practice set)\b/i],
]
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const pad = (n) => String(n).padStart(2, '0')

// The next date for a month and day, this year or next.
function nextDate(month, day, today) {
  const year = Number(today.slice(0, 4))
  const key = `${year}-${pad(month)}-${pad(day)}`
  return key >= addDays(today, -30) ? key : `${year + 1}-${pad(month)}-${pad(day)}`
}
// Finds a due date in text such as "tomorrow", "Friday", "next Monday", "12/15", "Dec 15" or "in 3 days".
export function findDue(text, today) {
  const t = text.toLowerCase()
  let m
  if (/\b(today|tonight)\b/.test(t)) return { due: today, match: /\b(due\s+|by\s+)?(today|tonight)\b/i }
  if (/\btomorrow\b/.test(t)) return { due: addDays(today, 1), match: /\b(due\s+|by\s+|on\s+)?tomorrow\b/i }
  if ((m = /\bin (\d{1,2}) days?\b/.exec(t))) return { due: addDays(today, Number(m[1])), match: /\b(due\s+)?in \d{1,2} days?\b/i }
  if ((m = /\b(\d{4})-(\d\d)-(\d\d)\b/.exec(t))) return { due: m[0], match: /\b(due\s+|by\s+|on\s+)?\d{4}-\d\d-\d\d\b/i }
  if ((m = /\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/.exec(t)) && Number(m[1]) <= 12 && Number(m[2]) <= 31) return { due: nextDate(Number(m[1]), Number(m[2]), today), match: /\b(due\s+|by\s+|on\s+)?\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/i }
  if ((m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/.exec(t))) return { due: nextDate(MONTHS.indexOf(m[1].slice(0, 3)) + 1, Number(m[2]), today), match: /\b(due\s+|by\s+|on\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(st|nd|rd|th)?\b/i }
  if ((m = /\b(next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(day|sday|nesday|rsday|urday)?\b/.exec(t))) {
    const target = DAYS.findIndex((d) => d.startsWith(m[2].slice(0, 3)))
    let ahead = (target - weekday(today) + 7) % 7
    if (m[1] && ahead <= 1) ahead += 7 // "next Monday" said on a Sunday or Monday means the week after
    return { due: addDays(today, ahead), match: /\b(due\s+|by\s+|on\s+|this\s+)?(next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(day|sday|nesday|rsday|urday)?\b/i }
  }
  return { due: null, match: null }
}

// Matches a word like "math" or "history" to the student's own class names.
const ALIASES = [
  [/\b(math|maths|algebra|geometry|calculus|pre-?algebra|statistics|precalc)\b/i, /math|algebra|geometry|calculus|statistic/i],
  [/\b(science|bio|biology|chem|chemistry|physics|earth science|life science|physical science)\b/i, /^(?!computer).*(science|biology|chemistry|physics)/i],
  [/\b(history|social studies|civics|government|geography|economics)\b/i, /history|social studies|government|civics|economics/i],
  [/\b(english|ela|reading|writing|literature|grammar|spelling)\b/i, /english|language arts|reading/i],
  [/\b(spanish|french|german|chinese|language)\b/i, /language|spanish|french|german|chinese/i],
  [/\b(computer|coding|programming|cs)\b/i, /computer/i],
]
export function matchClass(text, classes) {
  const t = text.toLowerCase()
  const exact = [...classes].sort((a, b) => b.length - a.length).find((c) => t.includes(c.toLowerCase()))
  if (exact) return exact
  for (const [said, name] of ALIASES) {
    const m = said.exec(text)
    if (!m) continue
    const specific = classes.find((c) => c.toLowerCase().includes(m[1].toLowerCase()))
    return specific ?? classes.find((c) => name.test(c)) ?? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()
  }
  return ''
}

const tidy = (s) => s.replace(/\s+/g, ' ').replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '').replace(/\b(due|by|on)\s*$/i, '').trim()
const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

// One assignment from a line such as "a science test Friday". `due` is null when no date was found.
export function parseLine(line, today, classes = []) {
  const { due, match } = findDue(line, today)
  const kind = KIND_WORDS.find(([, re]) => re.test(line))?.[0] ?? 'homework'
  const minutes = Number(/\b(\d{1,3})\s*(?:min|mins|minutes)\b/i.exec(line)?.[1]) || null
  const difficulty = /\b(hard|difficult|tough)\b/i.test(line) ? 'hard' : /\b(easy|quick|short)\b/i.test(line) ? 'easy' : 'medium'
  const title = capital(tidy(line.replace(match ?? /$^/, '').replace(/\(?\b\d{1,3}\s*(min|mins|minutes)\b\)?/i, '').replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/^(a|an|the|my)\s+/i, '')))
  return { cls: matchClass(line, classes), title: title || KINDS[kind], kind, due, difficulty, minutes }
}

// Several assignments from pasted text: one per line, or separated by commas, semicolons or "and".
export function parsePasted(text, today, classes = []) {
  return text.split(/\r?\n|;/)
    .flatMap((line) => line.split(/,\s*(?:and\s+)?|\s+and\s+(?=(?:a|an|the|my)\s)/i))
    .map((l) => l.trim()).filter((l) => /[a-z]{3}/i.test(l))
    .map((l) => parseLine(l, today, classes))
}

/* ---- what's due ---- */
export function dueGroup(due, today) {
  const d = daysBetween(today, due)
  return d < 0 ? 'overdue' : d === 0 ? 'today' : d === 1 ? 'tomorrow' : d <= 7 ? 'week' : 'later'
}
export const GROUPS = { overdue: 'Overdue', today: 'Due today', tomorrow: 'Due tomorrow', week: 'This week', later: 'Later' }
// For use after "due": "due tomorrow", "due Monday".
export const dueText = (due, today) => dueLabel(due, today).replace(/^(Today|Tomorrow|Yesterday)/, (w) => w.toLowerCase())
export function dueLabel(due, today) {
  const d = daysBetween(today, due), date = toDate(due)
  if (d === 0) return 'Today'
  if (d === 1) return 'Tomorrow'
  if (d === -1) return 'Yesterday (overdue)'
  if (d < 0) return `${date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} (overdue)`
  if (d < 7) return date.toLocaleDateString(undefined, { weekday: 'long' })
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}
// Not done, soonest first. `view`: 'today' (overdue, today, tomorrow), 'week' (the next 7 days) or 'all'.
export function dueList(assignments, today, view = 'week') {
  const keep = { today: ['overdue', 'today', 'tomorrow'], week: ['overdue', 'today', 'tomorrow', 'week'], all: Object.keys(GROUPS) }[view]
  return assignments.filter((a) => !a.done && keep.includes(dueGroup(a.due, today))).sort((a, b) => a.due.localeCompare(b.due) || rank(b) - rank(a))
}
const rank = (a) => ({ hard: 3, medium: 2, easy: 1 })[a.difficulty] ?? 2

/* ---- big projects: milestones and one next action ---- */
const STEPS = {
  project: [['Outline', 'Outline'], ['Research', 'Research'], ['Build or draft', 'Build or draft'], ['Review and finish', 'Review and finish']],
  essay: [['Research', 'Research'], ['Outline', 'Outline'], ['Draft', 'Write a draft of'], ['Review', 'Revise and proofread']],
  presentation: [['Research', 'Research'], ['Outline', 'Outline'], ['Slides', 'Make the slides for'], ['Practice', 'Practice presenting']],
  fair: [['Question and hypothesis', 'Write the question and hypothesis for'], ['Experiment', 'Run the experiment for'], ['Results', 'Record the results of'], ['Display board', 'Make the display board for']],
}
// Spreads the steps evenly from today to the due date, the last one on the due date.
export function milestones(a, today) {
  const steps = /science fair/i.test(a.title) ? STEPS.fair : STEPS[a.kind] ?? STEPS.project
  const span = Math.max(0, daysBetween(today, a.due))
  return steps.map(([name, verb], i) => ({ name, verb, due: i === steps.length - 1 ? a.due : addDays(today, Math.floor((span * (i + 1)) / steps.length)), done: false }))
}
const object = (a) => {
  const t = a.title.toLowerCase()
  return t.startsWith('the ') || t.startsWith('my ') ? t : `the ${t}`
}
// The one thing to do next for an assignment.
export function nextAction(a) {
  if (isBig(a)) {
    const step = (a.milestones ?? []).find((m) => !m.done)
    return step ? `${step.verb} ${object(a)}` : `Final check, then hand in ${object(a)}`
  }
  if (a.kind === 'test' || a.kind === 'quiz') return `Practice for ${object(a)}: quiz yourself on the main topics`
  if (a.kind === 'reading') return `Read: ${a.title}`
  return `Do ${object(a)}`
}

/* ---- tonight's plan ---- */
// How much each assignment matters tonight: due sooner and harder means more time.
function weight(a, today, carried) {
  const d = daysBetween(today, a.due)
  const soon = d <= 0 ? 5 : d === 1 ? 4 : d <= 3 ? 2 : d <= 7 ? 1 : d <= 14 ? 0.5 : 0
  const hard = { easy: 0.8, medium: 1, hard: 1.25 }[a.difficulty] ?? 1
  return soon * hard * (carried.has(a.id) ? 1.5 : 1)
}
// Shares the student's minutes in 5-minute blocks, soonest and hardest first; each item gets at least one block if there's room.
// Returns { items: [{ id, minutes, action }], left: minutes not needed, later: assignments still to pick up tomorrow }.
export function planTonight(assignments, today, minutes, { carried = [] } = {}) {
  const back = new Set(carried)
  const open = assignments.filter((a) => !a.done && weight(a, today, back) > 0)
    .map((a) => ({ a, w: weight(a, today, back), cap: a.minutes && !isBig(a) ? Math.ceil(a.minutes / 5) : Infinity }))
    .sort((x, y) => y.w - x.w || x.a.due.localeCompare(y.a.due))
  let blocks = Math.max(0, Math.floor((Number(minutes) || 0) / 5))
  const got = new Map(open.map((o) => [o.a.id, 0]))
  for (const o of open) if (blocks > 0) { got.set(o.a.id, 1); blocks-- } // everyone urgent gets started
  while (blocks > 0) {
    const room = open.filter((o) => got.get(o.a.id) > 0 && got.get(o.a.id) < o.cap)
    if (!room.length) break
    const total = room.reduce((n, o) => n + o.w, 0)
    // largest share still owed gets the next block
    const next = room.map((o) => ({ o, owed: (o.w / total) * (blocks + room.reduce((n, r) => n + got.get(r.a.id), 0)) - got.get(o.a.id) }))
      .sort((x, y) => y.owed - x.owed || y.o.w - x.o.w)[0].o
    got.set(next.a.id, got.get(next.a.id) + 1); blocks--
  }
  const items = open.filter((o) => got.get(o.a.id) > 0).map((o) => ({ id: o.a.id, minutes: got.get(o.a.id) * 5, action: nextAction(o.a) }))
  const later = open.filter((o) => !got.get(o.a.id) || (o.cap !== Infinity && got.get(o.a.id) < o.cap) || isBig(o.a)).map((o) => o.a)
  return { items, left: blocks * 5, later }
}

// Assignments from an earlier day's plan that weren't marked done: they move to the top of tonight's plan.
export function missedFromLast(log, assignments, today) {
  if (!log?.date || log.date >= today) return []
  const done = new Set(log.done ?? [])
  return (log.items ?? []).filter((i) => !done.has(i.id)).map((i) => assignments.find((a) => a.id === i.id)).filter((a) => a && !a.done)
}

/* ---- directions and rubrics ---- */
// A checklist from a pasted rubric or set of directions: one item per line or bullet, without points or headers.
export function rubricChecklist(text) {
  const seen = new Set()
  return text.split(/\r?\n|•/)
    .map((l) => l.split(/\t|\s\|\s|\|/).map((c) => c.trim()).filter(Boolean)[0] ?? '')
    .map((l) => l.replace(/^\s*(?:[-*–]|\(?\d+[.)]|\(?[a-z][.)])\s+/i, '').replace(/\s*[(\[]?\d+\s*(?:pts?|points?|marks?)[)\]]?\s*$/i, '').replace(/[:\s]+$/, '').trim())
    .filter((l) => l.length > 3 && !/^(criteria|criterion|category|points?|score|rubric|total|excellent|good|fair|poor|needs improvement)$/i.test(l))
    .filter((l) => { const k = l.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .slice(0, 20).map((text) => ({ text, done: false }))
}

/* ---- after an absence ---- */
// Missed work, spread one item a day from the day after tomorrow, each marked to confirm with the teacher.
export function catchUpPlan(missed, today) {
  return missed.map((m, i) => ({ ...m, due: m.due ?? addDays(today, 2 + i), confirm: !m.due }))
}
// A short, polite message to a teacher asking which missed assignments are required and when they're due.
export function teacherMessage({ cls, from, to, items, name = '' }) {
  const fmt = (k) => toDate(k).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) // written for a US teacher
  const when = !to || to === from ? `on ${fmt(from)}` : `from ${fmt(from)} to ${fmt(to)}`
  const list = items.length ? `\n\nHere is what I think I missed:\n${items.map((i) => `- ${i.title}`).join('\n')}` : ''
  return `Dear ${cls ? `${cls} teacher` : 'teacher'},\n\nI was absent ${when}, and I want to catch up. Could you tell me which assignments from those days are required, and when they are due? If any are already late, can I still turn them in?${list}\n\nIs there anything else I should do, such as notes to copy or a quiz to make up?\n\nThank you,\n${name || '[your name]'}`
}

/* ---- questions for the tutor ---- */
// `problem`: the question the student is stuck on, in their own words (optional).
export const stuckPrompt = (a, problem = '') => `I'm stuck on my ${a.cls ? `${a.cls} ` : ''}${KINDS[a.kind].toLowerCase()}: "${a.title}".${problem.trim() ? ` The problem is: ${problem.trim()}` : ''} Explain only the first step, with a hint, then ask me to try the next step myself. Don't give me the full answer yet: wait for my try.`
export const directionsPrompt = (a, text) => `Here are the directions for my ${a.cls ? `${a.cls} ` : ''}${KINDS[a.kind].toLowerCase()} "${a.title}":\n\n${text.trim()}\n\nExplain what I have to do in plain language, as short numbered steps. If there is a rubric, turn it into a checklist. Then give me a hint for the first step and let me try it before you explain more. Don't do the assignment for me.`
export const testPrompt = (a) => `Quiz me for my ${a.cls ? `${a.cls} ` : ''}${KINDS[a.kind].toLowerCase()} "${a.title}", one question at a time. After each answer, tell me if I was right and explain briefly. Start easy, then get harder.`

/* ---- "I'm behind. Where do I start?" ---- */
// About how long each kind of work takes, when the student hasn't said.
export const ESTIMATE = { homework: 30, reading: 20, quiz: 20, test: 45, project: 60, essay: 60, presentation: 45, other: 30 }
export const estimate = (a) => Number(a.minutes) || ESTIMATE[a.kind] || 30

// A day-by-day catch-up plan that fits the minutes the student has each day. Late work comes first, then the
// soonest deadline; work without a known due date goes after anything due in the next two days.
// Returns { days: [{ date, items: [{ id, title, cls, minutes, part }] }], items: [{ ...a, minutes, finish, late, tight }] }.
// `late`: already past its due date (ask if it can still be turned in); `tight`: the plan finishes after the due date.
export function catchUpSchedule(work, today, minutesPerDay, { maxDays = 14 } = {}) {
  const perDay = Math.max(10, Math.round(Number(minutesPerDay) || 0))
  const sortKey = (a) => (a.due ? (a.due < today ? `0${a.due}` : `1${a.due}`) : `1${addDays(today, 2)}~`)
  const queue = work.filter((a) => !a.done).map((a) => ({ ...a, left: estimate(a), minutes: estimate(a) })).sort((x, y) => sortKey(x).localeCompare(sortKey(y)))
  const days = [], finish = new Map()
  for (let d = 0; d < maxDays && queue.some((q) => q.left > 0); d++) {
    const date = addDays(today, d)
    let room = perDay
    const items = []
    for (const q of queue) {
      if (room < 5) break
      if (q.left <= 0) continue
      const take = Math.min(q.left, room)
      const total = q.minutes
      items.push({ id: q.id, title: q.title, cls: q.cls, minutes: take, part: take < total ? (q.left === total ? 'start' : take === q.left ? 'finish' : 'continue') : 'all' })
      q.left -= take; room -= take
      if (q.left <= 0) finish.set(q.id, date)
    }
    days.push({ date, items })
  }
  return {
    days,
    items: queue.map((q) => ({ ...q, finish: finish.get(q.id) ?? null, late: !!q.due && q.due < today, tight: !!q.due && q.due >= today && (finish.get(q.id) ?? '9999') > q.due })),
  }
}

/* ---- "I don't understand this." ---- */
// Finds the missing step first (it may be an earlier skill, like fractions before algebra), then a hint, then practice.
export const gapPrompt = (topic, cls = '') => `I don't understand this${cls ? ` in ${cls}` : ''}: ${topic.trim()}\n\nFirst, find the step I'm missing: ask me one quick question at a time to check what I already know. If the problem is an earlier skill (for example fractions before algebra), tell me, and start there. Then give me a hint, and one practice problem to try. Check my answer before you explain more.`
