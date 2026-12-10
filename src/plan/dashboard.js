// The student dashboard: daily streak, today's challenges, badges and stats, from the student's own saved data.
// Pure functions: no network, no storage.
import { addDays, weekday } from './dates.js'
import { streak, studyDates } from './habits.js'
import { achievements } from './week.js'
import { CARDS, canDo } from '../lifeSkills.js'
import { isHalf, progress } from './engine.js'

const KEEP_DAYS = 120
const trim = (log, today) => Object.fromEntries(Object.entries(log).filter(([d]) => d > addDays(today, -KEEP_DAYS)))

// Counts something the student did today (e.g. a question to the tutor), keeping about four months.
export function logActivity(log = {}, today, key, n = 1) {
  const day = log[today] ?? {}
  return trim({ ...log, [today]: { ...day, [key]: (day[key] ?? 0) + n } }, today)
}
// Each day the student opens Learnova; the first one is the day their dashboard was created.
export const markVisit = (visits = [], today) => (visits.includes(today) ? visits : [...visits, today].filter((d) => d > addDays(today, -KEEP_DAYS)))

// Minutes studied on a day: hours in the study calendar, plus plan sessions marked Done (or half of a Half session).
export function minutesOn(data, date) {
  let min = Math.round((data.hours?.[date]?.hours ?? 0) * 60)
  for (const p of Object.values(data.plans ?? {})) for (const s of p.sessions ?? []) {
    if (s.date === date && s.status === 'done') min += s.minutes ?? 0
    if (s.date === date && isHalf(s)) min += Math.round((s.minutes ?? 0) / 2)
  }
  return min
}
// Tasks finished on a day: plan sessions, homework and tonight's plan items.
export function tasksOn(data, date) {
  let n = 0
  for (const p of Object.values(data.plans ?? {})) n += (p.sessions ?? []).filter((s) => s.date === date && (s.status === 'done' || isHalf(s))).length
  n += (data.assignments ?? []).filter((a) => a.done && a.doneAt === date).length
  if (data.tonight?.date === date) n += data.tonight.done?.length ?? 0
  return n
}

// Three small challenges every day. Finishing all three makes a Perfect day.
export const QUESTIONS_GOAL = 3, MINUTES_GOAL = 20
export function dailyChallenges(data, date) {
  const asked = data.log?.[date]?.questions ?? 0, minutes = minutesOn(data, date), tasks = tasksOn(data, date)
  const list = [
    { id: 'ask', icon: '💬', text: `Ask the tutor ${QUESTIONS_GOAL} questions`, progress: Math.min(asked, QUESTIONS_GOAL), target: QUESTIONS_GOAL },
    { id: 'study', icon: '⏱️', text: `Study for ${MINUTES_GOAL} minutes`, progress: Math.min(minutes, MINUTES_GOAL), target: MINUTES_GOAL, unit: 'min' },
    { id: 'task', icon: '✅', text: 'Finish a homework or plan task', progress: Math.min(tasks, 1), target: 1 },
  ].map((c) => ({ ...c, done: c.progress >= c.target }))
  return { list, done: list.filter((c) => c.done).length, perfect: list.every((c) => c.done) }
}

// The longest run of study days in a row.
export function bestStreak(dates) {
  let best = 0
  for (const d of dates) {
    if (dates.has(addDays(d, -1))) continue // only count from the start of each run
    let n = 0, day = d
    while (dates.has(day)) { n++; day = addDays(day, 1) }
    best = Math.max(best, n)
  }
  return best
}

// Days the student could have had a Perfect day on (days with any activity).
const activeDays = (data) => new Set([...Object.keys(data.log ?? {}), ...studyDates(data)])

// Badges to earn. `test` gets the dashboard numbers; earned badges are saved with the day they were earned.
export const BADGES = [
  { id: 'first-day', icon: '🌱', name: 'First step', how: 'Study on your first day', test: (s) => s.studyDays >= 1 },
  { id: 'streak-3', icon: '🔥', name: 'On fire', how: 'Study 3 days in a row', test: (s) => s.best >= 3 },
  { id: 'streak-7', icon: '⚡', name: 'Week warrior', how: 'Study 7 days in a row', test: (s) => s.best >= 7 },
  { id: 'streak-30', icon: '🏆', name: 'Unstoppable', how: 'Study 30 days in a row', test: (s) => s.best >= 30 },
  { id: 'perfect-day', icon: '⭐', name: 'Perfect day', how: "Finish all three of a day's challenges", test: (s) => s.perfectDays >= 1 },
  { id: 'questions-10', icon: '💬', name: 'Curious mind', how: 'Ask the tutor 10 questions', test: (s) => s.questions >= 10 },
  { id: 'questions-100', icon: '🧠', name: 'Big thinker', how: 'Ask the tutor 100 questions', test: (s) => s.questions >= 100 },
  { id: 'planner', icon: '📅', name: 'Planner', how: 'Make a study plan', test: (s) => s.plans >= 1 },
  { id: 'hours-10', icon: '⏰', name: 'Ten hours', how: 'Study for 10 hours in total', test: (s) => s.minutes >= 600 },
  { id: 'homework-5', icon: '📚', name: 'Homework hero', how: 'Finish 5 homework assignments', test: (s) => s.homework >= 5 },
  { id: 'reflection', icon: '📝', name: 'Deep thinker', how: 'Save a weekly reflection', test: (s) => s.reflections >= 1 },
  { id: 'life-skill', icon: '🌟', name: 'Life skiller', how: 'Practice a life skill until you can do it', test: (s) => s.skills >= 1 },
  { id: 'goal-getter', icon: '🎯', name: 'Goal getter', how: 'Reach a grade goal', test: (s) => s.gradeGoalsMet >= 1 },
]

// Everything the dashboard shows.
export function dashboard(data = {}, today) {
  const dates = studyDates(data)
  const days = activeDays(data)
  const ach = achievements(data, canDo, CARDS.map((c) => c.id))
  // Questions asked: those in saved chats, or the daily count if chats were deleted.
  const inChats = Object.values(data.chats ?? {}).reduce((n, c) => n + (c.messages ?? []).filter((m) => m.role === 'user').length, 0)
  const questions = Math.max(inChats, Object.values(data.log ?? {}).reduce((n, d) => n + (d.questions ?? 0), 0))
  const allDates = new Set([...Object.keys(data.hours ?? {}), ...Object.values(data.plans ?? {}).flatMap((p) => (p.sessions ?? []).map((s) => s.date))])
  const stats = {
    streak: streak(dates, today), best: bestStreak(dates), studyDays: dates.size, studiedToday: dates.has(today),
    questions, plans: Object.keys(data.plans ?? {}).length,
    minutes: [...allDates].reduce((n, d) => n + minutesOn(data, d), 0),
    weekMinutes: Array.from({ length: 7 }, (_, i) => minutesOn(data, addDays(today, -i))).reduce((a, b) => a + b, 0),
    homework: (data.assignments ?? []).filter((a) => a.done).length,
    perfectDays: [...days].filter((d) => dailyChallenges(data, d).perfect).length,
    reflections: ach.totals.reflections, skills: ach.totals.skills, gradeGoalsMet: ach.totals.gradeGoalsMet,
  }
  const saved = data.badges ?? {}
  const badges = BADGES.map(({ test, ...b }) => ({ ...b, earned: saved[b.id] ?? (test(stats) ? today : null) }))
  const recent = badges.filter((b) => b.earned).sort((a, b) => b.earned.localeCompare(a.earned))
  return {
    stats, badges, recent, today: dailyChallenges(data, today),
    newToday: recent.filter((b) => b.earned === today),
    joined: data.joined ?? (data.visits ?? []).slice().sort()[0] ?? today,
    calendar: streakCalendar(dates, today),
    nextBadge: badges.find((b) => !b.earned) ?? null,
  }
}

// Badges earned now that were not saved yet, with today's date (to save in data.badges).
export function newBadges(data, today) {
  const saved = data.badges ?? {}, s = dashboard(data, today).stats
  return Object.fromEntries(BADGES.filter((b) => !saved[b.id] && b.test(s)).map((b) => [b.id, today]))
}

// The last five weeks, Sunday to Saturday, for the streak calendar: [{ date, studied, today, future }].
export function streakCalendar(dates, today, weeks = 5) {
  const start = addDays(today, -weekday(today) - (weeks - 1) * 7)
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = addDays(start, i)
    return { date, studied: dates.has(date), today: date === today, future: date > today }
  })
}

// A cheering line for the streak.
export function streakMessage({ streak: n, studiedToday, best }) {
  if (!n) return best ? `Your best was ${best} days. Study today to start a new streak!` : 'Study today to start your first streak!'
  if (!studiedToday) return `Study today to keep your ${n}-day streak alive! 🔥`
  if (n >= best && n > 1) return `${n} days in a row: your best streak ever! 🎉`
  return n === 1 ? 'Day 1 done. Come back tomorrow to make it 2!' : `${n} days in a row. Keep it going!`
}

// "Applettek Students" on the dashboard: what's due soon, and how far each study plan has got.
export function assignmentOverview(data = {}, today, max = 5) {
  const list = data.assignments ?? []
  const open = list.filter((a) => !a.done && a.due)
  const weekAgo = addDays(today, -6)
  const upcoming = open.filter((a) => a.due <= addDays(today, 7)).sort((a, b) => a.due.localeCompare(b.due))
  const plans = Object.values(data.plans ?? {}).filter((p) => (p.sessions ?? []).length).map((p) => {
    const { total, done, pct } = progress(p)
    return { id: p.id, subject: p.subject, exam: p.exam ?? '', total, done, pct, over: !!p.exam && today >= p.exam }
  }).sort((a, b) => Number(a.over) - Number(b.over) || a.exam.localeCompare(b.exam))
  return {
    upcoming: upcoming.slice(0, max),
    more: Math.max(0, upcoming.length - max),
    overdue: open.filter((a) => a.due < today).length,
    dueWeek: upcoming.length,
    doneWeek: list.filter((a) => a.done && a.doneAt && a.doneAt >= weekAgo && a.doneAt <= today).length,
    plans,
  }
}
