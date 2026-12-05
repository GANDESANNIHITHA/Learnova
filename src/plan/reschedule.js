// Notices missed study and reschedules plans. Used by the Revise button and by automatic rescheduling.
import { addDays, dateKey } from './dates.js'
import { needsReschedule, revisePlan, studyDays } from './engine.js'
import { getHolidays } from './holidays.js'
import { getForecast } from './weather.js'

export const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }

// Holidays and weather for a date range. A failed lookup becomes a warning.
export async function surroundings(prefs, from, to) {
  const warnings = []
  let holidays = [], weather = {}, holidaysFailed = false
  try {
    const r = await getHolidays(prefs.country, addDays(from, -5), addDays(to, 5))
    holidays = r.list
    if (r.warning) warnings.push(r.warning)
  } catch {
    holidaysFailed = true
    warnings.push('Holidays could not be loaded, so they were not considered.')
  }
  if (prefs.city) {
    try { weather = await getForecast(prefs.city) } catch { warnings.push('The weather forecast could not be loaded, so it was not considered.') }
  }
  return { holidays, weather, warnings, holidaysFailed }
}

// Returns a function that revises the plan inside the latest data, so nothing marked meanwhile is lost.
export function revision(around, today, { auto = false } = {}) {
  return (d, id) => {
    const plan = d.plans[id]
    if (!plan) return {}
    const days = studyDays(today, plan.exam, {
      prefs: { ...d.prefs, hours: Number(d.prefs.hours) || plan.hours }, holidays: around.holidays, weather: around.weather,
      hours: d.hours, calendarOnly: plan.calendarOnly,
    })
    const { previous, ...before } = plan
    const next = revisePlan({ ...before, startTime: d.prefs.startTime }, { days, scores: d.scores, today, nowMin: nowMinutes(), auto })
    return { plans: { ...d.plans, [id]: auto ? { ...next, previous: before, unseen: true } : { ...next, unseen: false } } }
  }
}

// "Storm: I can't study": no study from today for `count` days. The engine makes the time up on later days.
export const STORM_LABEL = '⛈️ Storm: can\'t study'
export function addStormDays(blocked = [], today, count, makeId) {
  const kept = blocked.filter((b) => !(b.kind === 'storm' && b.to >= today)) // a new report replaces today's
  return [...kept, { id: makeId(), from: today, to: addDays(today, Math.max(1, count) - 1), label: STORM_LABEL, kind: 'storm' }]
}
export const removeStormDays = (blocked = [], today) => blocked.filter((b) => !(b.kind === 'storm' && b.to >= today))
export const stormOn = (blocked = [], date) => blocked.some((b) => b.kind === 'storm' && date >= b.from && date <= b.to)

export function duePlans(data, today = dateKey()) {
  if (!data.prefs.autoReschedule) return []
  return Object.values(data.plans).filter((p) => today < p.exam && p.holdUntil !== today && needsReschedule(p, today))
}

// Puts back the plan from before the last automatic reschedule, and leaves it alone for the rest of today.
export function undo(plan, today) {
  return plan.previous ? { ...plan.previous, revision: plan.revision + 1, holdUntil: today, unseen: false } : plan
}
