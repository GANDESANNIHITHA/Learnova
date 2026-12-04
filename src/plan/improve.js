// Turns low marks into an improvement plan: which topics need work, how to get help with them, and what to plan.
// Pure functions: no network, no storage.
import { addDays } from './dates.js'
import { subjectScore, topicScore } from './engine.js'

export const NEEDS_WORK = 60, COULD_IMPROVE = 75
const key = (s) => s.trim().toLowerCase()
const pctOf = (s) => (s.score / s.max) * 100
export const status = (pct) => (pct < NEEDS_WORK ? 'needs work' : pct < COULD_IMPROVE ? 'could improve' : 'good')

// Whether the latest result is clearly better or worse than the one before it.
function trend(list) {
  const dated = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || ''))
  if (dated.length < 2) return null
  const change = pctOf(dated.at(-1)) - pctOf(dated.at(-2))
  return change >= 5 ? 'up' : change <= -5 ? 'down' : null
}

// Subjects with low marks, weakest first. Each lists its weak topics (weakest first).
// A subject with only whole-subject marks lists the grade's usual topics as `unchecked`, to find the weak ones.
export function weakAreas(scores, levelTopics = {}) {
  const bySubject = new Map()
  for (const s of scores) {
    if (!s.subject?.trim()) continue
    const k = key(s.subject)
    if (!bySubject.has(k)) bySubject.set(k, { subject: s.subject.trim(), list: [] })
    bySubject.get(k).list.push(s)
  }
  const areas = []
  for (const { subject, list } of bySubject.values()) {
    const byTopic = new Map()
    for (const s of list.filter((x) => x.topic?.trim())) {
      const k = key(s.topic)
      if (!byTopic.has(k)) byTopic.set(k, { name: s.topic.trim(), list: [] })
      byTopic.get(k).list.push(s)
    }
    const topics = [...byTopic.values()]
      .map((t) => { const pct = topicScore(list, subject, t.name); return { name: t.name, pct: Math.round(pct), status: status(pct), trend: trend(t.list) } })
      .filter((t) => t.status !== 'good').sort((a, b) => a.pct - b.pct)
    const pct = Math.round(subjectScore(list, subject))
    const usual = Object.entries(levelTopics).find(([name]) => key(name) === key(subject))?.[1] ?? []
    const unchecked = byTopic.size ? [] : usual
    if (topics.length || (status(pct) !== 'good' && !byTopic.size)) areas.push({ subject, pct, status: status(pct), topics, unchecked })
  }
  return areas.sort((a, b) => (a.topics[0]?.pct ?? a.pct) - (b.topics[0]?.pct ?? b.pct))
}

// Questions for StudyMate's own tutor, aimed at one topic.
export function helpPrompts(subject, topic, pct) {
  const mark = pct == null ? '' : `I scored ${pct}% on ${topic} in ${subject}. `
  return {
    explain: `${mark}Explain ${topic} (${subject}) step by step from the basics, with a worked example, and point out the most common mistakes.`,
    practice: `Give me 5 practice questions on ${topic} (${subject}), from easy to hard. Don't show the answers until I reply with mine, then check each one and explain any mistakes.`,
    quiz: `Quiz me on ${topic} (${subject}) one question at a time. After each answer, tell me if I was right, explain briefly, and make the next question easier or harder.`,
  }
}
export const diagnosePrompt = (subject, pct) =>
  `I scored ${pct}% in ${subject}. Ask me 5 short questions, one at a time, covering different topics, to find which topics I need to work on. Then list my weak topics.`

// Well-known AI study tools, by subject. Students should check them with a parent or teacher; many are for ages 13 and up.
const TOOLS = {
  khanmigo: { name: 'Khanmigo', url: 'https://www.khanmigo.ai/', use: "Khan Academy's AI tutor: guides you to the answer step by step instead of giving it away." },
  khan: { name: 'Khan Academy', url: 'https://www.khanacademy.org/', use: 'Free lessons and practice exercises with instant feedback, matched to US grades.' },
  photomath: { name: 'Photomath', url: 'https://photomath.com/', use: 'Scan a math problem to see every step of the working.' },
  wolfram: { name: 'Wolfram|Alpha', url: 'https://www.wolframalpha.com/', use: 'Check math and science answers and see the working (full steps need a paid plan).' },
  notebooklm: { name: 'NotebookLM', url: 'https://notebooklm.google.com/', use: 'Upload your class notes and get explanations, quizzes and flashcards made only from them.' },
  quizlet: { name: 'Quizlet', url: 'https://quizlet.com/', use: 'Turn your notes into flashcards and practice tests.' },
  grammarly: { name: 'Grammarly', url: 'https://www.grammarly.com/', use: 'Feedback on grammar, clarity and structure in your writing.' },
  duolingo: { name: 'Duolingo', url: 'https://www.duolingo.com/', use: 'Short daily practice for speaking, listening and vocabulary.' },
}
const KINDS = [
  ['language', /world language|spanish|french|german|chinese|language [ivx]+\b/i, ['duolingo', 'quizlet', 'notebooklm']],
  ['math', /math|algebra|geometry|calculus|statistics|trigonometry/i, ['khanmigo', 'khan', 'photomath', 'wolfram']],
  ['science', /science|biology|chemistry|physics/i, ['khanmigo', 'khan', 'wolfram', 'notebooklm']],
  ['writing', /english|language arts|literature|writing|humanities/i, ['khanmigo', 'khan', 'grammarly', 'notebooklm']],
  ['history', /history|social studies|government|economics|civics/i, ['khanmigo', 'khan', 'notebooklm', 'quizlet']],
  ['computing', /computer|programming|coding/i, ['khanmigo', 'khan', 'notebooklm']],
]
export function aiTools(subject) {
  const found = KINDS.find(([, test]) => test.test(subject))
  return (found ? found[2] : ['khanmigo', 'notebooklm', 'quizlet']).map((id) => TOOLS[id])
}

// What to put in the planner for an improvement plan: the weak topics, marked hard, with a next test in about 4 weeks.
export function improvementPlan(area, today) {
  const names = area.topics.length ? area.topics.map((t) => t.name) : area.unchecked
  const hard = area.topics.filter((t) => t.status === 'needs work').map((t) => t.name)
  return { subject: area.subject, topics: names.join(', '), hard: (hard.length ? hard : area.topics.slice(0, 1).map((t) => t.name)).join(', '), exam: addDays(today, 28) }
}
