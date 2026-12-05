// My week: small goals for learning, character, helping, hobbies and health; grade goals; a balanced day;
// and the Sunday reflection. Pure functions: no network, no storage.
import { addDays, daysBetween, toDate, toMinutes, weekday } from './dates.js'
import { subjectScore, topicScore } from './engine.js'

export const AREAS = {
  learn: { label: 'Learn', icon: '📚' },
  commitment: { label: 'Keep a commitment', icon: '🤝' },
  help: { label: 'Help someone', icon: '💛' },
  hobby: { label: 'Make time for a hobby', icon: '🎨' },
  health: { label: 'Health and balance', icon: '🌙' },
}

// Weeks run Monday to Sunday, so Sunday is the day to look back.
export const weekStart = (day) => addDays(day, -((weekday(day) + 6) % 7))
export const isSunday = (day) => weekday(day) === 0
const dayName = (key) => toDate(key).toLocaleDateString('en-US', { weekday: 'long' })

// A 24-hour weekday template for a U.S. middle or high school student, largest part first. Students adjust it
// around their real school hours, activities and deadlines (myDay). Hobbies, helping others and reflection fit
// inside free time and family.
export const BALANCED_DAY = [
  ['Sleep', 9], ['School', 7], ['Free time and family', 3], ['Homework and review', 1.5],
  ['Meals and getting ready', 1.5], ['Sports or physical activity', 1], ['Commute', 1],
]

// Each part's share of the day in whole percent, adding up to exactly 100 (largest remainders get the rounding).
export function dayShares(rows) {
  const total = rows.reduce((n, [, h]) => n + Math.max(0, h), 0)
  if (!total) return rows.map(() => 0)
  const raw = rows.map(([, h]) => (Math.max(0, h) / total) * 100)
  const out = raw.map(Math.floor)
  let left = 100 - out.reduce((a, b) => a + b, 0)
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i]++; left-- } })
  return out
}

const hoursBetween = (from, to) => (/^\d\d:\d\d$/.test(from ?? '') && /^\d\d:\d\d$/.test(to ?? '') ? Math.round(((toMinutes(to) - toMinutes(from) + 1440) % 1440) / 15) / 4 : null)
export const MY_DAY_DEFAULTS = { schoolStart: '08:00', schoolEnd: '15:00', meals: 1.5, sports: 1, commute: 1 }

// The student's own weekday: sleep from their bedtime and wake-up time, school from its real start and end,
// homework from tonight's plan (so it follows their deadlines), their own times for the rest; free time and family
// is what's left, so the day always adds up to 24 hours. `over`: hours the day runs past 24.
export function myDay(prefs = {}, tonightMinutes = null) {
  const p = { ...MY_DAY_DEFAULTS, bedtime: '21:30', wake: '06:30', ...prefs, ...(prefs.myDay ?? {}) }
  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(12, Number(v)) : d)
  const homework = Number(tonightMinutes) > 0 ? Math.round((Number(tonightMinutes) / 60) * 4) / 4 : 1.5
  const fixed = [
    ['Sleep', hoursBetween(p.bedtime, p.wake) ?? 9],
    ['School', hoursBetween(p.schoolStart, p.schoolEnd) ?? 7],
    ['Homework and review', homework],
    ['Meals and getting ready', num(p.meals, 1.5)],
    ['Sports or physical activity', num(p.sports, 1)],
    ['Commute', num(p.commute, 1)],
  ]
  const used = fixed.reduce((n, [, h]) => n + h, 0)
  const free = Math.round((24 - used) * 4) / 4
  const rows = [...fixed, ['Free time and family', Math.max(0, free)]].sort((a, b) => b[1] - a[1])
  return { rows, free, over: Math.max(0, -free), homeworkFromPlan: Number(tonightMinutes) > 0 }
}

// Recommended sleep (American Academy of Sleep Medicine): ages 6-12 need 9-12 hours, teens 13-18 need 8-10.
export function sleepNeed(levelId, grade) {
  if (levelId === 'elem' || grade === '6') return { min: 9, max: 12, who: 'students your age (6 to 12)' }
  if (levelId === 'middle' || levelId === 'high') return { min: 8, max: 10, who: 'teens (13 to 18)' }
  return { min: 7, max: 9, who: 'adults' }
}
export function sleepHours(bedtime, wake) {
  if (!/^\d\d:\d\d$/.test(bedtime ?? '') || !/^\d\d:\d\d$/.test(wake ?? '')) return null
  return Math.round(((toMinutes(wake) - toMinutes(bedtime) + 1440) % 1440) / 6) / 10
}
export function sleepCheck(bedtime, wake, need) {
  const hours = sleepHours(bedtime, wake)
  if (hours == null) return null
  return { hours, verdict: hours < need.min ? 'short' : hours > need.max ? 'long' : 'good', short: Math.max(0, Math.round((need.min - hours) * 10) / 10) }
}

// Age-appropriate ways to help, at home, at school or in the community.
export const HELP_IDEAS = {
  elem: ['Help set the table or put away dinner', 'Read a story to a younger brother, sister or cousin', 'Help a classmate who looks lost or alone'],
  middle: ['Invite a new classmate to join our lunch table', 'Help a younger student with reading', 'Help put away dinner without being asked', 'Join a school-organized cleanup'],
  high: ['Help a younger student with homework', 'Welcome a new classmate and show them around', 'Help at home without being asked', 'Volunteer at a school or community event (check with a parent or teacher first)'],
}
export const HOBBY_IDEAS = ['drawing', 'playing guitar', 'gardening', 'playing chess', 'a coding project', 'reading for fun', 'practicing a sport', 'dancing', 'baking', 'photography', 'skateboarding', 'writing stories']
// Hobbies the student writes in their own words: up to 8, each 2 to 40 characters.
export const MAX_HOBBIES = 8
export const cleanHobby = (text) => { const h = String(text ?? '').trim().replace(/\s+/g, ' '); return /^[\p{L}\p{N} &+.,'()/!-]{2,40}$/u.test(h) ? h : null }
// The student's hobbies (older versions kept one, as prefs.hobby).
export const hobbiesOf = (prefs = {}) => (Array.isArray(prefs.hobbies) ? prefs.hobbies : prefs.hobby?.trim() ? [prefs.hobby.trim()] : [])
export const helpIdeas = (levelId) => HELP_IDEAS[levelId] ?? HELP_IDEAS.high

// Suggested goals for the week, from the student's real work. They edit them as they like.
export function suggestGoals({ assignments = [], scores = [], levelId, today, hobby = '', bedtime = '21:30' }) {
  const start = weekStart(today), end = addDays(start, 6)
  const thisWeek = assignments.filter((a) => !a.done && a.due >= today && a.due <= end).sort((a, b) => a.due.localeCompare(b.due))
  const test = thisWeek.find((a) => a.kind === 'test' || a.kind === 'quiz')
  const big = thisWeek.find((a) => ['project', 'essay', 'presentation'].includes(a.kind))
  const weak = weakestTopic(scores)
  const learn = test ? { text: `Prepare for ${dayName(test.due)}'s ${test.title.toLowerCase()} with two short practice sessions`, target: 2, assignmentId: test.id }
    : weak ? { text: `Practice ${weak.topic} (${weak.subject}) for 15 minutes, then try again`, target: 2 }
      : { text: 'Review one topic I find hard, for 15 minutes', target: 2 }
  const commitment = big ? { text: `Finish my part of the ${big.title.toLowerCase()} by ${dayName(addDays(big.due, -1))}`, target: 1, assignmentId: big.id }
    : { text: 'Hand in every assignment on time this week', target: 1 }
  return [
    { area: 'learn', ...learn },
    { area: 'commitment', ...commitment },
    { area: 'help', text: helpIdeas(levelId)[0], target: 1 },
    { area: 'hobby', text: `Spend 20 minutes ${hobby.trim() || 'on something I enjoy'}`, target: 2 },
    { area: 'health', text: `Keep my ${prettyTime(bedtime)} bedtime on school nights`, target: 5 },
  ].map((g, i) => ({ id: `${start}-${g.area}-${i}`, progress: 0, ...g }))
}
export const prettyTime = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
export const goalDone = (g) => g.progress >= g.target

// The topic with the lowest recent score (under 75%), if any.
export function weakestTopic(scores) {
  const pairs = new Map()
  for (const s of scores) if (s.topic?.trim() && s.subject?.trim()) pairs.set(`${s.subject.trim().toLowerCase()}|${s.topic.trim().toLowerCase()}`, s)
  let worst = null
  for (const s of pairs.values()) {
    const pct = topicScore(scores, s.subject, s.topic)
    if (pct < 75 && (!worst || pct < worst.pct)) worst = { subject: s.subject.trim(), topic: s.topic.trim(), pct: Math.round(pct) }
  }
  return worst
}

// Progress toward a personal grade goal in one class, from the student's scores.
export function gradeProgress(scores, cls, target) {
  const mine = scores.filter((s) => s.subject?.trim().toLowerCase() === cls.trim().toLowerCase())
  if (!mine.length) return { current: null, status: 'none', weak: null }
  const current = Math.round(subjectScore(mine, cls))
  const weak = weakestTopic(mine)
  return { current, gap: Math.max(0, target - current), status: current >= target ? 'met' : target - current <= 5 ? 'close' : 'below', weak }
}

// The Sunday reflection. Private: it stays on the student's device.
export const REFLECT = [['learned', 'What did you learn?'], ['helped', 'Who did you help?'], ['enjoyed', 'What did you enjoy?'], ['next', 'What will you try next week?']]
export const REFLECT_ICONS = { learned: '📚', helped: '💛', enjoyed: '🎨', next: '🚀' }
export const REFLECT_HINTS = {
  learned: 'Big or small: a new idea, a skill, or something about yourself.',
  helped: 'A friend, someone at home, a classmate… it all counts.',
  enjoyed: 'A hobby, a moment with friends, a class you liked.',
  next: 'One small thing you want to try or do better.',
}
// The first sentence of an answer, short enough to quote back.
const quote = (text) => { const t = String(text ?? '').trim().split(/(?<=[.!?])\s/)[0].replace(/[.!?]+$/, ''); return t.length > 70 ? `${t.slice(0, 67).trim()}…` : t }
// A warm, specific message for a saved reflection, from what the student wrote and the goals they finished.
export function encouragement(reflection = {}, goalsDone = 0, goalsTotal = 0) {
  const parts = []
  if (goalsTotal && goalsDone === goalsTotal) parts.push(`🌟 Amazing week: you finished all ${goalsTotal} of your goals!`)
  else if (goalsTotal && goalsDone * 2 >= goalsTotal) parts.push(`🌟 Great work: you finished ${goalsDone} of your ${goalsTotal} goals this week.`)
  else if (goalsDone > 0) parts.push(`👏 Nice start: you finished ${goalsDone} goal${goalsDone > 1 ? 's' : ''}. Every step counts.`)
  else parts.push('🌱 Taking time to look back is a great habit, and every week is a fresh start.')
  if (reflection.learned?.trim()) parts.push(`You learned "${quote(reflection.learned)}": that's real progress.`)
  if (reflection.helped?.trim()) parts.push(`Helping (${quote(reflection.helped)}) shows what a kind person you are.`)
  if (reflection.enjoyed?.trim()) parts.push(`Keep making time for what you enjoy, like "${quote(reflection.enjoyed)}".`)
  parts.push(reflection.next?.trim() ? `Next week you'll try "${quote(reflection.next)}". You've got this! 💪` : "You've got this! 💪")
  return parts.join(' ')
}

// Everything the student has achieved: each saved weekly reflection (newest first, with its encouragement) and totals.
export function achievements(data = {}, canDo = () => false, skillIds = []) {
  const weeks = Object.entries(data.weeks ?? {}).filter(([, w]) => w.reflection?.savedAt).sort(([a], [b]) => b.localeCompare(a))
    .map(([start, w]) => {
      const goals = w.goals ?? [], done = goals.filter(goalDone).length
      return { start, label: weekLabel(start), reflection: w.reflection, goalsDone: done, goalsTotal: goals.length, message: encouragement(w.reflection, done, goals.length) }
    })
  const goalsDone = Object.values(data.weeks ?? {}).reduce((n, w) => n + (w.goals ?? []).filter(goalDone).length, 0)
  const skills = skillIds.filter((id) => canDo(data.lifeSkills ?? {}, id)).length
  const gradeGoalsMet = Object.entries(data.gradeGoals ?? {}).filter(([cls, target]) => gradeProgress(data.scores ?? [], cls, target).status === 'met').length
  return { weeks, totals: { reflections: weeks.length, goalsDone, skills, gradeGoalsMet } }
}
export const weekLabel = (start) => `${toDate(start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${toDate(addDays(start, 6)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

// A late practice or activity day: only work due by tomorrow stays tonight; flexible work moves to tomorrow.
export function lateDaySplit(assignments, today) {
  const open = assignments.filter((a) => !a.done)
  return {
    keep: open.filter((a) => daysBetween(today, a.due) <= 1),
    moved: open.filter((a) => { const d = daysBetween(today, a.due); return d > 1 && d <= 14 }),
  }
}
