// Regular study: which days a student studied, their streak, and the reminder to show when they open Learnova.
// Pure functions: no network, no storage.
import { addDays } from './dates.js'
import { KINDS } from './calendar.js'
import { isHalf } from './engine.js'

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)

// Days with study: hours logged in the study calendar, plan sessions marked Done or Half, and days they asked the tutor.
export function studyDates(data) {
  const dates = new Set()
  for (const [date, entry] of Object.entries(data.hours ?? {})) if (entry?.hours > 0) dates.add(date)
  for (const plan of Object.values(data.plans ?? {})) for (const s of plan.sessions ?? []) if (s.status === 'done' || isHalf(s)) dates.add(s.date)
  for (const date of data.active ?? []) dates.add(date)
  return dates
}

// Days in a row with study, counting back from today (or from yesterday, if today has no study yet).
export function streak(dates, today) {
  let day = dates.has(today) ? today : addDays(today, -1), n = 0
  while (dates.has(day)) { n++; day = addDays(day, -1) }
  return n
}

// Days since the last study day, or null if there has been none.
export function daysSince(dates, today) {
  const past = [...dates].filter((d) => d <= today).sort()
  return past.length ? daysBetween(past.at(-1), today) : null
}

export function todaysSessions(plans, today) {
  return Object.values(plans ?? {}).flatMap((p) => (p.sessions ?? []).filter((s) => s.date === today)
    .map((s) => ({ id: s.id, subject: p.subject, topic: s.topic, kind: KINDS[s.kind] ?? 'Study', time: s.time, minutes: s.minutes, status: s.status })))
    .sort((a, b) => a.time.localeCompare(b.time))
}

// Adds today to the days a student studied (kept for about four months).
export const markActive = (active = [], today) => (active.includes(today) ? active : [...active, today].filter((d) => daysBetween(d, today) <= 120))

// The reminder shown when a student opens Learnova: { tone: 'good' | 'remind' | 'warn', title, text, sessions, streak }.
export function studyNudge(data, today) {
  const dates = studyDates(data)
  const days = streak(dates, today), since = daysSince(dates, today), studiedToday = dates.has(today)
  const sessions = todaysSessions(data.plans, today)
  const left = sessions.filter((s) => s.status === 'planned')
  const plan = left.length ? ` Today's plan: ${left.length} session${left.length > 1 ? 's' : ''}.` : ''
  if (studiedToday && !left.length) {
    return { tone: 'good', streak: days, sessions, title: days > 1 ? `🔥 ${days}-day study streak!` : 'Well done, you studied today!',
      text: 'Studying a little every day helps you remember more. Come back tomorrow to keep it going.' }
  }
  if (studiedToday) return { tone: 'good', streak: days, sessions, title: days > 1 ? `🔥 ${days}-day study streak!` : 'Good start today!', text: `Keep going: you still have study planned for today.${plan}` }
  if (days > 0) return { tone: 'remind', streak: days, sessions, title: `Keep your ${days}-day streak going`, text: `You haven't studied yet today. Even 20 minutes counts.${plan}` }
  if (since == null) return { tone: 'remind', streak: 0, sessions, title: 'Study a little every day', text: `Regular study, even 20 minutes a day, helps you remember more than cramming before a test. Ask the tutor a question or make a study plan to start.${plan}` }
  return { tone: 'warn', streak: 0, sessions, title: `You haven't studied for ${since} days`,
    text: `Regular study helps you remember what you learn. Try 20 minutes today: ask the tutor a question, or practice a weak topic.${plan}` }
}

// Whether the daily reminder should go off now: on, past its time, not yet shown today, and no study today.
export function reminderDue(prefs, data, today, nowTime) {
  const daily = prefs?.daily
  return !!daily?.on && /^\d\d:\d\d$/.test(daily.time ?? '') && nowTime >= daily.time && prefs.lastReminded !== today && !studyDates(data).has(today)
}
