// Study tools: practice quizzes from the tutor, the student's own notes, and exam preparation.
// Rules only, kept apart from the screens so they can be tested. Everything is saved in the student's data in this browser.
import { addDays, daysBetween } from './plan/dates.js'

export const QUIZ_SIZES = [5, 10, 15]
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard']
export const MAX_NOTE = 20000 // characters in one note
export const NOTE_FOR_QUIZ = 4000 // the part of a note sent with "Quiz me" (the tutor takes 6000 characters a message)
const KEEP_RESULTS = 50

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

// The message for the tutor: "Quiz:" makes it answer with the quiz as JSON (see server/tutor.mjs).
// `test`: an admission test (Study tools › Test prep), so the questions are written in that test's style.
export function quizRequest({ subject = '', topic = '', count = 5, difficulty = 'Medium', notes = '', test = '' } = {}) {
  const n = QUIZ_SIZES.includes(Number(count)) ? Number(count) : 5
  const level = DIFFICULTIES.includes(difficulty) ? difficulty : 'Medium'
  const about = [clean(subject, 60), clean(topic, 200)].filter(Boolean).join(': ') || 'my subjects'
  const text = typeof notes === 'string' ? notes.trim().slice(0, NOTE_FOR_QUIZ) : ''
  const style = clean(test, 40)
  return `Quiz: ${n} multiple-choice questions${style ? ` in the style of the real ${style}` : ''}, ${level.toLowerCase()} difficulty, about ${about}.${text ? `\nAsk only about these notes of mine:\n"""\n${text}\n"""` : ''}`
}

// Reads the tutor's reply into { title, questions: [{ q, choices[4], answer, why }] }, or null if it isn't a usable quiz.
// Copes with a reply wrapped in a code fence or with words around the JSON.
export function parseQuiz(reply) {
  if (typeof reply !== 'string') return null
  const start = reply.indexOf('{'), end = reply.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  let raw
  try { raw = JSON.parse(reply.slice(start, end + 1)) } catch { return null }
  const questions = (Array.isArray(raw?.questions) ? raw.questions : []).map((x) => {
    const choices = Array.isArray(x?.choices) ? x.choices.map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c).trim() : '')) : []
    const answer = Number(x?.answer)
    if (typeof x?.q !== 'string' || !x.q.trim() || choices.length < 2 || choices.length > 6 || choices.some((c) => !c)) return null
    if (new Set(choices).size !== choices.length || !Number.isInteger(answer) || answer < 0 || answer >= choices.length) return null
    return { q: x.q.trim(), choices, answer, why: typeof x.why === 'string' ? x.why.trim() : '' }
  }).filter(Boolean).slice(0, 20)
  if (!questions.length) return null
  return { title: clean(raw.title, 100) || 'Practice quiz', questions }
}

// answers[i]: the choice picked for question i (or undefined).
export function scoreQuiz(questions, answers) {
  const right = questions.filter((q, i) => answers[i] === q.answer).length
  const total = questions.length
  return { right, total, pct: total ? Math.round((right / total) * 100) : 0 }
}
export function quizMessage(pct) {
  if (pct === 100) return 'Perfect score! 🌟'
  if (pct >= 80) return 'Great work! You know this well.'
  if (pct >= 60) return 'Good effort. Review the ones you missed.'
  return 'Keep practicing: read the explanations, then try again.'
}
// The newest result first, and only the latest KEEP_RESULTS.
export const addResult = (results = [], r) => [r, ...results].slice(0, KEEP_RESULTS)

// --- Notes ---
export function makeNote({ title, subject, body }, id, today) {
  const t = clean(title, 80), text = typeof body === 'string' ? body.trim().slice(0, MAX_NOTE) : ''
  if (!t && !text) return null
  return { id, title: t || text.split('\n')[0].slice(0, 60), subject: clean(subject, 40), body: text, created: today, updated: today }
}
export function editNote(note, patch, today) {
  const next = makeNote({ ...note, ...patch }, note.id, today)
  return next && { ...next, created: note.created, summary: patch.body === undefined || patch.body === note.body ? note.summary : undefined }
}
// Newest first; `query` matches the title, subject or text; `subject` '' means all.
export function findNotes(notes = [], { query = '', subject = '' } = {}) {
  const q = query.trim().toLowerCase()
  return notes
    .filter((n) => !subject || n.subject === subject)
    .filter((n) => !q || [n.title, n.subject, n.body].some((x) => x?.toLowerCase().includes(q)))
    .sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? '') || (b.id > a.id ? 1 : -1))
}
export const summaryRequest = (note) => `Summarize my ${note.subject ? `${note.subject} ` : ''}notes "${note.title}" into short revision bullet points, then list the 3 most important things to remember:\n"""\n${note.body.slice(0, NOTE_FOR_QUIZ)}\n"""`

// --- Exam prep ---
// Topics are typed one per line or separated by commas.
export const splitTopics = (text) => [...new Set(String(text ?? '').split(/[\n,;]+/).map((t) => clean(t, 80)).filter(Boolean))].slice(0, 30)
export function makeExam({ subject, date, topics }, id, today) {
  const s = clean(subject, 60)
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || date < today) return null
  return { id, subject: s, date, topics: splitTopics(topics).map((name) => ({ name, level: 0 })), created: today }
}
// Confidence in a topic: 0 not started, 1 learning, 2 confident.
export const CONFIDENCE = ['Not started', 'Learning', 'Confident']
export const daysUntil = (date, today) => daysBetween(today, date)
export function readiness(exam) {
  const t = exam.topics ?? []
  if (!t.length) return 0
  return Math.round((t.reduce((n, x) => n + (x.level ?? 0), 0) / (t.length * 2)) * 100)
}
// The topics to practice first: least confident first, in the order they were added.
export const weakTopics = (exam, n = 5) => (exam.topics ?? []).map((t, i) => ({ ...t, i })).filter((t) => t.level < 2).sort((a, b) => a.level - b.level || a.i - b.i).slice(0, n).map((t) => t.name)
export function countdownText(days) {
  if (days < 0) return 'Exam day has passed'
  if (days === 0) return 'Exam is today'
  if (days === 1) return 'Exam is tomorrow'
  return `${days} days to go`
}
// A short to-do list for the days left, from the exam's weak topics.
export function examTips(exam, today) {
  const days = daysUntil(exam.date, today), weak = weakTopics(exam, 3)
  const tips = []
  if (days < 0) return ['Add how you did as a grade on your dashboard, then plan your next exam.']
  if (weak.length) tips.push(`Practice ${weak.join(', ')} first: take a practice test on ${weak.length > 1 ? 'them' : 'it'}.`)
  else if (exam.topics?.length) tips.push('Every topic is marked confident. Take a full practice test to check.')
  else tips.push('Add the topics on your exam so you can track what you know.')
  if (days > 7) tips.push(`Make a study plan in the Study planner, finishing by ${addDays(exam.date, -1)}.`)
  else if (days > 1) tips.push('Short daily reviews beat one long session: 25 minutes a day, every day until the exam.')
  if (days <= 1) tips.push('Light review only, pack what you need tonight, and get a good night’s sleep.')
  return tips
}
// Upcoming exams first (soonest first), then past ones (most recent first).
export function sortExams(exams = [], today) {
  const next = exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const past = exams.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date))
  return [...next, ...past]
}
