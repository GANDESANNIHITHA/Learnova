// Builds and revises study plans. Pure functions: no network, no storage.
import { addDays, addMonths, eachDay, toMinutes, toTime, weekday } from './dates.js'
import { weatherEffect } from './weather.js'

export const MAX_DAYS = 365
export const EFFECTS = { rest: 0, light: 0.5, normal: 1 }
export const LEADS = [
  ['recommended', 'Recommended for me'], ['1w', '1 week before'], ['2w', '2 weeks before'], ['1m', '1 month before'],
  ['2m', '2 months before'], ['3m', '3 months before'], ['6m', '6 months before'], ['now', 'Start today'], ['custom', 'Pick a date'],
]
const HOURS_PER_TOPIC = { elem: 2, middle: 3, high: 5, college: 8, masters: 10 }
const BLOCK = 30, MAX_SESSION = 90, BREAK = 10, LATEST = 23 * 60 + 30
const CATCH_UP = 'Catch-up: +30m'
export const STORM_CATCH_UP = 'Storm catch-up: +30m'
const round = (min) => (min <= 0 ? 0 : Math.max(BLOCK, Math.round(min / BLOCK) * BLOCK))
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

/* ---- scores ---- */
// Newer results count more.
function average(list) {
  if (!list.length) return null
  const sorted = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || ''))
  let sum = 0, total = 0
  sorted.forEach((s, i) => { sum += (s.score / s.max) * 100 * (i + 1); total += i + 1 })
  return sum / total
}
export const topicScore = (scores, subject, topic) =>
  average(scores.filter((s) => same(s.subject, subject) && s.topic && same(s.topic, topic)))
export const subjectScore = (scores, subject) => average(scores.filter((s) => same(s.subject, subject)))
const factor = (pct) => (pct == null ? 1 : clamp(1 + (75 - pct) / 50, 0.6, 2))
export function weighTopics(topics, scores, subject) {
  return topics.map((t) => {
    const pct = topicScore(scores, subject, t.name)
    return { ...t, pct, weight: (t.hard ? 1.5 : 1) * factor(pct) }
  })
}
export function neededMinutes(levelId, weighted, scores, subject) {
  const overall = factor(subjectScore(scores, subject))
  const units = weighted.reduce((n, t) => n + t.weight * (t.pct == null ? overall : 1), 0)
  return round(units * (HOURS_PER_TOPIC[levelId] ?? 5) * 60 * 1.25) // +25% for revision
}

/* ---- which days, and how much ---- */
export const holidayKey = (h) => `${h.date}|${h.name}`
export const observes = (h, choice) => choice[holidayKey(h)] ?? h.isPublic
function longWeekends(from, to, holidayDates) {
  const off = (d) => holidayDates.has(d) || weekday(d) === 0 || weekday(d) === 6
  const found = new Set()
  let run = []
  for (const d of [...eachDay(addDays(from, -4), addDays(to, 4)), null]) {
    if (d && off(d)) { run.push(d); continue }
    if (run.length >= 3 && run.some((x) => holidayDates.has(x))) run.forEach((x) => found.add(x))
    run = []
  }
  return found
}
// ctx: { prefs, holidays, weather, hours, calendarOnly }. `holidays` should reach a few days past both ends.
export function studyDays(from, to, ctx) {
  const { prefs, holidays = [], weather = {}, hours = {}, calendarOnly = false } = ctx
  const observed = new Map()
  for (const h of holidays) if (observes(h, prefs.holidayChoice)) observed.set(h.date, [...(observed.get(h.date) ?? []), h.name])
  const longs = longWeekends(from, to, new Set(observed.keys()))
  const days = eachDay(from, to).map((date) => {
    const wd = weekday(date), notes = []
    let base = prefs.hours * 60, change = 1
    if (calendarOnly) base = (hours[date]?.hours ?? 0) * 60
    else if (prefs.daysOff.includes(wd)) { base = 0; notes.push('Weekly day off') }
    const trip = prefs.blocked.find((b) => date >= b.from && date <= b.to)
    if (trip) { change = 0; notes.push(trip.kind === 'storm' ? trip.label : `Away: ${trip.label}`) } // a storm the student reported, or a trip
    if (observed.has(date)) { change = Math.min(change, EFFECTS[prefs.holidayEffect]); notes.push(observed.get(date).join(', ')) }
    if (longs.has(date)) { change = Math.min(change, EFFECTS[prefs.longEffect]); notes.push('Long weekend') }
    const w = weatherEffect(weather[date], wd === 0 || wd === 6)
    if (w && change === 1 && base > 0) { notes.push(w.text); change = calendarOnly ? Math.min(1, w.factor) : w.factor }
    // A storm (in the forecast, or one the student reported) loses the whole day's study: it is made up on later days.
    const storm = (trip?.kind === 'storm' || (w?.storm && notes.includes(w.text))) && base > 0
    // In calendar-only mode the hours are a maximum, so never round above them.
    const minutes = calendarOnly ? Math.floor((base * change) / BLOCK) * BLOCK : Math.min(720, round(base * change))
    return { date, minutes, notes, full: change >= 1 && !calendarOnly, lost: storm && !calendarOnly ? round(base) : 0 }
  })
  // Storm time comes back 30 minutes at a time on the following normal study days, until it is all made up.
  let owed = 0
  return days.map(({ lost, ...d }) => {
    if (lost) { owed += lost; return d }
    if (owed <= 0 || !d.full || !d.minutes || d.minutes >= 720) return d
    owed -= BLOCK
    return { ...d, minutes: d.minutes + BLOCK, notes: [...d.notes, STORM_CATCH_UP] }
  })
}
// Today: only count what still fits this evening, after anything already used.
export function trimToday(days, today, nowMin, startTime, used = 0, after = 0) {
  return days.map((d) => {
    if (d.date !== today) return d
    const begin = Math.ceil(Math.max(toMinutes(startTime), nowMin + 1, after) / 5) * 5
    const room = Math.max(0, Math.floor((LATEST - begin) / BLOCK) * BLOCK)
    return { ...d, minutes: Math.max(0, Math.floor(Math.min(d.minutes - used, room) / BLOCK) * BLOCK), begin }
  })
}

/* ---- when to start ---- */
export function earliestStart(exam, today) {
  const limit = addDays(exam, -MAX_DAYS)
  return limit > today ? limit : today
}
export function recommendStart(today, days, need) {
  let sum = 0, start = null
  for (const d of [...days].reverse()) {
    if (!d.minutes) continue
    sum += d.minutes; start = d.date
    if (sum >= need) break
  }
  return { start: start ?? today, available: sum, enough: sum >= need, short: Math.max(0, need - sum) }
}
export function leadStart(lead, exam, today, custom, recommended) {
  const raw = {
    '1w': () => addDays(exam, -7), '2w': () => addDays(exam, -14), '1m': () => addMonths(exam, -1), '2m': () => addMonths(exam, -2),
    '3m': () => addMonths(exam, -3), '6m': () => addMonths(exam, -6), now: () => today, custom: () => custom || today, recommended: () => recommended,
  }[lead]()
  const first = earliestStart(exam, today)
  return raw < first ? first : raw
}

/* ---- sessions ---- */
function share(total, items) { // largest remainder; items: [{ key, want }]
  const sum = items.reduce((n, i) => n + i.want, 0)
  if (!sum || total <= 0) return new Map(items.map((i) => [i.key, 0]))
  const rows = items.map((i) => { const x = (i.want / sum) * total; return { key: i.key, n: Math.floor(x + 1e-9), rest: x % 1 } })
  let left = total - rows.reduce((n, r) => n + r.n, 0)
  for (const r of [...rows].sort((a, b) => b.rest - a.rest)) { if (left <= 0) break; r.n++; left-- }
  return new Map(rows.map((r) => [r.key, r.n]))
}
// topics: [{ name, weight, done }] -> { sessions, leftOut }
export function makeSessions(days, topics, startTime) {
  const total = days.reduce((n, d) => n + d.minutes / BLOCK, 0)
  if (!total || !topics.length) return { sessions: [], leftOut: topics.filter((t) => !t.done).map((t) => t.name) }
  const review = total >= 4 ? Math.max(1, Math.round(total * 0.2)) : 0
  const learn = total - review
  const weights = topics.reduce((n, t) => n + t.weight, 0)
  const doneBlocks = topics.reduce((n, t) => n + (t.done ?? 0) / BLOCK, 0)
  const want = topics.map((t) => ({ key: t.name, want: Math.max(0, ((learn + doneBlocks) * t.weight) / weights - (t.done ?? 0) / BLOCK) }))
  const learnBy = share(learn, want.some((w) => w.want) ? want : topics.map((t) => ({ key: t.name, want: t.weight })))
  // Give every unstarted topic at least one block when there is room.
  for (const t of topics) {
    if (learnBy.get(t.name) || t.done) continue
    const rich = [...learnBy].sort((a, b) => b[1] - a[1])[0]
    if (rich[1] > 1) { learnBy.set(rich[0], rich[1] - 1); learnBy.set(t.name, 1) }
  }
  const queue = []
  for (const t of topics) for (let i = 0; i < learnBy.get(t.name); i++) queue.push({ topic: t.name, kind: 'learn' })
  const mock = review >= 4 ? 2 : 0
  const left = share(review - mock, topics.map((t) => ({ key: t.name, want: t.weight })))
  const order = [...topics].sort((a, b) => b.weight - a.weight).map((t) => t.name)
  while ([...left.values()].some(Boolean)) for (const n of order) if (left.get(n)) { queue.push({ topic: n, kind: 'revise' }); left.set(n, left.get(n) - 1) }
  for (let i = 0; i < mock; i++) queue.push({ topic: 'Full practice test', kind: 'practice' })

  const sessions = []
  let q = 0
  for (const d of days) {
    const todays = []
    for (let b = 0; b < d.minutes / BLOCK; b++, q++) {
      const last = todays.at(-1), next = queue[q]
      if (last && last.topic === next.topic && last.kind === next.kind && last.minutes < MAX_SESSION) last.minutes += BLOCK
      else todays.push({ date: d.date, minutes: BLOCK, ...next })
    }
    const length = todays.reduce((n, s) => n + s.minutes, 0) + BREAK * Math.max(0, todays.length - 1)
    // Late start times move earlier so the day's work ends before midnight (not today: that time has passed).
    let t = d.begin ?? Math.max(0, Math.min(toMinutes(startTime), 24 * 60 - 1 - length))
    for (const s of todays) {
      if (t + s.minutes > 24 * 60 - 1) break
      sessions.push({ ...s, time: toTime(t), status: 'planned' })
      t += s.minutes + BREAK
    }
  }
  return { sessions, leftOut: topics.filter((t) => !learnBy.get(t.name) && !t.done).map((t) => t.name) }
}
const dayNotes = (days) => Object.fromEntries(days.filter((d) => d.notes.length).map((d) => [d.date, d.notes]))

export function createPlan({ id, subject, level, exam, start, days, topics, scores, startTime, today, nowMin, calendarOnly = false, hours = 2 }) {
  const usable = trimToday(days.filter((d) => d.date >= start), today, nowMin, startTime)
  const { sessions, leftOut } = makeSessions(usable, weighTopics(topics, scores, subject), startTime)
  return {
    id, subject, levelId: level.id, levelLabel: level.label, exam, start, topics, startTime, calendarOnly, hours, created: today,
    sessions: sessions.map((s, i) => ({ ...s, id: `${id}-${i}` })), nextId: sessions.length,
    notes: dayNotes(usable), revision: 0, log: [], cancelled: [], leftOut,
  }
}

// A session marked Half in the planner is saved as 'partial'; older data may say 'half'.
export const isHalf = (s) => s.status === 'partial' || s.status === 'half'
export const credit = (s) => (s.status === 'done' ? s.minutes : isHalf(s) ? s.minutes / 2 : 0)
const lostMinutes = (s) => s.minutes - credit(s)
// True when study was missed and the plan hasn't been adjusted for it, or a marked session changed afterwards.
export const needsReschedule = (plan, today) => !!plan.dirty || plan.sessions.some((s) =>
  (s.status === 'planned' ? s.date < today : s.date <= today && !s.counted && lostMinutes(s) > 0))
export const unmarked = (plan, today) => plan.sessions.filter((s) => s.status === 'planned' && s.date < today)
const endOf = (s) => toMinutes(s.time) + s.minutes

// Keep what happened, re-plan the rest. Unmarked past sessions count as missed.
export function revisePlan(plan, { days, scores, today, nowMin, auto = false }) {
  const history = plan.sessions.filter((s) => s.status !== 'planned' || s.date < today)
    .map((s) => (s.status === 'planned' ? { ...s, status: 'missed' } : s))
  const replaced = plan.sessions.filter((s) => s.status === 'planned' && s.date >= today)
  const missed = history.filter((s) => !s.counted).reduce((n, s) => n + lostMinutes(s), 0)
  const todays = history.filter((s) => s.date === today)
  const usedToday = todays.reduce((n, s) => n + s.minutes, 0)
  // Time still owed = everything lost so far, minus catch-up time that past days already included.
  const baseToday = days.find((d) => d.date === today)?.minutes ?? 0
  const servedToday = plan.notes[today]?.includes(CATCH_UP) && usedToday > baseToday
  const served = Object.entries(plan.notes).filter(([d, n]) => d < today && n.includes(CATCH_UP)).length + (servedToday ? 1 : 0)
  const owed = Math.max(0, history.reduce((n, s) => n + lostMinutes(s), 0) - served * BLOCK)
  let lost = owed
  // Extra 30 min a day until missed time is recovered; never on rest, light or trip days.
  let usable = days.filter((d) => d.date >= today && d.date >= plan.start).map((d) => {
    if (d.date === today) return servedToday ? { ...d, notes: [...d.notes, CATCH_UP] } : d
    if (lost <= 0 || !d.minutes || !d.full) return d
    lost -= BLOCK
    return { ...d, minutes: Math.min(720, d.minutes + BLOCK), notes: [...d.notes, CATCH_UP] }
  })
  usable = trimToday(usable, today, nowMin, plan.startTime, usedToday,
    Math.max(0, ...todays.map((s) => endOf(s) + BREAK)))
  const weighted = weighTopics(plan.topics, scores, plan.subject).map((t) => ({
    ...t, done: history.filter((s) => s.kind === 'learn' && s.topic === t.name).reduce((n, s) => n + credit(s), 0),
  }))
  const { sessions, leftOut } = makeSessions(usable, weighted, plan.startTime)
  // Reuse ids so re-importing the calendar file moves events instead of duplicating them.
  let nextId = plan.nextId
  const fresh = sessions.map((s, i) => ({ ...s, id: replaced[i]?.id ?? `${plan.id}-${nextId++}` }))
  const past = Object.fromEntries(Object.entries(plan.notes).filter(([d]) => d < today))
  const catchUp = usable.filter((d) => d.date > today && d.notes.includes(CATCH_UP)).length
  const weak = weighted.filter((t) => t.pct != null && t.pct < 60).map((t) => `${t.name} (${Math.round(t.pct)}%)`)
  const text = [
    missed ? `${Math.round(missed)} min missed` : 'Nothing new missed',
    catchUp ? `30 min of catch-up on ${catchUp} day(s)` : '',
    lost > 0 ? `${Math.round(lost)} min can't be made up before the exam` : '',
    weak.length ? `more time for ${weak.join(', ')}` : '',
    `${fresh.length} session(s) ahead`,
  ].filter(Boolean).join('; ')
  return {
    ...plan, sessions: [...history.map((s) => ({ ...s, counted: true })), ...fresh], nextId,
    notes: { ...past, ...dayNotes(usable) }, revision: plan.revision + 1, leftOut,
    cancelled: [...plan.cancelled, ...replaced.slice(sessions.length)].filter((s) => s.date >= today),
    dirty: false, log: [{ date: today, text, auto }, ...plan.log].slice(0, 20),
  }
}
export function progress(plan) {
  const total = plan.sessions.reduce((n, s) => n + s.minutes, 0)
  const done = plan.sessions.reduce((n, s) => n + credit(s), 0)
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 }
}
