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

// A balanced school day for grades 6-12, in hours (24 in all). Helping and reflection is flexible:
// two minutes after dinner on a busy day, a longer activity at the weekend.
export const BALANCED_DAY = [
  ['Sleep', 9], ['School', 7], ['Homework and review', 1.5], ['Hobbies and free time', 1.5], ['Meals and routines', 1.5],
  ['Sports and movement', 1], ['Family and downtime', 1], ['Commute', 1], ['Helping others and reflection', 0.5],
]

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
export const HOBBY_IDEAS = ['drawing', 'playing guitar', 'gardening', 'playing chess', 'a coding project', 'reading for fun', 'practicing a sport']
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
export const weekLabel = (start) => `${toDate(start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${toDate(addDays(start, 6)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

// A late practice or activity day: only work due by tomorrow stays tonight; flexible work moves to tomorrow.
export function lateDaySplit(assignments, today) {
  const open = assignments.filter((a) => !a.done)
  return {
    keep: open.filter((a) => daysBetween(today, a.due) <= 1),
    moved: open.filter((a) => { const d = daysBetween(today, a.due); return d > 1 && d <= 14 }),
  }
}
